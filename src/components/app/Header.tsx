import { Instagram } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { ThemePicker } from "./ThemePicker";
import { CoffeeButton } from "./CoffeeButton";
import { InstallButton } from "./InstallButton";

export function Header() {
  return (
    <header className="sticky top-0 z-30 border-b border-border/60 bg-background/70 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-2 px-4">
        <Link to="/" className="flex min-w-0 items-center gap-2">
          <img src="/favicon.svg" alt="Logotipo do Zipy" className="size-9" />
          <span className="min-w-0 leading-tight">
            <span className="block font-display text-lg font-extrabold">Zipy</span>
            <span className="hidden truncate text-[11px] sm:block text-muted-foreground">Conversor Inteligente em Fluxo</span>
          </span>
        </Link>
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <InstallButton />
          <CoffeeButton pill />
          <a href="https://www.instagram.com/feb4rbosa/" target="_blank" rel="noopener noreferrer" aria-label="Instagram @feb4rbosa"
            className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border border-border bg-card px-2 text-xs font-semibold text-foreground backdrop-blur-md transition-all duration-200 hover:border-[#E1306C] hover:text-[#E1306C] sm:px-2.5">
            <Instagram className="size-4" aria-hidden /><span className="hidden sm:inline">@feb4rbosa</span>
          </a>
          <ThemePicker />
        </div>
      </div>
    </header>
  );
}
