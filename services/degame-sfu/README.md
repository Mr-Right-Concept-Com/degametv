# DeGame SFU

**Status: architecture scaffold — not yet a runnable or production-ready SFU.**

Owns WebRTC publisher ingest, ICE/DTLS/SRTP termination, RTP packet routing, simulcast layer selection, subscriber forwarding and room lifecycle. It uses standard WebRTC protocols and must not depend on MediaMTX or a hosted streaming platform.

Control endpoints and WSS signaling are reachable only on dedicated media-node networking. Browser RTP/RTCP flows directly between browsers and media nodes; neither Vercel nor Supabase is in the packet path. Control-plane tokens are short-lived and scoped to session, room, participant and role.

P3 acceptance requires publisher offer/answer, ICE trickle, RTP ingress, at least one subscriber receiving audio/video, late subscriber behavior, publisher reconnect, room teardown, authorization rejection and packet/bitrate telemetry.
