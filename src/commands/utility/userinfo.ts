import { SlashCommandBuilder } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { createEmbed } from '../../core/embed';
import { COLORS, CATEGORIES } from '../../utils/constants';
import { relativeTimestamp, fullTimestamp } from '../../utils/time';
import { truncate } from '../../utils/helpers';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('userinfo')
    .setDescription('Display detailed information about a user')
    .addUserOption((o) =>
      o.setName('user').setDescription('The user to inspect'),
    ),
  category: CATEGORIES.utility,
  cooldown: 5,
  async execute(interaction) {
    const guildId = interaction.guild!.id;
    await interaction.deferReply();

    const targetUser = interaction.options.getUser('user') ?? interaction.user;
    const member = await interaction.guild!.members.fetch(targetUser.id).catch(() => null);

    const title = await tGuild(guildId, 'utility.userinfo.title', { user: targetUser.username });
    const idLabel = await tGuild(guildId, 'utility.userinfo.id');
    const createdLabel = await tGuild(guildId, 'utility.userinfo.created');
    const joinedLabel = await tGuild(guildId, 'utility.userinfo.joined');
    const boosterLabel = await tGuild(guildId, 'utility.userinfo.booster');
    const notBoostingText = await tGuild(guildId, 'utility.userinfo.not_boosting');

    const embed = createEmbed(COLORS.info)
      .setTitle(title)
      .setThumbnail(targetUser.displayAvatarURL({ size: 256 }))
      .addFields(
        { name: idLabel, value: `\`${targetUser.id}\``, inline: true },
        { name: createdLabel, value: `${fullTimestamp(targetUser.createdAt)}\n${relativeTimestamp(targetUser.createdAt)}`, inline: true },
      );

    if (member) {
      embed.addFields(
        { name: joinedLabel, value: member.joinedAt ? `${fullTimestamp(member.joinedAt)}\n${relativeTimestamp(member.joinedAt)}` : 'Unknown', inline: true },
      );

      const roles = member.roles.cache
        .filter((r) => r.id !== interaction.guild!.id)
        .sort((a, b) => b.position - a.position);

      const rolesLabel = await tGuild(guildId, 'utility.userinfo.roles', { count: roles.size });

      const maxDisplay = 10;
      const displayed = roles.first(maxDisplay).map((r) => `${r}`);
      const remaining = roles.size - maxDisplay;
      const rolesValue = roles.size > 0
        ? truncate(displayed.join(', ') + (remaining > 0 ? ` and ${remaining} more` : ''), 1024)
        : 'None';

      embed.addFields(
        { name: rolesLabel, value: rolesValue, inline: false },
      );

      const boostValue = member.premiumSince
        ? `${fullTimestamp(member.premiumSince)}\n${relativeTimestamp(member.premiumSince)}`
        : notBoostingText;

      embed.addFields(
        { name: boosterLabel, value: boostValue, inline: true },
      );

      if (member.displayColor) {
        embed.setColor(member.displayColor);
      }
    }

    await interaction.editReply({ embeds: [embed] });
  },
};

export default command;
