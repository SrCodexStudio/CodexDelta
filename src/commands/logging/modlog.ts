import { SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { createEmbed, infoEmbed } from '../../core/embed';
import { ensureGuild, db } from '../../core/database';
import { CATEGORIES, COLORS } from '../../utils/constants';
import { paginate } from '../../utils/pagination';
import { fullTimestamp } from '../../utils/time';
import { chunk } from '../../utils/helpers';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('modlog')
    .setDescription('View mod cases for a user')
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
    .addUserOption((o) =>
      o.setName('user').setDescription('The user to view cases for').setRequired(true),
    ),
  category: CATEGORIES.logging,
  async execute(interaction) {
    await interaction.deferReply();
    const guildId = interaction.guild!.id;
    await ensureGuild(guildId);

    const user = interaction.options.getUser('user', true);

    const cases = await db.modCase.findMany({
      where: { guildId, userId: user.id },
      orderBy: { createdAt: 'desc' },
    });

    if (cases.length === 0) {
      const msg = await tGuild(guildId, 'logging.case.not_found');
      await interaction.editReply({ embeds: [infoEmbed(msg)] });
      return;
    }

    const title = await tGuild(guildId, 'logging.case.list_title', { user: user.tag });

    const chunks = chunk(cases, 5);
    const pages = await Promise.all(
      chunks.map(async (group) => {
        const entries: string[] = [];
        for (const c of group) {
          const entry = await tGuild(guildId, 'logging.case.entry', {
            id: c.id,
            action: c.action,
            mod: c.moderatorId,
            date: fullTimestamp(c.createdAt),
            reason: c.reason,
          });
          entries.push(entry);
        }
        return createEmbed(COLORS.log).setTitle(title).setDescription(entries.join('\n\n'));
      }),
    );

    await paginate(interaction, pages);
  },
};

export default command;
