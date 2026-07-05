import { SlashCommandBuilder } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { economyEmbed, errorEmbed } from '../../core/embed';
import { ensureMember, db } from '../../core/database';
import { CATEGORIES, EMOJIS } from '../../utils/constants';
import { formatNumber, randomInt, randomElement } from '../../utils/helpers';

const ORES = [
  { name: 'Coal', min: 5, max: 15 },
  { name: 'Iron', min: 10, max: 30 },
  { name: 'Copper', min: 12, max: 35 },
  { name: 'Gold', min: 20, max: 60 },
  { name: 'Ruby', min: 30, max: 90 },
  { name: 'Emerald', min: 50, max: 150 },
  { name: 'Diamond', min: 80, max: 250 },
  { name: 'Netherite', min: 150, max: 500 },
];

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('mine')
    .setDescription('Mine for ores and earn coins'),
  category: CATEGORIES.economy,
  cooldown: 30,
  async execute(interaction, client) {
    const guildId = interaction.guild!.id;
    const userId = interaction.user.id;
    await interaction.deferReply();

    await ensureMember(guildId, userId);

    const failed = randomInt(1, 100) <= 15;

    if (failed) {
      const msg = await tGuild(guildId, 'economy.mine.fail');
      await interaction.editReply({ embeds: [errorEmbed(msg)] });
      return;
    }

    const ore = randomElement(ORES);
    const reward = randomInt(ore.min, ore.max);

    await db.guildMember.update({
      where: { guildId_userId: { guildId, userId } },
      data: { wallet: { increment: reward } },
    });

    const msg = await tGuild(guildId, 'economy.mine.success', {
      ore: ore.name,
      amount: `${EMOJIS.coin} ${formatNumber(reward)}`,
    });
    await interaction.editReply({ embeds: [economyEmbed(msg)] });
  },
};

export default command;
