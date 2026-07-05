import { SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { errorEmbed, createEmbed } from '../../core/embed';
import { ensureGuild, db } from '../../core/database';
import { CATEGORIES, EMOJIS } from '../../utils/constants';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('welcome-test')
    .setDescription('Preview the current welcome message')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
  category: CATEGORIES.welcome,
  async execute(interaction) {
    await interaction.deferReply();
    const guildId = interaction.guild!.id;
    await ensureGuild(guildId);

    const config = await db.welcomeConfig.findUnique({ where: { guildId } });

    if (!config || !config.welcomeEnabled) {
      const text = await tGuild(guildId, 'welcome.config.disabled');
      await interaction.editReply({ embeds: [errorEmbed(text)] });
      return;
    }

    const preview = config.welcomeMessage
      .replace(/{user}/g, `${interaction.user}`)
      .replace(/{server}/g, interaction.guild!.name)
      .replace(/{count}/g, `${interaction.guild!.memberCount}`);

    const testText = await tGuild(guildId, 'welcome.config.test');
    const embed = createEmbed(config.welcomeEmbedColor as `#${string}`)
      .setDescription(`${EMOJIS.welcome} ${preview}`);

    if (config.welcomeEmbedImage) {
      embed.setImage(config.welcomeEmbedImage);
    }

    await interaction.editReply({ content: testText, embeds: [embed] });
  },
};

export default command;
