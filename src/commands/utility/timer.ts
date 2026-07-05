import { SlashCommandBuilder } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { successEmbed, errorEmbed } from '../../core/embed';
import { CATEGORIES } from '../../utils/constants';
import { parseDuration, formatDuration } from '../../utils/time';

const MAX_DURATION_MS = 24 * 60 * 60 * 1000;

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('timer')
    .setDescription('Set a timer that mentions you when done')
    .addStringOption((o) =>
      o
        .setName('duration')
        .setDescription('Timer duration (e.g. 5m, 1h, 2h30m)')
        .setRequired(true),
    )
    .addStringOption((o) =>
      o.setName('label').setDescription('What the timer is for'),
    ),
  category: CATEGORIES.utility,
  cooldown: 10,
  async execute(interaction) {
    const guildId = interaction.guild!.id;
    await interaction.deferReply();

    const input = interaction.options.getString('duration', true);
    const label = interaction.options.getString('label');
    const durationMs = parseDuration(input);

    if (!durationMs) {
      const invalidMsg = await tGuild(guildId, 'common.invalid_duration');
      await interaction.editReply({ embeds: [errorEmbed(invalidMsg)] });
      return;
    }

    if (durationMs > MAX_DURATION_MS) {
      await interaction.editReply({
        embeds: [errorEmbed('Timer duration cannot exceed 24 hours.')],
      });
      return;
    }

    const formatted = formatDuration(durationMs);
    const startedMsg = await tGuild(guildId, 'utility.timer.started', { duration: formatted });

    const description = label
      ? `${startedMsg}\n**Label:** ${label}`
      : startedMsg;

    await interaction.editReply({ embeds: [successEmbed(description)] });

    const channel = interaction.channel;
    if (!channel || !('send' in channel)) return;
    const userId = interaction.user.id;

    setTimeout(async () => {
      const finishedMsg = await tGuild(guildId, 'utility.timer.finished', {
        user: `<@${userId}>`,
        duration: formatted,
      });

      const content = label
        ? `${finishedMsg}\n**Label:** ${label}`
        : finishedMsg;

      await channel.send({ content }).catch(() => {});
    }, durationMs);
  },
};

export default command;
