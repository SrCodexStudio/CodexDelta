import { SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild, isValidLanguage } from '../../core/i18n';
import { successEmbed, errorEmbed } from '../../core/embed';
import { ensureGuild, db } from '../../core/database';
import { CATEGORIES } from '../../utils/constants';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('language')
    .setDescription('Set the bot language for this server')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addStringOption((o) =>
      o
        .setName('language')
        .setDescription('The language to set')
        .setRequired(true)
        .addChoices(
          { name: 'English', value: 'en' },
          { name: 'Español', value: 'es' },
        ),
    ),
  category: CATEGORIES.config,
  async execute(interaction) {
    await interaction.deferReply();

    const guildId = interaction.guild!.id;
    const lang = interaction.options.getString('language', true);

    if (!isValidLanguage(lang)) {
      const msg = await tGuild(guildId, 'config.language.invalid');
      await interaction.editReply({ embeds: [errorEmbed(msg)] });
      return;
    }

    await ensureGuild(guildId);

    await db.guild.update({
      where: { id: guildId },
      data: { language: lang },
    });

    const msg = await tGuild(guildId, 'config.language.success', { language: lang });
    await interaction.editReply({ embeds: [successEmbed(msg)] });
  },
};

export default command;
