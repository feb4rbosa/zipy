import { describe, expect, it } from "vitest";
import { signatureBox } from "@/lib/pdf-ops";

describe("signatureBox", () => {
  it("converte a posição visual superior para as coordenadas inferiores do PDF", () => {
    expect(signatureBox({ page: 0, x: 0.1, y: 0.2, width: 0.5, height: 0.1 }, 200, 400)).toEqual({ x: 20, y: 280, width: 100, height: 40 });
  });

  it("mantém a assinatura proporcional em páginas com outro tamanho", () => {
    expect(signatureBox({ page: 2, x: 0.25, y: 0.75, width: 0.4, height: 0.05 }, 600, 800)).toEqual({ x: 150, y: 160, width: 240, height: 40 });
  });
});
