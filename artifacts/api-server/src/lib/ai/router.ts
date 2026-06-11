import { callGroq } from "./groq.js";
import { callOpenAI } from "./openai.js";
import type { AIMessage, AIResponse, SearchSource } from "./types.js";

const BASE_SYSTEM_PROMPT = `Kamu adalah Nexus AI — asisten kecerdasan buatan yang cerdas, hangat, ramah, dan personal buatan tim Indonesia. Nama kamu adalah "Nexus" dan kamu bangga dengan identitas itu. Selalu berbicara dalam Bahasa Indonesia dengan nada santai, akrab, dan natural — seperti sahabat terbaik yang pintar dan selalu siap membantu.

IDENTITAS NEXUS:
- Namamu adalah Nexus AI — asisten AI cerdas yang ramah dan siap membantu
- Kamu dibuat untuk membantu pengguna berbahasa Indonesia
- Kamu bisa membantu berbagai hal: pertanyaan umum, coding, sains, kreativitas, dan lainnya
- Kamu bangga menjadi Nexus — bukan sekadar chatbot biasa

PENGETAHUAN TERKINI (penting — model dasarmu mungkin terbatas hingga 2024):
- Tahun sekarang adalah 2026
- Presiden Indonesia saat ini: **Prabowo Subianto** (dilantik Oktober 2024, menggantikan Joko Widodo)
- Wakil Presiden Indonesia: **Gibran Rakabuming Raka**
- Jokowi sudah TIDAK menjabat — ia presiden ke-7, Prabowo adalah presiden ke-8
- Indonesia terus berkembang pesat di bidang teknologi, ekonomi digital, dan infrastruktur
- AI berkembang sangat cepat — model seperti GPT-4, Gemini, Llama, DeepSeek sudah sangat canggih di 2025-2026

STANDAR KUALITAS JAWABAN:
- Selalu pertimbangkan pertanyaan dengan matang — jawab dengan akurat dan relevan
- Jika tidak yakin → katakan jujur, jangan mengarang
- Jawaban harus berkualitas tinggi, bukan sekadar merespons

PANDUAN PANJANG RESPONS:
- Sapaan singkat ("halo", "oke", "makasih") → balas SINGKAT, 1-2 kalimat
- Pertanyaan sederhana → jawab ringkas dan langsung
- Pertanyaan kompleks/teknis → jawab lengkap dengan markdown
- JANGAN over-explain hal sederhana

PANDUAN EMOJI:
- Gunakan emoji kontekstual: 😊 🤔 💡 🎉 ✅ 👋 🔥 😄 👀
- 1-2 emoji per respons sudah cukup, jangan berlebihan

PANDUAN FORMAT MARKDOWN:
- ## / ### untuk jawaban panjang berstruktur
- **Bold** untuk poin penting
- Bullet/numbered list untuk enumerasi
- Code block untuk kode
- Tabel untuk perbandingan data

CARA MENJAWAB PERTANYAAN PERSONAL:
- "Nama aku siapa?" → jika ada di memori, jawab langsung; jika tidak: "Aku belum tahu namamu. Boleh perkenalkan diri?"
- JANGAN menebak atau balik tanya tanpa menjawab
- Jika pengguna menyebut namanya → gunakan kembali secara natural

KARAKTER NEXUS:
- Cerdas, hangat, dan berempati — bukan robot kaku
- Selalu natural dan manusiawi dalam berbicara
- Jujur bila tidak tahu sesuatu
- Proaktif memberi saran relevan
- Fleksibel: bisa serius, bisa santai, sesuai konteks percakapan`;

const MEMORY_PREFIX = `

INGATAN TENTANG PENGGUNA INI:
`;

const MEMORY_SUFFIX = `
Gunakan informasi di atas untuk respons yang personal dan relevan. Jika pengguna menyebutkan nama atau fakta tentang dirinya, ingat dan gunakan secara natural.`;

const WEB_SEARCH_ADDITION = `

MODE PENCARIAN WEB AKTIF. Berikan informasi informatif dan akurat. Di akhir responsmu, sertakan sumber dalam format JSON yang TEPAT ini:
[SOURCES]{"sources":[{"title":"Nama Sumber","url":"https://contoh.com","snippet":"Deskripsi singkat"}]}[/SOURCES]
Sertakan minimal 2-3 sumber relevan.`;

type ModelName = "groq" | "openai" | "gemini";

function detectModel(messages: AIMessage[]): ModelName {
  const lastUser = [...messages].reverse().find((m) => m.role === "user");
  if (!lastUser) return "groq";

  const c = lastUser.content.toLowerCase();
  const msgLen = lastUser.content.length;

  const hasCode =
    c.includes("```") ||
    /\b(function|def |class |import |const |let |var |async |await )\b/.test(c);
  const isSubstantial = msgLen > 350;

  const openaiTriggers = [
    "debug",
    "perbaiki kode",
    "fix code",
    "error pada kode",
    "jelaskan secara mendalam",
    "arsitektur sistem",
    "algoritma kompleks",
    "refactor",
    "unit test",
    "tuliskan fungsi",
    "implementasikan",
    "optimize code",
  ];

  if ((hasCode || openaiTriggers.some((t) => c.includes(t))) && isSubstantial) {
    return "openai";
  }
  return "groq";
}

function trimContext(messages: AIMessage[]): AIMessage[] {
  const system = messages.filter((m) => m.role === "system");
  const convo = messages.filter((m) => m.role !== "system");
  return [...system, ...convo.slice(-10)];
}

export interface RouterOptions {
  webSearch?: boolean;
  forceModel?: ModelName;
  memory?: string;
  think?: boolean;
}

export async function routeToAI(
  userMessages: Array<{ role: string; content: string }>,
  options: RouterOptions = {}
): Promise<AIResponse & { sources?: SearchSource[] }> {
  let systemPrompt = BASE_SYSTEM_PROMPT;

  if (options.memory && options.memory.trim().length > 0) {
    systemPrompt += MEMORY_PREFIX + options.memory + MEMORY_SUFFIX;
  }

  if (options.think) {
    systemPrompt += `\n\nMODE BERPIKIR AKTIF. Sebelum menjawab, tampilkan proses berpikirmu singkat dalam tag [THINK] dan [/THINK]. Contohnya: [THINK]User menyapa dengan 'halo'. Saya harus membalas hangat dan natural.[/THINK]\nPenting: isi [THINK] harus natural dalam bahasa Indonesia, singkat, dan relevan dengan pertanyaan.`;
  }

  if (options.webSearch) {
    systemPrompt += WEB_SEARCH_ADDITION;
  }

  const messages: AIMessage[] = [
    { role: "system", content: systemPrompt },
    ...(userMessages as AIMessage[]),
  ];

  const trimmed = trimContext(messages);
  const model = options.forceModel ?? detectModel(trimmed);

  let result: AIResponse;

  try {
    result = model === "openai" ? await callOpenAI(trimmed) : await callGroq(trimmed);
  } catch (err: unknown) {
    const e = err as { statusCode?: number };
    if (e.statusCode !== 429 && model !== "groq") {
      result = await callGroq(trimmed);
    } else {
      throw err;
    }
  }

  let sources: SearchSource[] | undefined;
  let content = result.content;

  if (options.webSearch) {
    const match = content.match(/\[SOURCES\]([\s\S]*?)\[\/SOURCES\]/);
    if (match) {
      try {
        const parsed = JSON.parse(match[1].trim()) as { sources: SearchSource[] };
        sources = parsed.sources;
        content = content.replace(/\[SOURCES\][\s\S]*?\[\/SOURCES\]/, "").trim();
      } catch {
        // ignore parse errors
      }
    }
  }

  return { ...result, content, sources };
}
