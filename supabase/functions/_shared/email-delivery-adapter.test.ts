import {
  buildEmailDeliveryRequest,
  parseEmailDeliveryResponse,
  resolveEmailDeliveryAdapter,
} from "./email-delivery-adapter.ts";

const message = {
  to: "viewer@example.com",
  subject: "Your DeGame ticket",
  html: "<p>Your ticket is ready.</p>",
  text: "Your ticket is ready.",
  idempotencyKey: "ticket-123",
};

Deno.test("Resend email adapter maps the neutral message to its wire contract", () => {
  const request = buildEmailDeliveryRequest("resend", {}, "secret", "DeGame", "tickets@example.com", "help@example.com", message);
  if (!request || request.adapter !== "resend" || request.headers.Authorization !== "Bearer secret") {
    throw new Error("Resend adapter request was not constructed.");
  }
  const body = JSON.parse(request.body);
  if (body.to[0] !== message.to || body.from !== "DeGame <tickets@example.com>" || body.text !== message.text) {
    throw new Error("Resend adapter did not preserve the neutral message.");
  }
});

Deno.test("SendGrid and Postmark payloads stay isolated in their adapters", () => {
  const sendgrid = buildEmailDeliveryRequest("sendgrid", {}, "secret", "DeGame", "tickets@example.com", null, message);
  const postmark = buildEmailDeliveryRequest("postmark", {}, "secret", "DeGame", "tickets@example.com", null, message);
  if (!sendgrid || !postmark) throw new Error("Registered email adapters must build requests.");
  const sendgridBody = JSON.parse(sendgrid.body);
  const postmarkBody = JSON.parse(postmark.body);
  if (sendgridBody.personalizations?.[0]?.to?.[0]?.email !== message.to || postmarkBody.To !== message.to) {
    throw new Error("Email provider payloads were not isolated correctly.");
  }
});

Deno.test("Unknown DB adapter keys cannot select arbitrary email code", () => {
  if (resolveEmailDeliveryAdapter("unregistered-vendor", {}) !== null) {
    throw new Error("Unknown provider keys must fail closed.");
  }
  if (buildEmailDeliveryRequest("unregistered-vendor", {}, "secret", "DeGame", "tickets@example.com", null, message) !== null) {
    throw new Error("Unknown provider keys must not produce an HTTP request.");
  }
});

Deno.test("Email delivery responses normalize provider message references", () => {
  if (parseEmailDeliveryResponse("resend", { id: "message-1" }).providerMessageId !== "message-1") {
    throw new Error("Provider message ID was not normalized.");
  }
  if (parseEmailDeliveryResponse("sendgrid", { message_id: "message-2" }).providerMessageId !== "message-2") {
    throw new Error("Alternate provider message ID was not normalized.");
  }
});
