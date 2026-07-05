import { SlashCommandBuilder } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { createEmbed, errorEmbed } from '../../core/embed';
import { ensureMember, db } from '../../core/database';
import { CATEGORIES, COLORS, EMOJIS } from '../../utils/constants';
import { formatNumber, randomElement } from '../../utils/helpers';

const SYMBOLS = ['🍒', '🍋', '🍊', '🍇', '💎', '7️⃣'];

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('slots')
    .setDescription('Play the slot machine')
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
    const bet = interaction.options.getInteger('bet', true);
    await interaction.deferReply();

    const member = await ensureMember(guildId, userId);

    if (member.wallet < bet) {
      const msg = await tGuild(guildId, 'economy.buy.insufficient');
      await interaction.editReply({ embeds: [errorEmbed(msg)] });
      return;
    }

    const s1 = randomElement(SYMBOLS);
    const s2 = randomElement(SYMBOLS);
    const s3 = randomElement(SYMBOLS);
    const display = `[ ${s1} | ${s2} | ${s3} ]`;

    const allMatch = s1 === s2 && s2 === s3;
    const twoMatch = s1 === s2 || s2 === s3 || s1 === s3;

    let resultMsg: string;
    let walletChange: number;

    if (allMatch) {
      const winnings = bet * 10;
      walletChange = winnings;
      resultMsg = await tGuild(guildId, 'economy.slots.jackpot', {
        amount: `${EMOJIS.coin} ${formatNumber(winnings)}`,
      });
    } else if (twoMatch) {
      const winnings = bet * 2;
      walletChange = winnings;
      resultMsg = await tGuild(guildId, 'economy.slots.win', {
        amount: `${EMOJIS.coin} ${formatNumber(winnings)}`,
      });
    } else {
      walletChange = -bet;
      resultMsg = await tGuild(guildId, 'economy.slots.lose', {
        amount: `${EMOJIS.coin} ${formatNumber(bet)}`,
      });
    }

    await db.guildMember.update({
      where: { guildId_userId: { guildId, userId } },
      data: { wallet: { increment: walletChange } },
    });

    const title = await tGuild(guildId, 'economy.slots.title');
    const embed = createEmbed(COLORS.economy)
      .setTitle(`${EMOJIS.slots} ${title}`)
      .setDescription(`${display}\n\n${resultMsg}`);

    await interaction.editReply({ embeds: [embed] });
  },
};

export default command;
