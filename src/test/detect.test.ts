import { beforeEach, describe, expect, it, vi } from "vitest";
import { planFor, runPlan } from "@/lib/convert";
describe("Zipy flow planning", () => {
  it("auto: xlsx becomes csv", () => expect(planFor("auto", ["a.XLSX"]).out).toBe("csv"));
  it("auto: xlsx can switch to pdf", () => expect(planFor("auto", ["a.xlsx"], "pdf").out).toBe("pdf"));
  it("auto: csv becomes xlsx", () => expect(planFor("auto", ["a.csv"]).out).toBe("xlsx"));
  it("auto: docx becomes pdf", () => expect(planFor("auto", ["a.docx"]).out).toBe("pdf"));
  it("auto: pdf becomes docx", () => expect(planFor("auto", ["a.pdf"]).out).toBe("docx"));
  it("auto: several pdfs are merged", () => expect(planFor("auto", ["a.pdf", "b.pdf"]).merge).toBe(true));
  it("auto: images become pdf", () => expect(planFor("auto", ["a.png", "b.jpg"]).out).toBe("pdf"));
  it("chosen flow rejects a mismatched file", () => expect(() => planFor("xlsx-pdf", ["a.docx"])).toThrow());
  it("merge needs two pdfs", () => expect(() => planFor("merge-pdf", ["a.pdf"])).toThrow());
  it("rejects other formats", () => expect(() => planFor("auto", ["a.zip"])).toThrow());
});
import { cloudEngine, isCloud, planJobs } from "@/lib/convert";
import { convertPdfToDocx } from "@/lib/convertapi.functions";
vi.mock("@/lib/convertapi.functions", () => ({ convertPdfToDocx: vi.fn() }));
describe("batches and privacy badge", () => {
  it("several xlsx become one job each", () => expect(planJobs("auto", ["a.xlsx", "b.xlsx"]).length).toBe(2));
  it("mixed files are processed one by one", () => expect(planJobs("auto", ["a.csv", "b.docx"]).map((j) => j.plan.out)).toEqual(["xlsx", "pdf"]));
  it("several pdfs in auto are merged into one", () => expect(planJobs("auto", ["a.pdf", "b.pdf"]).length).toBe(1));
  it("Word → PDF uses the cloud", () => expect(isCloud(planFor("auto", ["a.docx"]))).toBe(true));
  it("Excel → CSV stays local", () => expect(isCloud(planFor("auto", ["a.xlsx"]))).toBe(false));
  it("PDF → Word uses the encrypted cloud", () => expect(isCloud(planFor("auto", ["a.pdf"]))).toBe(true));
  it("Auto routes PDF → Word to ConvertAPI", () => expect(cloudEngine(planFor("auto", ["a.pdf"]))).toBe("convertapi"));
  it("manual PDF → Word uses the same ConvertAPI engine", () => expect(cloudEngine(planFor("pdf-docx", ["a.pdf"]))).toBe("convertapi"));
  it("Auto and manual Word → PDF use iLoveAPI", () => {
    expect(cloudEngine(planFor("auto", ["a.docx"]))).toBe("iloveapi");
    expect(cloudEngine(planFor("docx-pdf", ["a.docx"]))).toBe("iloveapi");
  });
  it("Auto and manual Excel → PDF use iLoveAPI", () => {
    expect(cloudEngine(planFor("auto", ["a.xlsx"], "pdf"))).toBe("iloveapi");
    expect(cloudEngine(planFor("xlsx-pdf", ["a.xlsx"]))).toBe("iloveapi");
  });
  it("merging PDFs stays local", () => expect(cloudEngine(planFor("merge-pdf", ["a.pdf", "b.pdf"]))).toBeNull());
});

describe("PDF → Word execution", () => {
  beforeEach(() => {
    vi.mocked(convertPdfToDocx).mockReset();
    vi.mocked(convertPdfToDocx).mockResolvedValue({ status: "ok", name: "a.docx", data: btoa("docx-remoto") });
  });
  it.each(["auto", "pdf-docx"] as const)("%s calls ConvertAPI instead of the text-only fallback", async (flow) => {
    const file = new File(["pdf"], "a.pdf", { type: "application/pdf" });
    const out = await runPlan([file], planFor(flow, ["a.pdf"]), () => {});
    expect(convertPdfToDocx).toHaveBeenCalledOnce();
    expect(out.name).toBe("a.docx");
    expect(out.blob.size).toBe("docx-remoto".length);
  });
});
