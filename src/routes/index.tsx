import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { Download, History, Trash2, UploadCloud } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Zipy, type Mood } from "@/components/app/Zipy";
import { FlowNodes } from "@/components/app/FlowNodes";
import { FLOWS, OUTPUTS, isCloud, planJobs, runPlan, usesCsv, type Delim, type FlowId, type Out, type Plan } from "@/lib/convert";
import type { OutFile } from "@/lib/pdf-ops";
import { CoffeeButton } from "@/components/app/CoffeeButton";
import { Footer } from "@/components/app/Footer";
import { CookieBanner } from "@/components/app/CookieBanner";
import { ShareButtons } from "@/components/app/ShareButtons";
import { Toaster } from "sonner";
import { save } from "@/lib/share";
import { COOLDOWN_MS, checkFile, sanitizeName } from "@/lib/guard";
import { setupServiceWorker, takeSharedFiles } from "@/lib/pwa";
import { SignatureTool } from "@/components/app/SignatureTool";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Zipy — Conversor Inteligente em Fluxo" },
      { name: "description", content: "Converta PDF, Word, Excel, CSV e imagens ou assine PDFs localmente, com download automático." },
      { property: "og:title", content: "Zipy — Conversor Inteligente em Fluxo" },
      { property: "og:description", content: "Escolha um fluxo ou deixe no Auto: o Zipy converte sem cliques extras." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const MSG: Record<Mood, string> = { idle: "Solte ou cole um arquivo com Ctrl+V!", over: "Uau! Pode soltar, estou pronto!", working: "Convertendo no fluxo…", done: "Prontinho! ^ ^" };
const AUTO = "zipy_auto_download";
const DONE_PHRASES = ["Ta na mão! ✨", "Feito num piscar! ⚡", "Missão cumprida! 🚀", "Transformação concluída! 🪄", "Rápido como um raio! ⚡"];

function Index() {
  const [flow, setFlow] = useState<FlowId>("auto");
  const [mood, setMood] = useState<Mood>("idle");
  const [progress, setProgress] = useState(0);
  const [names, setNames] = useState({ in: "—", out: "—" });
  const [plan, setPlan] = useState<Plan | null>(null);
  const [error, setError] = useState("");
  const [phrase, setPhrase] = useState(DONE_PHRASES[0]!);
  const [auto, setAuto] = useState(true);
  const [delim, setDelim] = useState<Delim>(";");
  const delimRef = useRef<Delim>(";"); delimRef.current = delim;
  const [batch, setBatch] = useState<OutFile[]>([]);
  const [history, setHistory] = useState<(OutFile & { at: string })[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const lastFiles = useRef<File[]>([]);
  const busy = useRef(false);
  const lastRun = useRef(0);
  const flowRef = useRef(flow); flowRef.current = flow;
  const cfg = FLOWS.find((f) => f.id === flow) ?? FLOWS[0]!;

  useEffect(() => { setAuto(localStorage.getItem(AUTO) !== "off"); void setupServiceWorker(); }, []);
  const toggleAuto = (v: boolean) => { setAuto(v); localStorage.setItem(AUTO, v ? "on" : "off"); };

  const handle = useCallback(async (files: File[], outOverride?: Out) => {
    if (!files.length || busy.current) return;
    setError("");
    const bad = files.map(checkFile).find(Boolean);
    if (bad) { setError(bad); setMood("idle"); return; }
    const wait = lastRun.current + COOLDOWN_MS - Date.now();
    if (wait > 0) { setError(`Calma! Aguarde ${Math.ceil(wait / 1000)}s antes da próxima conversão.`); return; }
    lastRun.current = Date.now();
    let jobs;
    try { jobs = planJobs(flowRef.current, files.map((f) => f.name), outOverride); }
    catch (e) { setError(e instanceof Error ? e.message : "Arquivo inválido."); setMood("idle"); return; }
    lastFiles.current = files; busy.current = true;
    const first = jobs[0]!.plan;
    setPlan(first); setMood("working"); setProgress(5); setBatch([]);
    const inLabel = files.length > 1 ? `${files.length} arquivos` : sanitizeName(files[0]?.name ?? "");
    setNames({ in: inLabel, out: jobs.length > 1 ? `${jobs.length} arquivos` : `.${first.out}` });
    try {
      const outs: OutFile[] = [];
      for (const [n, job] of jobs.entries()) {
        const picked = job.idx.map((i) => files[i]).filter((f): f is File => !!f);
        outs.push(await runPlan(picked, job.plan, (p) => setProgress(((n + p / 100) / jobs.length) * 100), delimRef.current));
      }
      setProgress(100);
      const at = new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
      setHistory((h) => [...outs.map((o) => ({ ...o, at })).reverse(), ...h].slice(0, 20));
      setBatch(outs);
      setNames({ in: inLabel, out: outs.length > 1 ? `${outs.length} arquivos` : sanitizeName(outs[0]?.name ?? "") });
      if (localStorage.getItem(AUTO) !== "off") {
        if (outs.length > 1) { const { zipFiles } = await import("@/lib/pdf-ops"); save(await zipFiles(outs, "zipy-lote.zip")); }
        else if (outs[0]) save(outs[0]);
      }
      setPhrase((prev) => { const opts = DONE_PHRASES.filter((x) => x !== prev); return opts[Math.floor(Math.random() * opts.length)] ?? prev; });
      setMood("done");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Algo deu errado."); setMood("idle");
    } finally { busy.current = false; }
  }, []);

  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => { const f = Array.from(e.clipboardData?.files ?? []); if (f.length) { e.preventDefault(); void handle(f); } };
    let depth = 0;
    const enter = (e: DragEvent) => { e.preventDefault(); depth++; if (!busy.current) setMood("over"); };
    const leave = () => { depth = Math.max(0, depth - 1); if (!depth && !busy.current) setMood((m) => (m === "over" ? "idle" : m)); };
    const overEvt = (e: DragEvent) => e.preventDefault();
    const drop = (e: DragEvent) => { e.preventDefault(); depth = 0; void handle(Array.from(e.dataTransfer?.files ?? [])); };
    window.addEventListener("paste", onPaste); window.addEventListener("dragenter", enter);
    window.addEventListener("dragleave", leave); window.addEventListener("dragover", overEvt); window.addEventListener("drop", drop);
    return () => {
      window.removeEventListener("paste", onPaste); window.removeEventListener("dragenter", enter);
      window.removeEventListener("dragleave", leave); window.removeEventListener("dragover", overEvt); window.removeEventListener("drop", drop);
    };
  }, [handle]);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("compartilhado") !== "1") return;
    window.history.replaceState(null, "", "/");
    void takeSharedFiles().then((f) => { if (f.length) void handle(f); });
  }, [handle]);

  const outputs = plan && !plan.merge ? OUTPUTS[plan.kind] : [];
  const last = history[0];
  return (
    <main className="mx-auto flex max-w-3xl flex-col items-center gap-3 px-4 py-3 pb-28 sm:pb-20">
      <div className="flex flex-col items-center">
        <div key={mood} className="animate-fade-up rounded-2xl border border-border bg-card px-3 py-1 text-sm font-medium shadow-soft backdrop-blur-md">{mood === "done" ? phrase : MSG[mood]}</div>
        <div className="origin-top scale-75"><Zipy mood={mood} /></div>
      </div>

      <div className="-mt-6 w-full text-center">
        <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Qual fluxo você quer executar?</p>
        <div role="radiogroup" aria-label="Fluxo" className="flex flex-wrap justify-center gap-2 pb-1">
          {FLOWS.map((f) => (
            <button key={f.id} type="button" role="radio" aria-checked={flow === f.id} onClick={() => setFlow(f.id)}
              className={`rounded-full border px-3 py-1.5 text-xs font-semibold sm:py-1 transition-all duration-200 ${flow === f.id ? "border-primary bg-primary text-primary-foreground shadow-glow" : "border-border bg-card text-foreground backdrop-blur-md hover:border-primary/60"}`}>
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <button type="button" onClick={() => inputRef.current?.click()}
        className={`flex w-full flex-col items-center gap-1 rounded-3xl border-2 border-dashed bg-card px-4 py-8 sm:py-6 backdrop-blur-md transition-all duration-300 ${mood === "over" ? "scale-[1.02] border-primary shadow-lift" : "border-border hover:border-primary/60"}`}>
        <UploadCloud className="size-7 text-primary" />
        <span className="font-semibold">{cfg.multiple && flow !== "auto" ? "Arraste, solte ou cole seus arquivos" : "Arraste, solte ou cole (Ctrl+V)"}</span>
        <span className="text-xs text-muted-foreground">{flow === "auto" ? "O Zipy detecta o formato sozinho" : `Fluxo: ${cfg.label}`}</span>
      </button>
      <input ref={inputRef} type="file" hidden accept={cfg.accept} multiple={cfg.multiple} onChange={(e) => { void handle(Array.from(e.target.files ?? [])); e.target.value = ""; }} />

      <SignatureTool onDone={(out, sourceName) => {
        const at = new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
        setHistory((h) => [{ ...out, at }, ...h].slice(0, 20));
        setBatch([out]);
        setPlan(null);
        setNames({ in: sanitizeName(sourceName), out: sanitizeName(out.name) });
        setProgress(100);
        setError("");
        setPhrase((prev) => { const opts = DONE_PHRASES.filter((x) => x !== prev); return opts[Math.floor(Math.random() * opts.length)] ?? prev; });
        setMood("done");
        save(out);
      }} />

      <div className="w-full">
        <FlowNodes share={mood === "done" && batch.length === 1 ? batch[0] ?? null : null} mood={mood} input={names.in} output={names.out} outputs={outputs} current={plan?.out ?? null} cloud={plan ? isCloud(plan) : null} csv={plan ? usesCsv(plan) : flow === "xlsx-csv" || flow === "csv-xlsx"} delim={delim}
          onDelim={(d) => { setDelim(d); delimRef.current = d; if (mood === "done") void handle(lastFiles.current, plan?.out); }}
          onOut={(o) => { setFlow("auto"); flowRef.current = "auto"; void handle(lastFiles.current, o); }} />
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
          <div className="h-full rounded-full bg-linear-to-r from-primary to-primary-glow transition-all duration-300" style={{ width: `${mood === "idle" || mood === "over" ? 0 : progress}%` }} />
        </div>
      </div>

      <div className="flex w-full flex-wrap items-center justify-center gap-3">
        <div className="flex items-center gap-2">
          <Switch id="auto" checked={auto} onCheckedChange={toggleAuto} />
          <Label htmlFor="auto" className="text-sm text-muted-foreground">Download automático</Label>
        </div>
        {mood === "done" && <CoffeeButton className="animate-fade-up" />}
        {mood === "done" && batch.length > 1 && <Button size="sm" className="gap-2 rounded-full" onClick={async () => { const { zipFiles } = await import("@/lib/pdf-ops"); save(await zipFiles(batch, "zipy-lote.zip")); }}><Download className="size-4" /> Baixar tudo (.zip)</Button>}
        {mood === "done" && batch.length === 1 && last && !auto && <Button size="sm" className="gap-2 rounded-full" onClick={() => save(last)}><Download className="size-4" /> Baixar {last.name}</Button>}
      </div>
      {error && <p role="alert" className="w-full rounded-xl border border-destructive/30 bg-destructive/5 p-2 text-center text-sm text-destructive">{error}</p>}

      {history.length > 0 && (
        <section className="w-full">
          <div className="mb-1.5 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground"><History className="size-3.5" /> Histórico recente</h2>
            <Button size="sm" variant="ghost" className="h-7 gap-1 text-xs text-muted-foreground hover:text-destructive" onClick={() => { setHistory([]); setBatch([]); }}><Trash2 className="size-3.5" /> Limpar histórico</Button>
          </div>
          <ul className="max-h-24 space-y-1 overflow-auto">
            {history.map((h, i) => (
              <li key={`${h.name}-${i}`} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-xl border border-border bg-card px-3 py-1 text-sm backdrop-blur-md">
                <span className="truncate"><span className="mr-2 text-muted-foreground">{h.at}</span>{sanitizeName(h.name)}</span>
                <div className="flex items-center gap-1"><ShareButtons file={h} /><Button size="sm" variant="ghost" className="h-7 gap-1 text-primary" onClick={() => save(h)}><Download className="size-4" /> Baixar</Button></div>
              </li>
            ))}
          </ul>
        </section>
      )}
      <Footer />
      <CookieBanner />
      <Toaster position="top-center" toastOptions={{ className: "!rounded-2xl !border-border !bg-card !text-foreground !text-sm backdrop-blur-md" }} />
    </main>
  );
}
