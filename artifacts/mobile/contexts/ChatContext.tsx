import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { useMemory } from "./MemoryContext";

export interface SearchSource {
  title: string;
  url: string;
  snippet: string;
}

export interface ImageResult {
  url: string;
  alt: string;
}

export interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: number;
  model?: string;
  sources?: SearchSource[];
  images?: ImageResult[];
  messageType?: "text" | "image_search" | "image_generation";
  thinking?: string;
  thinkDuration?: number;
  isLoading?: boolean;
}

export interface ChatSession {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  messages: Message[];
}

export interface CooldownInfo {
  active: boolean;
  unlocksAt?: number | null;
}

interface ChatContextType {
  sessions: ChatSession[];
  currentSession: ChatSession | null;
  sendMessage: (content: string, opts?: { webSearch?: boolean; think?: boolean }) => Promise<void>;
  createNewSession: () => void;
  deleteSession: (id: string) => void;
  renameSession: (id: string, title: string) => void;
  selectSession: (id: string) => void;
  isLoading: boolean;
  cooldownInfo: CooldownInfo | null;
  checkCooldown: () => Promise<void>;
  clearAllHistory: () => void;
  streamingMessageId: string | null;
  streamingContent: string;
  regenerateLastMessage: () => Promise<void>;
  stopGeneration: () => void;
}

const ChatContext = createContext<ChatContextType>({
  sessions: [],
  currentSession: null,
  sendMessage: async () => {},
  createNewSession: () => {},
  deleteSession: () => {},
  renameSession: () => {},
  selectSession: () => {},
  isLoading: false,
  cooldownInfo: null,
  checkCooldown: async () => {},
  clearAllHistory: () => {},
  streamingMessageId: null,
  streamingContent: "",
  regenerateLastMessage: async () => {},
  stopGeneration: () => {},
});

function generateId(): string {
  return Date.now().toString() + Math.random().toString(36).substring(2, 9);
}

function getApiBase(): string {
  const domain = process.env["EXPO_PUBLIC_DOMAIN"];
  if (domain) return `https://${domain}/api`;
  return "/api";
}

const STORAGE_KEY = "nexus_sessions_v2";

export function ChatProvider({ children }: { children: React.ReactNode }) {
  const { getMemoryString, extractAndSave } = useMemory();

  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [cooldownInfo, setCooldownInfo] = useState<CooldownInfo | null>(null);
  const [streamingMessageId, setStreamingMessageId] = useState<string | null>(null);
  const [streamingContent, setStreamingContent] = useState("");
  const stopRef = useRef(false);
  const streamIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((raw) => {
      if (raw) {
        try {
          const parsed = JSON.parse(raw) as ChatSession[];
          setSessions(parsed);
          if (parsed.length > 0) setCurrentSessionId(parsed[0].id);
        } catch { /* ignore */ }
      }
    });
    checkCooldown();
  }, []);

  const currentSession = sessions.find((s) => s.id === currentSessionId) ?? null;

  const updateSession = useCallback(
    (sessionId: string, updater: (s: ChatSession) => ChatSession) => {
      setSessions((prev) => {
        const updated = prev.map((s) => (s.id === sessionId ? updater(s) : s));
        AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
        return updated;
      });
    },
    []
  );

  const checkCooldown = useCallback(async () => {
    try {
      const res = await fetch(`${getApiBase()}/cooldown`);
      if (res.ok) {
        const data = (await res.json()) as CooldownInfo;
        setCooldownInfo(data);
      }
    } catch { /* ignore */ }
  }, []);

  const createNewSession = useCallback(() => {
    const s: ChatSession = {
      id: generateId(),
      title: "Percakapan Baru",
      createdAt: Date.now(),
      updatedAt: Date.now(),
      messages: [],
    };
    setSessions((prev) => {
      const updated = [s, ...prev];
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      return updated;
    });
    setCurrentSessionId(s.id);
  }, []);

  const deleteSession = useCallback(
    (id: string) => {
      setSessions((prev) => {
        const updated = prev.filter((s) => s.id !== id);
        AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
        if (currentSessionId === id) setCurrentSessionId(updated[0]?.id ?? null);
        return updated;
      });
    },
    [currentSessionId]
  );

  const renameSession = useCallback((id: string, title: string) => {
    if (!title.trim()) return;
    setSessions((prev) => {
      const updated = prev.map((s) =>
        s.id === id ? { ...s, title: title.trim() } : s
      );
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      return updated;
    });
  }, []);

  const selectSession = useCallback((id: string) => {
    setCurrentSessionId(id);
  }, []);

  const stopGeneration = useCallback(() => {
    stopRef.current = true;
    if (streamIntervalRef.current) {
      clearInterval(streamIntervalRef.current);
      streamIntervalRef.current = null;
    }
    setStreamingMessageId(null);
    setStreamingContent("");
    setIsLoading(false);
  }, []);

  // Auto-generate smart title using AI after first exchange
  const generateSessionTitle = useCallback(
    async (sessionId: string, userMessage: string, aiReply: string) => {
      try {
        const res = await fetch(`${getApiBase()}/title`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ userMessage, aiReply }),
        });
        if (res.ok) {
          const data = (await res.json()) as { title: string };
          if (data.title) {
            updateSession(sessionId, (s) => ({ ...s, title: data.title }));
          }
        }
      } catch { /* ignore — title stays as fallback */ }
    },
    [updateSession]
  );

  // Streaming simulation — fast: 8 chars per 12ms ≈ 666 chars/sec
  const simulateStreaming = useCallback(
    (
      sessionId: string,
      messageId: string,
      fullContent: string,
      onDone?: () => void
    ) => {
      let i = 0;
      setStreamingMessageId(messageId);
      setStreamingContent("");
      stopRef.current = false;

      const interval = setInterval(() => {
        if (stopRef.current) {
          clearInterval(interval);
          setStreamingMessageId(null);
          setStreamingContent("");
          updateSession(sessionId, (s) => ({
            ...s,
            messages: s.messages.map((m) =>
              m.id === messageId
                ? { ...m, content: fullContent.slice(0, i), isLoading: false }
                : m
            ),
          }));
          return;
        }

        // Step 8 chars per tick for a fast, alive feel
        i = Math.min(i + 8, fullContent.length);
        setStreamingContent(fullContent.slice(0, i));

        if (i >= fullContent.length) {
          clearInterval(interval);
          streamIntervalRef.current = null;
          setStreamingMessageId(null);
          setStreamingContent("");
          updateSession(sessionId, (s) => ({
            ...s,
            messages: s.messages.map((m) =>
              m.id === messageId
                ? { ...m, content: fullContent, isLoading: false }
                : m
            ),
          }));
          onDone?.();
        }
      }, 12);
      streamIntervalRef.current = interval;
    },
    [updateSession]
  );

  const sendMessage = useCallback(
    async (content: string, opts?: { webSearch?: boolean; think?: boolean }) => {
      if (isLoading || !content.trim()) return;

      extractAndSave(content);

      let sessionId = currentSessionId;
      let isFirstMessage = false;

      if (!sessionId) {
        isFirstMessage = true;
        const newSession: ChatSession = {
          id: generateId(),
          title: content.slice(0, 45) || "Percakapan Baru",
          createdAt: Date.now(),
          updatedAt: Date.now(),
          messages: [],
        };
        setSessions((prev) => {
          const updated = [newSession, ...prev];
          AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
          return updated;
        });
        setCurrentSessionId(newSession.id);
        sessionId = newSession.id;
      } else {
        // Check if this is the first user message in an existing session
        const sess = sessions.find((s) => s.id === sessionId);
        if (sess && sess.messages.filter((m) => m.role === "user").length === 0) {
          isFirstMessage = true;
        }
      }

      const userMsg: Message = {
        id: generateId(),
        role: "user",
        content: content.trim(),
        timestamp: Date.now(),
      };

      const loadingId = generateId();
      const loadingMsg: Message = {
        id: loadingId,
        role: "assistant",
        content: "",
        timestamp: Date.now(),
        isLoading: true,
      };

      updateSession(sessionId, (s) => ({
        ...s,
        updatedAt: Date.now(),
        title: s.messages.length === 0 ? content.slice(0, 45) : s.title,
        messages: [...s.messages, userMsg, loadingMsg],
      }));

      setIsLoading(true);
      stopRef.current = false;

      try {
        const sess = sessions.find((s) => s.id === sessionId) ?? { messages: [] } as unknown as ChatSession;
        const history = [...sess.messages, userMsg]
          .filter((m) => !m.isLoading)
          .slice(-10)
          .map((m) => ({ role: m.role, content: m.content }));

        const memoryString = getMemoryString();
        const requestStart = Date.now();

        const res = await fetch(`${getApiBase()}/chat`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            messages: history,
            webSearch: opts?.webSearch ?? false,
            think: opts?.think ?? false,
            memory: memoryString || undefined,
          }),
        });

        const thinkDuration = Math.round((Date.now() - requestStart) / 1000);

        if (res.status === 429) {
          const data = (await res.json()) as { message: string; unlocksAt?: number };
          setCooldownInfo({ active: true, unlocksAt: data.unlocksAt });
          updateSession(sessionId, (s) => ({
            ...s,
            messages: s.messages.filter((m) => m.id !== loadingId),
          }));
          setIsLoading(false);
          return;
        }

        if (!res.ok) throw new Error("Server error");

        const data = (await res.json()) as {
          content: string;
          model: string;
          sources?: SearchSource[];
          images?: ImageResult[];
          messageType?: string;
          thinking?: string;
        };

        const hasImages = data.images && data.images.length > 0;

        // Image responses — show immediately, no streaming
        if (hasImages) {
          updateSession(sessionId, (s) => ({
            ...s,
            messages: s.messages.map((m) =>
              m.id === loadingId
                ? {
                    ...m,
                    content: data.content,
                    isLoading: false,
                    model: data.model,
                    sources: data.sources,
                    images: data.images,
                    messageType: (data.messageType ?? "text") as Message["messageType"],
                  }
                : m
            ),
          }));
          setIsLoading(false);
          return;
        }

        // Text response — store thinking + duration, then stream content
        updateSession(sessionId, (s) => ({
          ...s,
          messages: s.messages.map((m) =>
            m.id === loadingId
              ? {
                  ...m,
                  content: "",
                  isLoading: true,
                  model: data.model,
                  sources: data.sources,
                  thinking: data.thinking,
                  thinkDuration: data.thinking ? thinkDuration : undefined,
                }
              : m
          ),
        }));

        setIsLoading(false);

        const capturedSessionId = sessionId;
        simulateStreaming(capturedSessionId, loadingId, data.content, () => {
          // After streaming completes, generate smart title for first message
          if (isFirstMessage) {
            generateSessionTitle(capturedSessionId, content, data.content);
          }
        });
      } catch {
        updateSession(sessionId, (s) => ({
          ...s,
          messages: s.messages.map((m) =>
            m.id === loadingId
              ? { ...m, content: "Terjadi gangguan sementara. Coba lagi sebentar 😊", isLoading: false }
              : m
          ),
        }));
        setIsLoading(false);
      }
    },
    [currentSessionId, isLoading, sessions, simulateStreaming, updateSession, getMemoryString, extractAndSave, generateSessionTitle]
  );

  const regenerateLastMessage = useCallback(async () => {
    if (!currentSession || isLoading) return;
    const msgs = currentSession.messages;
    const lastAI = [...msgs].reverse().find((m) => m.role === "assistant");
    const lastUser = [...msgs].reverse().find((m) => m.role === "user");
    if (!lastAI || !lastUser) return;

    updateSession(currentSession.id, (s) => ({
      ...s,
      messages: s.messages.map((m) =>
        m.id === lastAI.id ? { ...m, content: "", thinking: undefined, thinkDuration: undefined, isLoading: true } : m
      ),
    }));

    setIsLoading(true);
    try {
      const history = msgs
        .filter((m) => m.id !== lastAI.id && !m.isLoading)
        .slice(-10)
        .map((m) => ({ role: m.role, content: m.content }));

      const res = await fetch(`${getApiBase()}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: history, memory: getMemoryString() || undefined }),
      });

      if (!res.ok) throw new Error("Server error");
      const data = (await res.json()) as { content: string; model: string };

      updateSession(currentSession.id, (s) => ({
        ...s,
        messages: s.messages.map((m) =>
          m.id === lastAI.id ? { ...m, content: "", isLoading: true, model: data.model } : m
        ),
      }));

      setIsLoading(false);
      simulateStreaming(currentSession.id, lastAI.id, data.content);
    } catch {
      updateSession(currentSession.id, (s) => ({
        ...s,
        messages: s.messages.map((m) =>
          m.id === lastAI.id
            ? { ...m, content: "Terjadi gangguan sementara. Coba lagi sebentar 😊", isLoading: false }
            : m
        ),
      }));
      setIsLoading(false);
    }
  }, [currentSession, isLoading, simulateStreaming, updateSession, getMemoryString]);

  const clearAllHistory = useCallback(() => {
    setSessions([]);
    setCurrentSessionId(null);
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify([]));
  }, []);

  return (
    <ChatContext.Provider
      value={{
        sessions,
        currentSession,
        sendMessage,
        createNewSession,
        deleteSession,
        renameSession,
        selectSession,
        isLoading,
        cooldownInfo,
        checkCooldown,
        clearAllHistory,
        streamingMessageId,
        streamingContent,
        regenerateLastMessage,
        stopGeneration,
      }}
    >
      {children}
    </ChatContext.Provider>
  );
}

export function useChat() {
  return useContext(ChatContext);
}
