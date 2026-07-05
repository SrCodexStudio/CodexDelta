import { SlashCommandBuilder } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { economyEmbed, errorEmbed } from '../../core/embed';
import { ensureMember, db } from '../../core/database';
import { CATEGORIES, EMOJIS } from '../../utils/constants';
import { formatNumber, randomInt, randomElement } from '../../utils/helpers';

const FISH_TYPES = [
  { name: 'Sardine', min: 5, max: 15 },
  { name: 'Bass', min: 10, max: 30 },
  { name: 'Salmon', min: 15, max: 45 },
  { name: 'Trout', min: 20, max: 50 },
  { name: 'Tuna', min: 30, max: 80 },
  { name: 'Swordfish', min: 50, max: 120 },
  { name: 'Shark', min: 80, max: 200 },
  { name: 'Golden Fish', min: 150, max: 400 },
];

const FAIL_CHANCE = 15;

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('fish')
    .setDescription('Cast your line and try to catch a fish'),
  category: CATEGORIES.economy,
  cooldown: 30,
  async execute(interaction, client) {
    const guildId = interaction.guild!.id;
    const userId = interaction.user.id;
    await interaction.deferReply();

    await ensureMember(guildId, userId);

    if (randomInt(1, 100) <= FAIL_CHANCE) {
      const msg = await tGuild(guildId, 'economy.fish.fail');
      await interaction.editReply({ embeds: [errorEmbed(msg)] });
      return;
    }

    const fish = randomElement(FISH_TYPES);
    const reward = randomInt(fish.min, fish.max);

    await db.guildMember.update({
      where: { guildId_userId: { guildId, userId } },
      data: { wallet: { increment: reward } },
    });

    const msg = await tGuild(guildId, 'economy.fish.success', {
      fish: `${EMOJIS.fish} ${fish.name}`,
      amount: `${EMOJIS.coin} ${formatNumber(reward)}`,
    });
    await interaction.editReply({ embeds: [economyEmbed(msg)] });
  },
};

export default command;
