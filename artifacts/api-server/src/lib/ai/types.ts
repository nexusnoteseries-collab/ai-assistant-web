export interface AIMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface AIResponse {
  content: string;
  model: string;
}

export interface SearchSource {
  title: string;
  url: string;
  snippet: string;
}
