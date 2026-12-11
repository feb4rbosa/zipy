import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";

const KEY = "zipy_cookie_ok";
const EVT = "zipy:cookies";
export const openCookieBanner = () => window.dispatchEvent(new Event(EVT));
export function CookieBanner() {
  const [show, setShow] = useState(false);
  useEffect(() => { setShow(localStorage.getItem(KEY) !== "1");
    const open = () => setShow(true);
    window.addEventListener(EVT, open); return () => window.removeEventListener(EVT, open);
  }, []);
  if (!show) return null;
  return (
    <div role="status" className="fixed bottom-16 left-3 right-3 z-40 animate-fade-up rounded-2xl border border-border bg-popover p-3 text-sm text-popover-foreground shadow-lift sm:right-auto sm:max-w-sm">
      <p>🍪 O Zipy usa apenas armazenamento local para salvar seu tema e preferências. Sem rastreadores invasivos.</p>
      <Button size="sm" className="mt-2 rounded-full" onClick={() => { localStorage.setItem(KEY, "1"); setShow(false); }}>Ok, entendi</Button>
    </div>
  );
}
