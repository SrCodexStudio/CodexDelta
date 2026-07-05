import {
  SlashCommandBuilder,
  ButtonBuilder,
  ButtonStyle,
  ActionRowBuilder,
  ComponentType,
} from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { createEmbed } from '../../core/embed';
import { CATEGORIES, COLORS } from '../../utils/constants';
import { randomElement } from '../../utils/helpers';

const CHOICES = ['Rock', 'Paper', 'Scissors'] as const;
type Choice = (typeof CHOICES)[number];

const CHOICE_EMOJI: Record<Choice, string> = {
  Rock: '🪨',
  Paper: '📄',
  Scissors: '✂️',
};

function getOutcome(user: Choice, bot: Choice): 'win' | 'lose' | 'draw' {
  if (user === bot) return 'draw';
  if (
    (user === 'Rock' && bot === 'Scissors') ||
    (user === 'Paper' && bot === 'Rock') ||
    (user === 'Scissors' && bot === 'Paper')
  ) {
    return 'win';
  }
  return 'lose';
}

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('rps')
    .setDescription('Play rock paper scissors against the bot'),
  category: CATEGORIES.fun,
  cooldown: 5,
  async execute(interaction) {
    const guildId = interaction.guild!.id;
    const title = await tGuild(guildId, 'fun.rps.title');

    const buttons = CHOICES.map((choice) =>
      new ButtonBuilder()
        .setCustomId(`rps_${choice}`)
        .setLabel(choice)
        .setEmoji(CHOICE_EMOJI[choice])
        .setStyle(ButtonStyle.Primary),
    );

    const row = new ActionRowBuilder<ButtonBuilder>().addComponents(buttons);

    const prompt = createEmbed(COLORS.fun)
      .setTitle(`🎮 ${title}`)
      .setDescription('Choose your move!');

    const reply = await interaction.reply({
      embeds: [prompt],
      components: [row],
      fetchReply: true,
    });

    const collector = reply.createMessageComponentCollector({
      componentType: ComponentType.Button,
      filter: (i) => i.user.id === interaction.user.id,
      time: 30_000,
      max: 1,
    });

    collector.on('collect', async (i) => {
      const userChoice = i.customId.replace('rps_', '') as Choice;
      const botChoice = randomElement([...CHOICES]);
      const outcome = getOutcome(userChoice, botChoice);

      const resultMsg = await tGuild(guildId, `fun.rps.${outcome}`, {
        user_choice: `${CHOICE_EMOJI[userChoice]} ${userChoice}`,
        bot_choice: `${CHOICE_EMOJI[botChoice]} ${botChoice}`,
      });

      const resultEmbed = createEmbed(COLORS.fun)
        .setTitle(`🎮 ${title}`)
        .setDescription(resultMsg);

      await i.update({ embeds: [resultEmbed], components: [] });
    });

    collector.on('end', async (collected) => {
      if (collected.size === 0) {
        const timeoutEmbed = createEmbed(COLORS.fun)
          .setTitle(`🎮 ${title}`)
          .setDescription('You took too long to respond!');

        await interaction.editReply({ embeds: [timeoutEmbed], components: [] });
      }
    });
  },
};

export default command;
