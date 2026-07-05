import { SlashCommandBuilder } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { economyEmbed, errorEmbed } from '../../core/embed';
import { ensureMember, db } from '../../core/database';
import { CATEGORIES, EMOJIS } from '../../utils/constants';
import { formatNumber } from '../../utils/helpers';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('deposit')
    .setDescription('Deposit coins from your wallet to your bank')
    .addIntegerOption((o) =>
      o
        .setName('amount')
        .setDescription('Amount to deposit')
        .setRequired(true)
        .setMinValue(1),
    ),
  category: CATEGORIES.economy,
  cooldown: 5,
  async execute(interaction, client) {
    const guildId = interaction.guild!.id;
    const userId = interaction.user.id;
    await interaction.deferReply();

    const amount = interaction.options.getInteger('amount', true);
    const member = await ensureMember(guildId, userId);

    if (member.wallet < amount) {
      const msg = await tGuild(guildId, 'economy.deposit.insufficient');
      await interaction.editReply({ embeds: [errorEmbed(msg)] });
      return;
    }

    await db.guildMember.update({
      where: { guildId_userId: { guildId, userId } },
      data: {
        wallet: { decrement: amount },
        bank: { increment: amount },
      },
    });

    const msg = await tGuild(guildId, 'economy.deposit.success', {
      amount: `${EMOJIS.coin} ${formatNumber(amount)}`,
    });
    await interaction.editReply({ embeds: [economyEmbed(msg)] });
  },
};

export default command;
