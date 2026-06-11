import type { AIMessage, AIResponse } from "./types.js";

const GEMINI_MODEL = "gemini-1.5-flash";

export async function callGemini(messages: AIMessage[]): Promise<AIResponse> {
  const apiKey = process.env["GEMINI_API_KEY"];
  if (!apiKey) throw Object.assign(new Error("GEMINI_API_KEY not configured"), { statusCode: 500 });

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${apiKey}`;

  const systemMsg = messages.find((m) => m.role === "system");
  const contents = messages
    .filter((m) => m.role !== "system")
    .map((m) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.content }],
    }));

  const body: Record<string, unknown> = {
    contents,
    generationConfig: { maxOutputTokens: 2048, temperature: 0.7 },
  };
  if (systemMsg) {
    body["systemInstruction"] = { parts: [{ text: systemMsg.content }] };
  }

  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  if (response.status === 429) {
    throw Object.assign(new Error("Rate limit exceeded"), { statusCode: 429 });
  }
  if (!response.ok) {
    throw Object.assign(new Error(`Gemini API error: ${response.status}`), { statusCode: response.status });
  }

  const data = (await response.json()) as {
    candidates: Array<{ content: { parts: Array<{ text: string }> } }>;
  };
  return {
    content: data.candidates[0].content.parts[0].text,
    model: "Google · Gemini 1.5 Flash",
  };
}
