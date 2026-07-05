import { SlashCommandBuilder, PermissionFlagsBits, GuildMember } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { errorEmbed, modEmbed } from '../../core/embed';
import { canModerate } from '../../core/permissions';
import { ensureGuild } from '../../core/database';
import { CATEGORIES } from '../../utils/constants';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('deafen')
    .setDescription('Server deafen or undeafen a user in voice')
    .setDefaultMemberPermissions(PermissionFlagsBits.DeafenMembers)
    .addUserOption((o) => o.setName('user').setDescription('The user to deafen/undeafen').setRequired(true)),
  category: CATEGORIES.moderation,
  cooldown: 3,
  async execute(interaction, client) {
    const target = interaction.options.getUser('user', true);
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
      const msg = await tGuild(guildId, 'moderation.deafen.not_in_voice');
      await interaction.editReply({ embeds: [errorEmbed(msg)] });
      return;
    }

    const wasDeafened = targetMember.voice.serverDeaf;
    const reason = wasDeafened ? 'Undeafened by moderator' : 'Deafened by moderator';

    await targetMember.voice.setDeaf(!wasDeafened, reason);

    const action = wasDeafened ? 'undeafen' : 'deafen';
    const title = wasDeafened ? 'Server Undeafen' : 'Server Deafen';
    const translationKey = wasDeafened ? 'moderation.deafen.undeafen' : 'moderation.deafen.success';

    await ensureGuild(guildId);
    await client.db.modCase.create({
      data: {
        guildId,
        userId: target.id,
        moderatorId: interaction.user.id,
        action,
        reason,
      },
    });

    await interaction.editReply({
      embeds: [
        modEmbed(await tGuild(guildId, translationKey, { user: target.tag }), [
          { name: 'User', value: `${target} (${target.tag})` },
          { name: 'Moderator', value: `${interaction.user}` },
        ]),
      ],
    });
  },
};

export default command;
