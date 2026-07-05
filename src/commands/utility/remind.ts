import { SlashCommandBuilder } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { successEmbed, errorEmbed, createEmbed } from '../../core/embed';
import { ensureGuild, db } from '../../core/database';
import { CATEGORIES, COLORS } from '../../utils/constants';
import { parseDuration, formatDuration, relativeTimestamp } from '../../utils/time';

const MAX_DURATION_MS = 604_800_000; // 7 days

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('remind')
    .setDescription('Set, list, or delete reminders')
    .addSubcommand((sub) =>
      sub
        .setName('set')
        .setDescription('Set a new reminder')
        .addStringOption((o) =>
          o.setName('duration').setDescription('How long until the reminder (e.g. 10m, 2h, 1d)').setRequired(true),
        )
        .addStringOption((o) =>
          o.setName('message').setDescription('What to remind you about').setRequired(true),
        ),
    )
    .addSubcommand((sub) =>
      sub.setName('list').setDescription('List your active reminders'),
    )
    .addSubcommand((sub) =>
      sub
        .setName('delete')
        .setDescription('Delete a reminder')
        .addIntegerOption((o) =>
          o.setName('id').setDescription('The reminder ID to delete').setRequired(true),
        ),
    ),
  category: CATEGORIES.utility,
  cooldown: 5,
  async execute(interaction, client) {
    const guildId = interaction.guild!.id;
    const userId = interaction.user.id;
    const subcommand = interaction.options.getSubcommand();

    await interaction.deferReply();

    if (subcommand === 'set') {
      const durationStr = interaction.options.getString('duration', true);
      const message = interaction.options.getString('message', true);
      const durationMs = parseDuration(durationStr);

      if (!durationMs) {
        const invalidMsg = await tGuild(guildId, 'common.invalid_duration');
        await interaction.editReply({ embeds: [errorEmbed(invalidMsg)] });
        return;
      }

      if (durationMs > MAX_DURATION_MS) {
        await interaction.editReply({ embeds: [errorEmbed(`Maximum reminder duration is 7 days (${formatDuration(MAX_DURATION_MS)}).`)] });
        return;
      }

      await ensureGuild(guildId);

      const remindAt = new Date(Date.now() + durationMs);

      const reminder = await db.reminder.create({
        data: {
          guildId,
          userId,
          channelId: interaction.channelId,
          message,
          remindAt,
        },
      });

      const timeStr = relativeTimestamp(remindAt);
      const text = await tGuild(guildId, 'utility.remind.set', { message, time: timeStr });
      await interaction.editReply({ embeds: [successEmbed(text)] });

      setTimeout(async () => {
        try {
          const existing = await db.reminder.findUnique({ where: { id: reminder.id } });
          if (!existing || existing.sent) return;

          const channel = await client.channels.fetch(reminder.channelId).catch(() => null);
          if (channel && channel.isTextBased() && 'send' in channel) {
            const reminderText = await tGuild(guildId, 'utility.remind.reminder', { message });
            await channel.send({ content: `<@${userId}> ${reminderText}` });
          }

          await db.reminder.update({
            where: { id: reminder.id },
            data: { sent: true },
          });
        } catch {
          // Reminder delivery failed silently
        }
      }, durationMs);
    } else if (subcommand === 'list') {
      const reminders = await db.reminder.findMany({
        where: { guildId, userId, sent: false },
        orderBy: { remindAt: 'asc' },
      });

      if (reminders.length === 0) {
        const noReminders = await tGuild(guildId, 'utility.remind.no_reminders');
        await interaction.editReply({ embeds: [errorEmbed(noReminders)] });
        return;
      }

      const title = await tGuild(guildId, 'utility.remind.list_title');

      const description = reminders
        .map((r) => `**#${r.id}** — ${r.message}\n> Fires ${relativeTimestamp(r.remindAt)}`)
        .join('\n\n');

      const embed = createEmbed(COLORS.info)
        .setTitle(`⏰ ${title}`)
        .setDescription(description);

      await interaction.editReply({ embeds: [embed] });
    } else if (subcommand === 'delete') {
      const reminderId = interaction.options.getInteger('id', true);

      const reminder = await db.reminder.findUnique({ where: { id: reminderId } });

      if (!reminder || reminder.userId !== userId || reminder.guildId !== guildId) {
        const noReminders = await tGuild(guildId, 'utility.remind.no_reminders');
        await interaction.editReply({ embeds: [errorEmbed(noReminders)] });
        return;
      }

      await db.reminder.delete({ where: { id: reminderId } });

      const text = await tGuild(guildId, 'utility.remind.deleted', { id: String(reminderId) });
      await interaction.editReply({ embeds: [successEmbed(text)] });
    }
  },
};

export default command;
