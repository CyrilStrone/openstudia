import { AppStateSchema } from '@openstudia/contracts';
import { beforeEach, describe, expect, it } from 'vitest';

import { buildApp } from '../src/app';
import { type Db, openDatabase } from '../src/db';
import type { AppEnv } from '../src/env';
import { bootstrapAdmin, createUserRecord } from '../src/services';

const state = AppStateSchema.parse({
  settings: {
    id: 'app',
    providerPreset: 'openai',
    baseUrl: 'https://api.openai.com/v1',
    model: 'gpt-test',
    temperature: 0.8,
    maxOutputTokens: 12000,
    supportsStructuredOutputs: true,
    rememberApiKey: false,
    lastVerifiedAt: '2026-01-01T00:00:00.000Z',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
  appearance: { primary: 'teal', theme: 'system' },
  packs: [],
  packTestSets: [],
  packAttempts: [],
  practiceSessions: [],
});

const env: AppEnv = {
  nodeEnv: 'test',
  port: 4000,
  appOrigin: 'http://localhost:5173',
  dataDir: '.data',
  databasePath: ':memory:',
  frontendDist: 'does-not-exist',
  sessionSecret: 'test_secret',
  encryptionKey: 'test_encryption_key',
  adminEmail: 'admin@test.local',
  adminPassword: 'admin_password_123',
  cookieSecure: false,
};

let db: Db;
let app: Awaited<ReturnType<typeof buildApp>>;

function cookieFrom(response: { headers: Record<string, unknown> }) {
  const header = response.headers['set-cookie'];
  const raw = Array.isArray(header) ? header[0] : String(header ?? '');
  return raw.split(';')[0];
}

async function loginAs(email: string, password: string) {
  const response = await app.inject({
    method: 'POST',
    url: '/api/auth/login',
    payload: { email, password },
  });
  expect(response.statusCode).toBe(200);
  return cookieFrom(response);
}

beforeEach(async () => {
  db = openDatabase(':memory:');
  bootstrapAdmin(db, { email: env.adminEmail, password: env.adminPassword });
  app = await buildApp({ env, db });
});

describe('auth', () => {
  it('logs in, returns the current user and rejects bad credentials', async () => {
    const bad = await app.inject({
      method: 'POST',
      url: '/api/auth/login',
      payload: { email: env.adminEmail, password: 'wrong' },
    });
    expect(bad.statusCode).toBe(401);

    const cookie = await loginAs(env.adminEmail, env.adminPassword);
    const me = await app.inject({ method: 'GET', url: '/api/auth/me', headers: { cookie } });
    expect(me.statusCode).toBe(200);
    expect(me.json().user.role).toBe('admin');

    const anonymous = await app.inject({ method: 'GET', url: '/api/state' });
    expect(anonymous.statusCode).toBe(401);
  });

  it('allows administrators to create and disable users', async () => {
    const adminCookie = await loginAs(env.adminEmail, env.adminPassword);
    const created = await app.inject({
      method: 'POST',
      url: '/api/admin/users',
      headers: { cookie: adminCookie },
      payload: { email: 'user@test.local', password: 'user_password_123', role: 'user' },
    });
    expect(created.statusCode).toBe(201);
    const user = created.json().user;

    const userCookie = await loginAs('user@test.local', 'user_password_123');
    const forbidden = await app.inject({ method: 'GET', url: '/api/admin/users', headers: { cookie: userCookie } });
    expect(forbidden.statusCode).toBe(403);

    const patched = await app.inject({
      method: 'PATCH',
      url: `/api/admin/users/${user.id}`,
      headers: { cookie: adminCookie },
      payload: { isActive: false },
    });
    expect(patched.statusCode).toBe(200);
    expect(patched.json().user.isActive).toBe(false);

    const rejected = await app.inject({
      method: 'POST',
      url: '/api/auth/login',
      payload: { email: 'user@test.local', password: 'user_password_123' },
    });
    expect(rejected.statusCode).toBe(401);
  });
});

describe('state', () => {
  it('stores one revisioned state per user', async () => {
    const adminCookie = await loginAs(env.adminEmail, env.adminPassword);
    createUserRecord(db, { email: 'second@test.local', password: 'second_pass_123' });
    const secondCookie = await loginAs('second@test.local', 'second_pass_123');

    const initial = await app.inject({ method: 'GET', url: '/api/state', headers: { cookie: adminCookie } });
    expect(initial.json()).toMatchObject({ revision: 0, state: null });

    const saved = await app.inject({
      method: 'PUT',
      url: '/api/state',
      headers: { cookie: adminCookie },
      payload: { baseRevision: 0, state },
    });
    expect(saved.statusCode).toBe(200);
    expect(saved.json().revision).toBe(1);

    const second = await app.inject({ method: 'GET', url: '/api/state', headers: { cookie: secondCookie } });
    expect(second.json()).toMatchObject({ revision: 0, state: null });

    const conflict = await app.inject({
      method: 'PUT',
      url: '/api/state',
      headers: { cookie: adminCookie },
      payload: { baseRevision: 0, state },
    });
    expect(conflict.statusCode).toBe(409);
    expect(conflict.json().error.code).toBe('STATE_CONFLICT');
    expect(conflict.json().current.revision).toBe(1);
  });

  it('validates incoming state', async () => {
    const cookie = await loginAs(env.adminEmail, env.adminPassword);
    const response = await app.inject({
      method: 'PUT',
      url: '/api/state',
      headers: { cookie },
      payload: { baseRevision: 0, state: { packs: [] } },
    });
    expect(response.statusCode).toBe(400);
  });
});

describe('ai key', () => {
  it('encrypts the key at rest and returns it only to its owner', async () => {
    const adminCookie = await loginAs(env.adminEmail, env.adminPassword);
    createUserRecord(db, { email: 'second@test.local', password: 'second_pass_123' });
    const secondCookie = await loginAs('second@test.local', 'second_pass_123');

    const put = await app.inject({
      method: 'PUT',
      url: '/api/ai/key',
      headers: { cookie: adminCookie },
      payload: { apiKey: 'sk-secret-value' },
    });
    expect(put.statusCode).toBe(200);

    const row = db.prepare('SELECT api_key_enc FROM user_ai_keys').get() as { api_key_enc: string };
    expect(row.api_key_enc).not.toContain('sk-secret-value');

    const mine = await app.inject({ method: 'GET', url: '/api/ai/key', headers: { cookie: adminCookie } });
    expect(mine.json().apiKey).toBe('sk-secret-value');
    const other = await app.inject({ method: 'GET', url: '/api/ai/key', headers: { cookie: secondCookie } });
    expect(other.json().apiKey).toBe('');

    const removed = await app.inject({ method: 'DELETE', url: '/api/ai/key', headers: { cookie: adminCookie } });
    expect(removed.statusCode).toBe(200);
    const after = await app.inject({ method: 'GET', url: '/api/ai/key', headers: { cookie: adminCookie } });
    expect(after.json().apiKey).toBe('');
  });
});
