package main

import (
	"bytes"
	"crypto/hmac"
	"crypto/rand"
	"crypto/sha256"
	"encoding/base64"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"log"
	"net/http"
	"os"
	"strings"
	"sync"
	"time"

	"github.com/pion/webrtc/v4"
)

type tokenClaims struct {
	Subject   string `json:"sub"`
	Role      string `json:"role"`
	RoomID    string `json:"room_id"`
	SessionID string `json:"session_id"`
	Expires   int64  `json:"exp"`
	JTI       string `json:"jti"`
}

type sfuRoom struct {
	mu          sync.RWMutex
	sessionID   string
	roomID      string
	publisher   *webrtc.PeerConnection
	tracks      []*webrtc.TrackLocalStaticRTP
	subscribers map[*webrtc.PeerConnection]struct{}
}

type service struct {
	api               *webrtc.API
	signalingSecret  []byte
	healthToken      string
	nodeID           string
	attestationSecret []byte
	controlPlaneURL  string
	client           *http.Client
	mu               sync.Mutex
	rooms            map[string]*sfuRoom
}

type sessionRequest struct {
	SessionID string `json:"session_id"`
	RoomID    string `json:"room_id"`
	Offer     string `json:"offer"`
}

func main() {
	settingEngine := webrtc.SettingEngine{}
	if err := settingEngine.SetEphemeralUDPPortRange(10000, 10100); err != nil {
		log.Fatal("invalid SFU UDP port range: ", err)
	}
	s := &service{
		api: webrtc.NewAPI(webrtc.WithSettingEngine(settingEngine)),
		signalingSecret:   []byte(os.Getenv("DEGAME_LIVE_SIGNALING_HMAC_SECRET")),
		healthToken:       os.Getenv("DEGAME_SFU_HEALTH_TOKEN"),
		nodeID:            os.Getenv("DEGAME_SFU_NODE_ID"),
		attestationSecret: []byte(os.Getenv("DEGAME_SFU_ATTESTATION_SECRET")),
		controlPlaneURL:   os.Getenv("DEGAME_SFU_ATTESTATION_URL"),
		client:            &http.Client{Timeout: 5 * time.Second},
		rooms:             make(map[string]*sfuRoom),
	}
	if len(s.signalingSecret) < 32 || len(s.attestationSecret) < 32 || len(s.healthToken) < 32 || s.nodeID == "" || s.controlPlaneURL == "" {
		log.Fatal("required SFU secrets and control-plane configuration are missing")
	}
	mux := http.NewServeMux()
	mux.HandleFunc("/healthz", s.health)
	mux.HandleFunc("/v1/publish", s.publish)
	mux.HandleFunc("/v1/subscribe", s.subscribe)
	server := &http.Server{Addr: envOr("DEGAME_SFU_ADDR", ":8080"), Handler: mux, ReadHeaderTimeout: 5 * time.Second}
	log.Printf("DeGame SFU control API listening on %s", server.Addr)
	log.Fatal(server.ListenAndServe())
}

func envOr(key, fallback string) string {
	if value := os.Getenv(key); value != "" { return value }
	return fallback
}

func (s *service) health(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet { writeError(w, http.StatusMethodNotAllowed, "method_not_allowed"); return }
	if !secureBearer(r, s.healthToken) { writeError(w, http.StatusUnauthorized, "authentication_required"); return }
	writeJSON(w, http.StatusOK, map[string]any{
		"ok": true,
		"ready": true,
		"service": "degame-sfu",
		"node_id": s.nodeID,
		"attestation": map[string]any{
			"algorithm": "HMAC-SHA256",
			"endpoint_configured": s.controlPlaneURL != "",
			"claim_contract": []string{"node_id", "room_id", "session_id", "iat", "exp", "nonce"},
			"max_ttl_seconds": 60,
		},
	})
}

func (s *service) publish(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost { writeError(w, http.StatusMethodNotAllowed, "method_not_allowed"); return }
	claims, ok := s.authorize(w, r, "publisher")
	if !ok { return }
	input, ok := decodeSessionRequest(w, r)
	if !ok { return }
	if input.SessionID != claims.SessionID || input.RoomID != claims.RoomID { writeError(w, http.StatusForbidden, "token_scope_mismatch"); return }
	room := s.getRoom(input.SessionID, input.RoomID)
	pc, err := s.api.NewPeerConnection(webrtc.Configuration{})
	if err != nil { writeError(w, http.StatusServiceUnavailable, "webrtc_unavailable"); return }
	room.mu.Lock()
	if room.publisher != nil { room.mu.Unlock(); _ = pc.Close(); writeError(w, http.StatusConflict, "publisher_already_connected"); return }
	room.publisher = pc
	room.mu.Unlock()

	var attestOnce sync.Once
	pc.OnTrack(func(remote *webrtc.TrackRemote, _ *webrtc.RTPReceiver) {
		local, trackErr := webrtc.NewTrackLocalStaticRTP(remote.Codec().RTPCodecCapability, remote.ID(), remote.StreamID())
		if trackErr != nil { log.Printf("SFU local track setup failed: %v", trackErr); return }
		room.mu.Lock()
		room.tracks = append(room.tracks, local)
		subs := make([]*webrtc.PeerConnection, 0, len(room.subscribers))
		for subscriber := range room.subscribers { subs = append(subs, subscriber) }
		room.mu.Unlock()
		for _, subscriber := range subs {
			sender, addErr := subscriber.AddTrack(local)
			if addErr == nil { go drainRTCP(sender) }
		}
		attestOnce.Do(func() {
			go func() {
				if err := s.emitReadiness(input.SessionID, input.RoomID); err != nil { log.Printf("SFU readiness attestation failed: %v", err) }
			}()
		})
		for {
			packet, _, readErr := remote.ReadRTP()
			if readErr != nil { return }
			if err := local.WriteRTP(packet); err != nil { return }
		}
	})
	pc.OnConnectionStateChange(func(state webrtc.PeerConnectionState) {
		if state == webrtc.PeerConnectionStateDisconnected || state == webrtc.PeerConnectionStateFailed || state == webrtc.PeerConnectionStateClosed {
			room.mu.Lock()
			var subscribers []*webrtc.PeerConnection
			if room.publisher == pc {
				room.publisher = nil
				room.tracks = nil
				for subscriber := range room.subscribers {
					subscribers = append(subscribers, subscriber)
					delete(room.subscribers, subscriber)
				}
			}
			room.mu.Unlock()
			for _, subscriber := range subscribers { _ = subscriber.Close() }
			if state == webrtc.PeerConnectionStateDisconnected { go func() { _ = pc.Close() }() }
			s.cleanupRoom(room)
		}
	})
	answer, err := exchangeOffer(pc, input.Offer)
	if err != nil { room.mu.Lock(); room.publisher = nil; room.mu.Unlock(); _ = pc.Close(); writeError(w, http.StatusBadRequest, "invalid_webrtc_offer"); return }
	writeJSON(w, http.StatusOK, map[string]string{"type": answer.Type.String(), "sdp": answer.SDP})
}

func (s *service) subscribe(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost { writeError(w, http.StatusMethodNotAllowed, "method_not_allowed"); return }
	claims, ok := s.authorize(w, r, "subscriber")
	if !ok { return }
	input, ok := decodeSessionRequest(w, r)
	if !ok { return }
	if input.SessionID != claims.SessionID || input.RoomID != claims.RoomID { writeError(w, http.StatusForbidden, "token_scope_mismatch"); return }
	room := s.getRoom(input.SessionID, input.RoomID)
	pc, err := webrtc.NewPeerConnection(webrtc.Configuration{})
	if err != nil { writeError(w, http.StatusServiceUnavailable, "webrtc_unavailable"); return }
	room.mu.RLock()
	tracks := append([]*webrtc.TrackLocalStaticRTP(nil), room.tracks...)
	room.mu.RUnlock()
	if len(tracks) == 0 { _ = pc.Close(); writeError(w, http.StatusConflict, "publisher_media_not_ready"); return }
	for _, track := range tracks {
		sender, addErr := pc.AddTrack(track)
		if addErr != nil { _ = pc.Close(); writeError(w, http.StatusServiceUnavailable, "track_attach_failed"); return }
		go drainRTCP(sender)
	}
	answer, err := exchangeOffer(pc, input.Offer)
	if err != nil { _ = pc.Close(); writeError(w, http.StatusBadRequest, "invalid_webrtc_offer"); return }
	room.mu.Lock()
	room.subscribers[pc] = struct{}{}
	room.mu.Unlock()
	pc.OnConnectionStateChange(func(state webrtc.PeerConnectionState) {
		if state == webrtc.PeerConnectionStateDisconnected || state == webrtc.PeerConnectionStateClosed || state == webrtc.PeerConnectionStateFailed {
			room.mu.Lock()
			delete(room.subscribers, pc)
			room.mu.Unlock()
			if state == webrtc.PeerConnectionStateDisconnected { go func() { _ = pc.Close() }() }
			s.cleanupRoom(room)
		}
	})
	writeJSON(w, http.StatusOK, map[string]string{"type": answer.Type.String(), "sdp": answer.SDP})
}

func (s *service) authorize(w http.ResponseWriter, r *http.Request, role string) (tokenClaims, bool) {
	header := r.Header.Get("Authorization")
	if !strings.HasPrefix(header, "Bearer ") { writeError(w, http.StatusUnauthorized, "authentication_required"); return tokenClaims{}, false }
	claims, err := verifySignalingJWT(strings.TrimPrefix(header, "Bearer "), s.signalingSecret)
	if err != nil { writeError(w, http.StatusUnauthorized, "invalid_signaling_token"); return tokenClaims{}, false }
	if claims.Role != role { writeError(w, http.StatusForbidden, "role_not_allowed"); return tokenClaims{}, false }
	return claims, true
}

func verifySignalingJWT(token string, secret []byte) (tokenClaims, error) {
	parts := strings.Split(token, ".")
	if len(parts) != 3 { return tokenClaims{}, errors.New("malformed JWT") }
	headerBytes, err := base64.RawURLEncoding.DecodeString(parts[0]); if err != nil { return tokenClaims{}, err }
	var header struct { Algorithm string `json:"alg"`; Type string `json:"typ"` }
	if json.Unmarshal(headerBytes, &header) != nil || header.Algorithm != "HS256" || header.Type != "JWT" { return tokenClaims{}, errors.New("unsupported JWT header") }
	signature, err := base64.RawURLEncoding.DecodeString(parts[2]); if err != nil { return tokenClaims{}, err }
	mac := hmac.New(sha256.New, secret); _, _ = mac.Write([]byte(parts[0] + "." + parts[1]))
	if !hmac.Equal(signature, mac.Sum(nil)) { return tokenClaims{}, errors.New("invalid JWT signature") }
	payload, err := base64.RawURLEncoding.DecodeString(parts[1]); if err != nil { return tokenClaims{}, err }
	var claims tokenClaims
	if err := json.Unmarshal(payload, &claims); err != nil { return tokenClaims{}, err }
	if claims.Subject == "" || claims.JTI == "" || claims.RoomID == "" || claims.SessionID == "" || claims.Role == "" || claims.Expires <= time.Now().Unix() { return tokenClaims{}, errors.New("missing or expired JWT claims") }
	if claims.Role != "publisher" && claims.Role != "subscriber" { return tokenClaims{}, errors.New("unsupported participant role") }
	return claims, nil
}

func (s *service) cleanupRoom(room *sfuRoom) {
	room.mu.RLock()
	empty := room.publisher == nil && len(room.subscribers) == 0 && len(room.tracks) == 0
	room.mu.RUnlock()
	if !empty { return }
	key := room.sessionID + ":" + room.roomID
	s.mu.Lock()
	if s.rooms[key] == room { delete(s.rooms, key) }
	s.mu.Unlock()
}

func (s *service) getRoom(sessionID, roomID string) *sfuRoom {
	key := sessionID + ":" + roomID
	s.mu.Lock(); defer s.mu.Unlock()
	if room := s.rooms[key]; room != nil { return room }
	room := &sfuRoom{sessionID: sessionID, roomID: roomID, subscribers: make(map[*webrtc.PeerConnection]struct{})}
	s.rooms[key] = room
	return room
}

func exchangeOffer(pc *webrtc.PeerConnection, offer string) (*webrtc.SessionDescription, error) {
	if err := pc.SetRemoteDescription(webrtc.SessionDescription{Type: webrtc.SDPTypeOffer, SDP: offer}); err != nil { return nil, err }
	answer, err := pc.CreateAnswer(nil); if err != nil { return nil, err }
	gathering := webrtc.GatheringCompletePromise(pc)
	if err := pc.SetLocalDescription(answer); err != nil { return nil, err }
	select { case <-gathering: case <-time.After(12 * time.Second): return nil, fmt.Errorf("ICE gathering timeout") }
	return pc.LocalDescription(), nil
}

func drainRTCP(sender *webrtc.RTPSender) {
	buffer := make([]byte, 1500)
	for { if _, _, err := sender.Read(buffer); err != nil { return } }
}

func (s *service) emitReadiness(sessionID, roomID string) error {
	now := time.Now().Unix()
	claims := map[string]any{
		"node_id": s.nodeID, "room_id": roomID, "session_id": sessionID,
		"iat": now, "exp": now + 30, "nonce": randomUUID(),
	}
	payload, err := json.Marshal(claims); if err != nil { return err }
	encoded := base64.RawURLEncoding.EncodeToString(payload)
	mac := hmac.New(sha256.New, s.attestationSecret); _, _ = mac.Write([]byte(encoded))
	body, err := json.Marshal(claims); if err != nil { return err }
	req, err := http.NewRequest(http.MethodPost, s.controlPlaneURL, bytes.NewReader(body)); if err != nil { return err }
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("X-DeGame-SFU-Signature", base64.RawURLEncoding.EncodeToString(mac.Sum(nil)))
	response, err := s.client.Do(req); if err != nil { return err }
	defer response.Body.Close()
	if response.StatusCode < 200 || response.StatusCode >= 300 { detail, _ := io.ReadAll(io.LimitReader(response.Body, 1024)); return fmt.Errorf("control plane rejected readiness: status=%d body=%s", response.StatusCode, string(detail)) }
	return nil
}

func randomUUID() string {
	var b [16]byte
	if _, err := rand.Read(b[:]); err != nil { return "" }
	b[6] = (b[6] & 0x0f) | 0x40
	b[8] = (b[8] & 0x3f) | 0x80
	return fmt.Sprintf("%08x-%04x-%04x-%04x-%012x", b[0:4], b[4:6], b[6:8], b[8:10], b[10:16])
}

func decodeSessionRequest(w http.ResponseWriter, r *http.Request) (sessionRequest, bool) {
	var input sessionRequest
	decoder := json.NewDecoder(http.MaxBytesReader(w, r.Body, 1<<20))
	decoder.DisallowUnknownFields()
	if err := decoder.Decode(&input); err != nil || input.SessionID == "" || input.RoomID == "" || input.Offer == "" {
		writeError(w, http.StatusBadRequest, "invalid_request"); return sessionRequest{}, false
	}
	return input, true
}

func secureBearer(r *http.Request, token string) bool {
	header := r.Header.Get("Authorization")
	if !strings.HasPrefix(header, "Bearer ") { return false }
	provided := strings.TrimPrefix(header, "Bearer ")
	return token != "" && hmac.Equal([]byte(provided), []byte(token))
}

func writeJSON(w http.ResponseWriter, status int, value any) {
	w.Header().Set("Content-Type", "application/json"); w.WriteHeader(status); _ = json.NewEncoder(w).Encode(value)
}
func writeError(w http.ResponseWriter, status int, code string) { writeJSON(w, status, map[string]string{"error": code}) }
