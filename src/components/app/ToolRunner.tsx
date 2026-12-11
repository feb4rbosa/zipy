import { useCallback, useRef, useState } from "react";
import { AlertTriangle, ArrowDown, ArrowUp, CheckCircle2, Download, GripVertical, Loader2, RotateCcw, UploadCloud, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Tool } from "@/lib/tools";
import { useApiKey } from "@/lib/api-key";
import { SettingsDialog } from "./SettingsDialog";
import { convertApi, countPages, imagesToPdf, mergePdfs, pdfToImages, splitPdf, zipFiles, type OutFile } from "@/lib/pdf-ops";

type Stage = "upload" | "processing" | "done";
interface Item { id: string; file: File }
const fmtSize = (b: number) => (b > 1e6 ? `${(b / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1e3))} KB`);

function save(f: OutFile) {
  const url = URL.createObjectURL(f.blob);
  const a = document.createElement("a");
  a.href = url; a.download = f.name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export function ToolRunner({ tool }: { tool: Tool }) {
  const apiKey = useApiKey();
  const [stage, setStage] = useState<Stage>("upload");
  const [items, setItems] = useState<Item[]>([]);
  const [progress, setProgress] = useState(0);
  const [outs, setOuts] = useState<OutFile[]>([]);
  const [error, setError] = useState("");
  const [over, setOver] = useState(false);
  const [fmt, setFmt] = useState<"png" | "jpg">("png");
  const [ranges, setRanges] = useState("");
  const [pages, setPages] = useState(0);
  const [settings, setSettings] = useState(false);
  const dragIdx = useRef<number | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const needsKey = tool.api && !apiKey;

  const add = useCallback(async (list: FileList | null) => {
    if (!list) return;
    setError("");
    const files = Array.from(list);
    const next = files.map((file) => ({ id: `${file.name}-${file.size}-${file.lastModified}-${Math.random()}`, file }));
    setItems((prev) => (tool.multiple ? [...prev, ...next] : next.slice(0, 1)));
    if (tool.id === "dividir-pdf" && files[0]) {
      try { const n = await countPages(files[0]); setPages(n); setRanges(n > 1 ? `1-${Math.ceil(n / 2)}, ${Math.ceil(n / 2) + 1}-${n}` : "1"); }
      catch { setError("Não foi possível ler este PDF."); }
    }
  }, [tool]);

  const move = (from: number, to: number) => setItems((p) => {
    if (to < 0 || to >= p.length) return p;
    const c = [...p]; const [x] = c.splice(from, 1); if (x) c.splice(to, 0, x); return c;
  });

  async function run() {
    setError(""); setStage("processing"); setProgress(3);
    const files = items.map((i) => i.file);
    const first = files[0];
    try {
      let r: OutFile[] = [];
      if (!first) throw new Error("Adicione um arquivo.");
      if (tool.id === "imagens-para-pdf") r = await imagesToPdf(files, setProgress);
      else if (tool.id === "juntar-pdf") r = await mergePdfs(files, setProgress);
      else if (tool.id === "dividir-pdf") r = await splitPdf(first, ranges, setProgress);
      else if (tool.id === "pdf-para-imagens") r = await pdfToImages(first, fmt, setProgress);
      else r = await convertApi(first, tool.from!, tool.to!, apiKey, setProgress);
      setProgress(100); setOuts(r);
      setTimeout(() => setStage("done"), 350);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Algo deu errado."); setStage("upload");
    }
  }

  const reset = () => { setItems([]); setOuts([]); setProgress(0); setStage("upload"); setPages(0); setError(""); };
  const canRun = items.length >= (tool.id === "juntar-pdf" ? 2 : 1) && !needsKey;

  return (
    <div className="mx-auto max-w-3xl">
      {needsKey && (
        <div className="mb-6 flex animate-fade-up flex-col gap-3 rounded-2xl border border-primary/30 bg-primary/5 p-4 sm:flex-row sm:items-center">
          <AlertTriangle className="size-6 shrink-0 text-primary" />
          <p className="min-w-0 flex-1 text-sm">
            Esta conversão usa a <strong>ConvertAPI</strong> para fidelidade máxima. Abra <strong>Configurações</strong> no topo da página e cole sua chave de API para ativá-la.
          </p>
          <Button size="sm" onClick={() => setSettings(true)}>Colar chave</Button>
          <div className="hidden"><SettingsDialog open={settings} onOpenChange={setSettings} /></div>
        </div>
      )}

      {error && <div role="alert" className="mb-4 animate-fade-up rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{error}</div>}

      <div key={stage} className="animate-fade-up rounded-3xl bg-card p-5 shadow-soft sm:p-8">
        {stage === "upload" && (
          <>
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              onDragOver={(e) => { e.preventDefault(); setOver(true); }}
              onDragLeave={() => setOver(false)}
              onDrop={(e) => { e.preventDefault(); setOver(false); void add(e.dataTransfer.files); }}
              className={`flex w-full flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed px-4 py-12 text-center transition-all duration-300 ${over ? "scale-[1.01] border-primary bg-primary/5" : "border-border hover:border-primary/60 hover:bg-primary/[0.03]"}`}
            >
              <span className={`grid size-16 place-items-center rounded-2xl bg-primary/10 text-primary transition-transform duration-300 ${over ? "scale-110" : ""}`}><UploadCloud className="size-8" /></span>
              <span className="text-lg font-semibold">{tool.multiple ? "Arraste seus arquivos aqui" : "Arraste seu arquivo aqui"}</span>
              <span className="text-sm text-muted-foreground">ou clique para selecionar</span>
            </button>
            <input ref={inputRef} type="file" hidden accept={tool.accept} multiple={tool.multiple} onChange={(e) => { void add(e.target.files); e.target.value = ""; }} />

            {items.length > 0 && (
              <ul className="mt-6 space-y-2">
                {items.map((it, i) => (
                  <li
                    key={it.id}
                    draggable={tool.multiple}
                    onDragStart={() => { dragIdx.current = i; }}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => { e.preventDefault(); e.stopPropagation(); if (dragIdx.current !== null) move(dragIdx.current, i); dragIdx.current = null; }}
                    className="grid animate-fade-up grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-xl border border-border bg-background p-3 transition-shadow hover:shadow-soft"
                  >
                    {tool.multiple ? <GripVertical className="size-4 cursor-grab text-muted-foreground" /> : <span className="text-xs font-bold text-primary">PDF</span>}
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{tool.multiple && <span className="mr-2 text-primary">{i + 1}.</span>}{it.file.name}</p>
                      <p className="text-xs text-muted-foreground">{fmtSize(it.file.size)}</p>
                    </div>
                    <div className="flex shrink-0 gap-1">
                      {tool.multiple && <>
                        <Button size="icon" variant="ghost" className="size-8" aria-label="Mover para cima" onClick={() => move(i, i - 1)}><ArrowUp className="size-4" /></Button>
                        <Button size="icon" variant="ghost" className="size-8" aria-label="Mover para baixo" onClick={() => move(i, i + 1)}><ArrowDown className="size-4" /></Button>
                      </>}
                      <Button size="icon" variant="ghost" className="size-8" aria-label="Remover" onClick={() => setItems((p) => p.filter((x) => x.id !== it.id))}><X className="size-4" /></Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}

            {tool.id === "pdf-para-imagens" && items.length > 0 && (
              <div className="mt-6 flex gap-2">
                {(["png", "jpg"] as const).map((f) => (
                  <Button key={f} variant={fmt === f ? "default" : "outline"} className="rounded-full" onClick={() => setFmt(f)}>{f.toUpperCase()}</Button>
                ))}
              </div>
            )}
            {tool.id === "dividir-pdf" && items.length > 0 && (
              <div className="mt-6 space-y-2">
                <Label htmlFor="ranges">Intervalos de páginas {pages > 0 && <span className="text-muted-foreground">(documento com {pages} páginas)</span>}</Label>
                <Input id="ranges" value={ranges} onChange={(e) => setRanges(e.target.value)} placeholder="Ex.: 1-3, 5, 8-10" />
                <p className="text-xs text-muted-foreground">Cada intervalo separado por vírgula vira um PDF novo.</p>
              </div>
            )}

            {tool.id === "juntar-pdf" && items.length === 1 && <p className="mt-4 text-sm text-muted-foreground">Adicione pelo menos mais um PDF para juntar.</p>}
            <Button size="lg" disabled={!canRun} onClick={run} className="mt-6 w-full rounded-xl text-base shadow-glow transition-transform hover:-translate-y-0.5">
              {tool.title}
            </Button>
          </>
        )}

        {stage === "processing" && (
          <div className="flex flex-col items-center gap-5 py-10 text-center">
            <Loader2 className="size-10 animate-spin text-primary" />
            <p className="text-lg font-semibold">Processando seus arquivos…</p>
            <div className="h-3 w-full max-w-md overflow-hidden rounded-full bg-muted">
              <div className="h-full rounded-full bg-linear-to-r from-primary to-primary-glow transition-all duration-300 ease-out" style={{ width: `${progress}%` }} />
            </div>
            <p className="text-sm text-muted-foreground">{Math.round(progress)}%</p>
          </div>
        )}

        {stage === "done" && (
          <div className="flex flex-col items-center gap-5 py-6 text-center">
            <CheckCircle2 className="size-14 animate-pop text-success" />
            <p className="text-xl font-semibold">Pronto! {outs.length > 1 ? `${outs.length} arquivos gerados` : "Seu arquivo está pronto"}</p>
            <div className="flex w-full flex-col gap-2 sm:flex-row sm:justify-center">
              {outs.length > 1 ? (
                <Button size="lg" className="gap-2 rounded-xl shadow-glow" onClick={async () => save(await zipFiles(outs, `${tool.id}.zip`))}><Download className="size-5" /> Baixar tudo (.zip)</Button>
              ) : outs[0] && (
                <Button size="lg" className="gap-2 rounded-xl shadow-glow" onClick={() => outs[0] && save(outs[0])}><Download className="size-5" /> Baixar {outs[0].name}</Button>
              )}
              <Button size="lg" variant="outline" className="gap-2 rounded-xl" onClick={reset}><RotateCcw className="size-4" /> Converter outro</Button>
            </div>
            {outs.length > 1 && (
              <ul className="mt-2 max-h-72 w-full space-y-1 overflow-auto text-left">
                {outs.map((o) => (
                  <li key={o.name} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm">
                    <span className="truncate">{o.name}</span>
                    <Button size="sm" variant="ghost" className="gap-1 text-primary" onClick={() => save(o)}><Download className="size-4" /> Baixar</Button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
