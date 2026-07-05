import { SlashCommandBuilder, EmbedBuilder } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { createEmbed, errorEmbed } from '../../core/embed';
import { ensureMember, db } from '../../core/database';
import { CATEGORIES, COLORS, EMOJIS } from '../../utils/constants';
import { chunk } from '../../utils/helpers';
import { paginate } from '../../utils/pagination';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('inventory')
    .setDescription('View your or another user\'s inventory')
    .addUserOption((option) =>
      option
        .setName('user')
        .setDescription('The user whose inventory to view')
        .setRequired(false),
    ),
  category: CATEGORIES.economy,
  cooldown: 5,
  async execute(interaction, client) {
    const guildId = interaction.guild!.id;
    await interaction.deferReply();

    const target = interaction.options.getUser('user') ?? interaction.user;
    const member = await ensureMember(guildId, target.id);

    const items = await db.inventoryItem.findMany({
      where: { memberId: member.id },
    });

    if (items.length === 0) {
      const msg = await tGuild(guildId, 'economy.inventory.empty');
      await interaction.editReply({ embeds: [errorEmbed(msg)] });
      return;
    }

    const title = await tGuild(guildId, 'economy.inventory.title', {
      user: target.displayName,
    });
    const chunks = chunk(items, 8);

    const pages: EmbedBuilder[] = chunks.map((pageItems, index) => {
      const embed = createEmbed(COLORS.economy)
        .setTitle(`${EMOJIS.bag} ${title}`)
        .setThumbnail(target.displayAvatarURL());

      for (const item of pageItems) {
        embed.addFields({
          name: item.itemName,
          value: `Quantity: ${item.quantity}`,
          inline: true,
        });
      }

      embed.setFooter({ text: `Page ${index + 1}/${chunks.length} | CodexDelta` });

      return embed;
    });

    await paginate(interaction, pages);
  },
};

export default command;
