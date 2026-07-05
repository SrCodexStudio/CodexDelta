import { SlashCommandBuilder, PermissionFlagsBits, GuildMember } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { errorEmbed, modEmbed } from '../../core/embed';
import { canModerate } from '../../core/permissions';
import { ensureGuild } from '../../core/database';
import { CATEGORIES } from '../../utils/constants';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('softban')
    .setDescription('Ban and immediately unban a user to delete their messages')
    .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers)
    .addUserOption((o) => o.setName('user').setDescription('The user to softban').setRequired(true))
    .addIntegerOption((o) =>
      o.setName('days').setDescription('Days of messages to delete (1-7)').setMinValue(1).setMaxValue(7),
    )
    .addStringOption((o) => o.setName('reason').setDescription('Reason for the softban').setMaxLength(512)),
  category: CATEGORIES.moderation,
  cooldown: 3,
  async execute(interaction, client) {
    const target = interaction.options.getUser('user', true);
    const days = interaction.options.getInteger('days') ?? 1;
    const reason = interaction.options.getString('reason') ?? 'No reason provided';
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
          modEmbed('Softban', [
            { name: 'Server', value: interaction.guild!.name },
            { name: 'Reason', value: reason },
          ]),
        ],
      })
      .catch(() => {});

    await interaction.guild!.members.ban(target, {
      reason: `${interaction.user.tag}: ${reason}`,
      deleteMessageSeconds: days * 86400,
    });

    await interaction.guild!.members.unban(target.id, 'Softban');

    await ensureGuild(guildId);
    await client.db.modCase.create({
      data: {
        guildId,
        userId: target.id,
        moderatorId: interaction.user.id,
        action: 'softban',
        reason,
      },
    });

    const msg = await tGuild(guildId, 'moderation.softban.success', { user: target.tag, reason });

    await interaction.editReply({
      embeds: [
        modEmbed('Softban', [
          { name: 'User', value: `${target} (${target.tag})` },
          { name: 'Moderator', value: `${interaction.user}` },
          { name: 'Reason', value: reason },
          { name: 'Messages Deleted', value: `${days} day(s)` },
        ]).setDescription(msg),
      ],
    });
  },
};

export default command;
