import { describe, expect, it } from 'vitest';

import { isChunkLoadError } from './layout.recovery';

describe('isChunkLoadError', () => {
  it('detects stale dynamic imports after a deployment', () => {
    expect(isChunkLoadError(new Error('Failed to fetch dynamically imported module: /assets/page.js'))).toBe(true);
    expect(isChunkLoadError(new Error('Importing a module script failed.'))).toBe(true);
    expect(isChunkLoadError(new Error('ChunkLoadError: Loading chunk 12 failed'))).toBe(true);
    expect(isChunkLoadError(new Error('Error loading dynamically imported module'))).toBe(true);
  });

  it('does not treat ordinary render errors as stale chunks', () => {
    expect(isChunkLoadError(new Error('Cannot read properties of undefined'))).toBe(false);
    expect(isChunkLoadError('network down')).toBe(false);
  });
});
