import { SlashCommandBuilder } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { createEmbed } from '../../core/embed';
import { CATEGORIES, COLORS, EMOJIS } from '../../utils/constants';
import { randomInt } from '../../utils/helpers';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('roll')
    .setDescription('Roll one or more dice')
    .addIntegerOption((o) =>
      o
        .setName('sides')
        .setDescription('Number of sides per die (default: 6)')
        .setMinValue(2)
        .setMaxValue(100),
    )
    .addIntegerOption((o) =>
      o
        .setName('count')
        .setDescription('Number of dice to roll (default: 1)')
        .setMinValue(1)
        .setMaxValue(10),
    ),
  category: CATEGORIES.fun,
  cooldown: 5,
  async execute(interaction) {
    await interaction.deferReply();
    const guildId = interaction.guild!.id;
    const sides = interaction.options.getInteger('sides') ?? 6;
    const count = interaction.options.getInteger('count') ?? 1;

    const rolls: number[] = [];
    for (let i = 0; i < count; i++) {
      rolls.push(randomInt(1, sides));
    }

    const total = rolls.reduce((sum, r) => sum + r, 0);
    const title = await tGuild(guildId, 'fun.roll.title');

    const embed = createEmbed(COLORS.fun).setTitle(`${EMOJIS.dice} ${title}`);

    if (count === 1) {
      const description = await tGuild(guildId, 'fun.roll.result', { result: String(rolls[0]) });
      embed.setDescription(description);
    } else {
      const rollList = rolls.map((r, i) => `Die ${i + 1}: **${r}**`).join('\n');
      embed.setDescription(`${rollList}\n\n**Total: ${total}**`);
    }

    await interaction.editReply({ embeds: [embed] });
  },
};

export default command;
