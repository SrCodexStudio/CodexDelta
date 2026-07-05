import { SlashCommandBuilder, PermissionFlagsBits, TextChannel } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { successEmbed } from '../../core/embed';
import { ensureGuild } from '../../core/database';
import { CATEGORIES } from '../../utils/constants';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('lock')
    .setDescription('Lock a channel to prevent members from sending messages')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels)
    .addStringOption((o) => o.setName('reason').setDescription('Reason for locking the channel').setMaxLength(512)),
  category: CATEGORIES.moderation,
  cooldown: 3,
  async execute(interaction, client) {
    const reason = interaction.options.getString('reason');
    const guildId = interaction.guild!.id;

    await interaction.deferReply();

    const channel = interaction.channel as TextChannel;

    await channel.permissionOverwrites.edit(interaction.guild!.roles.everyone, {
      SendMessages: false,
    });

    await ensureGuild(guildId);
    await client.db.modCase.create({
      data: {
        guildId,
        userId: interaction.user.id,
        moderatorId: interaction.user.id,
        action: 'lock',
        reason: reason ?? 'No reason provided',
      },
    });

    let description = await tGuild(guildId, 'moderation.lock.success', { channel: `${channel}` });

    if (reason) {
      const reasonDisplay = await tGuild(guildId, 'moderation.lock.reason_display', { reason });
      description += `\n${reasonDisplay}`;
    }

    await interaction.editReply({ embeds: [successEmbed(description)] });
  },
};

export default command;
