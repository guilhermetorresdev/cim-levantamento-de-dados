import { defineConfig, globalIgnores } from 'eslint/config'
import nextVitals from 'eslint-config-next/core-web-vitals'
import nextTypescript from 'eslint-config-next/typescript'

// Flat config nativa do Next 16, com `eslint@^9` no package.json: no ESLint 10
// o `eslint-plugin-react` trazido pelo `eslint-config-next@16` quebra em toda
// regra de JSX (ver "Gotchas" no AGENTS.md).
export default defineConfig([
  ...nextVitals,
  ...nextTypescript,
  globalIgnores(['.next/**', '.open-next/**', 'out/**', 'build/**', 'coverage/**', 'next-env.d.ts']),
])
