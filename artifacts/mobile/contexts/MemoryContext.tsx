import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useCallback, useContext, useEffect, useState } from "react";

export interface UserMemory {
  name?: string;
  age?: string;
  occupation?: string;
  favoriteColor?: string;
  location?: string;
  favoriteThings: string[];
  habits: string[];
  projects: string[];
  miscFacts: string[];
  lastUpdated?: number;
}

const DEFAULT_MEMORY: UserMemory = {
  favoriteThings: [],
  habits: [],
  projects: [],
  miscFacts: [],
};

interface MemoryContextType {
  memory: UserMemory;
  getMemoryString: () => string;
  extractAndSave: (userMessage: string) => void;
  updateMemory: (updates: Partial<UserMemory>) => void;
  clearMemory: () => void;
}

const MemoryContext = createContext<MemoryContextType>({
  memory: DEFAULT_MEMORY,
  getMemoryString: () => "",
  extractAndSave: () => {},
  updateMemory: () => {},
  clearMemory: () => {},
});

const STORAGE_KEY = "nexus_memory_v1";

// ─── Regex extractors ─────────────────────────────────────────────────────────
const EXTRACTORS: Array<{
  pattern: RegExp;
  field: keyof UserMemory;
  isArray?: boolean;
}> = [
  // Name
  {
    pattern: /(?:nama(?:ku| aku| saya)?(?:\s+adalah)?|panggil\s+aku|aku\s+bernama|saya\s+bernama|call\s+me)\s+([A-Za-z][A-Za-z\s]{1,28})/i,
    field: "name",
  },
  // Age
  {
    pattern: /(?:umur(?:ku| aku| saya)?|usia\s+(?:saya|aku))\s*(?:adalah\s+|itu\s+)?(\d{1,2})\s*(?:tahun)?/i,
    field: "age",
  },
  // Occupation
  {
    pattern: /(?:aku|saya)\s+(?:bekerja\s+sebagai|adalah\s+seorang?|berprofesi\s+sebagai|kerja\s+sebagai|jadi\s+seorang?)\s+([A-Za-z\s]{3,40})/i,
    field: "occupation",
  },
  // Favorite color
  {
    pattern: /warna\s+(?:favorit|kesukaan|suka)(?:ku| aku| saya)?\s*(?:adalah\s+|itu\s+)?([A-Za-z\s]{2,20})/i,
    field: "favoriteColor",
  },
  // Location
  {
    pattern: /(?:aku|saya)\s+(?:tinggal\s+di|berasal\s+dari|dari|domisili\s+di|berlokasi\s+di|berdomisili\s+di)\s+([A-Za-z\s,]{2,40})/i,
    field: "location",
  },
  // Hobby from "hobi saya"
  {
    pattern: /(?:hobi|kesukaan)\s*(?:aku|ku|saya)?\s*(?:adalah|itu)?\s*(?:adalah\s+)?([A-Za-z\s,dan]+?)(?:\.|$)/i,
    field: "habits",
    isArray: true,
  },
  // Hobby from "aku suka/gemar"
  {
    pattern: /(?:aku|saya)\s+(?:suka|gemar|senang)\s+(?:banget\s+)?([A-Za-z\s]{3,30})(?:\s+banget|\s+sekali|\s+sama\s+|\s*$)/i,
    field: "habits",
    isArray: true,
  },
  // Project
  {
    pattern: /(?:aku|saya)\s+sedang\s+(?:mengerjakan|bikin|membuat|develop|bangun)\s+(?:proyek\s+)?([A-Za-z\s]{3,50})/i,
    field: "projects",
    isArray: true,
  },
  // Favorite food
  {
    pattern: /makanan\s+(?:favorit|kesukaan)(?:ku| aku| saya)?\s*(?:adalah\s+)?([A-Za-z\s]{2,30})/i,
    field: "favoriteThings",
    isArray: true,
  },
  // Favorite thing (general)
  {
    pattern: /(?:favorit|kesukaan)(?:ku| aku| saya)?\s+(?:adalah\s+)?([A-Za-z\s]{2,30})/i,
    field: "favoriteThings",
    isArray: true,
  },
];

function addToArray(existing: string[], value: string, maxLen = 10): string[] {
  const cleaned = value.trim().replace(/\s+/g, " ").replace(/,$/, "");
  if (!cleaned || cleaned.length < 2) return existing;
  const filtered = existing.filter(
    (v) => v.toLowerCase() !== cleaned.toLowerCase()
  );
  return [...filtered, cleaned].slice(-maxLen);
}

export function MemoryProvider({ children }: { children: React.ReactNode }) {
  const [memory, setMemory] = useState<UserMemory>(DEFAULT_MEMORY);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((raw) => {
      if (raw) {
        try {
          const parsed = JSON.parse(raw) as UserMemory;
          setMemory({ ...DEFAULT_MEMORY, ...parsed });
        } catch { /* ignore */ }
      }
    });
  }, []);

  const persist = useCallback((m: UserMemory) => {
    setMemory(m);
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(m));
  }, []);

  const updateMemory = useCallback(
    (updates: Partial<UserMemory>) => {
      setMemory((prev) => {
        const next = { ...prev, ...updates, lastUpdated: Date.now() };
        AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        return next;
      });
    },
    []
  );

  const extractAndSave = useCallback((userMessage: string) => {
    setMemory((prev) => {
      let updated = { ...prev };
      let changed = false;

      for (const { pattern, field, isArray } of EXTRACTORS) {
        const match = userMessage.match(pattern);
        if (!match) continue;
        const value = match[1]?.trim();
        if (!value || value.length < 2) continue;

        if (isArray) {
          const existing = (prev[field] as string[]) ?? [];
          const next = addToArray(existing, value);
          if (next.length !== existing.length || next[next.length - 1] !== existing[existing.length - 1]) {
            (updated as unknown as Record<string, unknown>)[field] = next;
            changed = true;
          }
        } else {
          if ((prev as unknown as Record<string, unknown>)[field] !== value) {
            (updated as unknown as Record<string, unknown>)[field] = value;
            changed = true;
          }
        }
      }

      if (changed) {
        updated.lastUpdated = Date.now();
        AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
        return updated;
      }
      return prev;
    });
  }, []);

  const getMemoryString = useCallback((): string => {
    const parts: string[] = [];
    if (memory.name) parts.push(`Nama pengguna: ${memory.name}`);
    if (memory.age) parts.push(`Usia: ${memory.age} tahun`);
    if (memory.occupation) parts.push(`Pekerjaan: ${memory.occupation}`);
    if (memory.location) parts.push(`Lokasi/domisili: ${memory.location}`);
    if (memory.favoriteColor) parts.push(`Warna favorit: ${memory.favoriteColor}`);
    if (memory.favoriteThings.length > 0)
      parts.push(`Hal/benda favorit: ${memory.favoriteThings.join(", ")}`);
    if (memory.habits.length > 0)
      parts.push(`Hobi & kesukaan: ${memory.habits.join(", ")}`);
    if (memory.projects.length > 0)
      parts.push(`Proyek aktif: ${memory.projects.join(", ")}`);
    if (memory.miscFacts.length > 0)
      parts.push(`Fakta lain: ${memory.miscFacts.join("; ")}`);
    return parts.join("\n");
  }, [memory]);

  const clearMemory = useCallback(() => {
    persist({ ...DEFAULT_MEMORY, lastUpdated: Date.now() });
  }, [persist]);

  return (
    <MemoryContext.Provider
      value={{ memory, getMemoryString, extractAndSave, updateMemory, clearMemory }}
    >
      {children}
    </MemoryContext.Provider>
  );
}

export function useMemory() {
  return useContext(MemoryContext);
}
