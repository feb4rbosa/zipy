import { createServerFn } from "@tanstack/react-start";
import { setResponseHeader } from "@tanstack/react-start/server";
import { z } from "zod";
import { MAX_BYTES } from "./guard";
import { pdfToDocx } from "./convertapi.server";

// PDF -> Word via ConvertAPI; both Auto and the manual flow call this function.
export const convertPdfToDocx = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({
    name: z.string().max(300).regex(/^[^\\/<>]+\.pdf$/i),
    data: z.string().max(Math.ceil(MAX_BYTES / 3) * 4).regex(/^[A-Za-z0-9+/=]*$/),
  }).parse(d))
  .handler(async ({ data }) => {
    setResponseHeader("X-Content-Type-Options", "nosniff");
    setResponseHeader("Cache-Control", "no-store");
    return pdfToDocx(data.name, data.data);
  });
