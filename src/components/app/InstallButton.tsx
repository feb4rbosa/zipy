import { useEffect, useState } from "react";
import { MonitorDown, Share, SquarePlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

interface BIP extends Event { prompt: () => Promise<void> }

export function InstallButton() {
  const [evt, setEvt] = useState<BIP | null>(null);
  const [ios, setIos] = useState(false);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const standalone = window.matchMedia("(display-mode: standalone)").matches || ("standalone" in navigator && (navigator as { standalone?: boolean }).standalone === true);
    if (standalone) return;
    setIos(/iphone|ipad|ipod/i.test(navigator.userAgent));
    const h = (e: Event) => { e.preventDefault(); setEvt(e as BIP); };
    window.addEventListener("beforeinstallprompt", h);
    return () => window.removeEventListener("beforeinstallprompt", h);
  }, []);
  if (!evt && !ios) return null;
  return (
    <>
      <Button size="sm" variant="ghost" className="h-9 gap-1.5 rounded-full px-3" onClick={() => { if (evt) { void evt.prompt(); setEvt(null); } else setOpen(true); }}>
        <MonitorDown className="size-4" /><span className="hidden sm:inline">Instalar App</span>
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Instalar o Zipy no iPhone</DialogTitle>
            <DialogDescription className="flex flex-wrap items-center gap-1">
              Toque em <Share className="inline size-4 text-primary" /> <strong>Compartilhar</strong> no Safari e depois em <SquarePlus className="inline size-4 text-primary" /> <strong>Adicionar à Tela de Início</strong>.
            </DialogDescription>
          </DialogHeader>
        </DialogContent>
      </Dialog>
    </>
  );
}
