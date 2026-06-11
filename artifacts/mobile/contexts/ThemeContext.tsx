import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useContext, useEffect, useState } from "react";
import { useColorScheme } from "react-native";

export type ThemePreference = "dark" | "light" | "system";
export type ColorScheme = "dark" | "light";

interface ThemeContextType {
  theme: ThemePreference;
  colorScheme: ColorScheme;
  setTheme: (theme: ThemePreference) => void;
}

const ThemeContext = createContext<ThemeContextType>({
  theme: "dark",
  colorScheme: "dark",
  setTheme: () => {},
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemePreference>("dark");
  const systemScheme = useColorScheme();

  useEffect(() => {
    AsyncStorage.getItem("nexus_theme").then((val) => {
      if (val === "dark" || val === "light" || val === "system") {
        setThemeState(val as ThemePreference);
      }
    });
  }, []);

  const colorScheme: ColorScheme =
    theme === "system" ? ((systemScheme as ColorScheme) ?? "dark") : theme;

  const setTheme = (t: ThemePreference) => {
    setThemeState(t);
    AsyncStorage.setItem("nexus_theme", t);
  };

  return (
    <ThemeContext.Provider value={{ theme, colorScheme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
