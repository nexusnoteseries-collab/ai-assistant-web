export interface ImageResult {
  url: string;
  alt: string;
}

export type ImageStyle = "artistic" | "photo";

export function buildPollinationsImages(
  prompt: string,
  count: number,
  style: ImageStyle = "artistic"
): ImageResult[] {
  const prefix =
    style === "photo"
      ? "realistic high quality photograph, sharp, detailed, "
      : "high quality, detailed, artistic, ";

  const fullPrompt = encodeURIComponent(prefix + prompt);
  const base = Date.now();

  return Array.from({ length: count }, (_, i) => ({
    url: `https://image.pollinations.ai/prompt/${fullPrompt}?width=512&height=512&seed=${
      base + i * 1337
    }&nologo=true&model=flux`,
    alt: prompt,
  }));
}

export interface ImageDetection {
  type: "generate" | "search" | null;
  prompt: string;
  count: number;
  style: ImageStyle;
}

const GEN_TRIGGERS = [
  "buatkan gambar",
  "buat gambar",
  "generate gambar",
  "generate image",
  "bikin gambar",
  "create image",
  "gambarkan",
  "buat ilustrasi",
  "ilustrasikan",
  "buat foto ai",
];

const SEARCH_TRIGGERS = [
  "kirim gambar",
  "carikan gambar",
  "cari gambar",
  "tampilkan gambar",
  "foto dari",
  "foto tentang",
  "kasih gambar",
  "lihat gambar",
  "show gambar",
  "search gambar",
];

export function detectImageRequest(message: string): ImageDetection {
  const lower = message.toLowerCase();

  for (const t of GEN_TRIGGERS) {
    if (lower.includes(t)) {
      const prompt = message.replace(new RegExp(t, "gi"), "").trim() || message;
      return { type: "generate", prompt, count: 4, style: "artistic" };
    }
  }

  for (const t of SEARCH_TRIGGERS) {
    if (lower.includes(t)) {
      const prompt = message.replace(new RegExp(t, "gi"), "").trim() || message;
      return { type: "search", prompt, count: 6, style: "photo" };
    }
  }

  return { type: null, prompt: "", count: 0, style: "artistic" };
}
