import { toast } from "sonner";
import { sanitizeName } from "@/lib/guard";
import type { OutFile } from "@/lib/pdf-ops";

const downloaded = new WeakSet<Blob>();

export function save(f: OutFile) {
  f = { ...f, name: sanitizeName(f.name) };
  downloaded.add(f.blob);
  const url = URL.createObjectURL(f.blob);
  const a = document.createElement("a");
  a.href = url; a.download = f.name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export const WA = "https://web.whatsapp.com/send?text=Segue%20o%20arquivo%20convertido%20pelo%20Zipy";
export const MAIL = "mailto:?subject=Arquivo%20Convertido%20-%20Zipy&body=Segue%20em%20anexo%20o%20arquivo%20convertido.";

/** Mobile with file sharing: native sheet. Returns true when handled (caller then cancels the link). */
export function canShareFile(f: OutFile) {
  const file = new File([f.blob], sanitizeName(f.name), { type: f.blob.type || "application/octet-stream" });
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  return nav.canShare?.({ files: [file] }) ? file : null;
}

export async function nativeShare(file: File) {
  try { await navigator.share({ files: [file], title: "Zipy" }); } catch { /* cancelled */ }
}

/** Desktop fallback, run while the native link opens WhatsApp Web or the mail app. */
export function fallback(f: OutFile, via: "whatsapp" | "email") {
  const wasDownloaded = downloaded.has(f.blob);
  if (!wasDownloaded) save(f);
  toast(via === "whatsapp" ? "Arquivo baixado! Agora é só arrastar para a conversa no WhatsApp Web." : "Arquivo baixado! Anexe-o no seu e-mail.");
}
