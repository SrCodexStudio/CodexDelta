import { SlashCommandBuilder } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { createEmbed } from '../../core/embed';
import { CATEGORIES, COLORS } from '../../utils/constants';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('flip')
    .setDescription('Flip a coin'),
  category: CATEGORIES.fun,
  cooldown: 5,
  async execute(interaction) {
    await interaction.deferReply();
    const guildId = interaction.guild!.id;
    const result = Math.random() < 0.5 ? 'Heads' : 'Tails';
    const emoji = result === 'Heads' ? '🪙' : '🪙';

    const title = await tGuild(guildId, 'fun.coinflip_fun.title');
    const description = await tGuild(guildId, 'fun.coinflip_fun.result', { result });

    const embed = createEmbed(COLORS.fun)
      .setTitle(`${emoji} ${title}`)
      .setDescription(description);

    await interaction.editReply({ embeds: [embed] });
  },
};

export default command;
