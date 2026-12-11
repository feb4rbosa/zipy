// Zipy flows. CSV/images/merge run in the browser. PDF→docx uses ConvertAPI; docx/xlsx→pdf uses
// iLoveAPI through server functions. Without the corresponding secret, each silently uses its local fallback.
import type { OutFile } from "./pdf-ops";

export type Kind = "xlsx" | "csv" | "docx" | "pdf" | "image";
export type Out = "csv" | "xlsx" | "pdf" | "docx";
export type FlowId = "auto" | "pdf-docx" | "docx-pdf" | "xlsx-csv" | "csv-xlsx" | "xlsx-pdf" | "img-pdf" | "merge-pdf";

export const FLOWS: { id: FlowId; label: string; accept: string; multiple: boolean }[] = [
  { id: "auto", label: "Auto (Detectar)", accept: ".xlsx,.csv,.docx,.pdf,.jpg,.jpeg,.png,.webp", multiple: true },
  { id: "pdf-docx", label: "PDF → Word", accept: ".pdf", multiple: true },
  { id: "docx-pdf", label: "Word → PDF", accept: ".docx", multiple: true },
  { id: "xlsx-csv", label: "Excel → CSV", accept: ".xlsx", multiple: true },
  { id: "csv-xlsx", label: "CSV → Excel", accept: ".csv", multiple: true },
  { id: "xlsx-pdf", label: "Excel → PDF", accept: ".xlsx", multiple: true },
  { id: "img-pdf", label: "Imagens → PDF", accept: ".jpg,.jpeg,.png,.webp", multiple: true },
  { id: "merge-pdf", label: "Juntar PDF", accept: ".pdf", multiple: true },
];

export function detectKind(name: string): Kind | null {
  const ext = name.toLowerCase().split(".").pop() ?? "";
  if (ext === "xlsx" || ext === "xls") return "xlsx";
  if (["jpg", "jpeg", "png", "webp"].includes(ext)) return "image";
  if (ext === "csv" || ext === "docx" || ext === "pdf") return ext;
  return null;
}

/** Output formats available for an input kind; the first is the default. */
export const OUTPUTS: Record<Kind, Out[]> = { xlsx: ["csv", "pdf"], csv: ["xlsx"], docx: ["pdf"], pdf: ["docx"], image: ["pdf"] };

const FLOW_IO: Record<Exclude<FlowId, "auto">, { kind: Kind; out: Out }> = {
  "pdf-docx": { kind: "pdf", out: "docx" }, "docx-pdf": { kind: "docx", out: "pdf" }, "xlsx-csv": { kind: "xlsx", out: "csv" },
  "csv-xlsx": { kind: "csv", out: "xlsx" }, "xlsx-pdf": { kind: "xlsx", out: "pdf" }, "img-pdf": { kind: "image", out: "pdf" }, "merge-pdf": { kind: "pdf", out: "pdf" },
};

export interface Plan { kind: Kind; out: Out; merge: boolean }
export type Delim = ";" | ",";
export interface Job { plan: Plan; idx: number[] }

export type CloudEngine = "iloveapi" | "convertapi";
/** Single routing source for Auto, manual flows and the encrypted-cloud badge. */
export function cloudEngine(p: Plan): CloudEngine | null {
  if ((p.kind === "docx" || p.kind === "xlsx") && p.out === "pdf") return "iloveapi";
  if (p.kind === "pdf" && p.out === "docx") return "convertapi";
  return null;
}
export const isCloud = (p: Plan) => cloudEngine(p) !== null;
export const usesCsv = (p: Plan) => p.kind === "csv" || p.out === "csv";

/** Splits dropped files into jobs: merge / images go together, everything else is a per-file batch. */
export function planJobs(flow: FlowId, names: string[], outOverride?: Out): Job[] {
  if (!names.length) throw new Error("Adicione um arquivo.");
  const all = names.map((_, i) => i);
  if (flow === "merge-pdf" || flow === "img-pdf") return [{ plan: planFor(flow, names), idx: all }];
  const kinds = names.map(detectKind);
  if (flow === "auto" && kinds.every((k) => k === "pdf") && names.length > 1) return [{ plan: planFor("auto", names), idx: all }];
  if (flow === "auto" && kinds.every((k) => k === "image")) return [{ plan: planFor("auto", names), idx: all }];
  return names.map((n, i) => ({ plan: planFor(flow, [n], outOverride), idx: [i] }));
}

/** Decides what to do with the dropped files. Throws a friendly PT-BR message when it can't. */
export function planFor(flow: FlowId, names: string[], outOverride?: Out): Plan {
  if (!names.length) throw new Error("Adicione um arquivo.");
  const kinds = names.map(detectKind);
  if (flow !== "auto") {
    const io = FLOW_IO[flow];
    if (kinds.some((k) => k !== io.kind)) throw new Error("Esse arquivo não combina com o fluxo escolhido.");
    if (flow === "merge-pdf" && names.length < 2) throw new Error("Solte pelo menos 2 PDFs para juntar.");
    return { kind: io.kind, out: io.out, merge: flow === "merge-pdf" };
  }
  const k = kinds[0];
  if (!k || kinds.some((x) => x !== k)) throw new Error("Formato não suportado. Use .xlsx, .csv, .docx, .pdf ou imagens.");
  if (k === "pdf" && names.length > 1) return { kind: "pdf", out: "pdf", merge: true };
  const outs = OUTPUTS[k];
  const out = outOverride && outs.includes(outOverride) ? outOverride : (outs[0] ?? "pdf");
  return { kind: k, out, merge: false };
}

const base = (n: string) => n.replace(/\.[^.]+$/, "");
type P = (p: number) => void;

const fileToB64 = (f: File) => new Promise<string>((res, rej) => {
  const r = new FileReader();
  r.onload = () => res(String(r.result).split(",")[1] ?? ""); r.onerror = rej; r.readAsDataURL(f);
});

async function remote(f: File, plan: Plan, onP: P): Promise<OutFile | null> {
  const engine = cloudEngine(plan);
  if (!engine) return null;
  onP(30);
  const input = { data: { name: f.name, data: await fileToB64(f) } };
  const r = engine === "convertapi"
    ? await (await import("./convertapi.functions")).convertPdfToDocx(input)
    : await (await import("./iloveapi.functions")).convertOfficeToPdf(input);
  onP(85);
  if (r.status === "no-key") return null;
  if (r.status !== "ok") {
    if (engine === "convertapi" && r.status === "unauthorized") throw new Error("A ConvertAPI recusou a chave. Use um API Token válido da página de autenticação da ConvertAPI.");
    throw new Error("A conversão falhou. Tente novamente.");
  }
  const bin = Uint8Array.from(atob(r.data), (c) => c.charCodeAt(0));
  return { name: r.name, blob: new Blob([bin]) };
}

async function textPdf(lines: string[], name: string, mono = false): Promise<OutFile> {
  const { PDFDocument, StandardFonts } = await import("pdf-lib");
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(mono ? StandardFonts.Courier : StandardFonts.Helvetica);
  const size = mono ? 9 : 11, lh = size + 4, m = 48, W = mono ? 842 : 595, H = mono ? 595 : 842, maxW = W - m * 2;
  const clean = (t: string) => t.replace(/[^\x20-\x7E\u00A0-\u00FF]/g, "");
  let page = doc.addPage([W, H]); let y = H - m;
  const draw = (t: string) => { if (y < m) { page = doc.addPage([W, H]); y = H - m; } page.drawText(t, { x: m, y, size, font }); y -= lh; };
  for (const raw of lines) {
    let line = "";
    for (const w of clean(raw).split(/\s+/)) { const t = line ? `${line} ${w}` : w; if (font.widthOfTextAtSize(t, size) > maxW && line) { draw(line); line = w; } else line = t; }
    draw(line);
  }
  return { name, blob: new Blob([(await doc.save()) as BlobPart], { type: "application/pdf" }) };
}

async function readSheet(f: File) {
  const XLSX = await import("xlsx");
  const wb = XLSX.read(await f.arrayBuffer());
  const sheet = wb.Sheets[wb.SheetNames[0] ?? ""];
  if (!sheet) throw new Error("A planilha está vazia.");
  return { XLSX, sheet };
}

async function one(f: File, plan: Plan, onP: P, delim: Delim): Promise<OutFile> {
  const { kind, out } = plan;
  if (kind === "xlsx" && out === "csv") {
    const { XLSX, sheet } = await readSheet(f);
    return { name: `${base(f.name)}.csv`, blob: new Blob(["\uFEFF" + XLSX.utils.sheet_to_csv(sheet, { FS: delim })], { type: "text/csv;charset=utf-8" }) };
  }
  if (kind === "csv") {
    const XLSX = await import("xlsx");
    const buf = XLSX.write(XLSX.read(await f.text(), { type: "string", FS: delim }), { type: "array", bookType: "xlsx" }) as ArrayBuffer;
    return { name: `${base(f.name)}.xlsx`, blob: new Blob([buf]) };
  }
  if (kind === "xlsx" && out === "pdf") {
    const r = await remote(f, plan, onP); if (r) return r;
    const { XLSX, sheet } = await readSheet(f);
    const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: "" }).map((row) => row.map((c) => String(c).slice(0, 18).padEnd(18)).join(" "));
    return textPdf(rows, `${base(f.name)}.pdf`, true);
  }
  if (kind === "docx") {
    const r = await remote(f, plan, onP); if (r) return r;
    const mammoth = await import("mammoth");
    const { value } = await mammoth.extractRawText({ arrayBuffer: await f.arrayBuffer() });
    return textPdf(value.split("\n"), `${base(f.name)}.pdf`);
  }
  if (kind === "pdf") {
    const r = await remote(f, plan, onP); if (r) return r;
    const lib = await import("pdfjs-dist");
    lib.GlobalWorkerOptions.workerSrc = (await import("pdfjs-dist/build/pdf.worker.min.mjs?url")).default;
    const pdf = await lib.getDocument({ data: await f.arrayBuffer() }).promise;
    const { Document, Packer, Paragraph, PageBreak } = await import("docx");
    const paras: InstanceType<typeof Paragraph>[] = [];
    for (let n = 1; n <= pdf.numPages; n++) {
      let line = "";
      for (const it of (await (await pdf.getPage(n)).getTextContent()).items) {
        if (!("str" in it)) continue;
        line += it.str; if (it.hasEOL) { paras.push(new Paragraph(line)); line = ""; }
      }
      if (line) paras.push(new Paragraph(line));
      if (n < pdf.numPages) paras.push(new Paragraph({ children: [new PageBreak()] }));
    }
    return { name: `${base(f.name)}.docx`, blob: await Packer.toBlob(new Document({ sections: [{ children: paras }] })) };
  }
  throw new Error("Formato não suportado.");
}

export async function runPlan(files: File[], plan: Plan, onP: P, delim: Delim = ";"): Promise<OutFile> {
  onP(10);
  const ops = await import("./pdf-ops");
  if (plan.kind === "image") { const [o] = await ops.imagesToPdf(files, onP); if (o) return o; }
  if (plan.merge) { const [o] = await ops.mergePdfs(files, onP); if (o) return o; }
  const f = files[0];
  if (!f) throw new Error("Adicione um arquivo.");
  return one(f, plan, onP, delim);
}
