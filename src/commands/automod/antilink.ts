import { SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { successEmbed } from '../../core/embed';
import { ensureGuild, db } from '../../core/database';
import { CATEGORIES } from '../../utils/constants';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('antilink')
    .setDescription('Enable or disable anti-link protection')
    .addBooleanOption((o) =>
      o.setName('enable').setDescription('Enable or disable anti-link').setRequired(true),
    )
    .addStringOption((o) =>
      o
        .setName('action')
        .setDescription('Action to take when a link is detected')
        .addChoices(
          { name: 'Delete', value: 'delete' },
          { name: 'Warn', value: 'warn' },
          { name: 'Mute', value: 'mute' },
        ),
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
  category: CATEGORIES.automod,
  async execute(interaction) {
    await interaction.deferReply();
    const guildId = interaction.guild!.id;
    await ensureGuild(guildId);

    const enable = interaction.options.getBoolean('enable', true);
    const action = interaction.options.getString('action');

    const updateData: Record<string, unknown> = { antiLinkEnabled: enable };
    if (action !== null) updateData.antiLinkAction = action;

    await db.autoModConfig.upsert({
      where: { guildId },
      update: updateData,
      create: { guildId, ...updateData },
    });

    const message = enable
      ? await tGuild(guildId, 'automod.antilink.enabled')
      : await tGuild(guildId, 'automod.antilink.disabled');

    await interaction.editReply({ embeds: [successEmbed(message)] });
  },
};

export default command;
