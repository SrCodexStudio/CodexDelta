import { SlashCommandBuilder, PermissionFlagsBits, GuildMember } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { successEmbed, errorEmbed, modEmbed } from '../../core/embed';
import { canModerate, isOwner } from '../../core/permissions';
import { ensureGuild } from '../../core/database';
import { CATEGORIES } from '../../utils/constants';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('ban')
    .setDescription('Ban a user from the server')
    .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers)
    .addUserOption((o) => o.setName('user').setDescription('The user to ban').setRequired(true))
    .addStringOption((o) => o.setName('reason').setDescription('Reason for the ban').setMaxLength(512))
    .addIntegerOption((o) =>
      o.setName('days').setDescription('Days of messages to delete (0-7)').setMinValue(0).setMaxValue(7),
    ),
  category: CATEGORIES.moderation,
  async execute(interaction, client) {
    const target = interaction.options.getUser('user', true);
    const reason = interaction.options.getString('reason') ?? 'No reason provided';
    const days = interaction.options.getInteger('days') ?? 1;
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

    if (targetMember && !canModerate(member, targetMember)) {
      const msg = await tGuild(guildId, 'common.cannot_moderate');
      await interaction.editReply({ embeds: [errorEmbed(msg)] });
      return;
    }

    await target
      .send({
        embeds: [
          modEmbed(
            await tGuild(guildId, 'moderation.ban.dm', { server: interaction.guild!.name, reason }),
            [],
          ),
        ],
      })
      .catch(() => {});

    await interaction.guild!.members.ban(target, {
      reason: `${interaction.user.tag}: ${reason}`,
      deleteMessageSeconds: days * 86400,
    });

    await ensureGuild(guildId);
    await client.db.modCase.create({
      data: {
        guildId,
        userId: target.id,
        moderatorId: interaction.user.id,
        action: 'ban',
        reason,
      },
    });

    const msg = await tGuild(guildId, 'moderation.ban.success', { user: target.tag, reason });
    await interaction.editReply({
      embeds: [
        modEmbed('Ban', [
          { name: 'User', value: `${target} (${target.tag})` },
          { name: 'Moderator', value: `${interaction.user}` },
          { name: 'Reason', value: reason },
        ]),
      ],
    });
  },
};

export default command;
