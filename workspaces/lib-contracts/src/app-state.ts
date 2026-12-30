import { z } from 'zod';

import { InstalledPackSchema, InstalledTestSetSchema, PackAttemptSchema } from './packs';
import { PracticeSessionSchema } from './practice';
import { AppSettingsSchema } from './settings';

export const APP_STATE_VERSION = 5;

export const PRIMARY_COLORS = ['teal', 'blue', 'violet', 'rose', 'amber', 'emerald'] as const;

export const AppAppearanceSchema = z.object({
  primary: z.enum(PRIMARY_COLORS).default('teal'),
  theme: z.enum(['light', 'dark', 'system']).default('system'),
});

export const AppStateSchema = z.object({
  settings: AppSettingsSchema,
  appearance: AppAppearanceSchema.default({ primary: 'teal', theme: 'system' }),
  packs: z.array(InstalledPackSchema).default([]),
  packTestSets: z.array(InstalledTestSetSchema).default([]),
  packAttempts: z.array(PackAttemptSchema).default([]),
  practiceSessions: z.array(PracticeSessionSchema).default([]),
});

export type AppAppearance = z.infer<typeof AppAppearanceSchema>;
export type AppState = z.infer<typeof AppStateSchema>;

/** Snapshot file produced by the removed Git sync; accepted only for one-time import. */
export const ReadableSnapshotSchema = z
  .object({
    schemaVersion: z.union([z.literal(2), z.literal(3), z.literal(4)]),
    deviceId: z.string().optional(),
    generatedAt: z.string().optional(),
    data: AppStateSchema,
  })
  .transform((file) => file.data);
