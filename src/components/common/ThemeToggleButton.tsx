import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/hooks/useTheme";
import { cn } from "@/lib/utils";

interface ThemeToggleButtonProps {
  className?: string;
  iconClassName?: string;
  showLabelOnDesktop?: boolean;
}

/** Accessible light/dark theme toggle shared across public navbar and admin views. */
export function ThemeToggleButton({
  className,
  iconClassName,
  showLabelOnDesktop = false,
}: ThemeToggleButtonProps) {
  const { theme, toggleTheme, mounted } = useTheme();
  const isDark = theme === "dark";
  const accessibleLabel = mounted
    ? isDark
      ? "Switch to light theme"
      : "Switch to dark theme"
    : "Toggle color theme";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      title={accessibleLabel}
      aria-label={accessibleLabel}
      className={cn(
        "inline-flex items-center justify-center gap-1.5 transition-[background-color,border-color,color,transform] active:scale-95 cursor-pointer",
        className,
      )}
    >
      {/* Switch visible icon via root .dark class so SSR & pre-hydration paints zero flash */}
      <Sun
        className={cn("hidden dark:inline size-4 text-primary shrink-0", iconClassName)}
        aria-hidden="true"
      />
      <Moon
        className={cn("inline dark:hidden size-4 shrink-0", iconClassName)}
        aria-hidden="true"
      />
      {showLabelOnDesktop ? (
        <span className="hidden md:inline text-xs font-medium">
          <span className="hidden dark:inline">Light</span>
          <span className="inline dark:hidden">Dark</span>
        </span>
      ) : null}
    </button>
  );
}
