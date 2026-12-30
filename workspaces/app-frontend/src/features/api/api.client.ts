import type {
  AdminCreateUserInput,
  AdminUpdateUserInput,
  AiKey,
  AppState,
  ChangePasswordInput,
  LoginInput,
  PublicUser,
  StateResponse,
} from '@openstudia/contracts';

export class ApiError extends Error {
  status: number;
  code: string;
  details?: unknown;
  body?: unknown;

  constructor(status: number, code: string, message: string, details?: unknown, body?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
    this.body = body;
  }
}

async function parseError(response: Response) {
  const body = await response.json().catch(() => null);
  const payload = body as { error?: { code?: string; message?: string; details?: unknown } } | null;
  throw new ApiError(
    response.status,
    payload?.error?.code ?? 'HTTP_ERROR',
    payload?.error?.message ?? `HTTP ${response.status}`,
    payload?.error?.details,
    body,
  );
}

export async function apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    credentials: 'same-origin',
    ...init,
    headers: {
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...(init?.headers ?? {}),
    },
  });
  if (!response.ok) await parseError(response);
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

export function getMe() {
  return apiRequest<{ user: PublicUser }>('/api/auth/me').then((payload) => payload.user);
}

export function login(input: LoginInput) {
  return apiRequest<{ user: PublicUser }>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(input),
  }).then((payload) => payload.user);
}

export function logout() {
  return apiRequest<{ ok: true }>('/api/auth/logout', { method: 'POST' });
}

export function changePassword(input: ChangePasswordInput) {
  return apiRequest<{ ok: true }>('/api/auth/password', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function listUsers() {
  return apiRequest<{ users: PublicUser[] }>('/api/admin/users').then((payload) => payload.users);
}

export function createUser(input: AdminCreateUserInput) {
  return apiRequest<{ user: PublicUser }>('/api/admin/users', {
    method: 'POST',
    body: JSON.stringify(input),
  }).then((payload) => payload.user);
}

export function updateUser(id: string, input: AdminUpdateUserInput) {
  return apiRequest<{ user: PublicUser }>(`/api/admin/users/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  }).then((payload) => payload.user);
}

export function getState() {
  return apiRequest<StateResponse>('/api/state');
}

export function saveState(input: { baseRevision: number; state: AppState }) {
  return apiRequest<StateResponse>('/api/state', {
    method: 'PUT',
    body: JSON.stringify(input),
  });
}

export function getAiKey() {
  return apiRequest<AiKey>('/api/ai/key').then((payload) => payload.apiKey);
}

export function putAiKey(apiKey: string) {
  return apiRequest<AiKey>('/api/ai/key', {
    method: 'PUT',
    body: JSON.stringify({ apiKey }),
  });
}

export function removeAiKey() {
  return apiRequest<{ ok: true }>('/api/ai/key', { method: 'DELETE' });
}
