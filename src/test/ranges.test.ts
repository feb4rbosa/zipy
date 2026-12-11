import { describe, expect, it } from "vitest";
import { parseRanges } from "@/lib/pdf-ops";
describe("parseRanges", () => {
  it("parses ranges and single pages", () => expect(parseRanges("1-3, 5", 6)).toEqual([[0, 1, 2], [4]]));
  it("rejects pages beyond the document", () => expect(() => parseRanges("4-9", 5)).toThrow());
});
