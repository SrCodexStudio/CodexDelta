import { SlashCommandBuilder, PermissionFlagsBits, GuildMember, ChannelType } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { errorEmbed, modEmbed } from '../../core/embed';
import { canModerate } from '../../core/permissions';
import { ensureGuild } from '../../core/database';
import { CATEGORIES } from '../../utils/constants';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('move')
    .setDescription('Move a user to another voice channel')
    .setDefaultMemberPermissions(PermissionFlagsBits.MoveMembers)
    .addUserOption((o) => o.setName('user').setDescription('The user to move').setRequired(true))
    .addChannelOption((o) =>
      o
        .setName('channel')
        .setDescription('The voice channel to move to')
        .addChannelTypes(ChannelType.GuildVoice, ChannelType.GuildStageVoice)
        .setRequired(true),
    ),
  category: CATEGORIES.moderation,
  cooldown: 3,
  async execute(interaction, client) {
    const target = interaction.options.getUser('user', true);
    const channel = interaction.options.getChannel('channel', true);
    const guildId = interaction.guild!.id;

    await interaction.deferReply();

    const member = interaction.member as GuildMember;
    const targetMember = await interaction.guild!.members.fetch(target.id).catch(() => null);

    if (target.id === interaction.user.id) {
      const msg = await tGuild(guildId, 'common.cannot_self');
      await interaction.editReply({ embeds: [errorEmbed(msg)] });
      return;
    }

    if (target.id === interaction.guild!.ownerId) {
      const msg = await tGuild(guildId, 'common.cannot_owner');
      await interaction.editReply({ embeds: [errorEmbed(msg)] });
      return;
    }

    if (!targetMember) {
      const msg = await tGuild(guildId, 'common.user_not_found');
      await interaction.editReply({ embeds: [errorEmbed(msg)] });
      return;
    }

    if (!canModerate(member, targetMember)) {
      const msg = await tGuild(guildId, 'common.cannot_moderate');
      await interaction.editReply({ embeds: [errorEmbed(msg)] });
      return;
    }

    if (!targetMember.voice.channel) {
      const msg = await tGuild(guildId, 'moderation.move.not_in_voice');
      await interaction.editReply({ embeds: [errorEmbed(msg)] });
      return;
    }

    await targetMember.voice.setChannel(channel.id);

    await ensureGuild(guildId);
    await client.db.modCase.create({
      data: {
        guildId,
        userId: target.id,
        moderatorId: interaction.user.id,
        action: 'move',
        reason: `Moved to ${channel.name ?? 'Unknown'}`,
      },
    });

    await interaction.editReply({
      embeds: [
        modEmbed(await tGuild(guildId, 'moderation.move.success', { user: target.tag, channel: channel.name ?? 'Unknown' }), [
          { name: 'User', value: `${target} (${target.tag})` },
          { name: 'Moderator', value: `${interaction.user}` },
          { name: 'Channel', value: `${channel}` },
        ]),
      ],
    });
  },
};

export default command;
