import { SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { economyEmbed, errorEmbed } from '../../core/embed';
import { ensureMember, db } from '../../core/database';
import { CATEGORIES, EMOJIS } from '../../utils/constants';
import { formatNumber } from '../../utils/helpers';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('eco-admin')
    .setDescription('Manage server economy')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addSubcommand((sub) =>
      sub
        .setName('give')
        .setDescription('Give coins to a user')
        .addUserOption((o) =>
          o.setName('user').setDescription('Target user').setRequired(true),
        )
        .addIntegerOption((o) =>
          o
            .setName('amount')
            .setDescription('Amount to give')
            .setRequired(true)
            .setMinValue(1),
        ),
    )
    .addSubcommand((sub) =>
      sub
        .setName('take')
        .setDescription('Take coins from a user')
        .addUserOption((o) =>
          o.setName('user').setDescription('Target user').setRequired(true),
        )
        .addIntegerOption((o) =>
          o
            .setName('amount')
            .setDescription('Amount to take')
            .setRequired(true)
            .setMinValue(1),
        ),
    )
    .addSubcommand((sub) =>
      sub
        .setName('set')
        .setDescription("Set a user's wallet to an exact amount")
        .addUserOption((o) =>
          o.setName('user').setDescription('Target user').setRequired(true),
        )
        .addIntegerOption((o) =>
          o
            .setName('amount')
            .setDescription('Amount to set')
            .setRequired(true)
            .setMinValue(0),
        ),
    )
    .addSubcommand((sub) =>
      sub
        .setName('reset')
        .setDescription("Reset a user's wallet and bank to zero")
        .addUserOption((o) =>
          o.setName('user').setDescription('Target user').setRequired(true),
        ),
    ),
  category: CATEGORIES.economy,
  cooldown: 0,
  async execute(interaction, client) {
    const guildId = interaction.guild!.id;
    const subcommand = interaction.options.getSubcommand();
    const targetUser = interaction.options.getUser('user', true);
    await interaction.deferReply();

    await ensureMember(guildId, targetUser.id);

    switch (subcommand) {
      case 'give': {
        const amount = interaction.options.getInteger('amount', true);

        await db.guildMember.update({
          where: { guildId_userId: { guildId, userId: targetUser.id } },
          data: { wallet: { increment: amount } },
        });

        const msg = await tGuild(guildId, 'economy.admin.give', {
          amount: `${EMOJIS.coin} ${formatNumber(amount)}`,
          user: `${targetUser}`,
        });
        await interaction.editReply({ embeds: [economyEmbed(msg)] });
        break;
      }

      case 'take': {
        const amount = interaction.options.getInteger('amount', true);
        const member = await ensureMember(guildId, targetUser.id);
        const newWallet = Math.max(0, member.wallet - amount);

        await db.guildMember.update({
          where: { guildId_userId: { guildId, userId: targetUser.id } },
          data: { wallet: newWallet },
        });

        const msg = await tGuild(guildId, 'economy.admin.take', {
          amount: `${EMOJIS.coin} ${formatNumber(amount)}`,
          user: `${targetUser}`,
        });
        await interaction.editReply({ embeds: [economyEmbed(msg)] });
        break;
      }

      case 'set': {
        const amount = interaction.options.getInteger('amount', true);

        await db.guildMember.update({
          where: { guildId_userId: { guildId, userId: targetUser.id } },
          data: { wallet: amount },
        });

        const msg = await tGuild(guildId, 'economy.admin.set', {
          user: `${targetUser}`,
          amount: `${EMOJIS.coin} ${formatNumber(amount)}`,
        });
        await interaction.editReply({ embeds: [economyEmbed(msg)] });
        break;
      }

      case 'reset': {
        await db.guildMember.update({
          where: { guildId_userId: { guildId, userId: targetUser.id } },
          data: { wallet: 0, bank: 0 },
        });

        const msg = await tGuild(guildId, 'economy.admin.reset', {
          user: `${targetUser}`,
        });
        await interaction.editReply({ embeds: [economyEmbed(msg)] });
        break;
      }
    }
  },
};

export default command;
