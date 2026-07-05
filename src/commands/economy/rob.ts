import { SlashCommandBuilder } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { economyEmbed, errorEmbed } from '../../core/embed';
import { ensureMember, db } from '../../core/database';
import { CATEGORIES, EMOJIS } from '../../utils/constants';
import { formatNumber, randomInt } from '../../utils/helpers';
import { relativeTimestamp } from '../../utils/time';

const FOUR_HOURS = 4 * 60 * 60 * 1_000;

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('rob')
    .setDescription('Attempt to rob another user')
    .addUserOption((o) =>
      o
        .setName('user')
        .setDescription('The user to rob')
        .setRequired(true),
    ),
  category: CATEGORIES.economy,
  cooldown: 0,
  async execute(interaction, client) {
    const guildId = interaction.guild!.id;
    const userId = interaction.user.id;
    await interaction.deferReply();

    const targetUser = interaction.options.getUser('user', true);

    if (targetUser.id === userId) {
      const msg = await tGuild(guildId, 'economy.transfer.self');
      await interaction.editReply({ embeds: [errorEmbed(msg)] });
      return;
    }

    const member = await ensureMember(guildId, userId);

    if (member.robCooldownAt) {
      const nextRob = new Date(member.robCooldownAt.getTime() + FOUR_HOURS);

      if (Date.now() < nextRob.getTime()) {
        const msg = await tGuild(guildId, 'economy.rob.cooldown', {
          time: relativeTimestamp(nextRob),
        });
        await interaction.editReply({ embeds: [errorEmbed(msg)] });
        return;
      }
    }

    const target = await ensureMember(guildId, targetUser.id);

    if (target.wallet <= 0) {
      const msg = await tGuild(guildId, 'economy.rob.no_money', {
        target: targetUser.toString(),
      });
      await interaction.editReply({ embeds: [errorEmbed(msg)] });
      return;
    }

    const config = await db.economyConfig.findUnique({ where: { guildId } });
    const failRate = config?.robFailRate ?? 50;
    const maxPercent = config?.robMaxPercent ?? 30;

    const roll = randomInt(1, 100);
    const failed = roll <= failRate;

    if (failed) {
      const fine = randomInt(100, 300);
      const actualFine = Math.min(fine, member.wallet);

      await db.$transaction([
        db.guildMember.update({
          where: { guildId_userId: { guildId, userId } },
          data: {
            wallet: { decrement: actualFine },
            robCooldownAt: new Date(),
          },
        }),
        db.guildMember.update({
          where: { guildId_userId: { guildId, userId: targetUser.id } },
          data: {
            wallet: { increment: actualFine },
          },
        }),
      ]);

      const msg = await tGuild(guildId, 'economy.rob.fail', {
        target: targetUser.toString(),
        amount: `${EMOJIS.coin} ${formatNumber(actualFine)}`,
      });
      await interaction.editReply({ embeds: [errorEmbed(msg)] });
    } else {
      const maxSteal = Math.floor(target.wallet * (maxPercent / 100));
      const stolen = randomInt(1, Math.max(1, maxSteal));

      await db.$transaction([
        db.guildMember.update({
          where: { guildId_userId: { guildId, userId: targetUser.id } },
          data: {
            wallet: { decrement: stolen },
          },
        }),
        db.guildMember.update({
          where: { guildId_userId: { guildId, userId } },
          data: {
            wallet: { increment: stolen },
            robCooldownAt: new Date(),
          },
        }),
      ]);

      const msg = await tGuild(guildId, 'economy.rob.success', {
        target: targetUser.toString(),
        amount: `${EMOJIS.coin} ${formatNumber(stolen)}`,
      });
      await interaction.editReply({ embeds: [economyEmbed(msg)] });
    }
  },
};

export default command;
