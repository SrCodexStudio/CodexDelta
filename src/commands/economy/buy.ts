import { SlashCommandBuilder, GuildMember } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { economyEmbed, errorEmbed } from '../../core/embed';
import { ensureMember, db } from '../../core/database';
import { CATEGORIES, EMOJIS } from '../../utils/constants';
import { formatNumber } from '../../utils/helpers';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('buy')
    .setDescription('Buy an item from the shop')
    .addStringOption((option) =>
      option
        .setName('item')
        .setDescription('The name of the item to buy')
        .setRequired(true),
    ),
  category: CATEGORIES.economy,
  cooldown: 3,
  async execute(interaction, client) {
    const guildId = interaction.guild!.id;
    const userId = interaction.user.id;
    await interaction.deferReply();

    const itemName = interaction.options.getString('item', true);

    const item = await db.shopItem.findUnique({
      where: { guildId_name: { guildId, name: itemName } },
    });

    if (!item || !item.isEnabled) {
      const msg = await tGuild(guildId, 'economy.buy.not_found');
      await interaction.editReply({ embeds: [errorEmbed(msg)] });
      return;
    }

    if (item.maxStock > 0 && item.currentStock <= 0) {
      const msg = await tGuild(guildId, 'economy.buy.out_of_stock');
      await interaction.editReply({ embeds: [errorEmbed(msg)] });
      return;
    }

    const member = await ensureMember(guildId, userId);

    if (member.wallet < item.price) {
      const msg = await tGuild(guildId, 'economy.buy.insufficient');
      await interaction.editReply({ embeds: [errorEmbed(msg)] });
      return;
    }

    await db.$transaction(async (tx) => {
      await tx.guildMember.update({
        where: { guildId_userId: { guildId, userId } },
        data: { wallet: { decrement: item.price } },
      });

      if (item.maxStock > 0) {
        await tx.shopItem.update({
          where: { id: item.id },
          data: { currentStock: { decrement: 1 } },
        });
      }

      await tx.inventoryItem.upsert({
        where: { memberId_itemName: { memberId: member.id, itemName: item.name } },
        update: { quantity: { increment: 1 } },
        create: {
          memberId: member.id,
          itemName: item.name,
          quantity: 1,
        },
      });
    });

    if (item.roleId) {
      const guildMemberDiscord = interaction.member as GuildMember;
      await guildMemberDiscord.roles.add(item.roleId);
    }

    const msg = await tGuild(guildId, 'economy.buy.success', {
      item: item.name,
      price: `${EMOJIS.coin} ${formatNumber(item.price)}`,
    });
    await interaction.editReply({ embeds: [economyEmbed(msg)] });
  },
};

export default command;
