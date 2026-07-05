import { SlashCommandBuilder, PermissionFlagsBits, AttachmentBuilder } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { successEmbed, errorEmbed } from '../../core/embed';
import { ensureGuild } from '../../core/database';
import { CATEGORIES, EMOJIS } from '../../utils/constants';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('xp-export')
    .setDescription('Export all XP data as a JSON file')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
  category: CATEGORIES.leveling,
  async execute(interaction, client) {
    const guildId = interaction.guild!.id;
    await interaction.deferReply();
    await ensureGuild(guildId);

    const members = await client.db.guildMember.findMany({
      where: { guildId },
      orderBy: { xp: 'desc' },
    });

    if (members.length === 0) {
      const msg = await tGuild(guildId, 'common.error');
      await interaction.editReply({ embeds: [errorEmbed(`${msg} -- No XP data to export.`)] });
      return;
    }

    const exportData = members.map((m) => ({
      userId: m.userId,
      xp: m.xp,
      level: m.level,
      messages: m.messages,
    }));

    const jsonStr = JSON.stringify(exportData, null, 2);
    const attachment = new AttachmentBuilder(Buffer.from(jsonStr), {
      name: 'xp-data.json',
    });

    await interaction.editReply({
      embeds: [successEmbed(`${EMOJIS.success} Exported **${members.length}** member(s).`)],
      files: [attachment],
    });
  },
};

export default command;
