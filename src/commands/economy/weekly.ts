import { SlashCommandBuilder } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { economyEmbed, errorEmbed } from '../../core/embed';
import { ensureMember, db } from '../../core/database';
import { CATEGORIES, EMOJIS } from '../../utils/constants';
import { formatNumber } from '../../utils/helpers';
import { relativeTimestamp } from '../../utils/time';

const SEVEN_DAYS = 7 * 24 * 60 * 60 * 1_000;

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('weekly')
    .setDescription('Claim your weekly reward'),
  category: CATEGORIES.economy,
  cooldown: 0,
  async execute(interaction, client) {
    const guildId = interaction.guild!.id;
    const userId = interaction.user.id;
    await interaction.deferReply();

    const member = await ensureMember(guildId, userId);
    const config = await db.economyConfig.findUnique({ where: { guildId } });
    const weeklyAmount = config?.weeklyAmount ?? 700;

    if (member.weeklyClaimedAt) {
      const nextClaim = new Date(member.weeklyClaimedAt.getTime() + SEVEN_DAYS);

      if (Date.now() < nextClaim.getTime()) {
        const msg = await tGuild(guildId, 'economy.weekly.already_claimed', {
          time: relativeTimestamp(nextClaim),
        });
        await interaction.editReply({ embeds: [errorEmbed(msg)] });
        return;
      }
    }

    await db.guildMember.update({
      where: { guildId_userId: { guildId, userId } },
      data: {
        wallet: { increment: weeklyAmount },
        weeklyClaimedAt: new Date(),
      },
    });

    const msg = await tGuild(guildId, 'economy.weekly.success', {
      amount: `${EMOJIS.coin} ${formatNumber(weeklyAmount)}`,
    });
    await interaction.editReply({ embeds: [economyEmbed(msg)] });
  },
};

export default command;
