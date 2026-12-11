// Browser-only PDF operations. Heavy libs are imported lazily inside each function.
export interface OutFile { name: string; blob: Blob }
type Progress = (p: number) => void;

const base = (n: string) => n.replace(/\.[^.]+$/, "");

async function pdfjs() {
  const lib = await import("pdfjs-dist");
  const worker = await import("pdfjs-dist/build/pdf.worker.min.mjs?url");
  lib.GlobalWorkerOptions.workerSrc = worker.default;
  return lib;
}

async function toPngBytes(file: File): Promise<Uint8Array> {
  const bmp = await createImageBitmap(file);
  const c = document.createElement("canvas");
  c.width = bmp.width; c.height = bmp.height;
  c.getContext("2d")!.drawImage(bmp, 0, 0);
  const blob = await new Promise<Blob>((r) => c.toBlob((b) => r(b!), "image/png"));
  return new Uint8Array(await blob.arrayBuffer());
}

export async function imagesToPdf(files: File[], onP: Progress): Promise<OutFile[]> {
  const { PDFDocument } = await import("pdf-lib");
  const doc = await PDFDocument.create();
  for (const [i, f] of files.entries()) {
    const bytes = new Uint8Array(await f.arrayBuffer());
    const img = f.type === "image/jpeg" ? await doc.embedJpg(bytes)
      : f.type === "image/png" ? await doc.embedPng(bytes)
      : await doc.embedPng(await toPngBytes(f));
    const page = doc.addPage([img.width, img.height]);
    page.drawImage(img, { x: 0, y: 0, width: img.width, height: img.height });
    onP(((i + 1) / files.length) * 95);
  }
  const out = await doc.save();
  return [{ name: "imagens.pdf", blob: new Blob([out as BlobPart], { type: "application/pdf" }) }];
}

export async function mergePdfs(files: File[], onP: Progress): Promise<OutFile[]> {
  const { PDFDocument } = await import("pdf-lib");
  const doc = await PDFDocument.create();
  for (const [i, f] of files.entries()) {
    const src = await PDFDocument.load(await f.arrayBuffer(), { ignoreEncryption: true });
    const pages = await doc.copyPages(src, src.getPageIndices());
    pages.forEach((p) => doc.addPage(p));
    onP(((i + 1) / files.length) * 95);
  }
  const out = await doc.save();
  return [{ name: "unido.pdf", blob: new Blob([out as BlobPart], { type: "application/pdf" }) }];
}

export async function countPages(file: File): Promise<number> {
  const { PDFDocument } = await import("pdf-lib");
  const d = await PDFDocument.load(await file.arrayBuffer(), { ignoreEncryption: true });
  return d.getPageCount();
}

/** Parses "1-3, 5, 7-9" into 0-based page index groups. Throws on invalid input. */
export function parseRanges(input: string, total: number): number[][] {
  const groups: number[][] = [];
  for (const part of input.split(",").map((s) => s.trim()).filter(Boolean)) {
    const m = /^(\d+)(?:\s*-\s*(\d+))?$/.exec(part);
    if (!m) throw new Error(`Intervalo inválido: "${part}"`);
    const a = Number(m[1]); const b = m[2] ? Number(m[2]) : a;
    if (a < 1 || b > total || a > b) throw new Error(`Intervalo fora do documento (1-${total}): "${part}"`);
    groups.push(Array.from({ length: b - a + 1 }, (_, k) => a - 1 + k));
  }
  if (!groups.length) throw new Error("Informe ao menos um intervalo.");
  return groups;
}

export async function splitPdf(file: File, ranges: string, onP: Progress): Promise<OutFile[]> {
  const { PDFDocument } = await import("pdf-lib");
  const src = await PDFDocument.load(await file.arrayBuffer(), { ignoreEncryption: true });
  const groups = parseRanges(ranges, src.getPageCount());
  const outs: OutFile[] = [];
  for (const [i, g] of groups.entries()) {
    const d = await PDFDocument.create();
    (await d.copyPages(src, g)).forEach((p) => d.addPage(p));
    const label = g.length > 1 ? `${(g[0] ?? 0) + 1}-${(g[g.length - 1] ?? 0) + 1}` : `${(g[0] ?? 0) + 1}`;
    outs.push({ name: `${base(file.name)}_paginas_${label}.pdf`, blob: new Blob([(await d.save()) as BlobPart], { type: "application/pdf" }) });
    onP(((i + 1) / groups.length) * 95);
  }
  return outs;
}

export async function pdfToImages(file: File, fmt: "png" | "jpg", onP: Progress): Promise<OutFile[]> {
  const lib = await pdfjs();
  const pdf = await lib.getDocument({ data: await file.arrayBuffer() }).promise;
  const outs: OutFile[] = [];
  for (let n = 1; n <= pdf.numPages; n++) {
    const page = await pdf.getPage(n);
    const vp = page.getViewport({ scale: 2 });
    const c = document.createElement("canvas");
    c.width = vp.width; c.height = vp.height;
    const ctx = c.getContext("2d")!;
    if (fmt === "jpg") { ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, c.width, c.height); }
    await page.render({ canvasContext: ctx, viewport: vp, canvas: c }).promise;
    const blob = await new Promise<Blob>((r) => c.toBlob((b) => r(b!), fmt === "png" ? "image/png" : "image/jpeg", 0.92));
    outs.push({ name: `${base(file.name)}_pagina_${n}.${fmt}`, blob });
    onP((n / pdf.numPages) * 95);
  }
  return outs;
}

export interface SignaturePlacement {
  page: number;
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Converts normalized top-left preview coordinates to PDF's bottom-left coordinates. */
export function signatureBox(p: SignaturePlacement, pageWidth: number, pageHeight: number) {
  return {
    x: p.x * pageWidth,
    y: pageHeight - (p.y + p.height) * pageHeight,
    width: p.width * pageWidth,
    height: p.height * pageHeight,
  };
}

export async function signPdf(file: File, signature: Blob, placement: SignaturePlacement): Promise<OutFile> {
  const { PDFDocument } = await import("pdf-lib");
  const doc = await PDFDocument.load(await file.arrayBuffer(), { ignoreEncryption: true });
  const page = doc.getPage(placement.page);
  const image = await doc.embedPng(await signature.arrayBuffer());
  const { width, height } = page.getSize();
  page.drawImage(image, signatureBox(placement, width, height));
  const out = await doc.save();
  return { name: `${base(file.name)}_assinado.pdf`, blob: new Blob([out as BlobPart], { type: "application/pdf" }) };
}

export async function zipFiles(files: OutFile[], name: string): Promise<OutFile> {
  const { default: JSZip } = await import("jszip");
  const z = new JSZip();
  files.forEach((f) => z.file(f.name, f.blob));
  return { name, blob: await z.generateAsync({ type: "blob" }) };
}

const fileToB64 = (f: File) => new Promise<string>((res, rej) => {
  const r = new FileReader();
  r.onload = () => res(String(r.result).split(",")[1] ?? "");
  r.onerror = rej;
  r.readAsDataURL(f);
});

export async function convertApi(file: File, from: string, to: string, secret: string, onP: Progress): Promise<OutFile[]> {
  onP(15);
  const data = await fileToB64(file);
  onP(35);
  const res = await fetch(`https://v2.convertapi.com/convert/${from}/to/${to}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${secret}`, "Content-Type": "application/json" },
    body: JSON.stringify({ Parameters: [{ Name: "File", FileValue: { Name: file.name, Data: data } }, { Name: "StoreFile", Value: false }] }),
  });
  onP(85);
  if (res.status === 401) throw new Error("Chave de API inválida. Verifique nas configurações.");
  if (!res.ok) throw new Error("A conversão falhou. Tente novamente ou verifique seus créditos na ConvertAPI.");
  const json = (await res.json()) as { Files?: { FileName: string; FileData: string }[] };
  const f = json.Files?.[0];
  if (!f) throw new Error("A ConvertAPI não retornou nenhum arquivo.");
  const bin = Uint8Array.from(atob(f.FileData), (ch) => ch.charCodeAt(0));
  return [{ name: f.FileName, blob: new Blob([bin]) }];
}
