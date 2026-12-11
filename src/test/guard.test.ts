import { describe, expect, it } from "vitest";
import { checkFile, sanitizeName, MAX_BYTES } from "@/lib/guard";

describe("upload guard", () => {
  it("accepts allowed formats", () => { expect(checkFile({ name: "a.pdf", size: 10, type: "application/pdf" })).toBeNull(); });
  it("blocks executables", () => { expect(checkFile({ name: "virus.exe", size: 10, type: "" })).not.toBeNull(); });
  it("blocks disguised MIME", () => { expect(checkFile({ name: "a.pdf", size: 10, type: "application/x-msdownload" })).not.toBeNull(); });
  it("blocks files over 15 MB", () => { expect(checkFile({ name: "a.csv", size: MAX_BYTES + 1, type: "" })).not.toBeNull(); });
  it("sanitizes names", () => { expect(sanitizeName("../<img src=x>.pdf")).toBe("img src=x.pdf"); });
});
