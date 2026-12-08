import type { AddressInfo } from 'node:net';
import { once } from 'node:events';
import { createApp } from '../src/app';
import type { AppContext } from '../src/context';
import { createDatabase } from '../src/db/client';
import { seedDemoData } from '../src/db/seed';
import { parseEnv, type Env } from '../src/env';

// Test-only credentials for the in-memory demo organization.
export const ADMIN = { email: 'admin@test.local', password: 'test-admin-password' };
export const RESPONDER = { email: 'responder@test.local', password: 'test-responder-password' };

export type TestApp = Awaited<ReturnType<typeof startTestApp>>;

/**
 * Starts the real API on a random port with a fresh in-memory database and demo data.
 * `call()` is a small fetch wrapper that returns { status, body }.
 */
export async function startTestApp(envOverrides: Record<string, string> = {}) {
  const env: Env = parseEnv({ NODE_ENV: 'test', ...envOverrides });
  const database = await createDatabase({});
  await database.migrate();
  const { orgId } = await seedDemoData(database.db, {
    orgSlug: env.DEFAULT_ORG_SLUG,
    adminEmail: ADMIN.email,
    adminPassword: ADMIN.password,
    responderEmail: RESPONDER.email,
    responderPassword: RESPONDER.password,
  });

  const ctx: AppContext = { env, db: database.db, defaultOrgId: orgId };
  const app = createApp(ctx);
  const server = app.listen(0);
  await once(server, 'listening');
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api/v1`;

  async function call(
    method: string,
    path: string,
    options: {
      body?: unknown;
      token?: string;
      device?: string;
      headers?: Record<string, string>;
    } = {},
  ) {
    const headers: Record<string, string> = { ...options.headers };
    if (options.body !== undefined) headers['content-type'] = 'application/json';
    if (options.token) headers.authorization = `Bearer ${options.token}`;
    if (options.device) headers['x-device-token'] = options.device;
    const res = await fetch(base + path, {
      method,
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    });
    const text = await res.text();
    // biome-ignore lint: tests inspect arbitrary JSON
    const body: any = text ? JSON.parse(text) : null;
    return { status: res.status, body, headers: res.headers };
  }

  async function login(credentials: { email: string; password: string }): Promise<string> {
    const res = await call('POST', '/auth/login', { body: credentials });
    if (res.status !== 200)
      throw new Error(`login failed: ${res.status} ${JSON.stringify(res.body)}`);
    return res.body.token as string;
  }

  return {
    env,
    ctx,
    db: database.db,
    orgId,
    base,
    call,
    login,
    close: async () => {
      server.close();
      await database.close();
    },
  };
}
