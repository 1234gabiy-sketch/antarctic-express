const DEFAULT_BASE_URL = "https://api.openai.com/v1";

export function getAIConfig(env = process.env) {
  return {
    apiKey: env.AI_API_KEY || "",
    baseUrl: (env.AI_BASE_URL || DEFAULT_BASE_URL).replace(/\\/+$/, ""),
    model: env.AI_MODEL || "gpt-4o-mini",
    timeoutMs: Math.max(1000, Number(env.AI_TIMEOUT_MS) || 45000)
  };
}

export async function callModel({ system, user, temperature = 0.1, maxTokens = 900 }, config = getAIConfig()) {
  if (!config.apiKey) {
    const error = new Error("AI_API_KEY não está configurada no ambiente.");
    error.code = "AI_NOT_CONFIGURED";
    throw error;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), config.timeoutMs);

  try {
    const response = await fetch(`${config.baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${config.apiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: config.model,
        temperature,
        max_tokens: maxTokens,
        messages: [
          { role: "system", content: system },
          { role: "user", content: user }
        ]
      }),
      signal: controller.signal
    });

    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      const error = new Error(payload.error?.message || `AI provider respondeu HTTP ${response.status}`);
      error.status = response.status;
      throw error;
    }

    const content = payload.choices?.[0]?.message?.content;
    if (typeof content !== "string" || !content.trim()) {
      throw new Error("O fornecedor de IA devolveu uma resposta vazia.");
    }
    return content.trim();
  } finally {
    clearTimeout(timeout);
  }
}

export function extractJSON(text) {
  const cleaned = text.replace(/^```(?:json)?\\s*/i, "").replace(/\\s*```$/, "").trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start < 0 || end <= start) throw new Error("A IA Chefe não devolveu JSON válido.");
    return JSON.parse(cleaned.slice(start, end + 1));
  }
}
