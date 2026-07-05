import { SlashCommandBuilder, EmbedBuilder } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { createEmbed, errorEmbed } from '../../core/embed';
import { db } from '../../core/database';
import { CATEGORIES, COLORS, EMOJIS } from '../../utils/constants';
import { formatNumber, chunk } from '../../utils/helpers';
import { paginate } from '../../utils/pagination';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('shop')
    .setDescription('Browse the server shop'),
  category: CATEGORIES.economy,
  cooldown: 5,
  async execute(interaction, client) {
    const guildId = interaction.guild!.id;
    await interaction.deferReply();

    const items = await db.shopItem.findMany({
      where: { guildId, isEnabled: true },
      orderBy: { price: 'asc' },
    });

    if (items.length === 0) {
      const msg = await tGuild(guildId, 'economy.shop.empty');
      await interaction.editReply({ embeds: [errorEmbed(msg)] });
      return;
    }

    const title = await tGuild(guildId, 'economy.shop.title');
    const chunks = chunk(items, 5);

    const pages: EmbedBuilder[] = chunks.map((pageItems, index) => {
      const embed = createEmbed(COLORS.economy).setTitle(title);

      for (const item of pageItems) {
        let value = `${EMOJIS.coin} ${formatNumber(item.price)}\n${item.description}`;

        if (item.maxStock > 0) {
          value += `\nStock: ${item.currentStock}/${item.maxStock}`;
        }

        embed.addFields({ name: item.name, value });
      }

      embed.setFooter({ text: `Page ${index + 1}/${chunks.length} | CodexDelta` });

      return embed;
    });

    await paginate(interaction, pages);
  },
};

export default command;
