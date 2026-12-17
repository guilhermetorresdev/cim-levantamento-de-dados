import path from "node:path";
import { configDeSmoke } from "@shared/testing/vitest";

export default configDeSmoke({
  raiz: __dirname,
  raizesDoArroba: [path.resolve(__dirname, "./src")],
  // Todo o código de produção do app. É o `include`, não o `all`, que
  // sustenta o número da cobertura — ver o comentário na fábrica.
  include: ["src/**/*.{ts,tsx}"],
});
