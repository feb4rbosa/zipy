import { MessageCircle } from "lucide-react";
import { openCookieBanner } from "./CookieBanner";
import { LegalLink } from "./LegalDialogs";

export function Footer() {
  return (
    <footer className="fixed inset-x-0 bottom-0 z-30 border-t border-border/60 bg-background/85 pb-[env(safe-area-inset-bottom)] backdrop-blur-md">
      <div className="mx-auto flex min-h-12 max-w-5xl flex-wrap items-center justify-center gap-x-3 gap-y-1 px-2 py-1 sm:gap-6">
        <LegalLink doc="Privacidade" /><span aria-hidden className="size-1 rounded-full bg-border" /><LegalLink doc="Termos" /><span aria-hidden className="size-1 rounded-full bg-border" />
        <button type="button" onClick={openCookieBanner} className="rounded px-1 text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">Cookies</button><span aria-hidden className="size-1 rounded-full bg-border" />
        <a href="https://wa.me/+5511959007251?text=Ol%C3%A1!%20Estava%20usando%20o%20Zipy%20e%20gostaria%20de%20relatar%20um%20erro%20ou%20enviar%20uma%20dica%3A%20" target="_blank" rel="noopener noreferrer" aria-label="Relatar erro ou enviar dica pelo WhatsApp" className="inline-flex items-center gap-1 rounded px-1 text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"><MessageCircle aria-hidden className="size-3.5" />Relatar erro / Dica</a>
      </div>
      <p className="mx-auto max-w-5xl px-2 pb-1 text-center text-[11px] leading-tight text-muted-foreground opacity-60">© 2026 Felipe Barbosa Franceliano (@feb4rbosa). Todos os direitos reservados.</p>
    </footer>
  );
}
