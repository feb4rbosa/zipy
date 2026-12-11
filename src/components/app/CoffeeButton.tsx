import { useState } from "react";
import { Copy, Instagram } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

const PIX = "6bbc80eb-55aa-4a82-b94b-52c450835431";

export function CoffeeButton({ className = "", short = false, pill = false }: { className?: string; short?: boolean; pill?: boolean }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(PIX); } catch {
      const t = document.createElement("textarea"); t.value = PIX; document.body.appendChild(t); t.select(); document.execCommand("copy"); t.remove();
    }
    setCopied(true); setTimeout(() => setCopied(false), 2500);
  };
  return (
    <Dialog>
      <DialogTrigger asChild>
        {pill ? (
          <button type="button" aria-label="Apoiar o Zipy com um café via Pix" className={`inline-flex h-8 shrink-0 items-center gap-1 rounded-full border border-primary/40 bg-primary/10 px-2.5 text-xs font-semibold text-primary transition-all duration-200 hover:bg-primary hover:text-primary-foreground hover:shadow-glow ${className}`}>
            ☕ <span className="sm:hidden">Café</span><span className="hidden sm:inline">Pague um café</span>
          </button>
        ) : <Button size="sm" variant="ghost" className={`rounded-full text-muted-foreground hover:text-primary ${className}`}>{short ? <><span className="sm:hidden">Café ☕</span><span className="hidden sm:inline">Pague um café para o Zipy ☕</span></> : "Pague um café para o Zipy ☕"}</Button>}
      </DialogTrigger>
      <DialogContent className="max-w-sm rounded-3xl text-center">
        <DialogHeader className="items-center">
          <DialogTitle className="text-xl">O Zipy te salvou hoje? ☕</DialogTitle>
          <DialogDescription>Qualquer valor via Pix ajuda a manter o Zipy rápido e gratuito.</DialogDescription>
        </DialogHeader>
        <div className="rounded-2xl border border-primary/30 bg-accent p-3">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Chave Pix aleatória</p>
          <p className="mt-1 break-all font-mono text-sm font-semibold text-accent-foreground">{PIX}</p>
        </div>
        <Button size="lg" className="h-12 w-full gap-2 rounded-xl text-base shadow-glow" onClick={() => void copy()}>
          {copied ? "Chave copiada! 💚" : <><Copy className="size-5" /> Copiar Chave Pix</>}
        </Button>
        <Button asChild variant="outline" size="lg" className="h-11 w-full gap-2 rounded-xl">
          <a href="https://www.instagram.com/feb4rbosa/" target="_blank" rel="noopener noreferrer"><Instagram className="size-5" /> Seguir @feb4rbosa no Instagram</a>
        </Button>
      </DialogContent>
    </Dialog>
  );
}
