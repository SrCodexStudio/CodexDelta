import { SlashCommandBuilder } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { economyEmbed, errorEmbed } from '../../core/embed';
import { ensureMember, db } from '../../core/database';
import { CATEGORIES, EMOJIS } from '../../utils/constants';
import { formatNumber, randomInt, randomElement } from '../../utils/helpers';

const ANIMALS = [
  { name: 'Rabbit', min: 5, max: 20 },
  { name: 'Deer', min: 15, max: 50 },
  { name: 'Boar', min: 20, max: 60 },
  { name: 'Wolf', min: 30, max: 80 },
  { name: 'Bear', min: 50, max: 130 },
  { name: 'Dragon', min: 100, max: 350 },
  { name: 'Phoenix', min: 200, max: 500 },
];

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('hunt')
    .setDescription('Go hunting for animals and earn coins'),
  category: CATEGORIES.economy,
  cooldown: 30,
  async execute(interaction, client) {
    const guildId = interaction.guild!.id;
    const userId = interaction.user.id;
    await interaction.deferReply();

    await ensureMember(guildId, userId);

    const failed = randomInt(1, 100) <= 15;

    if (failed) {
      const msg = await tGuild(guildId, 'economy.hunt.fail');
      await interaction.editReply({ embeds: [errorEmbed(msg)] });
      return;
    }

    const animal = randomElement(ANIMALS);
    const reward = randomInt(animal.min, animal.max);

    await db.guildMember.update({
      where: { guildId_userId: { guildId, userId } },
      data: { wallet: { increment: reward } },
    });

    const msg = await tGuild(guildId, 'economy.hunt.success', {
      animal: animal.name,
      amount: `${EMOJIS.coin} ${formatNumber(reward)}`,
    });
    await interaction.editReply({ embeds: [economyEmbed(msg)] });
  },
};

export default command;
