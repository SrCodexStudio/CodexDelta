import { REST, Routes } from 'discord.js';
import { readdirSync, readFileSync, statSync } from 'fs';
import { join } from 'path';
import { pathToFileURL } from 'url';
import { config } from './config';
import { logger } from './core/logger';
import type { SlashCommand } from './core/command';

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

function loadLocalizations(): Record<string, string> {
  const filePath = join(__dirname, 'locales', 'commands-es.json');
  return JSON.parse(readFileSync(filePath, 'utf-8'));
}

function applyLocalizations(
  commandJson: Record<string, unknown>,
  esDescriptions: Record<string, string>,
): void {
  const name = commandJson['name'] as string;
  const esDesc = esDescriptions[name];

  if (esDesc) {
    commandJson['description_localizations'] = {
      'es-ES': esDesc,
      'es-419': esDesc,
    };
  }

  const options = commandJson['options'] as Record<string, unknown>[] | undefined;
  if (options) {
    for (const option of options) {
      if (option['type'] === 1 || option['type'] === 2) {
        applyLocalizations(option, esDescriptions);
      }
    }
  }
}

const GUILD_LIMIT = 100;

async function deploy(): Promise<void> {
  const rest = new REST({ version: '10' }).setToken(config.botToken);
  const commandsDir = join(__dirname, 'commands');
  const files = walkDir(commandsDir);
  const commands: Record<string, unknown>[] = [];
  const esDescriptions = loadLocalizations();

  for (const file of files) {
    try {
      const module = await import(pathToFileURL(file).href);
      const command: SlashCommand = module.default ?? module.command;
      if (!command?.data?.name) continue;

      const json = command.data.toJSON() as unknown as Record<string, unknown>;
      applyLocalizations(json, esDescriptions);
      commands.push(json);
    } catch (err) {
      logger.error(`Failed to load command for deploy: ${file}`, err);
    }
  }

  const localized = commands.filter(
    (c) => (c as any)['description_localizations'],
  ).length;
  logger.info(`Total: ${commands.length} commands (${localized} with es-ES localizations)`);

  if (commands.length <= GUILD_LIMIT && config.guildId) {
    await rest.put(
      Routes.applicationGuildCommands(config.clientId, config.guildId),
      { body: commands },
    );
    logger.success(`Deployed ${commands.length} commands to guild ${config.guildId}`);
    return;
  }

  const guildCommands = commands.slice(0, GUILD_LIMIT);
  const globalCommands = commands.slice(GUILD_LIMIT);

  if (config.guildId) {
    await rest.put(
      Routes.applicationGuildCommands(config.clientId, config.guildId),
      { body: guildCommands },
    );
    logger.success(`Deployed ${guildCommands.length} guild commands`);
  }

  if (globalCommands.length > 0) {
    await rest.put(
      Routes.applicationCommands(config.clientId),
      { body: globalCommands },
    );
    logger.success(`Deployed ${globalCommands.length} global commands`);
  }

  logger.success(`Total: ${commands.length} deployed (${guildCommands.length} guild + ${globalCommands.length} global)`);
}

deploy().catch((err) => {
  logger.error('Failed to deploy commands', err);
  process.exit(1);
});
