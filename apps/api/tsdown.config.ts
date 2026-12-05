import { defineConfig } from 'tsdown';

// Production build: bundles src/ into dist/server.mjs.
// Development doesn't use this — `npm run dev` runs the TypeScript directly with tsx.
export default defineConfig({
  entry: ['src/server.ts'],
  platform: 'node',
  target: 'node22',
  format: 'esm',
  dts: false,
  // @barangay/shared is TypeScript source (no build step of its own), so it must be bundled in.
  // Everything from npm (express, zod, …) stays external and loads from node_modules.
  deps: { alwaysBundle: [/^@barangay\//] },
});
