import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createOrganization } from '../src/db/setup';
import { startTestApp, type TestApp } from './helpers';

describe('organization setup (first deploy)', () => {
  let app: TestApp;
  let created: Awaited<ReturnType<typeof createOrganization>>;
  const input = {
    slug: 'san-isidro',
    name: 'Municipality of San Isidro MDRRMO',
    adminName: 'First Admin',
    adminEmail: ' First.Admin@SanIsidro.example ',
  };

  beforeAll(async () => {
    app = await startTestApp();
    created = await createOrganization(app.db, input);
  });
  afterAll(async () => {
    await app.close();
  });

  it('creates an admin of the new organization who signs in with the generated password', async () => {
    expect(created.adminEmail).toBe('first.admin@sanisidro.example');
    expect(created.adminPassword.length).toBeGreaterThanOrEqual(16);

    const token = await app.login({ email: created.adminEmail, password: created.adminPassword });
    const me = await app.call('GET', '/auth/me', { token });
    expect(me.body).toMatchObject({ role: 'admin', orgId: created.orgId });
    expect(created.orgId).not.toBe(app.orgId); // not the demo organization
  });

  it("records the setup in the new organization's audit log, without the password", async () => {
    const token = await app.login({ email: created.adminEmail, password: created.adminPassword });
    const logs = await app.call('GET', '/audit-logs?limit=20', { token });
    const entry = logs.body.find((e: { action: string }) => e.action === 'organization.setup');
    expect(entry.after).toMatchObject({ slug: 'san-isidro', admin: created.adminEmail });
    expect(JSON.stringify(logs.body)).not.toContain(created.adminPassword);
  });

  it('refuses a slug or email that is already taken, and a malformed slug', async () => {
    await expect(createOrganization(app.db, input)).rejects.toThrow(/already exists/);
    await expect(createOrganization(app.db, { ...input, slug: 'another-town' })).rejects.toThrow(
      /already exists/,
    );
    await expect(
      createOrganization(app.db, { ...input, slug: 'Bad Slug', adminEmail: 'x@example.org' }),
    ).rejects.toThrow(/lowercase/);
  });
});
