import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChatInputCommandInteraction,
  ComponentType,
  EmbedBuilder,
} from 'discord.js';

export async function confirm(
  interaction: ChatInputCommandInteraction,
  embed: EmbedBuilder,
  timeout: number = 30_000,
): Promise<boolean> {
  const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder()
      .setCustomId('confirm_yes')
      .setLabel('Confirm')
      .setStyle(ButtonStyle.Danger),
    new ButtonBuilder()
      .setCustomId('confirm_no')
      .setLabel('Cancel')
      .setStyle(ButtonStyle.Secondary),
  );

  const message = await interaction.editReply({
    embeds: [embed],
    components: [row],
  });

  try {
    const response = await message.awaitMessageComponent({
      componentType: ComponentType.Button,
      filter: (i) => i.user.id === interaction.user.id,
      time: timeout,
    });

    row.components.forEach((b) => b.setDisabled(true));
    await response.update({ components: [row] });

    return response.customId === 'confirm_yes';
  } catch {
    row.components.forEach((b) => b.setDisabled(true));
    await message.edit({ components: [row] }).catch(() => {});
    return false;
  }
}
