import { defineConfig } from 'tsup';

export default defineConfig({
  entry: ['src/main.ts', 'src/import-snapshot.ts'],
  format: ['esm'],
  platform: 'node',
  target: 'node24',
  outDir: 'dist',
  clean: true,
  sourcemap: true,
  noExternal: ['@openstudia/contracts'],
});
