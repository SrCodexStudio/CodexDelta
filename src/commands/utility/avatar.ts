import { SlashCommandBuilder } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { createEmbed } from '../../core/embed';
import { COLORS, CATEGORIES } from '../../utils/constants';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('avatar')
    .setDescription('Display a user\'s avatar in full size')
    .addUserOption((o) =>
      o.setName('user').setDescription('The user whose avatar to show'),
    )
    .addBooleanOption((o) =>
      o.setName('server-avatar').setDescription('Show the server-specific avatar instead'),
    ),
  category: CATEGORIES.utility,
  cooldown: 5,
  async execute(interaction) {
    const guildId = interaction.guild!.id;
    await interaction.deferReply();

    const targetUser = interaction.options.getUser('user') ?? interaction.user;
    const useServerAvatar = interaction.options.getBoolean('server-avatar') ?? false;

    let avatarUrl: string;

    if (useServerAvatar) {
      const member = await interaction.guild!.members.fetch(targetUser.id).catch(() => null);
      avatarUrl = member
        ? member.displayAvatarURL({ size: 4096 })
        : targetUser.displayAvatarURL({ size: 4096 });
    } else {
      avatarUrl = targetUser.displayAvatarURL({ size: 4096 });
    }

    const title = await tGuild(guildId, 'utility.avatar.title', { user: targetUser.username });

    const embed = createEmbed(COLORS.info)
      .setTitle(title)
      .setImage(avatarUrl);

    await interaction.editReply({ embeds: [embed] });
  },
};

export default command;
