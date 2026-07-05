import { SlashCommandBuilder } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { economyEmbed, errorEmbed } from '../../core/embed';
import { ensureMember, db } from '../../core/database';
import { CATEGORIES, EMOJIS } from '../../utils/constants';
import { formatNumber, randomInt } from '../../utils/helpers';
import { relativeTimestamp } from '../../utils/time';

const TWO_HOURS = 2 * 60 * 60 * 1_000;

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('crime')
    .setDescription('Attempt a crime for a big reward -- or lose it all'),
  category: CATEGORIES.economy,
  cooldown: 0,
  async execute(interaction, client) {
    const guildId = interaction.guild!.id;
    const userId = interaction.user.id;
    await interaction.deferReply();

    const member = await ensureMember(guildId, userId);
    const config = await db.economyConfig.findUnique({ where: { guildId } });
    const failRate = config?.crimeFailRate ?? 40;
    const crimeMin = config?.crimeMinReward ?? 100;
    const crimeMax = config?.crimeMaxReward ?? 500;

    if (member.crimeCooldownAt) {
      const nextCrime = new Date(member.crimeCooldownAt.getTime() + TWO_HOURS);

      if (Date.now() < nextCrime.getTime()) {
        const msg = await tGuild(guildId, 'economy.crime.cooldown', {
          time: relativeTimestamp(nextCrime),
        });
        await interaction.editReply({ embeds: [errorEmbed(msg)] });
        return;
      }
    }

    const failed = randomInt(1, 100) <= failRate;

    if (failed) {
      const penalty = randomInt(50, 200);
      const actualLoss = Math.min(penalty, member.wallet);

      await db.guildMember.update({
        where: { guildId_userId: { guildId, userId } },
        data: {
          wallet: { decrement: actualLoss },
          crimeCooldownAt: new Date(),
        },
      });

      const msg = await tGuild(guildId, 'economy.crime.fail', {
        amount: `${EMOJIS.coin} ${formatNumber(actualLoss)}`,
      });
      await interaction.editReply({ embeds: [errorEmbed(msg)] });
    } else {
      const reward = randomInt(crimeMin, crimeMax);

      await db.guildMember.update({
        where: { guildId_userId: { guildId, userId } },
        data: {
          wallet: { increment: reward },
          crimeCooldownAt: new Date(),
        },
      });

      const msg = await tGuild(guildId, 'economy.crime.success', {
        amount: `${EMOJIS.coin} ${formatNumber(reward)}`,
      });
      await interaction.editReply({ embeds: [economyEmbed(msg)] });
    }
  },
};

export default command;
