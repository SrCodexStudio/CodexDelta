import { SlashCommandBuilder } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { economyEmbed, errorEmbed } from '../../core/embed';
import { ensureMember, db } from '../../core/database';
import { CATEGORIES, EMOJIS } from '../../utils/constants';
import { formatNumber } from '../../utils/helpers';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('transfer')
    .setDescription('Transfer coins to another user')
    .addUserOption((o) =>
      o
        .setName('user')
        .setDescription('The user to transfer coins to')
        .setRequired(true),
    )
    .addIntegerOption((o) =>
      o
        .setName('amount')
        .setDescription('Amount to transfer')
        .setRequired(true)
        .setMinValue(1),
    ),
  category: CATEGORIES.economy,
  cooldown: 5,
  async execute(interaction, client) {
    const guildId = interaction.guild!.id;
    const userId = interaction.user.id;
    await interaction.deferReply();

    const targetUser = interaction.options.getUser('user', true);
    const amount = interaction.options.getInteger('amount', true);

    if (targetUser.id === userId) {
      const msg = await tGuild(guildId, 'economy.transfer.self');
      await interaction.editReply({ embeds: [errorEmbed(msg)] });
      return;
    }

    const member = await ensureMember(guildId, userId);

    if (member.wallet < amount) {
      const msg = await tGuild(guildId, 'economy.transfer.insufficient');
      await interaction.editReply({ embeds: [errorEmbed(msg)] });
      return;
    }

    await ensureMember(guildId, targetUser.id);

    await db.$transaction([
      db.guildMember.update({
        where: { guildId_userId: { guildId, userId } },
        data: {
          wallet: { decrement: amount },
        },
      }),
      db.guildMember.update({
        where: { guildId_userId: { guildId, userId: targetUser.id } },
        data: {
          wallet: { increment: amount },
        },
      }),
    ]);

    const msg = await tGuild(guildId, 'economy.transfer.success', {
      amount: `${EMOJIS.coin} ${formatNumber(amount)}`,
      target: targetUser.toString(),
    });
    await interaction.editReply({ embeds: [economyEmbed(msg)] });
  },
};

export default command;
