export type AIInferenceProtocol = "openai_compatible" | "anthropic_messages";
export type AIInferenceOperation = "text" | "embedding";

export type AIInferenceRequest = {
  protocol: AIInferenceProtocol;
  operation: AIInferenceOperation;
  model: string;
  maxOutputTokens: number;
  systemPolicy: string;
  input: string;
  credential: string;
  authHeader?: string;
  authPrefix?: string;
  responsePath?: string;
};

export type AIInferenceWireRequest = {
  headers: Record<string, string>;
  body: string;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value);

export function buildAIInferenceRequest(config: AIInferenceRequest): AIInferenceWireRequest {
  if (!config.model.trim() || !config.credential) throw new Error("ai_adapter_configuration_missing");
  let payload: Record<string, unknown>;
  if (config.operation === "embedding") {
    if (config.protocol !== "openai_compatible") throw new Error("ai_embedding_protocol_unsupported");
    payload = { model: config.model, input: config.input };
  } else if (config.protocol === "anthropic_messages") {
    payload = {
      model: config.model,
      max_tokens: config.maxOutputTokens,
      system: config.systemPolicy,
      messages: [{ role: "user", content: config.input }],
    };
  } else {
    payload = {
      model: config.model,
      max_tokens: config.maxOutputTokens,
      messages: [
        { role: "system", content: config.systemPolicy },
        { role: "user", content: config.input },
      ],
    };
  }
  return {
    headers: {
      [config.authHeader ?? "Authorization"]: (config.authPrefix ?? "Bearer ") + config.credential,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(payload),
  };
}

function readPath(value: unknown, path: string): unknown {
  return path.split(".").reduce<unknown>((current, key) => {
    if (Array.isArray(current)) {
      const index = Number(key);
      return Number.isInteger(index) && index >= 0 ? current[index] : undefined;
    }
    if (!isRecord(current)) return undefined;
    return current[key];
  }, value);
}

/** Normalize protocol responses to DeGame text or embedding outputs. */
export function parseAIInferenceResponse(
  protocol: AIInferenceProtocol,
  operation: AIInferenceOperation,
  payload: unknown,
  responsePath = "",
): unknown {
  if (responsePath) return readPath(payload, responsePath);
  if (operation === "embedding") return readPath(payload, "data.0.embedding");
  if (protocol === "anthropic_messages") return readPath(payload, "content.0.text");
  return readPath(payload, "choices.0.message.content");
}

export function isAIInferenceProtocol(value: unknown): value is AIInferenceProtocol {
  return value === "openai_compatible" || value === "anthropic_messages";
}

export function isAIEmbeddingProtocol(value: unknown): boolean {
  return value === "openai_compatible";
}
