import { Client, Collection, GatewayIntentBits, Partials } from 'discord.js';
import { PrismaClient } from '@prisma/client';
import type { SlashCommand } from './command';
import { CooldownManager } from './cooldown';
import { db } from './database';

export class CodexClient extends Client {
  public commands = new Collection<string, SlashCommand>();
  public cooldowns = new CooldownManager();
  public db: PrismaClient = db;

  constructor() {
    super({
      intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMembers,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.GuildMessageReactions,
        GatewayIntentBits.GuildVoiceStates,
        GatewayIntentBits.GuildModeration,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildPresences,
      ],
      partials: [
        Partials.Message,
        Partials.Channel,
        Partials.Reaction,
        Partials.GuildMember,
      ],
    });
  }
}
