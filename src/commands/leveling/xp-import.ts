import { SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { successEmbed, errorEmbed } from '../../core/embed';
import { ensureGuild } from '../../core/database';
import { CATEGORIES, EMOJIS } from '../../utils/constants';

interface XpEntry {
  userId: string;
  xp: number;
  level: number;
}

function isValidXpEntry(entry: unknown): entry is XpEntry {
  if (typeof entry !== 'object' || entry === null) return false;
  const obj = entry as Record<string, unknown>;
  return (
    typeof obj.userId === 'string' &&
    typeof obj.xp === 'number' &&
    typeof obj.level === 'number'
  );
}

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('xp-import')
    .setDescription('Import XP data from JSON text')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addStringOption((o) =>
      o
        .setName('data')
        .setDescription('JSON text: [{"userId":"123","xp":100,"level":5}]')
        .setRequired(true),
    ),
  category: CATEGORIES.leveling,
  async execute(interaction, client) {
    const guildId = interaction.guild!.id;
    await interaction.deferReply();
    await ensureGuild(guildId);

    const jsonText = interaction.options.getString('data', true);

    let parsed: unknown;
    try {
      parsed = JSON.parse(jsonText);
    } catch {
      const msg = await tGuild(guildId, 'common.error');
      await interaction.editReply({ embeds: [errorEmbed(`${msg} -- Invalid JSON format.`)] });
      return;
    }

    if (!Array.isArray(parsed)) {
      const msg = await tGuild(guildId, 'common.error');
      await interaction.editReply({ embeds: [errorEmbed(`${msg} -- Data must be a JSON array.`)] });
      return;
    }

    const entries: XpEntry[] = [];
    for (const item of parsed) {
      if (!isValidXpEntry(item)) {
        const msg = await tGuild(guildId, 'common.error');
        await interaction.editReply({
          embeds: [errorEmbed(`${msg} -- Each entry must have userId (string), xp (number), level (number).`)],
        });
        return;
      }
      entries.push(item);
    }

    if (entries.length === 0) {
      const msg = await tGuild(guildId, 'common.error');
      await interaction.editReply({ embeds: [errorEmbed(`${msg} -- Empty array provided.`)] });
      return;
    }

    let imported = 0;
    for (const entry of entries) {
      await client.db.guildMember.upsert({
        where: { guildId_userId: { guildId, userId: entry.userId } },
        create: {
          guildId,
          userId: entry.userId,
          xp: entry.xp,
          level: entry.level,
        },
        update: {
          xp: entry.xp,
          level: entry.level,
        },
      });
      imported++;
    }

    await interaction.editReply({
      embeds: [successEmbed(`${EMOJIS.success} Successfully imported **${imported}** member(s).`)],
    });
  },
};

export default command;
