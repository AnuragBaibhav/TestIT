"use client";

import { Sun, Moon } from "lucide-react";
import { useTheme } from "@/context/ThemeContext";

export default function ThemeToggle({ className = "" }) {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === "dark";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={`Switch to ${isDark ? "light" : "dark"} theme`}
      title={`Switch to ${isDark ? "Light" : "Dark"} Mode`}
      className={`w-9 h-9 border-2 rounded inline-flex items-center justify-center transition-all duration-150 hover:-translate-y-0.5 ${
        isDark
          ? "bg-[#12151A] text-white border-[#262C36] hover:border-[#3B82F6] shadow-[2px_2px_0_0_#2F80ED]"
          : "bg-white text-[#111111] border-[#111111] hover:border-[#2F80ED] shadow-[2px_2px_0_0_#111111]"
      } ${className}`}
    >
      {isDark ? (
        <Sun className="w-4 h-4 text-[#3B82F6]" />
      ) : (
        <Moon className="w-4 h-4 text-[#2F80ED]" />
      )}
    </button>
  );
}
