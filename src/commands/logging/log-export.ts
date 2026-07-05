import { SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { successEmbed } from '../../core/embed';
import { ensureGuild, db } from '../../core/database';
import { CATEGORIES } from '../../utils/constants';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('log-export')
    .setDescription('Export mod cases as a JSON file')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addUserOption((o) =>
      o.setName('user').setDescription('Filter cases by user (optional)').setRequired(false),
    ),
  category: CATEGORIES.logging,
  async execute(interaction) {
    await interaction.deferReply();
    const guildId = interaction.guild!.id;
    await ensureGuild(guildId);

    const user = interaction.options.getUser('user');

    const where: { guildId: string; userId?: string } = { guildId };
    if (user) {
      where.userId = user.id;
    }

    const cases = await db.modCase.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });

    const json = JSON.stringify(cases, null, 2);
    const buffer = Buffer.from(json, 'utf-8');

    const msg = await tGuild(guildId, 'logging.export.success', { count: cases.length });

    await interaction.editReply({
      embeds: [successEmbed(msg)],
      files: [{ attachment: buffer, name: 'modcases.json' }],
    });
  },
};

export default command;
