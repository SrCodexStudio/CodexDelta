import { SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { successEmbed, errorEmbed } from '../../core/embed';
import { ensureGuild, db } from '../../core/database';
import { CATEGORIES } from '../../utils/constants';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('welcome-embed')
    .setDescription('Configure the welcome embed appearance')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addStringOption((o) => o.setName('color').setDescription('Embed color in hex format (e.g. #FF5733)'))
    .addStringOption((o) => o.setName('image').setDescription('Embed image URL')),
  category: CATEGORIES.welcome,
  async execute(interaction) {
    await interaction.deferReply();
    const guildId = interaction.guild!.id;
    await ensureGuild(guildId);

    const color = interaction.options.getString('color');
    const image = interaction.options.getString('image');

    if (!color && !image) {
      const text = await tGuild(guildId, 'welcome.config.message');
      await interaction.editReply({ embeds: [errorEmbed(text)] });
      return;
    }

    const updateData: Record<string, unknown> = {};

    if (color) {
      const hexPattern = /^#[0-9A-Fa-f]{6}$/;
      if (!hexPattern.test(color)) {
        await interaction.editReply({ embeds: [errorEmbed('Invalid hex color. Use format: `#FF5733`')] });
        return;
      }
      updateData.welcomeEmbedColor = color;
    }

    if (image) {
      updateData.welcomeEmbedImage = image;
    }

    await db.welcomeConfig.upsert({
      where: { guildId },
      update: updateData,
      create: { guildId, ...updateData } as never,
    });

    const text = await tGuild(guildId, 'welcome.config.message');
    await interaction.editReply({ embeds: [successEmbed(text)] });
  },
};

export default command;
