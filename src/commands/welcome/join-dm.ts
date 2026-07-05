import { SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { successEmbed } from '../../core/embed';
import { ensureGuild, db } from '../../core/database';
import { CATEGORIES } from '../../utils/constants';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('join-dm')
    .setDescription('Enable/disable welcome DMs sent to new members')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addBooleanOption((o) => o.setName('enable').setDescription('Enable or disable welcome DMs').setRequired(true))
    .addStringOption((o) => o.setName('message').setDescription('Custom DM message ({user}, {server})')),
  category: CATEGORIES.welcome,
  async execute(interaction) {
    await interaction.deferReply();
    const guildId = interaction.guild!.id;
    await ensureGuild(guildId);

    const enable = interaction.options.getBoolean('enable', true);
    const message = interaction.options.getString('message');

    const updateData: Record<string, unknown> = {
      welcomeDmEnabled: enable,
    };

    if (message) {
      updateData.welcomeDmMessage = message;
    }

    await db.welcomeConfig.upsert({
      where: { guildId },
      update: updateData,
      create: { guildId, ...updateData } as never,
    });

    if (enable) {
      const text = await tGuild(guildId, 'welcome.dm.enabled');
      await interaction.editReply({ embeds: [successEmbed(text)] });
    } else {
      const text = await tGuild(guildId, 'welcome.dm.disabled');
      await interaction.editReply({ embeds: [successEmbed(text)] });
    }

    if (message) {
      const text = await tGuild(guildId, 'welcome.dm.message');
      await interaction.followUp({ embeds: [successEmbed(text)] });
    }
  },
};

export default command;
