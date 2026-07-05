import { SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { errorEmbed, createEmbed } from '../../core/embed';
import { CATEGORIES, COLORS } from '../../utils/constants';
import { paginate } from '../../utils/pagination';
import { chunk } from '../../utils/helpers';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('warnings')
    .setDescription('View warnings for a user')
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
    .addUserOption((o) => o.setName('user').setDescription('The user to check warnings for').setRequired(true)),
  category: CATEGORIES.moderation,
  cooldown: 5,
  async execute(interaction, client) {
    const target = interaction.options.getUser('user', true);
    const guildId = interaction.guild!.id;

    await interaction.deferReply();

    const warnings = await client.db.warning.findMany({
      where: { guildId, userId: target.id },
      orderBy: { createdAt: 'desc' },
    });

    if (warnings.length === 0) {
      const msg = await tGuild(guildId, 'moderation.warnings.no_warnings');
      await interaction.editReply({ embeds: [errorEmbed(msg)] });
      return;
    }

    const title = await tGuild(guildId, 'moderation.warnings.title', { user: target.tag });
    const chunks = chunk(warnings, 5);

    const pages = await Promise.all(
      chunks.map(async (group, index) => {
        const entries = await Promise.all(
          group.map((w) =>
            tGuild(guildId, 'moderation.warnings.entry', {
              id: w.id,
              mod: w.moderatorId,
              date: `<t:${Math.floor(w.createdAt.getTime() / 1000)}:R>`,
              reason: w.reason,
            }),
          ),
        );

        return createEmbed(COLORS.moderation)
          .setTitle(title)
          .setDescription(entries.join('\n\n'))
          .setFooter({ text: `Page ${index + 1}/${chunks.length} | ${warnings.length} total warnings` });
      }),
    );

    await paginate(interaction, pages);
  },
};

export default command;
