import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import type { PropsWithChildren } from "react";
import { Platform, StatusBar, useColorScheme } from "react-native";

import { colors, darkColors } from "./tokens";
import type { AppColors } from "./tokens";

type ThemeMode = "light" | "dark";
const storageKey = "buildly.theme.v1";
const Theme = createContext<{
  mode: ThemeMode;
  colors: AppColors;
  toggle: () => void;
} | null>(null);

export function ThemeProvider({ children }: PropsWithChildren) {
  const systemMode = useColorScheme() === "dark" ? "dark" : "light";
  const [stored, setStored] = useState<ThemeMode>();
  const [ready, setReady] = useState(false);
  const selected = useRef(false);
  const writes = useRef(Promise.resolve());
  const mode = stored ?? (ready ? systemMode : "light");

  useEffect(() => {
    let active = true;
    void AsyncStorage.getItem(storageKey).then(value => {
      if (active && !selected.current && (value === "dark" || value === "light")) setStored(value);
    }).catch(() => undefined).finally(() => { if (active) setReady(true); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (Platform.OS !== "web" || typeof document === "undefined") return;
    const root = document.documentElement;
    root.style.colorScheme = mode;
    return () => { root.style.removeProperty("color-scheme"); };
  }, [mode]);

  function toggle() {
    const next = mode === "dark" ? "light" : "dark";
    selected.current = true;
    setStored(next);
    writes.current = writes.current.then(() => AsyncStorage.setItem(storageKey, next)).catch(() => undefined);
  }

  return (
    <Theme.Provider value={{ mode, colors: mode === "dark" ? darkColors : colors, toggle }}>
      {Platform.OS !== "web" && <StatusBar barStyle={mode === "dark" ? "light-content" : "dark-content"} />}
      {children}
    </Theme.Provider>
  );
}

export function useTheme() {
  const theme = useContext(Theme);
  if (!theme) throw new Error("Missing theme provider");
  return theme;
}

export function themedStyles<T>(make: (palette: AppColors) => T) {
  const variants = { light: make(colors), dark: make(darkColors) };
  return function useThemedStyles() {
    return variants[useTheme().mode];
  };
}
