import { useEffect } from "react";

const LIGHT_THEME_COLOR = "#e8ecf3";
const DARK_THEME_COLOR = "#12161f";

// Follows the Android system setting: the `dark` class on <html> drives the
// design tokens in index.css, and the status bar colour follows it too.
export default function ThemeProvider({ children }) {
  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");

    const apply = () => {
      const dark = media.matches;
      const root = document.documentElement;
      root.classList.toggle("dark", dark);
      root.classList.toggle("light", !dark);
      root.style.colorScheme = dark ? "dark" : "light";
      const meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.setAttribute("content", dark ? DARK_THEME_COLOR : LIGHT_THEME_COLOR);
    };

    apply();
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, []);

  return children;
}