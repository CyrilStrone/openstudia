import { decryptSecret, encryptSecret, hashPassword, randomToken, sha256, verifyPassword } from './auth';
import { type Db, newId, nowIso } from './db';
import { badRequest, conflict, notFound, unauthorized } from './errors';

export interface UserRow {
  id: string;
  login_email: string;
  password_hash: string;
  role: 'admin' | 'user';
  is_active: number;
  created_at: string;
  updated_at: string;
}

export const SESSION_COOKIE = 'os_session';
export const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;

export function publicUser(row: UserRow) {
  return {
    id: row.id,
    email: row.login_email,
    role: row.role,
    isActive: row.is_active === 1,
    createdAt: row.created_at,
  };
}

export function getUserById(db: Db, userId: string): UserRow {
  const row = db.prepare('SELECT * FROM users WHERE id = ?').get(userId) as UserRow | undefined;
  if (!row) throw notFound('User not found');
  return row;
}

export function createUserRecord(db: Db, input: { email: string; password: string; role?: 'admin' | 'user' }): UserRow {
  const email = input.email.trim().toLowerCase();
  const existing = db.prepare('SELECT id FROM users WHERE login_email = ?').get(email);
  if (existing) throw conflict('EMAIL_TAKEN', 'A user with this email already exists');
  const id = newId();
  const now = nowIso();
  db.prepare(
    `INSERT INTO users (id, login_email, password_hash, role, is_active, created_at, updated_at)
     VALUES (?, ?, ?, ?, 1, ?, ?)`,
  ).run(id, email, hashPassword(input.password), input.role ?? 'user', now, now);
  return getUserById(db, id);
}

export function bootstrapAdmin(db: Db, input: { email: string; password: string }): UserRow | null {
  const count = (db.prepare('SELECT COUNT(*) AS count FROM users').get() as { count: number }).count;
  if (count > 0) return null;
  if (!input.email.trim() || !input.password) {
    throw new Error('ADMIN_EMAIL and ADMIN_PASSWORD are required to bootstrap the first administrator');
  }
  return createUserRecord(db, { email: input.email, password: input.password, role: 'admin' });
}

export function listUsers(db: Db) {
  return (db.prepare('SELECT * FROM users ORDER BY created_at ASC').all() as UserRow[]).map(publicUser);
}

export function adminUpdateUser(
  db: Db,
  actingAdminId: string,
  userId: string,
  input: { isActive?: boolean; role?: 'admin' | 'user'; password?: string },
) {
  const user = getUserById(db, userId);
  if (userId === actingAdminId && input.isActive === false) {
    throw badRequest('You cannot deactivate your own account');
  }
  if (userId === actingAdminId && input.role === 'user') {
    throw badRequest('You cannot remove your own administrator role');
  }
  const now = nowIso();
  if (input.isActive !== undefined) {
    db.prepare('UPDATE users SET is_active = ?, updated_at = ? WHERE id = ?').run(input.isActive ? 1 : 0, now, userId);
    if (!input.isActive) db.prepare('DELETE FROM sessions WHERE user_id = ?').run(userId);
  }
  if (input.role !== undefined) {
    db.prepare('UPDATE users SET role = ?, updated_at = ? WHERE id = ?').run(input.role, now, userId);
  }
  if (input.password !== undefined) {
    db.prepare('UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?').run(
      hashPassword(input.password),
      now,
      user.id,
    );
    db.prepare('DELETE FROM sessions WHERE user_id = ?').run(userId);
  }
  return publicUser(getUserById(db, userId));
}

export function changePassword(db: Db, userId: string, currentPassword: string, newPassword: string): void {
  const user = getUserById(db, userId);
  if (!verifyPassword(currentPassword, user.password_hash)) {
    throw badRequest('Current password is incorrect');
  }
  db.prepare('UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?').run(
    hashPassword(newPassword),
    nowIso(),
    userId,
  );
  db.prepare('DELETE FROM sessions WHERE user_id = ?').run(userId);
}

export function createSession(db: Db, userId: string): { token: string; expiresAt: number } {
  const token = randomToken(32);
  const expiresAt = Date.now() + SESSION_TTL_MS;
  db.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(Date.now());
  db.prepare('INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)').run(
    sha256(token),
    userId,
    expiresAt,
    nowIso(),
  );
  return { token, expiresAt };
}

export function getSessionUser(db: Db, token: string | undefined): UserRow | null {
  if (!token) return null;
  const row = db
    .prepare(
      `SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ? AND s.expires_at > ? AND u.is_active = 1`,
    )
    .get(sha256(token), Date.now()) as UserRow | undefined;
  return row ?? null;
}

export function login(db: Db, email: string, password: string) {
  const user = db.prepare('SELECT * FROM users WHERE login_email = ?').get(email.trim().toLowerCase()) as
    | UserRow
    | undefined;
  if (!user?.is_active || !verifyPassword(password, user.password_hash)) {
    throw unauthorized('Invalid email or password');
  }
  const session = createSession(db, user.id);
  return { ...session, user: publicUser(user) };
}

export function logout(db: Db, token: string | undefined): void {
  if (!token) return;
  db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(sha256(token));
}

export interface StateRow {
  state_json: string;
  revision: number;
  updated_at: string;
}

export function getState(db: Db, userId: string): StateRow | null {
  return (db.prepare('SELECT state_json, revision, updated_at FROM user_state WHERE user_id = ?').get(userId) ??
    null) as StateRow | null;
}

export function saveState(
  db: Db,
  userId: string,
  input: { baseRevision: number; state: unknown },
): { ok: true; revision: number } | { ok: false; current: StateRow | null } {
  const existing = getState(db, userId);
  const currentRevision = existing?.revision ?? 0;
  if (currentRevision !== input.baseRevision) return { ok: false, current: existing };

  const now = nowIso();
  const revision = currentRevision + 1;
  const json = JSON.stringify(input.state);
  if (existing) {
    db.prepare('UPDATE user_state SET state_json = ?, revision = ?, updated_at = ? WHERE user_id = ?').run(
      json,
      revision,
      now,
      userId,
    );
  } else {
    db.prepare('INSERT INTO user_state (user_id, state_json, revision, updated_at) VALUES (?, ?, ?, ?)').run(
      userId,
      json,
      revision,
      now,
    );
  }
  return { ok: true, revision };
}

export function getAiKey(db: Db, userId: string, encryptionKey: string): string {
  const row = db.prepare('SELECT api_key_enc FROM user_ai_keys WHERE user_id = ?').get(userId) as
    | { api_key_enc: string }
    | undefined;
  if (!row) return '';
  return decryptSecret(row.api_key_enc, encryptionKey) ?? '';
}

export function saveAiKey(db: Db, userId: string, apiKey: string, encryptionKey: string): void {
  const trimmed = apiKey.trim();
  if (!trimmed) {
    db.prepare('DELETE FROM user_ai_keys WHERE user_id = ?').run(userId);
    return;
  }
  db.prepare(
    `INSERT INTO user_ai_keys (user_id, api_key_enc, updated_at) VALUES (?, ?, ?)
     ON CONFLICT(user_id) DO UPDATE SET api_key_enc = excluded.api_key_enc, updated_at = excluded.updated_at`,
  ).run(userId, encryptSecret(trimmed, encryptionKey), nowIso());
}

export function deleteAiKey(db: Db, userId: string): void {
  db.prepare('DELETE FROM user_ai_keys WHERE user_id = ?').run(userId);
}
