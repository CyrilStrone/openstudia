import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const defaultDataDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../.data');

export interface AppEnv {
  nodeEnv: string;
  port: number;
  appOrigin: string;
  dataDir: string;
  databasePath: string;
  frontendDist: string;
  sessionSecret: string;
  encryptionKey: string;
  adminEmail: string;
  adminPassword: string;
  cookieSecure: boolean;
}

export function loadDotEnv(cwd = process.cwd()): void {
  const candidates = [path.resolve(cwd, '.env'), path.resolve(cwd, '../../.env'), path.resolve(cwd, '../.env')];
  const seen = new Set<string>();
  for (const file of candidates) {
    if (seen.has(file) || !fs.existsSync(file)) continue;
    seen.add(file);
    const content = fs.readFileSync(file, 'utf8');
    for (const rawLine of content.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line.startsWith('#')) continue;
      const index = line.indexOf('=');
      if (index <= 0) continue;
      const key = line.slice(0, index).trim();
      let value = line.slice(index + 1).trim();
      if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
        value = value.slice(1, -1);
      }
      if (!(key in process.env)) process.env[key] = value;
    }
  }
}

function int(value: string | undefined, fallback: number): number {
  const parsed = Number.parseInt(value ?? '', 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export function loadEnv(overrides: Partial<AppEnv> = {}): AppEnv {
  loadDotEnv();
  const cwd = process.cwd();
  const dataDir = overrides.dataDir
    ? path.resolve(cwd, overrides.dataDir)
    : process.env.DATA_DIR
      ? path.resolve(cwd, process.env.DATA_DIR)
      : defaultDataDir;
  const appOrigin = (overrides.appOrigin ?? process.env.APP_ORIGIN ?? 'http://localhost:5173').replace(/\/+$/, '');
  const sessionSecret =
    overrides.sessionSecret ?? process.env.SESSION_SECRET ?? 'dev_session_secret_change_me_32_chars_minimum';
  return {
    nodeEnv: overrides.nodeEnv ?? process.env.NODE_ENV ?? 'development',
    port: overrides.port ?? int(process.env.PORT, 4000),
    appOrigin,
    dataDir,
    databasePath: overrides.databasePath
      ? path.resolve(cwd, overrides.databasePath)
      : path.resolve(cwd, process.env.DATABASE_PATH ?? path.join(dataDir, 'openstudia.db')),
    frontendDist: path.resolve(
      cwd,
      overrides.frontendDist ?? process.env.FRONTEND_DIST ?? 'workspaces/app-frontend/build',
    ),
    sessionSecret,
    encryptionKey:
      overrides.encryptionKey ??
      process.env.APP_ENCRYPTION_KEY ??
      crypto.createHash('sha256').update(sessionSecret).digest('hex'),
    adminEmail: overrides.adminEmail ?? process.env.ADMIN_EMAIL ?? 'admin@openstudia.local',
    adminPassword: overrides.adminPassword ?? process.env.ADMIN_PASSWORD ?? 'openstudia_admin',
    cookieSecure: overrides.cookieSecure ?? appOrigin.startsWith('https://'),
  };
}
