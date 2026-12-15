import { buildAIInferenceRequest, parseAIInferenceResponse } from "./ai-inference-adapter.ts";

Deno.test("OpenAI-compatible text requests use DeGame's neutral chat contract", () => {
  const request = buildAIInferenceRequest({
    protocol: "openai_compatible", operation: "text", model: "configured-model",
    maxOutputTokens: 400, systemPolicy: "Be advisory only.", input: "Hello",
    credential: "secret",
  });
  const body = JSON.parse(request.body);
  if (body.model !== "configured-model" || body.messages?.[0]?.role !== "system" || body.messages?.[1]?.content !== "Hello") {
    throw new Error("OpenAI-compatible request was not normalized.");
  }
});

Deno.test("Anthropic message protocol is isolated in the adapter", () => {
  const request = buildAIInferenceRequest({
    protocol: "anthropic_messages", operation: "text", model: "configured-model",
    maxOutputTokens: 400, systemPolicy: "Policy", input: "Question",
    credential: "secret", authHeader: "x-api-key", authPrefix: "",
  });
  const body = JSON.parse(request.body);
  if (body.system !== "Policy" || body.messages?.[0]?.content !== "Question" || request.headers["x-api-key"] !== "secret") {
    throw new Error("Anthropic request was not normalized.");
  }
});

Deno.test("Embedding operations fail closed on unsupported protocols", () => {
  let rejected = false;
  try {
    buildAIInferenceRequest({
      protocol: "anthropic_messages", operation: "embedding", model: "configured-model",
      maxOutputTokens: 0, systemPolicy: "", input: "vectorize",
      credential: "secret",
    });
  } catch {
    rejected = true;
  }
  if (!rejected) throw new Error("Unsupported embedding protocol must be rejected.");
});

Deno.test("AI protocol responses normalize text and embedding output", () => {
  const text = parseAIInferenceResponse("openai_compatible", "text", {
    choices: [{ message: { content: "normalized reply" } }],
  });
  const embedding = parseAIInferenceResponse("openai_compatible", "embedding", {
    data: [{ embedding: [0.1, 0.2] }],
  });
  if (text !== "normalized reply" || !Array.isArray(embedding) || embedding.length !== 2) {
    throw new Error("AI protocol response normalization failed.");
  }
});
