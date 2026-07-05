import type { ClientEvents } from 'discord.js';
import type { CodexClient } from './client';

export interface BotEvent<K extends keyof ClientEvents = keyof ClientEvents> {
  name: K;
  once?: boolean;
  execute: (client: CodexClient, ...args: ClientEvents[K]) => Promise<void> | void;
}
