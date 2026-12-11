import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { setResponseHeader } from "@tanstack/react-start/server";
import { MAX_BYTES } from "./guard";
import { officeToPdf } from "./iloveapi.server";

// Word/Excel -> PDF via iLoveAPI (officepdf). PDF -> Word uses ConvertAPI in convertapi.functions.ts.
export const convertOfficeToPdf = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ name: z.string().max(300).regex(/^[^\\/<>]+\.(docx|xlsx)$/i), data: z.string().max(Math.ceil(MAX_BYTES / 3) * 4).regex(/^[A-Za-z0-9+/=]*$/) }).parse(d))
  .handler(async ({ data }) => {
    setResponseHeader("X-Content-Type-Options", "nosniff");
    setResponseHeader("Cache-Control", "no-store");
    return officeToPdf(data.name, data.data);
  });
