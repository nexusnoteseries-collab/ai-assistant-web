import { Router } from "express";
import { activateCooldown, getCooldownStatus } from "../lib/cooldown.js";
import { routeToAI } from "../lib/ai/router.js";
import { detectImageRequest, buildPollinationsImages } from "../lib/imageService.js";

const router = Router();

router.get("/cooldown", (_req, res) => {
  res.json(getCooldownStatus());
});

router.post("/chat", async (req, res) => {
  const cooldown = getCooldownStatus();
  if (cooldown.active) {
    return res.status(429).json({
      error: "cooldown",
      message:
        "⚠️ Nexus sedang mencapai batas penggunaan sementara. Coba lagi dalam beberapa jam 😊",
      unlocksAt: cooldown.unlocksAt,
    });
  }

  const { messages, webSearch, memory, think } = req.body as {
    messages: Array<{ role: string; content: string }>;
    webSearch?: boolean;
    memory?: string;
    think?: boolean;
  };

  if (!Array.isArray(messages) || messages.length === 0) {
    return res.status(400).json({ error: "messages is required" });
  }

  const lastUserMsg = [...messages].reverse().find((m) => m.role === "user");

  // Check for image request
  const imageDetection = lastUserMsg
    ? detectImageRequest(lastUserMsg.content)
    : { type: null, prompt: "", count: 0, style: "artistic" as const };

  if (imageDetection.type !== null) {
    const images = buildPollinationsImages(
      imageDetection.prompt,
      imageDetection.count,
      imageDetection.style
    );

    const replyText =
      imageDetection.type === "generate"
        ? `Oke, aku buatkan ${imageDetection.count} gambar untuk "${imageDetection.prompt}" ya! 🎨`
        : `Ini ${imageDetection.count} gambar yang aku temukan untuk "${imageDetection.prompt}" 📸`;

    return res.json({
      content: replyText,
      model: "Image Service",
      sources: [],
      images,
      messageType: imageDetection.type === "generate" ? "image_generation" : "image_search",
    });
  }

  try {
    const result = await routeToAI(messages, {
      webSearch: !!webSearch,
      think: !!think,
      memory: memory ?? undefined,
    });

    // Parse [THINK]...[/THINK] from content
    let thinking: string | undefined;
    let finalContent = result.content;
    const thinkMatch = finalContent.match(/\[THINK\]([\s\S]*?)\[\/THINK\]/);
    if (thinkMatch) {
      thinking = thinkMatch[1].trim();
      finalContent = finalContent.replace(/\[THINK\][\s\S]*?\[\/THINK\]/, "").trim();
    }

    return res.json({
      content: finalContent,
      model: result.model,
      sources: result.sources ?? [],
      images: [],
      messageType: "text",
      thinking,
    });
  } catch (err: unknown) {
    const e = err as { statusCode?: number; message?: string };
    req.log.error({ err }, "Chat route error");

    if (
      e.statusCode === 429 ||
      e.message?.toLowerCase().includes("rate limit") ||
      e.message?.toLowerCase().includes("quota")
    ) {
      activateCooldown();
      const status = getCooldownStatus();
      return res.status(429).json({
        error: "cooldown",
        message:
          "⚠️ Nexus sedang mencapai batas penggunaan sementara. Coba lagi dalam beberapa jam 😊",
        unlocksAt: status.unlocksAt,
      });
    }

    return res.status(500).json({
      error: "server_error",
      message: "Terjadi gangguan sementara. Coba lagi sebentar 😊",
    });
  }
});

router.post("/title", async (req, res) => {
  const { userMessage, aiReply } = req.body as {
    userMessage: string;
    aiReply: string;
  };
  if (!userMessage) return res.status(400).json({ error: "userMessage required" });

  try {
    const { routeToAI } = await import("../lib/ai/router.js");
    const result = await routeToAI(
      [
        {
          role: "user",
          content: `Buatkan judul percakapan yang singkat (3-5 kata) dalam Bahasa Indonesia untuk pesan berikut:
Pengguna: "${userMessage.slice(0, 200)}"
${aiReply ? `Asisten: "${aiReply.slice(0, 200)}"` : ""}

Aturan:
- Maksimal 5 kata
- Tanpa tanda kutip
- Tanpa titik atau koma di akhir
- Natural dan deskriptif
- Contoh: "Cara belajar Python", "Resep nasi goreng", "Sejarah Perang Dunia"

Jawab HANYA dengan judulnya saja.`,
        },
      ],
      { forceModel: "groq" }
    );
    const title = result.content.trim().replace(/^["']|["']$/g, "").slice(0, 60);
    return res.json({ title });
  } catch {
    return res.json({ title: userMessage.slice(0, 45) });
  }
});

router.post("/transcribe", async (req, res) => {
  const apiKey = process.env["GROQ_API_KEY"];
  if (!apiKey) return res.status(500).json({ error: "API not configured" });

  const { audioBase64, mimeType } = req.body as {
    audioBase64: string;
    mimeType?: string;
  };

  if (!audioBase64) return res.status(400).json({ error: "audioBase64 required" });

  try {
    const audioBuffer = Buffer.from(audioBase64, "base64");
    const blob = new Blob([audioBuffer], { type: mimeType ?? "audio/m4a" });
    const formData = new FormData();
    formData.append("file", blob, "recording.m4a");
    formData.append("model", "whisper-large-v3");
    formData.append("language", "id");
    formData.append("response_format", "json");

    const response = await fetch("https://api.groq.com/openai/v1/audio/transcriptions", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}` },
      body: formData,
    });

    if (!response.ok) throw new Error(`Whisper error: ${response.status}`);

    const data = (await response.json()) as { text: string };
    return res.json({ text: data.text });
  } catch (err) {
    req.log.error({ err }, "Transcription error");
    return res.status(500).json({ error: "Gagal transkripsi audio" });
  }
});

export default router;
