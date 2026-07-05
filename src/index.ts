import { CodexClient } from './core/client';
import { loadCommands, loadEvents } from './core/handler';
import { loadLocales } from './core/i18n';
import { logger } from './core/logger';
import { config } from './config';
import { db } from './core/database';

let client: CodexClient;

async function main(): Promise<void> {
  logger.info('Starting CodexDelta...');

  loadLocales();
  logger.success('Locales loaded');

  client = new CodexClient();

  client.on('error', (err) => {
    logger.error('Discord client error', err);
  });

  client.on('warn', (message) => {
    logger.warn(`Discord warning: ${message}`);
  });

  client.on('shardError', (err, shardId) => {
    logger.error(`Shard ${shardId} error`, err);
  });

  client.on('shardDisconnect', (_, shardId) => {
    logger.warn(`Shard ${shardId} disconnected`);
  });

  client.on('shardReconnecting', (shardId) => {
    logger.info(`Shard ${shardId} reconnecting...`);
  });

  await loadCommands(client);
  await loadEvents(client);

  await client.login(config.botToken);
}

async function gracefulShutdown(signal: string): Promise<void> {
  logger.info(`Received ${signal}. Shutting down gracefully...`);
  try {
    client?.destroy();
    await db.$disconnect();
    logger.success('Cleanup complete. Goodbye!');
  } catch (err) {
    logger.error('Error during shutdown', err);
  }
  process.exit(0);
}

process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));

main().catch((err) => {
  logger.error('Fatal error during startup', err);
  process.exit(1);
});

process.on('unhandledRejection', (err) => {
  logger.error('Unhandled promise rejection', err);
});

process.on('uncaughtException', async (err) => {
  logger.error('Uncaught exception', err);
  try {
    client?.destroy();
    await db.$disconnect();
  } catch {}
  process.exit(1);
});
