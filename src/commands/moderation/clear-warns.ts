import { SlashCommandBuilder, PermissionFlagsBits, GuildMember } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { errorEmbed, modEmbed } from '../../core/embed';
import { canModerate } from '../../core/permissions';
import { ensureGuild } from '../../core/database';
import { CATEGORIES } from '../../utils/constants';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('clear-warns')
    .setDescription('Clear warnings for a user')
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
    .addUserOption((o) => o.setName('user').setDescription('The user to clear warnings for').setRequired(true))
    .addIntegerOption((o) => o.setName('id').setDescription('Specific warning ID to remove')),
  category: CATEGORIES.moderation,
  cooldown: 5,
  async execute(interaction, client) {
    const target = interaction.options.getUser('user', true);
    const warningId = interaction.options.getInteger('id');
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

    if (warningId) {
      const warning = await client.db.warning.findFirst({
        where: { id: warningId, guildId, userId: target.id },
      });

      if (!warning) {
        const msg = await tGuild(guildId, 'moderation.warnings.no_warnings');
        await interaction.editReply({ embeds: [errorEmbed(msg)] });
        return;
      }

      await client.db.warning.delete({ where: { id: warningId } });

      await client.db.modCase.create({
        data: {
          guildId,
          userId: target.id,
          moderatorId: interaction.user.id,
          action: 'clear_warns',
          reason: `Cleared warning #${warningId}`,
        },
      });

      await interaction.editReply({
        embeds: [
          modEmbed(
            await tGuild(guildId, 'moderation.clear_warns.success', { count: 1, user: target.tag }),
            [
              { name: 'User', value: `${target} (${target.tag})` },
              { name: 'Moderator', value: `${interaction.user}` },
              { name: 'Warning ID', value: `#${warningId}` },
            ],
          ),
        ],
      });
    } else {
      const result = await client.db.warning.deleteMany({
        where: { guildId, userId: target.id },
      });

      await client.db.modCase.create({
        data: {
          guildId,
          userId: target.id,
          moderatorId: interaction.user.id,
          action: 'clear_warns',
          reason: `Cleared all ${result.count} warnings`,
        },
      });

      await interaction.editReply({
        embeds: [
          modEmbed(
            await tGuild(guildId, 'moderation.clear_warns.success', { count: result.count, user: target.tag }),
            [
              { name: 'User', value: `${target} (${target.tag})` },
              { name: 'Moderator', value: `${interaction.user}` },
              { name: 'Cleared', value: `${result.count} warnings` },
            ],
          ),
        ],
      });
    }
  },
};

export default command;
