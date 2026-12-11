import { useEffect, useState } from "react";
export type Theme = "light" | "dark" | "orange";
const KEY = "zipy_theme";
export function useTheme() {
  const [theme, setTheme] = useState<Theme>("light");
  useEffect(() => { const t = localStorage.getItem(KEY); if (t === "dark" || t === "orange") setTheme(t); }, []);
  useEffect(() => {
    const el = document.documentElement;
    el.classList.toggle("dark", theme === "dark"); el.classList.toggle("orange", theme === "orange");
    localStorage.setItem(KEY, theme);
  }, [theme]);
  return [theme, setTheme] as const;
}
