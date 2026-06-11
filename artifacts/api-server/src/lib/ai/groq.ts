import type { AIMessage, AIResponse } from "./types.js";

const GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions";
const GROQ_MODEL = "llama-3.3-70b-versatile";

export async function callGroq(messages: AIMessage[]): Promise<AIResponse> {
  const apiKey = process.env["GROQ_API_KEY"];
  if (!apiKey) throw Object.assign(new Error("GROQ_API_KEY not configured"), { statusCode: 500 });

  const response = await fetch(GROQ_API_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: GROQ_MODEL,
      messages,
      max_tokens: 2048,
      temperature: 0.7,
    }),
  });

  if (response.status === 429) {
    throw Object.assign(new Error("Rate limit exceeded"), { statusCode: 429 });
  }
  if (!response.ok) {
    throw Object.assign(new Error(`Groq API error: ${response.status}`), { statusCode: response.status });
  }

  const data = (await response.json()) as { choices: Array<{ message: { content: string } }> };
  return {
    content: data.choices[0].message.content,
    model: "Groq · Llama 3.3",
  };
}
