// Generates the PNG/ICO icons the PWA manifest needs from one SVG.
// Run after changing public/logo.svg:  npm run icons -w @barangay/web
import { defineConfig, minimal2023Preset as preset } from '@vite-pwa/assets-generator/config';

export default defineConfig({
  preset,
  images: ['public/logo.svg'],
});
