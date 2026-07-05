import { Collection, GuildMember, Message } from 'discord.js';
import { db } from '../../core/database';
import { parseJsonSafe } from '../../utils/helpers';
import type { CodexClient } from '../../core/client';
import { executeAutoModAction } from './actions';

const spamTracker = new Collection<string, { count: number; firstMessageAt: number }>();

const INVITE_REGEX = /discord(?:\.gg|app\.com\/invite|\.com\/invite)\/[\w-]+/i;
const LINK_REGEX = /https?:\/\/[^\s]+/i;

export async function processAutoMod(message: Message, client: CodexClient): Promise<boolean> {
  if (!message.guild || !message.member) return false;
  if (message.member.permissions.has('Administrator')) return false;

  const config = await db.autoModConfig.findUnique({
    where: { guildId: message.guild.id },
  });
  if (!config) return false;

  const whitelistedChannels = parseJsonSafe<string[]>(config.whitelistedChannels, []);
  const whitelistedRoles = parseJsonSafe<string[]>(config.whitelistedRoles, []);

  if (whitelistedChannels.includes(message.channel.id)) return false;
  if (whitelistedRoles.some((r) => message.member!.roles.cache.has(r))) return false;

  if (config.antiInviteEnabled && INVITE_REGEX.test(message.content)) {
    await message.delete().catch(() => {});
    await executeAutoModAction(message, client, config.antiInviteAction, 'Posting Discord invites');
    return true;
  }

  if (config.antiLinkEnabled && LINK_REGEX.test(message.content)) {
    await message.delete().catch(() => {});
    await executeAutoModAction(message, client, config.antiLinkAction, 'Posting links');
    return true;
  }

  if (config.antiCapsEnabled && message.content.length >= config.antiCapsMinLength) {
    const upper = message.content.replace(/[^a-zA-Z]/g, '');
    const capsPercent = upper.length > 0
      ? (upper.replace(/[^A-Z]/g, '').length / upper.length) * 100
      : 0;
    if (capsPercent >= config.antiCapsThreshold) {
      await message.delete().catch(() => {});
      await executeAutoModAction(message, client, 'warn', 'Excessive caps');
      return true;
    }
  }

  if (config.antiMentionEnabled) {
    const mentionCount = message.mentions.users.size + message.mentions.roles.size;
    if (mentionCount >= config.antiMentionThreshold) {
      await message.delete().catch(() => {});
      await executeAutoModAction(message, client, 'mute', 'Mass mentioning');
      return true;
    }
  }

  if (config.wordFilterEnabled) {
    const words = parseJsonSafe<string[]>(config.filteredWords, []);
    const lower = message.content.toLowerCase();
    if (words.some((w) => lower.includes(w.toLowerCase()))) {
      await message.delete().catch(() => {});
      await executeAutoModAction(message, client, 'warn', 'Filtered word detected');
      return true;
    }
  }

  if (config.antiSpamEnabled) {
    const key = `${message.guild.id}-${message.author.id}`;
    const now = Date.now();
    const tracker = spamTracker.get(key);

    if (tracker && now - tracker.firstMessageAt < config.antiSpamInterval * 1_000) {
      tracker.count++;
      if (tracker.count >= config.antiSpamThreshold) {
        spamTracker.delete(key);
        await message.delete().catch(() => {});
        await executeAutoModAction(message, client, config.antiSpamAction, 'Spamming');
        return true;
      }
    } else {
      spamTracker.set(key, { count: 1, firstMessageAt: now });
      setTimeout(() => spamTracker.delete(key), config.antiSpamInterval * 1_000);
    }
  }

  return false;
}
