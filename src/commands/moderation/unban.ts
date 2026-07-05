import { SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { errorEmbed, modEmbed } from '../../core/embed';
import { ensureGuild } from '../../core/database';
import { CATEGORIES } from '../../utils/constants';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('unban')
    .setDescription('Unban a user from the server')
    .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers)
    .addStringOption((o) =>
      o.setName('user_id').setDescription('The ID of the user to unban').setRequired(true),
    )
    .addStringOption((o) => o.setName('reason').setDescription('Reason for the unban').setMaxLength(512)),
  category: CATEGORIES.moderation,
  cooldown: 3,
  async execute(interaction, client) {
    const userId = interaction.options.getString('user_id', true);
    const reason = interaction.options.getString('reason') ?? 'No reason provided';
    const guildId = interaction.guild!.id;

    await interaction.deferReply();

    const ban = await interaction.guild!.bans.fetch(userId).catch(() => null);

    if (!ban) {
      const msg = await tGuild(guildId, 'moderation.unban.not_banned');
      await interaction.editReply({ embeds: [errorEmbed(msg)] });
      return;
    }

    await interaction.guild!.members.unban(userId, `${interaction.user.tag}: ${reason}`);

    const target = await client.users.fetch(userId).catch(() => null);

    await ensureGuild(guildId);
    await client.db.modCase.create({
      data: {
        guildId,
        userId,
        moderatorId: interaction.user.id,
        action: 'unban',
        reason,
      },
    });

    const displayName = target ? target.tag : userId;
    const displayMention = target ? `${target} (${target.tag})` : userId;

    await interaction.editReply({
      embeds: [
        modEmbed(await tGuild(guildId, 'moderation.unban.success', { user: displayName }), [
          { name: 'User', value: displayMention },
          { name: 'Moderator', value: `${interaction.user}` },
          { name: 'Reason', value: reason },
        ]),
      ],
    });
  },
};

export default command;
