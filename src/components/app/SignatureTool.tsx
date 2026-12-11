import { useEffect, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { ChevronLeft, ChevronRight, Download, Eraser, FileSignature, LoaderCircle, PenLine, UploadCloud } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { checkFile } from "@/lib/guard";
import { signPdf, type OutFile, type SignaturePlacement } from "@/lib/pdf-ops";

type Ink = "black" | "blue";
type SignatureMode = "draw" | "type";
type FontId = "dancing" | "great" | "caveat";
type Point = { x: number; y: number };
type Stroke = { color: Ink; points: Point[] };
type PageSize = { width: number; height: number };
type Placement = Omit<SignaturePlacement, "page">;
type DragState = {
  mode: "move" | "resize";
  startX: number;
  startY: number;
  placement: Placement;
};

const SIGNATURE_ASPECT = 2;
const FONTS: { id: FontId; label: string; family: string }[] = [
  { id: "dancing", label: "Dancing Script", family: "Dancing Script" },
  { id: "great", label: "Great Vibes", family: "Great Vibes" },
  { id: "caveat", label: "Caveat", family: "Caveat" },
];
const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));

function initialPlacement(page: PageSize): Placement {
  const width = 0.46;
  const height = (width * page.width) / (page.height * SIGNATURE_ASPECT);
  return { x: (1 - width) / 2, y: clamp(0.78, 0, 1 - height), width, height };
}

export function SignatureTool({ onDone }: { onDone: (file: OutFile, sourceName: string) => void }) {
  const [open, setOpen] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [pageNumber, setPageNumber] = useState(1);
  const [pageSize, setPageSize] = useState<PageSize | null>(null);
  const [loading, setLoading] = useState(false);
  const [signing, setSigning] = useState(false);
  const [error, setError] = useState("");
  const [ink, setInk] = useState<Ink>("black");
  const [mode, setMode] = useState<SignatureMode>("draw");
  const [typedName, setTypedName] = useState("");
  const [font, setFont] = useState<FontId>("dancing");
  const [signatureUrl, setSignatureUrl] = useState("");
  const [placement, setPlacement] = useState<Placement | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);
  const pdfCanvasRef = useRef<HTMLCanvasElement>(null);
  const drawCanvasRef = useRef<HTMLCanvasElement>(null);
  const typeCanvasRef = useRef<HTMLCanvasElement>(null);
  const drawnUrlRef = useRef("");
  const strokesRef = useRef<Stroke[]>([]);
  const drawingRef = useRef(false);
  const dragRef = useRef<DragState | null>(null);

  useEffect(() => {
    if (!file || !open) return;
    let cancelled = false;
    let renderTask: { cancel: () => void } | null = null;
    let loadTask: { destroy: () => Promise<void> } | null = null;
    setLoading(true);
    setError("");
    void (async () => {
      try {
        const lib = await import("pdfjs-dist");
        const worker = await import("pdfjs-dist/build/pdf.worker.min.mjs?url");
        lib.GlobalWorkerOptions.workerSrc = worker.default;
        const task = lib.getDocument({ data: await file.arrayBuffer() });
        loadTask = task;
        const pdf = await task.promise;
        if (cancelled) return;
        setPageCount(pdf.numPages);
        const page = await pdf.getPage(pageNumber);
        const original = page.getViewport({ scale: 1 });
        const viewport = page.getViewport({ scale: Math.min(2, 1400 / original.width) });
        const canvas = pdfCanvasRef.current;
        if (!canvas || cancelled) return;
        canvas.width = Math.floor(viewport.width);
        canvas.height = Math.floor(viewport.height);
        const context = canvas.getContext("2d");
        if (!context) throw new Error("Canvas indisponível");
        const taskRender = page.render({ canvasContext: context, viewport, canvas });
        renderTask = taskRender;
        await taskRender.promise;
        if (!cancelled) setPageSize({ width: original.width, height: original.height });
      } catch {
        if (!cancelled) setError("Não consegui abrir este PDF. Ele pode estar protegido ou corrompido.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
      renderTask?.cancel();
      if (loadTask) void loadTask.destroy();
    };
  }, [file, open, pageNumber]);

  useEffect(() => {
    if (pageSize && signatureUrl) setPlacement((current) => current ?? initialPlacement(pageSize));
  }, [pageSize, signatureUrl]);

  useEffect(() => {
    const canvas = typeCanvasRef.current;
    if (!canvas || mode !== "type") return;
    let cancelled = false;
    const renderTypedSignature = async () => {
      const context = canvas.getContext("2d");
      if (!context) return;
      const selectedFont = FONTS.find((item) => item.id === font) ?? FONTS[0]!;
      const name = typedName.trim();
      try { await document.fonts.load(`400 190px "${selectedFont.family}"`, name || "Assinatura"); } catch { /* usa a fonte disponível se a rede falhar */ }
      if (cancelled) return;
      context.clearRect(0, 0, canvas.width, canvas.height);
      if (!name) {
        setSignatureUrl("");
        setPlacement(null);
        return;
      }
      let size = 190;
      context.font = `400 ${size}px "${selectedFont.family}"`;
      const maxWidth = canvas.width - 100;
      const measured = context.measureText(name).width;
      if (measured > maxWidth) {
        size = Math.max(48, Math.floor(size * maxWidth / measured));
        context.font = `400 ${size}px "${selectedFont.family}"`;
      }
      context.fillStyle = getComputedStyle(document.documentElement).getPropertyValue(ink === "black" ? "--ink-black" : "--ink-blue").trim();
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.fillText(name, canvas.width / 2, canvas.height / 2);
      setSignatureUrl(canvas.toDataURL("image/png"));
    };
    void renderTypedSignature();
    return () => { cancelled = true; };
  }, [mode, typedName, font, ink]);

  const changeMode = (next: SignatureMode) => {
    setMode(next);
    setError("");
    if (next === "draw") {
      setSignatureUrl(drawnUrlRef.current);
      if (!drawnUrlRef.current) setPlacement(null);
    } else if (!typedName.trim()) {
      setSignatureUrl("");
      setPlacement(null);
    }
  };

  const pickFile = (picked: File | undefined) => {
    if (!picked) return;
    const invalid = checkFile(picked);
    if (invalid || !picked.name.toLowerCase().endsWith(".pdf")) {
      setError(invalid ?? "Escolha um arquivo PDF para assinar.");
      return;
    }
    setError("");
    setFile(picked);
    setPageNumber(1);
    setPageSize(null);
    setPlacement(null);
  };

  const redraw = () => {
    const canvas = drawCanvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.lineWidth = 5;
    context.lineCap = "round";
    context.lineJoin = "round";
    for (const stroke of strokesRef.current) {
      if (!stroke.points.length) continue;
      const cssColor = getComputedStyle(document.documentElement).getPropertyValue(stroke.color === "black" ? "--ink-black" : "--ink-blue").trim();
      context.strokeStyle = cssColor;
      context.beginPath();
      const first = stroke.points[0]!;
      context.moveTo(first.x, first.y);
      if (stroke.points.length === 1) context.lineTo(first.x + 0.01, first.y + 0.01);
      for (const point of stroke.points.slice(1)) context.lineTo(point.x, point.y);
      context.stroke();
    }
  };

  const canvasPoint = (event: ReactPointerEvent<HTMLCanvasElement>): Point => {
    const canvas = drawCanvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return { x: ((event.clientX - rect.left) / rect.width) * canvas.width, y: ((event.clientY - rect.top) / rect.height) * canvas.height };
  };

  const startStroke = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    drawingRef.current = true;
    strokesRef.current.push({ color: ink, points: [canvasPoint(event)] });
    redraw();
  };

  const moveStroke = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    event.preventDefault();
    strokesRef.current.at(-1)?.points.push(canvasPoint(event));
    redraw();
  };

  const finishStroke = () => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    const canvas = drawCanvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL("image/png");
    drawnUrlRef.current = url;
    setSignatureUrl(url);
    if (pageSize) setPlacement((current) => current ?? initialPlacement(pageSize));
  };

  const clearSignature = () => {
    if (mode === "type") {
      setTypedName("");
      setSignatureUrl("");
      setPlacement(null);
      const canvas = typeCanvasRef.current;
      canvas?.getContext("2d")?.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }
    strokesRef.current = [];
    drawingRef.current = false;
    drawnUrlRef.current = "";
    setSignatureUrl("");
    setPlacement(null);
    redraw();
  };

  const changePage = (next: number) => {
    setPageNumber(next);
    setPageSize(null);
    setPlacement(null);
  };

  const placeAt = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!placement || !signatureUrl || event.target !== pdfCanvasRef.current) return;
    const rect = previewRef.current!.getBoundingClientRect();
    const x = clamp((event.clientX - rect.left) / rect.width - placement.width / 2, 0, 1 - placement.width);
    const y = clamp((event.clientY - rect.top) / rect.height - placement.height / 2, 0, 1 - placement.height);
    setPlacement({ ...placement, x, y });
  };

  const startDrag = (event: ReactPointerEvent<HTMLElement>, mode: DragState["mode"]) => {
    if (!placement) return;
    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = { mode, startX: event.clientX, startY: event.clientY, placement };
  };

  const moveDrag = (event: ReactPointerEvent<HTMLElement>) => {
    const drag = dragRef.current;
    const rect = previewRef.current?.getBoundingClientRect();
    if (!drag || !rect || !pageSize) return;
    event.preventDefault();
    if (drag.mode === "move") {
      const x = clamp(drag.placement.x + (event.clientX - drag.startX) / rect.width, 0, 1 - drag.placement.width);
      const y = clamp(drag.placement.y + (event.clientY - drag.startY) / rect.height, 0, 1 - drag.placement.height);
      setPlacement({ ...drag.placement, x, y });
      return;
    }
    let width = clamp(drag.placement.width + (event.clientX - drag.startX) / rect.width, 0.12, 0.95);
    width = Math.min(width, 1 - drag.placement.x);
    let height = (width * pageSize.width) / (pageSize.height * SIGNATURE_ASPECT);
    if (drag.placement.y + height > 1) {
      height = 1 - drag.placement.y;
      width = (height * pageSize.height * SIGNATURE_ASPECT) / pageSize.width;
    }
    setPlacement({ ...drag.placement, width, height });
  };

  const resizeTo = (widthPercent: number) => {
    if (!placement || !pageSize) return;
    const width = clamp(widthPercent / 100, 0.12, 0.95);
    const height = (width * pageSize.width) / (pageSize.height * SIGNATURE_ASPECT);
    setPlacement({ ...placement, width, height, x: Math.min(placement.x, 1 - width), y: Math.min(placement.y, 1 - height) });
  };

  const moveWithKeyboard = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (!placement || !["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)) return;
    event.preventDefault();
    const step = event.shiftKey ? 0.05 : 0.01;
    const x = clamp(placement.x + (event.key === "ArrowLeft" ? -step : event.key === "ArrowRight" ? step : 0), 0, 1 - placement.width);
    const y = clamp(placement.y + (event.key === "ArrowUp" ? -step : event.key === "ArrowDown" ? step : 0), 0, 1 - placement.height);
    setPlacement({ ...placement, x, y });
  };

  const apply = async () => {
    const canvas = mode === "draw" ? drawCanvasRef.current : typeCanvasRef.current;
    if (!file || !canvas || !signatureUrl || !placement || signing) return;
    setSigning(true);
    setError("");
    try {
      const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob((value) => value ? resolve(value) : reject(new Error("Assinatura vazia")), "image/png"));
      const output = await signPdf(file, blob, { ...placement, page: pageNumber - 1 });
      onDone(output, file.name);
      setOpen(false);
    } catch {
      setError("Não foi possível assinar este PDF. Verifique se ele não está protegido e tente novamente.");
    } finally {
      setSigning(false);
    }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <button type="button" className="inline-flex max-w-full items-center justify-center gap-2 whitespace-nowrap rounded-full border border-border bg-card px-4 py-2 text-center text-xs font-semibold text-primary shadow-soft backdrop-blur-md transition-all duration-200 hover:border-primary/60 hover:bg-primary/5 hover:shadow-md sm:text-sm">
            <PenLine aria-hidden className="size-4 shrink-0" />
            <span>Assinar documento</span>
            <span className="rounded-md bg-primary/15 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-primary ring-1 ring-primary/30">PDF</span>
          </button>
        </DialogTrigger>
        <DialogContent className="max-h-[95dvh] w-[calc(100%-1rem)] max-w-5xl gap-3 overflow-y-auto rounded-3xl p-4 sm:p-6">
          <DialogHeader className="pr-7 text-left">
            <DialogTitle className="flex items-center gap-2"><FileSignature aria-hidden className="size-5 text-primary" /> Assinar PDF</DialogTitle>
            <DialogDescription>Desenhe ou digite, posicione e baixe. O documento não sai do seu aparelho.</DialogDescription>
          </DialogHeader>
          <span className="w-fit rounded-full bg-success/15 px-2.5 py-1 text-[11px] font-medium text-foreground">🔒 100% Local no seu aparelho</span>
          {!file ? (
            <div className="flex min-h-64 flex-col items-center justify-center gap-3 rounded-3xl border-2 border-dashed border-border bg-card p-6 text-center">
              <UploadCloud aria-hidden className="size-9 text-primary" />
              <div><p className="font-semibold">Escolha o PDF que quer assinar</p><p className="mt-1 text-xs text-muted-foreground">Arquivos de até 15 MB.</p></div>
              <Button type="button" className="rounded-full" onClick={() => inputRef.current?.click()}>Selecionar PDF</Button>
            </div>
          ) : (
            <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
              <section aria-label="Pré-visualização do PDF" className="min-w-0">
                <div className="mb-2 flex items-center justify-center gap-3">
                  <Button type="button" variant="outline" size="icon" className="size-8 rounded-full" aria-label="Página anterior" disabled={pageNumber <= 1 || loading} onClick={() => changePage(pageNumber - 1)}><ChevronLeft aria-hidden className="size-4" /></Button>
                  <span className="text-xs font-medium text-muted-foreground">Página {pageNumber} de {pageCount || "…"}</span>
                  <Button type="button" variant="outline" size="icon" className="size-8 rounded-full" aria-label="Próxima página" disabled={!pageCount || pageNumber >= pageCount || loading} onClick={() => changePage(pageNumber + 1)}><ChevronRight aria-hidden className="size-4" /></Button>
                </div>
                <div className="flex min-h-48 items-center justify-center overflow-hidden rounded-2xl border border-border bg-muted/50 p-2">
                  {loading && <LoaderCircle aria-label="Carregando página" className="size-7 animate-spin text-primary" />}
                  <div ref={previewRef} onPointerDown={placeAt} className={`relative inline-block max-w-full select-none ${loading ? "hidden" : ""}`}>
                    <canvas ref={pdfCanvasRef} aria-label={`Página ${pageNumber} do PDF`} className="block h-auto max-h-[46dvh] w-auto max-w-full rounded bg-signature-paper shadow-soft lg:max-h-[62dvh]" />
                    {placement && signatureUrl && (
                      <div role="img" tabIndex={0} aria-label="Assinatura posicionada. Arraste para mover ou use as setas do teclado." onKeyDown={moveWithKeyboard} onPointerDown={(event) => startDrag(event, "move")} onPointerMove={moveDrag} onPointerUp={() => { dragRef.current = null; }} onPointerCancel={() => { dragRef.current = null; }}
                        className="absolute cursor-move touch-none rounded border border-dashed border-primary/70 focus-visible:outline-2 focus-visible:outline-primary"
                        style={{ left: `${placement.x * 100}%`, top: `${placement.y * 100}%`, width: `${placement.width * 100}%`, height: `${placement.height * 100}%` }}>
                        <img src={signatureUrl} alt="Prévia da assinatura" draggable={false} className="pointer-events-none size-full object-fill" />
                        <span aria-hidden onPointerDown={(event) => startDrag(event, "resize")} onPointerMove={moveDrag} onPointerUp={() => { dragRef.current = null; }} onPointerCancel={() => { dragRef.current = null; }} className="absolute -bottom-2 -right-2 size-5 cursor-nwse-resize touch-none rounded-full border-2 border-primary bg-signature-paper shadow-soft" />
                      </div>
                    )}
                  </div>
                </div>
                <p className="mt-2 text-center text-[11px] text-muted-foreground">Toque na folha para posicionar. Arraste a assinatura ou o canto para ajustar.</p>
              </section>
              <section aria-label="Criação da assinatura" className="flex min-w-0 flex-col gap-3 rounded-2xl border border-border bg-card p-3">
                <div role="tablist" aria-label="Modo de assinatura" className="grid grid-cols-2 gap-1 rounded-full bg-muted p-1">
                  <button type="button" role="tab" id="draw-tab" aria-controls="draw-panel" aria-selected={mode === "draw"} onClick={() => changeMode("draw")} className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-all ${mode === "draw" ? "bg-card text-primary shadow-soft" : "text-muted-foreground hover:text-foreground"}`}>Desenhar</button>
                  <button type="button" role="tab" id="type-tab" aria-controls="type-panel" aria-selected={mode === "type"} onClick={() => changeMode("type")} className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-all ${mode === "type" ? "bg-card text-primary shadow-soft" : "text-muted-foreground hover:text-foreground"}`}>Digitar</button>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold">{mode === "draw" ? "Desenhe sua assinatura" : "Digite sua assinatura"}</h3>
                  <Button type="button" variant="ghost" size="sm" className="h-8 gap-1.5 px-2 text-xs" onClick={clearSignature}><Eraser aria-hidden className="size-3.5" /> Limpar</Button>
                </div>
                <div role="tabpanel" id="draw-panel" aria-labelledby="draw-tab" hidden={mode !== "draw"}>
                  <canvas ref={drawCanvasRef} width={600} height={300} aria-label="Área para desenhar a assinatura com o dedo ou mouse" onPointerDown={startStroke} onPointerMove={moveStroke} onPointerUp={finishStroke} onPointerCancel={finishStroke}
                    className="aspect-[2/1] h-auto w-full cursor-crosshair touch-none rounded-2xl border border-border bg-signature-paper shadow-inner" />
                </div>
                <div role="tabpanel" id="type-panel" aria-labelledby="type-tab" hidden={mode !== "type"} className="gap-3 [&:not([hidden])]:grid">
                  <label className="grid gap-1.5 text-xs font-medium text-muted-foreground">Nome completo
                    <input type="text" value={typedName} maxLength={80} autoComplete="name" placeholder="Ex.: Felipe Barbosa" onChange={(event) => setTypedName(event.target.value)} className="h-10 rounded-xl border border-input bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground" />
                  </label>
                  <canvas ref={typeCanvasRef} width={1200} height={600} aria-label="Prévia da assinatura digitada" className="aspect-[2/1] h-auto w-full rounded-2xl border border-border bg-signature-paper shadow-inner" />
                  <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Fonte da assinatura digitada">
                    {FONTS.map((item) => (
                      <button key={item.id} type="button" aria-pressed={font === item.id} onClick={() => setFont(item.id)} style={{ fontFamily: item.family }} className={`h-10 rounded-xl border px-1 text-lg leading-none transition-all ${font === item.id ? "border-primary bg-accent text-foreground" : "border-border bg-background text-muted-foreground hover:border-primary/60"}`}>{item.label}</button>
                    ))}
                  </div>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs text-muted-foreground">Cor da caneta</span>
                  <div className="flex gap-2" role="group" aria-label="Cor da assinatura">
                    <button type="button" aria-label="Assinatura preta" aria-pressed={ink === "black"} onClick={() => setInk("black")} className={`size-8 rounded-full border-2 bg-ink-black transition-transform ${ink === "black" ? "scale-110 border-primary" : "border-border"}`} />
                    <button type="button" aria-label="Assinatura azul caneta" aria-pressed={ink === "blue"} onClick={() => setInk("blue")} className={`size-8 rounded-full border-2 bg-ink-blue transition-transform ${ink === "blue" ? "scale-110 border-primary" : "border-border"}`} />
                  </div>
                </div>
                <label className="grid gap-1.5 text-xs text-muted-foreground">Tamanho da assinatura
                  <input type="range" min="12" max="95" value={Math.round((placement?.width ?? 0.46) * 100)} disabled={!placement} onChange={(event) => resizeTo(Number(event.target.value))} className="w-full accent-primary" aria-label="Tamanho da assinatura sobre o PDF" />
                </label>
                <p className="text-[11px] leading-relaxed text-muted-foreground">A assinatura será aplicada somente na página {pageNumber}. O resultado é uma assinatura visual simples, sem certificado ICP-Brasil.</p>
                <div className="mt-auto flex flex-col gap-2 pt-1">
                  <Button type="button" className="w-full gap-2 rounded-full" disabled={!signatureUrl || !placement || signing || loading} onClick={() => void apply()}>
                    {signing ? <LoaderCircle aria-hidden className="size-4 animate-spin" /> : <Download aria-hidden className="size-4" />}
                    {signing ? "Aplicando assinatura…" : "Aplicar Assinatura e Baixar"}
                  </Button>
                  <Button type="button" variant="ghost" size="sm" className="h-8 text-xs text-muted-foreground" disabled={signing} onClick={() => inputRef.current?.click()}>Trocar PDF</Button>
                </div>
              </section>
            </div>
          )}
          {error && <p role="alert" className="rounded-xl border border-destructive/30 bg-destructive/5 p-2 text-center text-sm text-destructive">{error}</p>}
        </DialogContent>
      </Dialog>
      <input ref={inputRef} type="file" hidden accept=".pdf,application/pdf" onChange={(event) => { pickFile(event.target.files?.[0]); event.target.value = ""; }} />
    </>
  );
}
