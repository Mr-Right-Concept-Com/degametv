package main

import (
	"crypto/hmac"
	"crypto/sha1"
	"encoding/base64"
	"encoding/json"
	"errors"
	"fmt"
	"log"
	"net/http"
	"os"
	"strings"
	"time"
)

type RelayCredentials struct {
	Username   string   `json:"username"`
	Credential string   `json:"credential"`
	ExpiresAt  time.Time `json:"expires_at"`
	URLs       []string `json:"urls"`
}

type RelayCredentialPort interface {
	Issue(subject string, ttl time.Duration) (RelayCredentials, error)
}

type turnRESTCredentialAdapter struct {
	sharedSecret []byte
	urls         []string
	now          func() time.Time
}

func NewRelayCredentialAdapter(secret string, urls []string) (RelayCredentialPort, error) {
	if len(secret) < 32 { return nil, errors.New("TURN shared secret must contain at least 32 characters") }
	if len(urls) == 0 { return nil, errors.New("at least one STUN/TURN URL is required") }
	return &turnRESTCredentialAdapter{sharedSecret: []byte(secret), urls: urls, now: time.Now}, nil
}

// Issue implements the coturn TURN REST API credential format: expiry:subject + base64(HMAC-SHA1).
func (a *turnRESTCredentialAdapter) Issue(subject string, ttl time.Duration) (RelayCredentials, error) {
	if subject == "" || len(subject) > 160 { return RelayCredentials{}, errors.New("invalid relay subject") }
	if ttl < time.Minute || ttl > time.Hour { return RelayCredentials{}, errors.New("relay credential TTL must be between 60 and 3600 seconds") }
	expires := a.now().Add(ttl).UTC()
	username := fmt.Sprintf("%d:%s", expires.Unix(), subject)
	mac := hmac.New(sha1.New, a.sharedSecret)
	_, _ = mac.Write([]byte(username))
	return RelayCredentials{
		Username: username,
		Credential: base64.StdEncoding.EncodeToString(mac.Sum(nil)),
		ExpiresAt: expires,
		URLs: append([]string(nil), a.urls...),
	}, nil
}

type credentialRequest struct {
	Subject string `json:"subject"`
	TTLSeconds int `json:"ttl_seconds"`
}

type relayService struct {
	apiToken string
	port RelayCredentialPort
}

func main() {
	secret := os.Getenv("DEGAME_TURN_SHARED_SECRET")
	if secret == "" {
		secret = os.Getenv("TURN_SHARED_SECRET")
	}
	apiToken := os.Getenv("DEGAME_RELAY_API_TOKEN")
	rawURLs := strings.Split(os.Getenv("DEGAME_TURN_URLS"), ",")
	urls := make([]string, 0, len(rawURLs))
	for _, value := range rawURLs { if value = strings.TrimSpace(value); value != "" { urls = append(urls, value) } }
	port, err := NewRelayCredentialAdapter(secret, urls)
	if err != nil || len(apiToken) < 32 { log.Fatal("relay credential adapter or API authentication is not configured") }
	service := &relayService{apiToken: apiToken, port: port}
	mux := http.NewServeMux()
	mux.HandleFunc("/healthz", service.health)
	mux.HandleFunc("/v1/credentials", service.credentials)
	server := &http.Server{Addr: envOr("DEGAME_RELAY_ADDR", ":8081"), Handler: mux, ReadHeaderTimeout: 5 * time.Second}
	log.Printf("DeGame relay credential API listening on %s", server.Addr)
	log.Fatal(server.ListenAndServe())
}

func (s *relayService) health(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet { writeError(w, http.StatusMethodNotAllowed, "method_not_allowed"); return }
	if !s.authorized(r) { writeError(w, http.StatusUnauthorized, "authentication_required"); return }
	writeJSON(w, http.StatusOK, map[string]any{"ok": true, "service": "degame-relay"})
}

func (s *relayService) credentials(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost { writeError(w, http.StatusMethodNotAllowed, "method_not_allowed"); return }
	if !s.authorized(r) { writeError(w, http.StatusUnauthorized, "authentication_required"); return }
	var input credentialRequest
	decoder := json.NewDecoder(http.MaxBytesReader(w, r.Body, 4096))
	decoder.DisallowUnknownFields()
	if err := decoder.Decode(&input); err != nil { writeError(w, http.StatusBadRequest, "invalid_request"); return }
	if input.TTLSeconds < 60 || input.TTLSeconds > 3600 { writeError(w, http.StatusBadRequest, "invalid_ttl"); return }
	credentials, err := s.port.Issue(input.Subject, time.Duration(input.TTLSeconds)*time.Second)
	if err != nil { writeError(w, http.StatusBadRequest, "invalid_subject_or_ttl"); return }
	writeJSON(w, http.StatusOK, credentials)
}

func (s *relayService) authorized(r *http.Request) bool {
	header := r.Header.Get("Authorization")
	if !strings.HasPrefix(header, "Bearer ") { return false }
	provided := strings.TrimPrefix(header, "Bearer ")
	return hmac.Equal([]byte(provided), []byte(s.apiToken))
}

func envOr(key, fallback string) string { if value := os.Getenv(key); value != "" { return value }; return fallback }
func writeJSON(w http.ResponseWriter, status int, value any) { w.Header().Set("Content-Type", "application/json"); w.WriteHeader(status); _ = json.NewEncoder(w).Encode(value) }
func writeError(w http.ResponseWriter, status int, code string) { writeJSON(w, status, map[string]string{"error": code}) }
