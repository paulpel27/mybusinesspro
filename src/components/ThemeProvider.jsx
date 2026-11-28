import { createContext, useContext, useEffect, useMemo, useState } from "react";

const LIGHT_THEME_COLOR = "#e8ecf3";
const DARK_THEME_COLOR = "#12161f";
const STORAGE_KEY = "mybusiness.theme";

const ThemeContext = createContext({ theme: "light", setTheme: () => {}, toggleTheme: () => {} });

export function useTheme() {
  return useContext(ThemeContext);
}

// The background switch: the light (white) or the dark (black) workspace, kept on
// this device. Until a choice is made the app follows the Android system setting.
export default function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState("light");

  useEffect(() => {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored === "light" || stored === "dark") {
      setThemeState(stored);
      return;
    }
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => setThemeState(media.matches ? "dark" : "light");
    apply();
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, []);

  useEffect(() => {
    const dark = theme === "dark";
    const root = document.documentElement;
    root.classList.toggle("dark", dark);
    root.classList.toggle("light", !dark);
    root.style.colorScheme = dark ? "dark" : "light";
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", dark ? DARK_THEME_COLOR : LIGHT_THEME_COLOR);
  }, [theme]);

  const value = useMemo(() => {
    const setTheme = (next) => {
      setThemeState(next);
      window.localStorage.setItem(STORAGE_KEY, next);
    };
    return {
      theme,
      setTheme,
      toggleTheme: () =>
        setThemeState((current) => {
          const next = current === "dark" ? "light" : "dark";
          window.localStorage.setItem(STORAGE_KEY, next);
          return next;
        }),
    };
  }, [theme]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}