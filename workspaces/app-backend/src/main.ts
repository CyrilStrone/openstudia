import { initializeApp } from './app';
import { loadEnv } from './env';

async function main() {
  const env = loadEnv();
  const { app, db } = await initializeApp(env);
  await app.listen({ port: env.port, host: '0.0.0.0' });
  app.log.info(`OpenStudia API listening on port ${env.port}`);

  const shutdown = async () => {
    await app.close();
    db.close();
    process.exit(0);
  };
  process.on('SIGINT', () => void shutdown());
  process.on('SIGTERM', () => void shutdown());
}

main().catch((error) => {
  console.error('[openstudia] Fatal startup error', error);
  process.exit(1);
});
