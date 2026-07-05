import { SlashCommandBuilder, PermissionFlagsBits, TextChannel } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { successEmbed } from '../../core/embed';
import { ensureGuild } from '../../core/database';
import { CATEGORIES } from '../../utils/constants';

function formatDuration(seconds: number): string {
  if (seconds >= 3600) {
    const hours = Math.floor(seconds / 3600);
    return `${hours}h`;
  }
  if (seconds >= 60) {
    const minutes = Math.floor(seconds / 60);
    return `${minutes}m`;
  }
  return `${seconds}s`;
}

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('slowmode')
    .setDescription('Set the slowmode for a channel')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels)
    .addIntegerOption((o) =>
      o
        .setName('seconds')
        .setDescription('Slowmode duration in seconds (0 to disable)')
        .setMinValue(0)
        .setMaxValue(21600)
        .setRequired(true),
    ),
  category: CATEGORIES.moderation,
  cooldown: 3,
  async execute(interaction, client) {
    const seconds = interaction.options.getInteger('seconds', true);
    const guildId = interaction.guild!.id;

    await interaction.deferReply();

    const channel = interaction.channel as TextChannel;
    await channel.setRateLimitPerUser(seconds, `Set by ${interaction.user.tag}`);

    await ensureGuild(guildId);
    await client.db.modCase.create({
      data: {
        guildId,
        userId: interaction.user.id,
        moderatorId: interaction.user.id,
        action: 'slowmode',
        reason: seconds === 0 ? 'Slowmode disabled' : `Slowmode set to ${formatDuration(seconds)}`,
      },
    });

    let msg: string;
    if (seconds === 0) {
      msg = await tGuild(guildId, 'moderation.slowmode.disabled', { channel: `${channel}` });
    } else {
      msg = await tGuild(guildId, 'moderation.slowmode.success', {
        duration: formatDuration(seconds),
        channel: `${channel}`,
      });
    }

    await interaction.editReply({ embeds: [successEmbed(msg)] });
  },
};

export default command;
