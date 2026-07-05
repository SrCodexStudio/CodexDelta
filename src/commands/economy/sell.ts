import { SlashCommandBuilder } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { economyEmbed, errorEmbed } from '../../core/embed';
import { ensureMember, db } from '../../core/database';
import { CATEGORIES, EMOJIS } from '../../utils/constants';
import { formatNumber } from '../../utils/helpers';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('sell')
    .setDescription('Sell an item from your inventory')
    .addStringOption((option) =>
      option
        .setName('item')
        .setDescription('The name of the item to sell')
        .setRequired(true),
    ),
  category: CATEGORIES.economy,
  cooldown: 3,
  async execute(interaction, client) {
    const guildId = interaction.guild!.id;
    const userId = interaction.user.id;
    await interaction.deferReply();

    const itemName = interaction.options.getString('item', true);
    const member = await ensureMember(guildId, userId);

    const inventoryItem = await db.inventoryItem.findUnique({
      where: { memberId_itemName: { memberId: member.id, itemName } },
    });

    if (!inventoryItem || inventoryItem.quantity <= 0) {
      const msg = await tGuild(guildId, 'economy.sell.not_found');
      await interaction.editReply({ embeds: [errorEmbed(msg)] });
      return;
    }

    const shopItem = await db.shopItem.findFirst({
      where: { guildId, name: itemName },
    });

    const sellPrice = shopItem
      ? Math.floor(shopItem.price * 0.6)
      : 10;

    if (inventoryItem.quantity <= 1) {
      await db.inventoryItem.delete({
        where: { id: inventoryItem.id },
      });
    } else {
      await db.inventoryItem.update({
        where: { id: inventoryItem.id },
        data: { quantity: { decrement: 1 } },
      });
    }

    await db.guildMember.update({
      where: { guildId_userId: { guildId, userId } },
      data: { wallet: { increment: sellPrice } },
    });

    const msg = await tGuild(guildId, 'economy.sell.success', {
      item: itemName,
      price: `${EMOJIS.coin} ${formatNumber(sellPrice)}`,
    });
    await interaction.editReply({ embeds: [economyEmbed(msg)] });
  },
};

export default command;
