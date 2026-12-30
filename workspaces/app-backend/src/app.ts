import cookie from '@fastify/cookie';
import rateLimit from '@fastify/rate-limit';
import fastifyStatic from '@fastify/static';
import {
  AdminCreateUserInputSchema,
  AdminUpdateUserInputSchema,
  AiKeySchema,
  ChangePasswordInputSchema,
  LoginInputSchema,
  PublicUserSchema,
  StateResponseSchema,
  StateSaveInputSchema,
} from '@openstudia/contracts';
import Fastify, { type FastifyInstance, type FastifyReply, type FastifyRequest } from 'fastify';
import { ZodError, type z } from 'zod';

import { type Db, openDatabase } from './db';
import { type AppEnv, loadEnv } from './env';
import { AppError, badRequest, forbidden, notFound, unauthorized } from './errors';
import {
  adminUpdateUser,
  bootstrapAdmin,
  changePassword,
  createUserRecord,
  deleteAiKey,
  getAiKey,
  getSessionUser,
  getState,
  listUsers,
  login,
  logout,
  publicUser,
  SESSION_COOKIE,
  SESSION_TTL_MS,
  saveAiKey,
  saveState,
  type UserRow,
} from './services';
import fs from 'node:fs';
import path from 'node:path';

declare module 'fastify' {
  interface FastifyRequest {
    user: UserRow | null;
  }
  interface FastifyInstance {
    db: Db;
    env: AppEnv;
  }
}

export interface BuildAppOptions {
  env?: AppEnv;
  db?: Db;
}

function requireAuth(request: FastifyRequest): UserRow {
  if (!request.user) throw unauthorized();
  return request.user;
}

function requireAdmin(request: FastifyRequest): UserRow {
  const user = requireAuth(request);
  if (user.role !== 'admin') throw forbidden('Administrator access required');
  return user;
}

function parseBody<T>(schema: z.ZodType<T>, body: unknown): T {
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Invalid request body', parsed.error.issues);
  }
  return parsed.data;
}

function paramsId(request: FastifyRequest): string {
  const id = (request.params as { id?: string }).id;
  if (!id) throw badRequest('Missing id');
  return id;
}

function stateResponse(db: Db, userId: string) {
  const row = getState(db, userId);
  if (!row) return { revision: 0, state: null, updatedAt: null };
  return { revision: row.revision, state: JSON.parse(row.state_json) as unknown, updatedAt: row.updated_at };
}

export async function buildApp(options: BuildAppOptions = {}): Promise<FastifyInstance> {
  const env = options.env ?? loadEnv();
  const db = options.db ?? openDatabase(env.databasePath);
  const app = Fastify({
    logger: env.nodeEnv === 'test' ? false : { level: env.nodeEnv === 'production' ? 'info' : 'debug' },
    bodyLimit: 16 * 1024 * 1024,
  });

  app.decorate('db', db);
  app.decorate('env', env);
  app.decorateRequest('user', null);

  await app.register(cookie);
  await app.register(rateLimit, { global: false });

  app.addHook('preHandler', async (request) => {
    const token = request.cookies[SESSION_COOKIE];
    request.user = getSessionUser(db, token);
  });

  app.addHook('onRequest', async (request, reply) => {
    const method = request.method.toUpperCase();
    if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') return;
    const origin = request.headers.origin;
    if (!origin) return;
    const normalized = origin.replace(/\/+$/, '');
    if (normalized !== env.appOrigin) {
      return reply.code(403).send({ error: { code: 'BAD_ORIGIN', message: 'Origin is not allowed' } });
    }
  });

  app.setErrorHandler((error, request, reply) => {
    if (error instanceof AppError) {
      return reply.code(error.status).send({
        error: { code: error.code, message: error.message, details: error.details },
      });
    }
    if (error instanceof ZodError) {
      return reply
        .code(400)
        .send({ error: { code: 'VALIDATION_ERROR', message: 'Invalid request', details: error.issues } });
    }
    const fastifyError = error as { statusCode?: number; message?: string };
    if (fastifyError.statusCode === 429) {
      return reply.code(429).send({ error: { code: 'RATE_LIMITED', message: 'Too many requests' } });
    }
    request.log.error(error);
    return reply
      .code(fastifyError.statusCode && fastifyError.statusCode < 500 ? fastifyError.statusCode : 500)
      .send({ error: { code: 'INTERNAL_ERROR', message: fastifyError.message || 'Internal error' } });
  });

  function setSessionCookie(reply: FastifyReply, token: string) {
    reply.setCookie(SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: env.cookieSecure,
      path: '/',
      maxAge: Math.floor(SESSION_TTL_MS / 1000),
    });
  }

  app.get('/api/health', async () => ({ ok: true }));

  app.post(
    '/api/auth/login',
    { config: { rateLimit: { max: 20, timeWindow: '1 minute' } } },
    async (request, reply) => {
      const input = parseBody(LoginInputSchema, request.body);
      const result = login(db, input.email, input.password);
      setSessionCookie(reply, result.token);
      return { user: result.user };
    },
  );

  app.post('/api/auth/logout', async (request, reply) => {
    logout(db, request.cookies[SESSION_COOKIE]);
    reply.clearCookie(SESSION_COOKIE, { path: '/' });
    return { ok: true };
  });

  app.get('/api/auth/me', async (request) => {
    const user = requireAuth(request);
    return { user: publicUser(user) };
  });

  app.post('/api/auth/password', async (request) => {
    const user = requireAuth(request);
    const input = parseBody(ChangePasswordInputSchema, request.body);
    changePassword(db, user.id, input.currentPassword, input.newPassword);
    return { ok: true };
  });

  app.get('/api/admin/users', async (request) => {
    requireAdmin(request);
    return { users: listUsers(db).map((user) => PublicUserSchema.parse(user)) };
  });

  app.post('/api/admin/users', async (request, reply) => {
    requireAdmin(request);
    const input = parseBody(AdminCreateUserInputSchema, request.body);
    const created = publicUser(createUserRecord(db, input));
    reply.code(201);
    return { user: PublicUserSchema.parse(created) };
  });

  app.patch('/api/admin/users/:id', async (request) => {
    const admin = requireAdmin(request);
    const input = parseBody(AdminUpdateUserInputSchema, request.body);
    const updated = adminUpdateUser(db, admin.id, paramsId(request), input);
    return { user: PublicUserSchema.parse(updated) };
  });

  app.get('/api/state', async (request) => {
    const user = requireAuth(request);
    return StateResponseSchema.parse(stateResponse(db, user.id));
  });

  app.put('/api/state', async (request, reply) => {
    const user = requireAuth(request);
    const input = parseBody(StateSaveInputSchema, request.body);
    const result = saveState(db, user.id, input);
    if (!result.ok) {
      return reply.code(409).send({
        error: { code: 'STATE_CONFLICT', message: 'State was changed on another device' },
        current: stateResponse(db, user.id),
      });
    }
    const response = stateResponse(db, user.id);
    return StateResponseSchema.parse(response);
  });

  app.get('/api/ai/key', async (request) => {
    const user = requireAuth(request);
    return AiKeySchema.parse({ apiKey: getAiKey(db, user.id, env.encryptionKey) });
  });

  app.put('/api/ai/key', async (request) => {
    const user = requireAuth(request);
    const input = parseBody(AiKeySchema, request.body);
    saveAiKey(db, user.id, input.apiKey, env.encryptionKey);
    return AiKeySchema.parse({ apiKey: '' });
  });

  app.delete('/api/ai/key', async (request) => {
    const user = requireAuth(request);
    deleteAiKey(db, user.id);
    return { ok: true };
  });

  app.setNotFoundHandler(async (request, reply) => {
    const url = request.url.split('?')[0];
    if (url.startsWith('/api/')) {
      return reply.code(404).send({ error: { code: 'NOT_FOUND', message: 'Not found' } });
    }
    if (!fs.existsSync(path.join(env.frontendDist, 'index.html'))) {
      return reply.code(404).send({ error: { code: 'NOT_FOUND', message: 'Frontend build is missing' } });
    }
    if (url.startsWith('/assets/') || path.extname(url)) {
      return reply.code(404).send({ error: { code: 'NOT_FOUND', message: 'Not found' } });
    }
    return reply.type('text/html; charset=utf-8').send(fs.readFileSync(path.join(env.frontendDist, 'index.html')));
  });

  if (fs.existsSync(env.frontendDist)) {
    await app.register(fastifyStatic, {
      root: env.frontendDist,
      prefix: '/',
      decorateReply: true,
      setHeaders(res, filePath) {
        if (
          filePath.endsWith('index.html') ||
          filePath.endsWith('vite-sw.js') ||
          filePath.endsWith('manifest.webmanifest')
        ) {
          res.setHeader('Cache-Control', 'no-cache');
        } else if (
          filePath.includes(`${path.sep}assets${path.sep}`) &&
          !filePath.includes(`${path.sep}shiki${path.sep}`)
        ) {
          res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        }
      },
    });
  }

  return app;
}

export async function initializeApp(env: AppEnv): Promise<{ app: FastifyInstance; db: Db }> {
  const db = openDatabase(env.databasePath);
  const created = bootstrapAdmin(db, { email: env.adminEmail, password: env.adminPassword });
  if (created) {
    console.log(`[openstudia] Bootstrap administrator created: ${created.login_email}`);
  }
  const app = await buildApp({ env, db });
  return { app, db };
}

export { notFound };
