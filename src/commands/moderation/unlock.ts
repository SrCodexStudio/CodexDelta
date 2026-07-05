import { SlashCommandBuilder, PermissionFlagsBits, TextChannel } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { successEmbed } from '../../core/embed';
import { ensureGuild } from '../../core/database';
import { CATEGORIES } from '../../utils/constants';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('unlock')
    .setDescription('Unlock a channel to allow members to send messages again')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels)
    .addStringOption((o) =>
      o.setName('reason').setDescription('Reason for unlocking the channel').setMaxLength(512),
    ),
  category: CATEGORIES.moderation,
  cooldown: 3,
  async execute(interaction, client) {
    const reason = interaction.options.getString('reason');
    const guildId = interaction.guild!.id;

    await interaction.deferReply();

    const channel = interaction.channel as TextChannel;

    await channel.permissionOverwrites.edit(interaction.guild!.roles.everyone, {
      SendMessages: null,
    });

    await ensureGuild(guildId);
    await client.db.modCase.create({
      data: {
        guildId,
        userId: interaction.user.id,
        moderatorId: interaction.user.id,
        action: 'unlock',
        reason: reason ?? 'No reason provided',
      },
    });

    const msg = await tGuild(guildId, 'moderation.unlock.success', { channel: `${channel}` });
    await interaction.editReply({ embeds: [successEmbed(msg)] });
  },
};

export default command;
