import path from "node:path";
import { vi } from "vitest";
import { smokeDoPortal } from "@shared/testing";

// Fora do Workers não há R2: bucket vazio, o menu mostra só as secretarias fixas.
vi.mock("@opennextjs/cloudflare", () => ({
  getCloudflareContext: async () => ({
    env: { PLANILHAS: { list: async () => ({ objects: [], truncated: false }) } },
  }),
}));

smokeDoPortal({
  nome: "relatorios",
  diretorioApp: path.resolve(__dirname, "../src/app"),
  diretorioPublic: path.resolve(__dirname, "../public"),
  paginaRaiz: () => import("../src/app/page"),
  layouts: [() => import("../src/app/layout")],
  conteudoEsperado: /secretaria/i,
});
