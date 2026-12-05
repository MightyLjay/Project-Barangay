import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { sql } from 'drizzle-orm';
import { ADMIN, RESPONDER, startTestApp, type TestApp } from './helpers';

let app: TestApp;
beforeAll(async () => {
  app = await startTestApp();
});
afterAll(() => app.close());

describe('health', () => {
  it('answers with server time', async () => {
    const res = await app.call('GET', '/health');
    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
    expect(Date.parse(res.body.serverTime)).not.toBeNaN();
  });
});

describe('staff sign-in', () => {
  it('signs in with the right password and returns the user', async () => {
    const res = await app.call('POST', '/auth/login', { body: ADMIN });
    expect(res.status).toBe(200);
    expect(res.body.token).toMatch(/^[\w-]{40,}$/);
    expect(res.body.user).toMatchObject({ email: ADMIN.email, role: 'admin' });
    expect(res.body.user).not.toHaveProperty('passwordHash');
  });

  it('accepts the email in any letter case', async () => {
    const res = await app.call('POST', '/auth/login', {
      body: { ...ADMIN, email: ADMIN.email.toUpperCase() },
    });
    expect(res.status).toBe(200);
  });

  it('gives the same answer for a wrong password and an unknown email', async () => {
    const wrong = await app.call('POST', '/auth/login', {
      body: { ...ADMIN, password: 'nope-nope-nope' },
    });
    const unknown = await app.call('POST', '/auth/login', {
      body: { email: 'nobody@test.local', password: 'whatever-123' },
    });
    expect(wrong.status).toBe(401);
    expect(unknown.status).toBe(401);
    expect(wrong.body).toEqual(unknown.body);
  });

  it('rejects malformed input with field-level issues', async () => {
    const res = await app.call('POST', '/auth/login', { body: { email: 'not-an-email' } });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('validation_error');
    expect(res.body.issues.map((i: { path: string }) => i.path)).toEqual(
      expect.arrayContaining(['email', 'password']),
    );
  });

  it('returns the current user from the token, and logout ends the session', async () => {
    const token = await app.login(RESPONDER);
    const me = await app.call('GET', '/auth/me', { token });
    expect(me.status).toBe(200);
    expect(me.body.role).toBe('responder');
    expect(me.body.barangayIds).toHaveLength(2);

    expect((await app.call('POST', '/auth/logout', { token })).status).toBe(204);
    expect((await app.call('GET', '/auth/me', { token })).status).toBe(401);
  });
});

describe('roles', () => {
  it('requires sign-in, and only admins manage users', async () => {
    expect((await app.call('GET', '/users')).status).toBe(401);
    const responderToken = await app.login(RESPONDER);
    expect((await app.call('GET', '/users', { token: responderToken })).status).toBe(403);
    const adminToken = await app.login(ADMIN);
    const list = await app.call('GET', '/users', { token: adminToken });
    expect(list.status).toBe(200);
    expect(list.body).toHaveLength(2);
  });
});

describe('user management', () => {
  it('creates a responder, rejects duplicates and weak passwords', async () => {
    const token = await app.login(ADMIN);
    const created = await app.call('POST', '/users', {
      token,
      body: {
        name: 'Juan',
        email: 'juan@test.local',
        password: 'long-enough-pw',
        role: 'responder',
        barangayIds: [1],
      },
    });
    expect(created.status).toBe(201);
    expect(created.body).toMatchObject({
      email: 'juan@test.local',
      barangayIds: [1],
      isActive: true,
    });

    const duplicate = await app.call('POST', '/users', {
      token,
      body: {
        name: 'Juan 2',
        email: 'juan@test.local',
        password: 'long-enough-pw',
        role: 'responder',
      },
    });
    expect(duplicate.status).toBe(409);

    const weak = await app.call('POST', '/users', {
      token,
      body: { name: 'Ana', email: 'ana@test.local', password: 'short', role: 'responder' },
    });
    expect(weak.status).toBe(400);

    const badBarangay = await app.call('POST', '/users', {
      token,
      body: {
        name: 'Ana',
        email: 'ana@test.local',
        password: 'long-enough-pw',
        role: 'responder',
        barangayIds: [999],
      },
    });
    expect(badBarangay.status).toBe(400);
  });

  it('deactivating a user signs them out immediately', async () => {
    const adminToken = await app.login(ADMIN);
    await app.call('POST', '/users', {
      token: adminToken,
      body: {
        name: 'Temp',
        email: 'temp@test.local',
        password: 'temp-password-1',
        role: 'responder',
      },
    });
    const tempToken = await app.login({ email: 'temp@test.local', password: 'temp-password-1' });
    const list = await app.call('GET', '/users', { token: adminToken });
    const temp = list.body.find((u: { email: string }) => u.email === 'temp@test.local');

    const res = await app.call('PATCH', `/users/${temp.id}`, {
      token: adminToken,
      body: { isActive: false },
    });
    expect(res.status).toBe(200);
    expect((await app.call('GET', '/auth/me', { token: tempToken })).status).toBe(401);
    expect(
      (
        await app.call('POST', '/auth/login', {
          body: { email: 'temp@test.local', password: 'temp-password-1' },
        })
      ).status,
    ).toBe(401);
  });

  it('stops admins from locking themselves out', async () => {
    const token = await app.login(ADMIN);
    const me = await app.call('GET', '/auth/me', { token });
    const res = await app.call('PATCH', `/users/${me.body.id}`, {
      token,
      body: { isActive: false },
    });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('self_lockout');
  });
});

describe('audit log', () => {
  it('records admin actions and failed sign-ins without secrets', async () => {
    const token = await app.login(ADMIN);
    const res = await app.call('GET', '/audit-logs?limit=200', { token });
    expect(res.status).toBe(200);
    const actions = res.body.map((entry: { action: string }) => entry.action);
    expect(actions).toEqual(
      expect.arrayContaining(['auth.login', 'auth.login_failed', 'user.create', 'user.update']),
    );
    expect(JSON.stringify(res.body)).not.toMatch(/scrypt\$|password_hash|passwordHash/);
  });

  it('cannot be changed or deleted, even directly in the database', async () => {
    await expect(app.db.execute(sql`update audit_logs set action = 'x'`)).rejects.toThrow();
    await expect(app.db.execute(sql`delete from audit_logs`)).rejects.toThrow();
  });
});
