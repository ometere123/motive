import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import {fileURLToPath} from 'node:url';
const src=(p:string)=>fileURLToPath(new URL(p,import.meta.url));
// Workspace packages resolve to their TypeScript sources, so the app, tests and the published
// packages exercise the same engine.
export default defineConfig({
  plugins:[react()],
  resolve:{alias:{'@motive-gno/schema':src('./packages/schema/src/index.ts'),'@motive-gno/sdk':src('./packages/sdk/src/index.ts')}},
  test:{include:['packages/**/*.test.ts','signer/**/*.test.ts','src/**/*.test.{ts,tsx}']},
});
