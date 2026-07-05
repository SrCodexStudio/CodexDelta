import { SlashCommandBuilder } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { createEmbed } from '../../core/embed';
import { CATEGORIES, COLORS } from '../../utils/constants';
import { randomElement } from '../../utils/helpers';

const TOP_TEXTS = [
  'When the code finally compiles',
  'Nobody:  Absolutely nobody:  Me at 3 AM:',
  'When you fix one bug',
  'Me explaining to my boss',
  'That moment when',
  'POV: You just pushed to production',
  'When someone says "it works on my machine"',
  'Me after writing 10 lines of code',
  'The face you make when',
  'When the deadline is tomorrow',
  'When you forget to save',
  'My brain during an exam',
  'Me pretending to understand',
  'When the WiFi goes down',
  'When you finally find the semicolon',
  'That one friend who always',
  'Teachers: The test is easy. The test:',
  'Me on Monday morning',
  'When your code works first try',
  'When someone touches your food',
  'Me trying to adult',
  'When someone says "quick question"',
  'That feeling when',
  'When you realize it\'s only Tuesday',
];

const BOTTOM_TEXTS = [
  'And 42 new bugs appear 🐛',
  'This is fine. 🔥',
  'Why I should have stayed in bed',
  '*confused screaming* 😱',
  'Task failed successfully ✅',
  'It ain\'t much but it\'s honest work 🌾',
  'Parkour! 🏃',
  'Suffering from success 😎',
  'Always has been 🔫',
  'We don\'t do that here 🙅',
  'I have no idea what I\'m doing 🐶',
  'Modern problems require modern solutions 🧠',
  'Outstanding move! ♟️',
  'Wait, that\'s illegal 👮',
  'Stonks 📈',
  'Not stonks 📉',
  'And I took that personally 😤',
  'Ah yes, enslaved moisture 💧',
  'They called me a madman 🤪',
  'Reality can be whatever I want 💎',
  'A surprise to be sure, but a welcome one ⭐',
  'I see this as an absolute win! 🏆',
  'You guys are getting paid? 💸',
  'Improvise. Adapt. Overcome. 🦾',
];

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('meme')
    .setDescription('Generate a random meme with top and bottom text'),
  category: CATEGORIES.fun,
  cooldown: 5,
  async execute(interaction) {
    await interaction.deferReply();

    const top = randomElement(TOP_TEXTS);
    const bottom = randomElement(BOTTOM_TEXTS);

    const embed = createEmbed(COLORS.fun)
      .setTitle(top)
      .setDescription(`\n${bottom}`);

    await interaction.editReply({ embeds: [embed] });
  },
};

export default command;
