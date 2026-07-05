import { SlashCommandBuilder, ButtonBuilder, ButtonStyle, ActionRowBuilder, ComponentType } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { createEmbed } from '../../core/embed';
import { CATEGORIES, COLORS } from '../../utils/constants';
import { randomElement } from '../../utils/helpers';

interface TriviaQuestion {
  question: string;
  answers: string[];
  correct: number;
}

const TRIVIA_QUESTIONS: TriviaQuestion[] = [
  { question: 'What planet is known as the Red Planet?', answers: ['Venus', 'Mars', 'Jupiter', 'Saturn'], correct: 1 },
  { question: 'What is the largest ocean on Earth?', answers: ['Atlantic', 'Indian', 'Arctic', 'Pacific'], correct: 3 },
  { question: 'How many legs does a spider have?', answers: ['6', '8', '10', '12'], correct: 1 },
  { question: 'What element does "O" represent on the periodic table?', answers: ['Osmium', 'Oxygen', 'Gold', 'Oganesson'], correct: 1 },
  { question: 'In what year did the Titanic sink?', answers: ['1905', '1912', '1920', '1898'], correct: 1 },
  { question: 'What is the smallest country in the world?', answers: ['Monaco', 'Nauru', 'Vatican City', 'San Marino'], correct: 2 },
  { question: 'Which gas do plants absorb from the atmosphere?', answers: ['Oxygen', 'Nitrogen', 'Carbon Dioxide', 'Hydrogen'], correct: 2 },
  { question: 'What is the hardest natural substance on Earth?', answers: ['Gold', 'Iron', 'Diamond', 'Platinum'], correct: 2 },
  { question: 'How many continents are there?', answers: ['5', '6', '7', '8'], correct: 2 },
  { question: 'What is the chemical symbol for water?', answers: ['HO', 'H2O', 'OH2', 'H2O2'], correct: 1 },
  { question: 'Which planet is closest to the Sun?', answers: ['Venus', 'Earth', 'Mercury', 'Mars'], correct: 2 },
  { question: 'What is the largest mammal in the world?', answers: ['Elephant', 'Blue Whale', 'Giraffe', 'Hippopotamus'], correct: 1 },
  { question: 'Who painted the Mona Lisa?', answers: ['Michelangelo', 'Leonardo da Vinci', 'Raphael', 'Donatello'], correct: 1 },
  { question: 'What is the capital of Japan?', answers: ['Seoul', 'Beijing', 'Bangkok', 'Tokyo'], correct: 3 },
  { question: 'How many bones does an adult human have?', answers: ['186', '206', '226', '246'], correct: 1 },
  { question: 'What is the speed of light approximately?', answers: ['300,000 km/s', '150,000 km/s', '500,000 km/s', '100,000 km/s'], correct: 0 },
  { question: 'Which language has the most native speakers?', answers: ['English', 'Spanish', 'Mandarin Chinese', 'Hindi'], correct: 2 },
  { question: 'What year did World War II end?', answers: ['1943', '1944', '1945', '1946'], correct: 2 },
  { question: 'What is the largest desert in the world?', answers: ['Sahara', 'Gobi', 'Antarctic', 'Arabian'], correct: 2 },
  { question: 'How many hearts does an octopus have?', answers: ['1', '2', '3', '4'], correct: 2 },
  { question: 'What is the tallest mountain in the world?', answers: ['K2', 'Kangchenjunga', 'Mount Everest', 'Lhotse'], correct: 2 },
  { question: 'Which country invented pizza?', answers: ['France', 'Spain', 'Italy', 'Greece'], correct: 2 },
  { question: 'What does DNA stand for?', answers: ['Deoxyribonucleic Acid', 'Dinitrogen Acid', 'Dynamic Nuclear Acid', 'Dual Nucleic Acid'], correct: 0 },
  { question: 'What is the currency of the United Kingdom?', answers: ['Euro', 'Dollar', 'Pound Sterling', 'Franc'], correct: 2 },
  { question: 'How many players are on a soccer team?', answers: ['9', '10', '11', '12'], correct: 2 },
  { question: 'What color do you get when you mix red and blue?', answers: ['Green', 'Orange', 'Purple', 'Brown'], correct: 2 },
];

const LABELS = ['A', 'B', 'C', 'D'];

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('trivia')
    .setDescription('Answer a random trivia question!'),
  category: CATEGORIES.fun,
  cooldown: 30,
  async execute(interaction) {
    const trivia = randomElement(TRIVIA_QUESTIONS);

    const answersText = trivia.answers
      .map((a, i) => `**${LABELS[i]}:** ${a}`)
      .join('\n');

    const embed = createEmbed(COLORS.fun)
      .setTitle('🧠 Trivia Time!')
      .setDescription(`${trivia.question}\n\n${answersText}`)
      .setFooter({ text: 'You have 15 seconds to answer!' });

    const buttons = trivia.answers.map((_, i) =>
      new ButtonBuilder()
        .setCustomId(`trivia_${i}`)
        .setLabel(LABELS[i]!)
        .setStyle(ButtonStyle.Primary),
    );

    const row = new ActionRowBuilder<ButtonBuilder>().addComponents(buttons);

    const reply = await interaction.reply({ embeds: [embed], components: [row], fetchReply: true });

    const collector = reply.createMessageComponentCollector({
      componentType: ComponentType.Button,
      filter: (i) => i.user.id === interaction.user.id,
      time: 15_000,
      max: 1,
    });

    collector.on('collect', async (i) => {
      const chosen = parseInt(i.customId.split('_')[1]!, 10);
      const isCorrect = chosen === trivia.correct;

      const resultEmbed = createEmbed(isCorrect ? COLORS.success : COLORS.error)
        .setTitle(isCorrect ? '✅ Correct!' : '❌ Wrong!')
        .setDescription(
          isCorrect
            ? `Great job! **${trivia.answers[trivia.correct]}** was the right answer!`
            : `The correct answer was **${LABELS[trivia.correct]}: ${trivia.answers[trivia.correct]}**`,
        );

      const disabledButtons = trivia.answers.map((_, idx) =>
        new ButtonBuilder()
          .setCustomId(`trivia_${idx}`)
          .setLabel(LABELS[idx]!)
          .setStyle(idx === trivia.correct ? ButtonStyle.Success : idx === chosen ? ButtonStyle.Danger : ButtonStyle.Secondary)
          .setDisabled(true),
      );
      const disabledRow = new ActionRowBuilder<ButtonBuilder>().addComponents(disabledButtons);

      await i.update({ embeds: [resultEmbed], components: [disabledRow] });
    });

    collector.on('end', async (collected) => {
      if (collected.size === 0) {
        const timeoutEmbed = createEmbed(COLORS.warning)
          .setTitle('⏰ Time\'s Up!')
          .setDescription(`You didn't answer in time! The correct answer was **${LABELS[trivia.correct]}: ${trivia.answers[trivia.correct]}**`);

        const disabledButtons = trivia.answers.map((_, idx) =>
          new ButtonBuilder()
            .setCustomId(`trivia_${idx}`)
            .setLabel(LABELS[idx]!)
            .setStyle(idx === trivia.correct ? ButtonStyle.Success : ButtonStyle.Secondary)
            .setDisabled(true),
        );
        const disabledRow = new ActionRowBuilder<ButtonBuilder>().addComponents(disabledButtons);

        await interaction.editReply({ embeds: [timeoutEmbed], components: [disabledRow] });
      }
    });
  },
};

export default command;
