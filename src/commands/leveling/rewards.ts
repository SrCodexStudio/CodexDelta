import { SlashCommandBuilder } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { createEmbed } from '../../core/embed';
import { ensureGuild } from '../../core/database';
import { CATEGORIES, COLORS, EMOJIS } from '../../utils/constants';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('rewards')
    .setDescription('View all level role rewards for this server'),
  category: CATEGORIES.leveling,
  cooldown: 5,
  async execute(interaction, client) {
    const guildId = interaction.guild!.id;
    await interaction.deferReply();
    await ensureGuild(guildId);

    const config = await client.db.levelConfig.findUnique({
      where: { guildId },
      include: { roleRewards: { orderBy: { level: 'asc' } } },
    });

    const title = await tGuild(guildId, 'leveling.rewards.title');

    if (!config || config.roleRewards.length === 0) {
      const emptyMsg = await tGuild(guildId, 'leveling.rewards.empty');
      const embed = createEmbed(COLORS.leveling)
        .setTitle(`${EMOJIS.leveling} ${title}`)
        .setDescription(emptyMsg);

      await interaction.editReply({ embeds: [embed] });
      return;
    }

    const lines: string[] = [];
    for (const reward of config.roleRewards) {
      const entry = await tGuild(guildId, 'leveling.rewards.entry', {
        level: reward.level.toString(),
        role: `<@&${reward.roleId}>`,
      });
      lines.push(entry);
    }

    const embed = createEmbed(COLORS.leveling)
      .setTitle(`${EMOJIS.leveling} ${title}`)
      .setDescription(lines.join('\n'));

    await interaction.editReply({ embeds: [embed] });
  },
};

export default command;
