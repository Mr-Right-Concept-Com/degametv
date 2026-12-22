package main

import (
	"crypto/hmac"
	"crypto/sha256"
	"encoding/base64"
	"encoding/json"
	"testing"
	"time"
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
	parts := []byte(token); parts[len(parts)-1] ^= 1
	if _, err := verifySignalingJWT(string(parts), secret); err == nil { t.Fatal("expected invalid signature rejection") }
	claims.Expires = time.Now().Add(-time.Second).Unix()
	if _, err := verifySignalingJWT(makeTestJWT(t, secret, claims), secret); err == nil { t.Fatal("expected expired token rejection") }
}
