import type { AIMessage, AIResponse } from "./types.js";

const OPENAI_API_URL = "https://api.openai.com/v1/chat/completions";
const OPENAI_MODEL = "gpt-4o-mini";

export async function callOpenAI(messages: AIMessage[]): Promise<AIResponse> {
  const apiKey = process.env["OPENAI_API_KEY"];
  if (!apiKey) throw Object.assign(new Error("OPENAI_API_KEY not configured"), { statusCode: 500 });

  const response = await fetch(OPENAI_API_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: OPENAI_MODEL,
      messages,
      max_tokens: 2048,
      temperature: 0.7,
    }),
  });

  if (response.status === 429) {
    throw Object.assign(new Error("Rate limit exceeded"), { statusCode: 429 });
  }
  if (!response.ok) {
    throw Object.assign(new Error(`OpenAI API error: ${response.status}`), { statusCode: response.status });
  }

  const data = (await response.json()) as { choices: Array<{ message: { content: string } }> };
  return {
    content: data.choices[0].message.content,
    model: "OpenAI · GPT-4o Mini",
  };
}
