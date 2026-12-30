import { ReadableSnapshotSchema, StateSaveInputSchema } from '@openstudia/contracts';

import { openDatabase } from './db';
import { loadEnv } from './env';
import { bootstrapAdmin, getState, saveState, type UserRow } from './services';
import fs from 'node:fs';
import path from 'node:path';

function argument(name: string): string | undefined {
  const index = process.argv.indexOf(name);
  return index >= 0 ? process.argv[index + 1] : undefined;
}

async function main() {
  const file = process.argv[2];
  if (!file || file.startsWith('--')) {
    throw new Error('Usage: pnpm import:snapshot <snapshot.json> [--email admin@example.com]');
  }

  const env = loadEnv();
  const db = openDatabase(env.databasePath);
  bootstrapAdmin(db, { email: env.adminEmail, password: env.adminPassword });

  const email = (argument('--email') ?? env.adminEmail).trim().toLowerCase();
  const user = db.prepare('SELECT * FROM users WHERE login_email = ?').get(email) as UserRow | undefined;
  if (!user) throw new Error(`User not found: ${email}`);

  const raw = JSON.parse(fs.readFileSync(path.resolve(file), 'utf8')) as unknown;
  const state = ReadableSnapshotSchema.parse(raw);
  const existing = getState(db, user.id);
  const result = saveState(db, user.id, {
    baseRevision: existing?.revision ?? 0,
    state: StateSaveInputSchema.parse({ baseRevision: 0, state }).state,
  });
  if (!result.ok) throw new Error('Snapshot import conflicted with a concurrent write');

  console.log(
    `Imported snapshot into ${email}: packs=${state.packs.length}, sets=${state.packTestSets.length}, attempts=${state.packAttempts.length}, practice=${state.practiceSessions.length}, revision=${result.revision}`,
  );
  db.close();
}

main().catch((error) => {
  console.error('[openstudia] Snapshot import failed', error);
  process.exit(1);
});
