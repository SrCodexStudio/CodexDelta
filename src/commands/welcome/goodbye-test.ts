import { SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { errorEmbed, createEmbed } from '../../core/embed';
import { ensureGuild, db } from '../../core/database';
import { CATEGORIES, EMOJIS } from '../../utils/constants';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('goodbye-test')
    .setDescription('Preview the current goodbye message')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
  category: CATEGORIES.welcome,
  async execute(interaction) {
    await interaction.deferReply();
    const guildId = interaction.guild!.id;
    await ensureGuild(guildId);

    const config = await db.welcomeConfig.findUnique({ where: { guildId } });

    if (!config || !config.goodbyeEnabled) {
      const text = await tGuild(guildId, 'welcome.goodbye.disabled');
      await interaction.editReply({ embeds: [errorEmbed(text)] });
      return;
    }

    const preview = config.goodbyeMessage
      .replace(/{user}/g, `${interaction.user}`)
      .replace(/{server}/g, interaction.guild!.name)
      .replace(/{count}/g, `${interaction.guild!.memberCount}`);

    const testText = await tGuild(guildId, 'welcome.goodbye.test');
    const embed = createEmbed()
      .setDescription(`${EMOJIS.goodbye} ${preview}`);

    await interaction.editReply({ content: testText, embeds: [embed] });
  },
};

export default command;
