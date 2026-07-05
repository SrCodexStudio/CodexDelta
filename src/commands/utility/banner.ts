import { SlashCommandBuilder } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { createEmbed, errorEmbed } from '../../core/embed';
import { COLORS, CATEGORIES } from '../../utils/constants';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('banner')
    .setDescription('Display a user\'s banner in full size')
    .addUserOption((o) =>
      o.setName('user').setDescription('The user whose banner to show'),
    ),
  category: CATEGORIES.utility,
  cooldown: 5,
  async execute(interaction, client) {
    const guildId = interaction.guild!.id;
    await interaction.deferReply();

    const targetUser = interaction.options.getUser('user') ?? interaction.user;
    const fetchedUser = await client.users.fetch(targetUser.id, { force: true });

    const bannerUrl = fetchedUser.bannerURL({ size: 4096 });

    if (!bannerUrl) {
      const noBannerText = await tGuild(guildId, 'utility.banner.no_banner');
      await interaction.editReply({ embeds: [errorEmbed(noBannerText)] });
      return;
    }

    const title = await tGuild(guildId, 'utility.banner.title', { user: fetchedUser.username });

    const embed = createEmbed(COLORS.info)
      .setTitle(title)
      .setImage(bannerUrl);

    await interaction.editReply({ embeds: [embed] });
  },
};

export default command;
