package main

import (
	"crypto/hmac"
	"crypto/sha256"
	"encoding/base64"
	"encoding/json"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"github.com/pion/webrtc/v4"
)

func makeTestJWT(t *testing.T, secret []byte, claims tokenClaims) string {
	t.Helper()
	header, _ := json.Marshal(map[string]string{"alg":"HS256","typ":"JWT"})
	payload, _ := json.Marshal(map[string]any{
		"sub":claims.Subject,"role":claims.Role,"room_id":claims.RoomID,
		"session_id":claims.SessionID,"exp":claims.Expires,"jti":claims.JTI,
	})
	unsigned := base64.RawURLEncoding.EncodeToString(header)+"."+base64.RawURLEncoding.EncodeToString(payload)
	mac := hmac.New(sha256.New, secret); _, _ = mac.Write([]byte(unsigned))
	return unsigned+"."+base64.RawURLEncoding.EncodeToString(mac.Sum(nil))
}

func TestVerifySignalingJWT(t *testing.T) {
	secret := []byte("test-signaling-secret-with-at-least-thirty-two")
	claims := tokenClaims{Subject:"studio-user",Role:"publisher",RoomID:"room-1",SessionID:"session-1",Expires:time.Now().Add(time.Minute).Unix(),JTI:"jti-123"}
	token := makeTestJWT(t, secret, claims)
	got, err := verifySignalingJWT(token, secret)
	if err != nil { t.Fatal(err) }
	if got.Subject != claims.Subject || got.Role != claims.Role || got.JTI != claims.JTI { t.Fatalf("unexpected claims: %#v", got) }
}

func TestVerifySignalingJWTRejectsBadSignatureAndExpiry(t *testing.T) {
	secret := []byte("test-signaling-secret-with-at-least-thirty-two")
	claims := tokenClaims{Subject:"studio-user",Role:"publisher",RoomID:"room-1",SessionID:"session-1",Expires:time.Now().Add(time.Minute).Unix(),JTI:"jti-123"}
	token := makeTestJWT(t, secret, claims)
	parts := strings.Split(token, ".")
	signature := []byte(parts[2])
	if signature[0] == 'A' { signature[0] = 'B' } else { signature[0] = 'A' }
	parts[2] = string(signature)
	if _, err := verifySignalingJWT(strings.Join(parts, "."), secret); err == nil { t.Fatal("expected invalid signature rejection") }
	claims.Expires = time.Now().Add(-time.Second).Unix()
	if _, err := verifySignalingJWT(makeTestJWT(t, secret, claims), secret); err == nil { t.Fatal("expected expired token rejection") }
}

func TestCleanupRoomRemovesEmptyRoom(t *testing.T) {
	room := &sfuRoom{sessionID: "session-1", roomID: "room-1", subscribers: make(map[*webrtc.PeerConnection]struct{})}
	service := &service{rooms: map[string]*sfuRoom{"session-1:room-1": room}}
	service.cleanupRoom(room)
	if _, exists := service.rooms["session-1:room-1"]; exists {
		t.Fatal("expected empty room to be removed")
	}
}

func TestHealthReportsAttestationReadinessContract(t *testing.T) {
	service := &service{healthToken: "health-token-for-test", nodeID: "sfu-test-node", controlPlaneURL: "https://control.example.invalid"}
	request := httptest.NewRequest("GET", "/healthz", nil)
	request.Header.Set("Authorization", "Bearer health-token-for-test")
	response := httptest.NewRecorder()
	service.health(response, request)
	if response.Code != 200 {
		t.Fatalf("expected 200, got %d", response.Code)
	}
	var body map[string]any
	if err := json.Unmarshal(response.Body.Bytes(), &body); err != nil {
		t.Fatal(err)
	}
	if body["ready"] != true || body["node_id"] != "sfu-test-node" {
		t.Fatalf("unexpected readiness body: %#v", body)
	}
	attestation, ok := body["attestation"].(map[string]any)
	if !ok || attestation["algorithm"] != "HMAC-SHA256" || attestation["endpoint_configured"] != true {
		t.Fatalf("attestation contract missing from health response: %#v", body)
	}
}
