import { SlashCommandBuilder } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { createEmbed } from '../../core/embed';
import { CATEGORIES, COLORS } from '../../utils/constants';
import { randomElement } from '../../utils/helpers';

const JOKES: string[] = [
  'Why do programmers prefer dark mode?\n\nBecause light attracts bugs.',
  'How do trees access the internet?\n\nThey log in.',
  'Why did the scarecrow win an award?\n\nBecause he was outstanding in his field.',
  'I told my wife she was drawing her eyebrows too high.\n\nShe looked surprised.',
  'What do you call a fake noodle?\n\nAn impasta.',
  'Why don\'t scientists trust atoms?\n\nBecause they make up everything.',
  'What do you call a bear with no teeth?\n\nA gummy bear.',
  'I used to hate facial hair, but then it grew on me.',
  'Why did the bicycle fall over?\n\nBecause it was two-tired.',
  'What do you call a dog that does magic tricks?\n\nA Labracadabrador.',
  'Why can\'t you hear a pterodactyl going to the bathroom?\n\nBecause the P is silent.',
  'I\'m reading a book about anti-gravity. It\'s impossible to put down.',
  'What did the ocean say to the beach?\n\nNothing, it just waved.',
  'Why do cows wear bells?\n\nBecause their horns don\'t work.',
  'What do you call cheese that isn\'t yours?\n\nNacho cheese.',
  'I used to play piano by ear, but now I use my hands.',
  'Why did the math book look so sad?\n\nBecause it had too many problems.',
  'What do you call a lazy kangaroo?\n\nA pouch potato.',
  'How does a penguin build its house?\n\nIgloos it together.',
  'Why don\'t eggs tell jokes?\n\nThey\'d crack each other up.',
  'What did one wall say to the other wall?\n\nI\'ll meet you at the corner.',
  'Why did the golfer bring two pairs of pants?\n\nIn case he got a hole in one.',
  'What do you get when you cross a snowman with a vampire?\n\nFrostbite.',
  'I only know 25 letters of the alphabet. I don\'t know Y.',
  'Why did the tomato turn red?\n\nBecause it saw the salad dressing.',
  'What do you call a sleeping dinosaur?\n\nA dino-snore.',
  'How do you organize a space party?\n\nYou planet.',
  'What did the grape do when it got stepped on?\n\nIt let out a little wine.',
  'Why don\'t skeletons fight each other?\n\nThey don\'t have the guts.',
  'What do you call a fish without eyes?\n\nA fsh.',
  'I told a chemistry joke once. There was no reaction.',
];

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('joke')
    .setDescription('Get a random joke'),
  category: CATEGORIES.fun,
  cooldown: 5,
  async execute(interaction) {
    await interaction.deferReply();
    const guildId = interaction.guild!.id;
    const joke = randomElement(JOKES);

    const title = await tGuild(guildId, 'fun.joke.title');

    const embed = createEmbed(COLORS.fun)
      .setTitle(title)
      .setDescription(joke);

    await interaction.editReply({ embeds: [embed] });
  },
};

export default command;
