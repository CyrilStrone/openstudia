import { z } from 'zod';

import { AppStateSchema } from './app-state';

export const UserRoleSchema = z.enum(['admin', 'user']);

export const PublicUserSchema = z.object({
  id: z.string(),
  email: z.string(),
  role: UserRoleSchema,
  isActive: z.boolean(),
  createdAt: z.string(),
});

export const LoginInputSchema = z.object({
  email: z.string().trim().min(1).max(320),
  password: z.string().min(1).max(200),
});

export const AdminCreateUserInputSchema = z.object({
  email: z.string().trim().email().max(320),
  password: z.string().min(8).max(200),
  role: UserRoleSchema.default('user'),
});

export const AdminUpdateUserInputSchema = z.object({
  isActive: z.boolean().optional(),
  role: UserRoleSchema.optional(),
  password: z.string().min(8).max(200).optional(),
});

export const ChangePasswordInputSchema = z.object({
  currentPassword: z.string().min(1).max(200),
  newPassword: z.string().min(8).max(200),
});

export const StateResponseSchema = z.object({
  revision: z.number().int().min(0),
  state: AppStateSchema.nullable(),
  updatedAt: z.string().nullable(),
});

export const StateSaveInputSchema = z.object({
  baseRevision: z.number().int().min(0),
  state: AppStateSchema,
});

export const AiKeySchema = z.object({
  apiKey: z.string(),
});

export type UserRole = z.infer<typeof UserRoleSchema>;
export type PublicUser = z.infer<typeof PublicUserSchema>;
export type LoginInput = z.infer<typeof LoginInputSchema>;
export type AdminCreateUserInput = z.infer<typeof AdminCreateUserInputSchema>;
export type AdminUpdateUserInput = z.infer<typeof AdminUpdateUserInputSchema>;
export type ChangePasswordInput = z.infer<typeof ChangePasswordInputSchema>;
export type StateResponse = z.infer<typeof StateResponseSchema>;
export type StateSaveInput = z.infer<typeof StateSaveInputSchema>;
export type AiKey = z.infer<typeof AiKeySchema>;
