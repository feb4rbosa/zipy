// Client-safe upload checks shared by the home page and the iLoveAPI server function.
export const MAX_BYTES = 15 * 1024 * 1024;
export const ALLOWED_EXT = ["pdf", "docx", "xlsx", "csv", "png", "jpg", "jpeg", "webp"] as const;
const MIME: Record<string, string[]> = {
  pdf: ["application/pdf"],
  docx: ["application/vnd.openxmlformats-officedocument.wordprocessingml.document"],
  xlsx: ["application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"],
  csv: ["text/csv", "text/plain", "application/vnd.ms-excel", "text/comma-separated-values"],
  png: ["image/png"], jpg: ["image/jpeg"], jpeg: ["image/jpeg"], webp: ["image/webp"],
};
export const COOLDOWN_MS = 3000;

export function extOf(name: string) { return name.split(".").pop()?.toLowerCase() ?? ""; }

/** Returns a friendly PT-BR error, or null when the file is allowed. Empty MIME (common on some OSes) is accepted. */
export function checkFile(f: { name: string; size: number; type: string }): string | null {
  const ext = extOf(f.name);
  if (!(ALLOWED_EXT as readonly string[]).includes(ext) || f.name.split(".").length < 2)
    return `"${sanitizeName(f.name)}" não é um formato aceito. Use PDF, Word (.docx), Excel (.xlsx), CSV ou imagens (PNG, JPG, WEBP).`;
  if (f.type && !MIME[ext]!.includes(f.type)) return `"${sanitizeName(f.name)}" parece não ser um ${ext.toUpperCase()} de verdade.`;
  if (f.size > MAX_BYTES) return `"${sanitizeName(f.name)}" passa de 15 MB. Envie um arquivo menor.`;
  return null;
}

/** Strips path parts, control chars and characters unsafe in file names or markup. */
export function sanitizeName(name: string): string {
  const base = name.split(/[\\/]/).pop() ?? "";
  // eslint-disable-next-line no-control-regex
  const clean = base.replace(/[\u0000-\u001f\u007f<>:"|?*`]/g, "").replace(/^\.+/, "").trim().slice(0, 120);
  return clean || "arquivo";
}
