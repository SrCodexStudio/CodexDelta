import { readdirSync, statSync } from 'fs';
import { join } from 'path';
import { pathToFileURL } from 'url';
import type { CodexClient } from './client';
import type { SlashCommand } from './command';
import type { BotEvent } from './event';
import { logger } from './logger';

function walkDir(dir: string): string[] {
  const files: string[] = [];
  for (const entry of readdirSync(dir)) {
    const fullPath = join(dir, entry);
    if (statSync(fullPath).isDirectory()) {
      files.push(...walkDir(fullPath));
    } else if (entry.endsWith('.ts') || entry.endsWith('.js')) {
      files.push(fullPath);
    }
  }
  return files;
}

export async function loadCommands(client: CodexClient): Promise<void> {
  const commandsDir = join(__dirname, '..', 'commands');
  const files = walkDir(commandsDir);
  let count = 0;

  for (const file of files) {
    try {
      const module = await import(pathToFileURL(file).href);
      const command: SlashCommand = module.default ?? module.command;
      if (!command?.data?.name) continue;

      client.commands.set(command.data.name, command);
      count++;
    } catch (err) {
      logger.error(`Failed to load command: ${file}`, err);
    }
  }

  logger.success(`Loaded ${count} commands`);
}

export async function loadEvents(client: CodexClient): Promise<void> {
  const eventsDir = join(__dirname, '..', 'events');
  const files = walkDir(eventsDir);
  let count = 0;

  for (const file of files) {
    try {
      const module = await import(pathToFileURL(file).href);
      const event: BotEvent = module.default ?? module.event;
      if (!event?.name) continue;

      if (event.once) {
        client.once(event.name, (...args) => event.execute(client, ...args));
      } else {
        client.on(event.name, (...args) => event.execute(client, ...args));
      }
      count++;
    } catch (err) {
      logger.error(`Failed to load event: ${file}`, err);
    }
  }

  logger.success(`Loaded ${count} events`);
}
