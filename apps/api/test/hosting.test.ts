import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { parseEnv } from '../src/env';
import { startTestApp, type TestApp } from './helpers';

/** Settings pasted into a host's dashboard: forgiving where a typo would silently break the app. */
describe('hosting settings', () => {
  it('trims allowed origins, including a trailing slash a browser never sends', () => {
    expect(
      parseEnv({ CORS_ORIGINS: ' https://demo.pages.dev/ ,https://lgu.example.gov.ph,' })
        .CORS_ORIGINS,
    ).toEqual(['https://demo.pages.dev', 'https://lgu.example.gov.ph']);
  });

  it('trusts one proxy unless told otherwise', () => {
    expect(parseEnv({}).TRUST_PROXY).toBe(1);
    expect(parseEnv({ TRUST_PROXY: '2' }).TRUST_PROXY).toBe(2);
    expect(() => parseEnv({ TRUST_PROXY: 'yes' })).toThrow();
  });

  describe('a web app on another host', () => {
    let t: TestApp;
    beforeAll(async () => {
      t = await startTestApp({ CORS_ORIGINS: 'https://demo.pages.dev/' });
    });
    afterAll(async () => {
      await t.close();
    });

    it('may call the API with the device and staff headers', async () => {
      const res = await fetch(`${t.base}/help-requests`, {
        method: 'OPTIONS',
        headers: {
          origin: 'https://demo.pages.dev',
          'access-control-request-method': 'POST',
          'access-control-request-headers': 'content-type,x-device-token,authorization',
        },
      });
      expect(res.status).toBe(204);
      expect(res.headers.get('access-control-allow-origin')).toBe('https://demo.pages.dev');
      // Asked once, remembered: no extra round trip before every request on 2G.
      expect(res.headers.get('access-control-max-age')).toBe('7200');
    });

    it('and any other site may not', async () => {
      const res = await fetch(`${t.base}/bootstrap`, {
        headers: { origin: 'https://evil.example' },
      });
      expect(res.headers.get('access-control-allow-origin')).toBeNull();
    });
  });
});
