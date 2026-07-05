import { SlashCommandBuilder } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { successEmbed } from '../../core/embed';
import { ensureGuild, db } from '../../core/database';
import { CATEGORIES } from '../../utils/constants';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('afk')
    .setDescription('Set your AFK status')
    .addStringOption((o) =>
      o.setName('reason').setDescription('Reason for going AFK'),
    ),
  category: CATEGORIES.utility,
  cooldown: 5,
  async execute(interaction) {
    const guildId = interaction.guild!.id;
    const userId = interaction.user.id;
    const reason = interaction.options.getString('reason') ?? 'AFK';

    await interaction.deferReply();
    await ensureGuild(guildId);

    await db.aFK.upsert({
      where: { guildId_userId: { guildId, userId } },
      create: { guildId, userId, reason },
      update: { reason, setAt: new Date() },
    });

    const text = await tGuild(guildId, 'utility.afk.set', { reason });
    await interaction.editReply({ embeds: [successEmbed(text)] });
  },
};

export default command;
