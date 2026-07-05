import { SlashCommandBuilder } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { economyEmbed, errorEmbed } from '../../core/embed';
import { ensureMember, db } from '../../core/database';
import { CATEGORIES, EMOJIS } from '../../utils/constants';
import { formatNumber, randomInt, randomElement } from '../../utils/helpers';
import { relativeTimestamp } from '../../utils/time';

const ONE_HOUR = 60 * 60 * 1_000;

const JOBS = [
  'Developer',
  'Chef',
  'Doctor',
  'Teacher',
  'Mechanic',
  'Farmer',
  'Artist',
  'Pilot',
  'Firefighter',
  'Scientist',
  'Electrician',
  'Plumber',
  'Carpenter',
  'Photographer',
  'Designer',
];

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('work')
    .setDescription('Work a job to earn some coins'),
  category: CATEGORIES.economy,
  cooldown: 0,
  async execute(interaction, client) {
    const guildId = interaction.guild!.id;
    const userId = interaction.user.id;
    await interaction.deferReply();

    const member = await ensureMember(guildId, userId);
    const config = await db.economyConfig.findUnique({ where: { guildId } });
    const workMin = config?.workMinReward ?? 50;
    const workMax = config?.workMaxReward ?? 200;

    if (member.workCooldownAt) {
      const nextWork = new Date(member.workCooldownAt.getTime() + ONE_HOUR);

      if (Date.now() < nextWork.getTime()) {
        const msg = await tGuild(guildId, 'economy.work.cooldown', {
          time: relativeTimestamp(nextWork),
        });
        await interaction.editReply({ embeds: [errorEmbed(msg)] });
        return;
      }
    }

    const job = randomElement(JOBS);
    const reward = randomInt(workMin, workMax);

    await db.guildMember.update({
      where: { guildId_userId: { guildId, userId } },
      data: {
        wallet: { increment: reward },
        workCooldownAt: new Date(),
      },
    });

    const msg = await tGuild(guildId, 'economy.work.success', {
      job,
      amount: `${EMOJIS.coin} ${formatNumber(reward)}`,
    });
    await interaction.editReply({ embeds: [economyEmbed(msg)] });
  },
};

export default command;
