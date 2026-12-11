import { useState } from "react";
import { Moon, Sun } from "lucide-react";

type Theme = "dark" | "light";

export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>(() =>
    localStorage.getItem("scamguard-theme") === "light" ? "light" : "dark"
  );
  const nextTheme = theme === "light" ? "dark" : "light";

  function toggleTheme() {
    document.documentElement.classList.toggle("theme-light", nextTheme === "light");
    localStorage.setItem("scamguard-theme", nextTheme);
    setTheme(nextTheme);
  }

  return (
    <button
      type="button"
      className="theme-toggle"
      aria-label={`Switch to ${nextTheme} mode`}
      aria-pressed={theme === "light"}
      onClick={toggleTheme}
    >
      {theme === "light" ? <Moon size={16} /> : <Sun size={16} />}
      <span>{nextTheme === "light" ? "Light mode" : "Dark mode"}</span>
    </button>
  );
}
