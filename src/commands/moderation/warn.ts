import { SlashCommandBuilder, PermissionFlagsBits, GuildMember } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { errorEmbed, modEmbed } from '../../core/embed';
import { canModerate } from '../../core/permissions';
import { ensureGuild } from '../../core/database';
import { CATEGORIES } from '../../utils/constants';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('warn')
    .setDescription('Warn a user')
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
    .addUserOption((o) => o.setName('user').setDescription('The user to warn').setRequired(true))
    .addStringOption((o) => o.setName('reason').setDescription('Reason for the warning').setMaxLength(512)),
  category: CATEGORIES.moderation,
  cooldown: 3,
  async execute(interaction, client) {
    const target = interaction.options.getUser('user', true);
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

    await ensureGuild(guildId);

    await client.db.warning.create({
      data: {
        guildId,
        userId: target.id,
        moderatorId: interaction.user.id,
        reason,
      },
    });

    await client.db.modCase.create({
      data: {
        guildId,
        userId: target.id,
        moderatorId: interaction.user.id,
        action: 'warn',
        reason,
      },
    });

    const count = await client.db.warning.count({
      where: { guildId, userId: target.id },
    });

    await target
      .send({
        embeds: [
          modEmbed(
            await tGuild(guildId, 'moderation.warn.dm', { server: interaction.guild!.name, reason }),
            [],
          ),
        ],
      })
      .catch(() => {});

    await interaction.editReply({
      embeds: [
        modEmbed(
          await tGuild(guildId, 'moderation.warn.success', { user: target.tag, reason, count }),
          [
            { name: 'User', value: `${target} (${target.tag})` },
            { name: 'Moderator', value: `${interaction.user}` },
            { name: 'Reason', value: reason },
            { name: 'Total Warnings', value: `${count}` },
          ],
        ),
      ],
    });
  },
};

export default command;
