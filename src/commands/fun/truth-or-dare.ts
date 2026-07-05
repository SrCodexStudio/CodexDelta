import { SlashCommandBuilder, ButtonBuilder, ButtonStyle, ActionRowBuilder, ComponentType } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { createEmbed } from '../../core/embed';
import { CATEGORIES, COLORS } from '../../utils/constants';
import { randomElement } from '../../utils/helpers';

const TRUTHS = [
  'What is the most embarrassing thing you have ever done?',
  'What is a secret you have never told anyone?',
  'What is the last lie you told?',
  'Who is your secret crush?',
  'What is the weirdest dream you have ever had?',
  'What is the most childish thing you still do?',
  'Have you ever cheated on a test?',
  'What is your biggest fear?',
  'What is the most embarrassing thing in your search history?',
  'Have you ever pretended to like a gift you actually hated?',
  'What is your guilty pleasure?',
  'What is the worst advice you have ever given someone?',
  'Have you ever blamed something you did on someone else?',
  'What is the most cringe thing you have posted on social media?',
  'What is the longest you have gone without showering?',
  'If you could swap lives with someone for a day, who would it be?',
  'What is the dumbest thing you have ever cried about?',
  'What is the pettiest thing you have ever done?',
];

const DARES = [
  'Change your Discord avatar to something embarrassing for 1 hour!',
  'Send a random emoji to the last person you DM\'d!',
  'Type the next 3 messages with your eyes closed!',
  'Let someone else send a message from your account!',
  'Set your Discord status to "I love pineapple on pizza" for 1 hour!',
  'Send a voice message singing your favorite song!',
  'Use only CAPS LOCK for the next 5 minutes!',
  'Tell your best joke in the chat right now!',
  'Compliment every person who messages in the next 2 minutes!',
  'Share the last photo you took on your phone!',
  'Change your nickname to "I lost at Truth or Dare" for 30 minutes!',
  'React to the last 10 messages with a random emoji!',
  'Type a message using only emojis and let others guess what you mean!',
  'Post a selfie in the chat (or a picture of your pet)!',
  'Speak in third person for the next 5 messages!',
  'Send a message to this channel in a language you don\'t speak!',
  'Share your screen time report from today!',
  'Write a short poem about the person above you in the member list!',
];

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('truth-or-dare')
    .setDescription('Play truth or dare!'),
  category: CATEGORIES.fun,
  cooldown: 5,
  async execute(interaction) {
    const embed = createEmbed(COLORS.fun)
      .setTitle('🎭 Truth or Dare?')
      .setDescription('Choose wisely... **Truth** or **Dare**?');

    const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
      new ButtonBuilder()
        .setCustomId('tod_truth')
        .setLabel('Truth')
        .setEmoji('💬')
        .setStyle(ButtonStyle.Primary),
      new ButtonBuilder()
        .setCustomId('tod_dare')
        .setLabel('Dare')
        .setEmoji('🔥')
        .setStyle(ButtonStyle.Danger),
    );

    const reply = await interaction.reply({ embeds: [embed], components: [row], fetchReply: true });

    const collector = reply.createMessageComponentCollector({
      componentType: ComponentType.Button,
      filter: (i) => i.user.id === interaction.user.id,
      time: 15_000,
      max: 1,
    });

    collector.on('collect', async (i) => {
      const isTruth = i.customId === 'tod_truth';
      const prompt = randomElement(isTruth ? TRUTHS : DARES);

      const resultEmbed = createEmbed(COLORS.fun)
        .setTitle(isTruth ? '💬 Truth' : '🔥 Dare')
        .setDescription(prompt);

      const disabledRow = new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder()
          .setCustomId('tod_truth')
          .setLabel('Truth')
          .setEmoji('💬')
          .setStyle(isTruth ? ButtonStyle.Success : ButtonStyle.Secondary)
          .setDisabled(true),
        new ButtonBuilder()
          .setCustomId('tod_dare')
          .setLabel('Dare')
          .setEmoji('🔥')
          .setStyle(!isTruth ? ButtonStyle.Success : ButtonStyle.Secondary)
          .setDisabled(true),
      );

      await i.update({ embeds: [resultEmbed], components: [disabledRow] });
    });

    collector.on('end', async (collected) => {
      if (collected.size === 0) {
        const timeoutEmbed = createEmbed(COLORS.warning)
          .setTitle('⏰ Time\'s Up!')
          .setDescription('You took too long to choose! Run the command again to play.');

        const disabledRow = new ActionRowBuilder<ButtonBuilder>().addComponents(
          new ButtonBuilder()
            .setCustomId('tod_truth')
            .setLabel('Truth')
            .setEmoji('💬')
            .setStyle(ButtonStyle.Secondary)
            .setDisabled(true),
          new ButtonBuilder()
            .setCustomId('tod_dare')
            .setLabel('Dare')
            .setEmoji('🔥')
            .setStyle(ButtonStyle.Secondary)
            .setDisabled(true),
        );

        await interaction.editReply({ embeds: [timeoutEmbed], components: [disabledRow] });
      }
    });
  },
};

export default command;
