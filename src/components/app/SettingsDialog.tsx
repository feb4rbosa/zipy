import { useEffect, useState } from "react";
import { KeyRound, Settings } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getApiKey, setApiKey, useApiKey } from "@/lib/api-key";

export function SettingsDialog({ open, onOpenChange }: { open?: boolean; onOpenChange?: (o: boolean) => void }) {
  const key = useApiKey();
  const [val, setVal] = useState("");
  const [inner, setInner] = useState(false);
  const isOpen = open ?? inner;
  const setOpen = onOpenChange ?? setInner;
  useEffect(() => { if (isOpen) setVal(getApiKey()); }, [isOpen]);
  return (
    <Dialog open={isOpen} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon" className="relative rounded-full" aria-label="Configurações">
          <Settings className="size-5" />
          <span className={`absolute right-1.5 top-1.5 size-2 rounded-full ${key ? "bg-success" : "bg-primary"}`} />
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><KeyRound className="size-5 text-primary" /> Chave da ConvertAPI</DialogTitle>
          <DialogDescription>
            Ativa a conversão Word ⇄ PDF com fidelidade máxima (sem chave, o Zipy faz uma conversão básica só do texto). Crie uma conta gratuita em{" "}
            <a href="https://www.convertapi.com/a/auth" target="_blank" rel="noreferrer" className="font-medium text-primary underline">convertapi.com</a>
            , copie seu "API Token" e cole abaixo. A chave fica salva apenas neste navegador.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-2">
          <Label htmlFor="apikey">API Token</Label>
          <Input id="apikey" type="password" value={val} onChange={(e) => setVal(e.target.value)} placeholder="Cole sua chave aqui" />
        </div>
        <div className="flex justify-end gap-2">
          {key && <Button variant="ghost" onClick={() => { setApiKey(""); setVal(""); }}>Remover</Button>}
          <Button onClick={() => { setApiKey(val.trim()); setOpen(false); }}>Salvar chave</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
