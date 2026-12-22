package main

import (
	"crypto/hmac"
	"crypto/sha1"
	"encoding/base64"
	"testing"
	"time"
)

func TestRelayCredentialIsEphemeralAndHMACDerived(t *testing.T) {
	now := time.Unix(1_800_000_000, 0).UTC()
	adapter := &turnRESTCredentialAdapter{
		sharedSecret: []byte("test-turn-shared-secret-at-least-thirty-two"),
		urls: []string{"stun:turn.example.invalid:3478", "turn:turn.example.invalid:3478?transport=udp"},
		now: func() time.Time { return now },
	}
	result, err := adapter.Issue("session:publisher-123", 5*time.Minute)
	if err != nil { t.Fatal(err) }
	if result.ExpiresAt.Unix() != now.Add(5*time.Minute).Unix() { t.Fatalf("unexpected expiry: %s", result.ExpiresAt) }
	mac := hmac.New(sha1.New, adapter.sharedSecret)
	_, _ = mac.Write([]byte(result.Username))
	if result.Credential != base64.StdEncoding.EncodeToString(mac.Sum(nil)) { t.Fatal("credential is not the expected HMAC") }
	if len(result.URLs) != 2 { t.Fatalf("expected configured relay URLs, got %d", len(result.URLs)) }
}

func TestRelayCredentialRejectsInvalidTTLAndSubject(t *testing.T) {
	adapter := &turnRESTCredentialAdapter{sharedSecret: []byte("test-turn-shared-secret-at-least-thirty-two"), urls: []string{"turn:relay.invalid"}, now: time.Now}
	if _, err := adapter.Issue("viewer", 59*time.Second); err == nil { t.Fatal("expected short TTL rejection") }
	if _, err := adapter.Issue("", time.Minute); err == nil { t.Fatal("expected empty subject rejection") }
	if _, err := adapter.Issue("viewer", 61*time.Minute); err == nil { t.Fatal("expected long TTL rejection") }
}
