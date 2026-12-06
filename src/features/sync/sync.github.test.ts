import { createDefaultSettings } from '@local/features/settings/settings.schema';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { readRemoteFileAt, writeRemoteFile } from './sync.github';
import { encodeBase64 } from './sync.utils';

const config = {
  branch: 'main',
  path: 'openstudia-data.json',
  repo: 'owner/repo',
  token: 'token',
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('GitHub requests', () => {
  it('reads the remote file without the HTTP cache', async () => {
    const fetchMock = vi.fn(async () => ({ ok: false, status: 404 }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(readRemoteFileAt(config, 'main')).resolves.toBeNull();
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/contents/'),
      expect.objectContaining({ cache: 'no-store' }),
    );
  });

  it('reads a large remote file through the blob API', async () => {
    const file = {
      schemaVersion: 4,
      deviceId: 'device',
      generatedAt: '2026-01-01T00:00:00.000Z',
      data: {
        settings: createDefaultSettings(),
        appearance: { primary: 'teal', theme: 'system' },
        packs: [],
        packTestSets: [],
        packAttempts: [],
        practiceSessions: [],
      },
    };
    const responses = [
      {
        json: async () => ({ content: '', encoding: 'none', sha: 'blob-sha', size: 2_000_000 }),
        ok: true,
        status: 200,
      },
      {
        json: async () => ({ content: encodeBase64(JSON.stringify(file)), encoding: 'base64' }),
        ok: true,
        status: 200,
      },
    ];
    const fetchMock = vi.fn(async () => responses.shift());
    vi.stubGlobal('fetch', fetchMock);

    const result = await readRemoteFileAt(config, 'main');

    expect(result?.sha).toBe('blob-sha');
    expect(result?.file.schemaVersion).toBe(4);
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/git/blobs/blob-sha'),
      expect.objectContaining({ cache: 'no-store' }),
    );
  });

  it('writes the remote file without the HTTP cache', async () => {
    const fetchMock = vi.fn(async () => ({
      json: async () => ({ content: { sha: 'next' } }),
      ok: true,
      status: 200,
    }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(writeRemoteFile(config, {})).resolves.toBe('next');
    expect(fetchMock).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({ cache: 'no-store', method: 'PUT' }),
    );
  });
});
