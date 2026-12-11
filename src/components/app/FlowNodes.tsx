import { Cpu, FileCheck2, FileInput } from "lucide-react";
import type { Mood } from "./Zipy";
import type { OutFile } from "@/lib/pdf-ops";
import { ShareButtons } from "./ShareButtons";
import type { Delim, Out } from "@/lib/convert";

export function FlowNodes({ share, mood, input, output, outputs, current, onOut, cloud, csv, delim, onDelim }: { share: OutFile | null; mood: Mood; input: string; output: string; outputs: Out[]; current: Out | null; onOut: (o: Out) => void; cloud: boolean | null; csv: boolean; delim: Delim; onDelim: (d: Delim) => void }) {
  const active = mood === "working" || mood === "done";
  const nodes = [
    { icon: FileInput, label: "Arquivo Entrada", sub: input, on: active },
    { icon: Cpu, label: "Zipy Engine", sub: mood === "working" ? "convertendo…" : mood === "done" ? "ok" : "aguardando", on: active },
    { icon: FileCheck2, label: "Arquivo Pronto", sub: output, on: mood === "done" },
  ];
  return (
    <div className="grid grid-cols-[1fr_auto_1fr_auto_1fr] items-center gap-1 sm:gap-2">
      {nodes.map((n, i) => (
        <div key={n.label} className="contents">
          <div className={`flex min-w-0 flex-col items-center gap-1 rounded-2xl border bg-card px-2 py-3 text-center backdrop-blur-md transition-all duration-500 ${n.on ? (i === 2 ? "border-success shadow-soft" : "border-primary shadow-soft") : "border-border"}`}>
            <n.icon className={`size-5 ${n.on ? (i === 2 ? "text-success" : "text-primary") : "text-muted-foreground"}`} />
            <span className="text-xs font-semibold">{n.label}</span>
            <span className="w-full truncate text-[11px] text-muted-foreground">{n.sub}</span>
            {i === 1 && cloud !== null && (
              <span className={`mt-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-medium leading-tight ${cloud ? "bg-accent text-accent-foreground" : "bg-success/15 text-foreground"}`}>
                {cloud ? "🛡️ Nuvem Criptografada (Auto-delete)" : "🔒 100% Local no seu aparelho"}
              </span>
            )}
            {i === 1 && csv && (
              <select aria-label="Delimitador do CSV" value={delim} disabled={mood === "working"} onChange={(e) => onDelim(e.target.value as Delim)}
                className="mt-1 max-w-full rounded-full border border-border bg-background px-2 py-0.5 text-[11px] font-semibold text-foreground">
                <option value=";">; Excel BR</option>
                <option value=",">, Internacional</option>
              </select>
            )}
            {i === 2 && share && <ShareButtons file={share} className="mt-1 animate-fade-up" />}
            {i === 2 && outputs.length > 1 && current && (
              <select aria-label="Formato de saída" value={current} disabled={mood === "working"} onChange={(e) => onOut(e.target.value as Out)}
                className="mt-1 rounded-full border border-border bg-background px-2 py-0.5 text-[11px] font-semibold text-foreground">
                {outputs.map((o) => <option key={o} value={o}>.{o}</option>)}
              </select>
            )}
          </div>
          {i < 2 && (
            <svg viewBox="0 0 40 8" className="w-6 sm:w-12" aria-hidden>
              <line x1="0" y1="4" x2="40" y2="4" strokeWidth="2" strokeDasharray="4 4" className={`${active ? "animate-flow stroke-primary" : "stroke-border"}`} />
            </svg>
          )}
        </div>
      ))}
    </div>
  );
}
