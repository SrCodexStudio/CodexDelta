import { SlashCommandBuilder } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { createEmbed, errorEmbed } from '../../core/embed';
import { ensureMember, db } from '../../core/database';
import { CATEGORIES, COLORS, EMOJIS } from '../../utils/constants';
import { formatNumber, randomElement } from '../../utils/helpers';

const SIDES = ['heads', 'tails'] as const;

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('coinflip')
    .setDescription('Flip a coin and bet on the result')
    .addStringOption((o) =>
      o
        .setName('choice')
        .setDescription('Pick heads or tails')
        .setRequired(true)
        .addChoices(
          { name: 'Heads', value: 'heads' },
          { name: 'Tails', value: 'tails' },
        ),
    )
    .addIntegerOption((o) =>
      o
        .setName('bet')
        .setDescription('Amount to bet')
        .setRequired(true)
        .setMinValue(10)
        .setMaxValue(50_000),
    ),
  category: CATEGORIES.economy,
  cooldown: 3,
  async execute(interaction, client) {
    const guildId = interaction.guild!.id;
    const userId = interaction.user.id;
    const choice = interaction.options.getString('choice', true);
    const bet = interaction.options.getInteger('bet', true);
    await interaction.deferReply();

    const member = await ensureMember(guildId, userId);

    if (member.wallet < bet) {
      const msg = await tGuild(guildId, 'economy.buy.insufficient');
      await interaction.editReply({ embeds: [errorEmbed(msg)] });
      return;
    }

    const result = randomElement([...SIDES]);
    const won = choice === result;

    const walletChange = won ? bet : -bet;

    await db.guildMember.update({
      where: { guildId_userId: { guildId, userId } },
      data: { wallet: { increment: walletChange } },
    });

    const msgKey = won ? 'economy.coinflip.win' : 'economy.coinflip.lose';
    const resultMsg = await tGuild(guildId, msgKey, {
      result,
      amount: `${EMOJIS.coin} ${formatNumber(bet)}`,
    });

    const title = await tGuild(guildId, 'economy.coinflip.title');
    const embed = createEmbed(COLORS.economy)
      .setTitle(`${EMOJIS.dice} ${title}`)
      .setDescription(resultMsg);

    await interaction.editReply({ embeds: [embed] });
  },
};

export default command;
