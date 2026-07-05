import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChatInputCommandInteraction,
  ComponentType,
  EmbedBuilder,
} from 'discord.js';
import { EMOJIS } from './constants';

export async function paginate(
  interaction: ChatInputCommandInteraction,
  pages: EmbedBuilder[],
  timeout: number = 120_000,
): Promise<void> {
  if (pages.length === 0) return;

  if (pages.length === 1) {
    await interaction.editReply({ embeds: [pages[0]!] });
    return;
  }

  let currentPage = 0;

  const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder()
      .setCustomId('page_first')
      .setEmoji(EMOJIS.first)
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(true),
    new ButtonBuilder()
      .setCustomId('page_prev')
      .setEmoji(EMOJIS.arrow_left)
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(true),
    new ButtonBuilder()
      .setCustomId('page_count')
      .setLabel(`1/${pages.length}`)
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(true),
    new ButtonBuilder()
      .setCustomId('page_next')
      .setEmoji(EMOJIS.arrow_right)
      .setStyle(ButtonStyle.Secondary),
    new ButtonBuilder()
      .setCustomId('page_last')
      .setEmoji(EMOJIS.last)
      .setStyle(ButtonStyle.Secondary),
  );

  const message = await interaction.editReply({
    embeds: [pages[0]!],
    components: [row],
  });

  const collector = message.createMessageComponentCollector({
    componentType: ComponentType.Button,
    filter: (i) => i.user.id === interaction.user.id,
    time: timeout,
  });

  collector.on('collect', async (i) => {
    switch (i.customId) {
      case 'page_first': currentPage = 0; break;
      case 'page_prev': currentPage = Math.max(0, currentPage - 1); break;
      case 'page_next': currentPage = Math.min(pages.length - 1, currentPage + 1); break;
      case 'page_last': currentPage = pages.length - 1; break;
    }

    row.components[0]!.setDisabled(currentPage === 0);
    row.components[1]!.setDisabled(currentPage === 0);
    (row.components[2] as ButtonBuilder).setLabel(`${currentPage + 1}/${pages.length}`);
    row.components[3]!.setDisabled(currentPage === pages.length - 1);
    row.components[4]!.setDisabled(currentPage === pages.length - 1);

    await i.update({ embeds: [pages[currentPage]!], components: [row] });
  });

  collector.on('end', async () => {
    row.components.forEach((b) => b.setDisabled(true));
    await message.edit({ components: [row] }).catch(() => {});
  });
}
