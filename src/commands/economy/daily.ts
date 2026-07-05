import { SlashCommandBuilder } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { economyEmbed, errorEmbed } from '../../core/embed';
import { ensureMember, db } from '../../core/database';
import { CATEGORIES, EMOJIS } from '../../utils/constants';
import { formatNumber } from '../../utils/helpers';
import { relativeTimestamp } from '../../utils/time';

const TWENTY_FOUR_HOURS = 24 * 60 * 60 * 1_000;

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('daily')
    .setDescription('Claim your daily reward'),
  category: CATEGORIES.economy,
  cooldown: 0,
  async execute(interaction, client) {
    const guildId = interaction.guild!.id;
    const userId = interaction.user.id;
    await interaction.deferReply();

    const member = await ensureMember(guildId, userId);
    const config = await db.economyConfig.findUnique({ where: { guildId } });
    const dailyAmount = config?.dailyAmount ?? 100;

    if (member.dailyClaimedAt) {
      const nextClaim = new Date(member.dailyClaimedAt.getTime() + TWENTY_FOUR_HOURS);

      if (Date.now() < nextClaim.getTime()) {
        const msg = await tGuild(guildId, 'economy.daily.already_claimed', {
          time: relativeTimestamp(nextClaim),
        });
        await interaction.editReply({ embeds: [errorEmbed(msg)] });
        return;
      }
    }

    await db.guildMember.update({
      where: { guildId_userId: { guildId, userId } },
      data: {
        wallet: { increment: dailyAmount },
        dailyClaimedAt: new Date(),
      },
    });

    const msg = await tGuild(guildId, 'economy.daily.success', {
      amount: `${EMOJIS.coin} ${formatNumber(dailyAmount)}`,
    });
    await interaction.editReply({ embeds: [economyEmbed(msg)] });
  },
};

export default command;
