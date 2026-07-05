import type { BotEvent } from '../core/event';
import { db, ensureMember, ensureGuild } from '../core/database';
import { processAutoMod } from '../modules/automod/engine';
import { processXp } from '../modules/leveling/calculator';
import { EMOJIS } from '../utils/constants';
import { relativeTimestamp } from '../utils/time';

const event: BotEvent<'messageCreate'> = {
  name: 'messageCreate',
  async execute(client, message) {
    if (message.author.bot || !message.guild) return;

    const guildId = message.guild.id;
    const guild = await ensureGuild(guildId);

    if (guild.automodEnabled) {
      const blocked = await processAutoMod(message, client);
      if (blocked) return;
    }

    if (guild.levelingEnabled) {
      await processXp(message, client);
    }

    const afk = await db.aFK.findUnique({
      where: { guildId_userId: { guildId, userId: message.author.id } },
    });
    if (afk) {
      await db.aFK.delete({
        where: { guildId_userId: { guildId, userId: message.author.id } },
      });
      await message.reply({
        content: `${EMOJIS.success} Welcome back! Your AFK status has been removed.`,
        allowedMentions: { repliedUser: false },
      }).catch(() => {});
    }

    if (message.mentions.users.size > 0) {
      for (const [userId] of message.mentions.users) {
        const mentionedAfk = await db.aFK.findUnique({
          where: { guildId_userId: { guildId, userId } },
        });
        if (mentionedAfk) {
          await message.reply({
            content: `${EMOJIS.info} <@${userId}> is AFK: **${mentionedAfk.reason}** (${relativeTimestamp(mentionedAfk.setAt)})`,
            allowedMentions: { repliedUser: false, users: [] },
          }).catch(() => {});
        }
      }
    }
  },
};

export default event;
