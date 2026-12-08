// `npm run demo`: the public demo on this computer. API on :3200 in DEMO_MODE with a throwaway
// in-memory database (rebuilt on every restart), web app on :5174. Your normal `npm run dev`
// data in apps/api/.data is not touched, and both can run at the same time (hence --bypass-lock:
// Vite normally allows one dev server per project).
//
// Pick the parts with arguments: `npm run demo -- api web` is the default. `preview` serves the
// production build on :4174 instead of the dev server, with its service worker, so the app really
// works offline there; `npm run screenshots` needs it (`npm run demo -- api preview`).
import { spawn, spawnSync } from 'node:child_process';

const PARTS = {
  api: () =>
    spawn('npx tsx watch src/server.ts', {
      cwd: 'apps/api',
      shell: true,
      stdio: 'inherit',
      env: {
        ...process.env,
        NODE_ENV: 'development',
        DEMO_MODE: 'true',
        PORT: '3200',
        DATABASE_URL: '',
        PGLITE_DIR: 'memory://',
        DEFAULT_ORG_SLUG: 'demo',
        SMS_PROVIDER: 'console',
        SMS_BULK_PROVIDER: 'console',
      },
    }),
  web: () =>
    spawn('npx vite --port 5174 --strictPort --bypass-lock', {
      cwd: 'apps/web',
      shell: true,
      stdio: 'inherit',
      // VITE_SHOWCASE: "/" is the portfolio page and residents' Home moves to "/home", as online.
      env: { ...process.env, API_PROXY_TARGET: 'http://localhost:3200', VITE_SHOWCASE: 'true' },
    }),
  preview: () =>
    // Its own build folder (`dist` may hold a real deployment's build) and --bypass-lock, so it
    // can run next to `npm run preview` or the end-to-end tests.
    spawn(
      'npx vite build --outDir dist-demo && npx vite preview --outDir dist-demo --port 4174 --strictPort --bypass-lock',
      {
        cwd: 'apps/web',
        shell: true,
        stdio: 'inherit',
        // An empty VITE_API_URL keeps the API on the same address, through the preview proxy.
        env: {
          ...process.env,
          API_PROXY_TARGET: 'http://localhost:3200',
          VITE_API_URL: '',
          VITE_SHOWCASE: 'true',
        },
      },
    ),
};

const chosen = process.argv.slice(2);
const unknown = chosen.filter((part) => !(part in PARTS));
if (unknown.length) {
  console.error(
    `Unknown part: ${unknown.join(', ')}. Choose from: ${Object.keys(PARTS).join(', ')}.`,
  );
  process.exit(1);
}
const children = (chosen.length ? chosen : ['api', 'web']).map((part) => PARTS[part]());

// Each child is a shell running npx running node: on Windows only killing the whole tree stops it.
function kill(child) {
  if (child.exitCode !== null) return;
  if (process.platform === 'win32') spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F']);
  else child.kill();
}

const stop = (code = 0) => {
  for (const child of children) kill(child);
  process.exit(code);
};
process.on('SIGINT', () => stop());
process.on('SIGTERM', () => stop());
// If one of them fails to start, don't leave the other running on its own.
for (const child of children) child.on('exit', (code) => code && stop(code));
