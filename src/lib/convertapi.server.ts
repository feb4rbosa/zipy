// Server-only ConvertAPI client. The secret never reaches the browser.
import { sanitizeName } from "./guard";

export type ConvertApiResult = { status: "no-key" } | { status: "unauthorized" } | { status: "failed" } | { status: "ok"; name: string; data: string };

/** High-fidelity PDF -> DOCX conversion through ConvertAPI. */
export async function pdfToDocx(name: string, data: string): Promise<ConvertApiResult> {
  const secret = process.env["CONVERT_API_SECRET"]?.trim();
  if (!secret) return { status: "no-key" };
  try {
    const res = await fetch("https://v2.convertapi.com/convert/pdf/to/docx", {
      method: "POST",
      headers: { Authorization: `Bearer ${secret}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        Parameters: [
          { Name: "File", FileValue: { Name: sanitizeName(name), Data: data } },
          { Name: "StoreFile", Value: false },
        ],
      }),
    });
    if (!res.ok) {
      console.error("ConvertAPI", res.status, await res.text());
      return { status: res.status === 401 || res.status === 403 ? "unauthorized" : "failed" };
    }
    const json = (await res.json()) as { Files?: { FileName?: string; FileData?: string }[] };
    const file = json.Files?.[0];
    if (!file?.FileData) return { status: "failed" };
    const outputName = sanitizeName(file.FileName || name.replace(/\.[^.]+$/, "") + ".docx");
    return { status: "ok", name: outputName.toLowerCase().endsWith(".docx") ? outputName : `${outputName}.docx`, data: file.FileData };
  } catch (error) {
    console.error("ConvertAPI", error);
    return { status: "failed" };
  }
}
