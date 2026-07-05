import { SlashCommandBuilder } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { createEmbed } from '../../core/embed';
import { CATEGORIES, COLORS } from '../../utils/constants';
import { randomElement } from '../../utils/helpers';

const FACTS: string[] = [
  'Honey never spoils. Archaeologists have found 3,000-year-old honey in Egyptian tombs that was still edible.',
  'Octopuses have three hearts and blue blood.',
  'A group of flamingos is called a "flamboyance."',
  'Bananas are berries, but strawberries are not.',
  'The shortest war in history lasted 38 to 45 minutes between Britain and Zanzibar in 1896.',
  'A single cloud can weigh more than 1 million pounds.',
  'There are more stars in the universe than grains of sand on all of Earth\'s beaches.',
  'The human nose can detect over 1 trillion different scents.',
  'Cows have best friends and get stressed when separated from them.',
  'The inventor of the Pringles can is buried in one.',
  'An octopus has nine brains -- one central brain and one in each arm.',
  'Water can boil and freeze at the same time under the right conditions (triple point).',
  'A day on Venus is longer than a year on Venus.',
  'Sharks have been around longer than trees.',
  'The total weight of all ants on Earth is roughly equal to the total weight of all humans.',
  'Wombat droppings are cube-shaped to prevent them from rolling away.',
  'The speed of a computer mouse is measured in "Mickeys."',
  'A bolt of lightning is five times hotter than the surface of the sun.',
  'There are more possible iterations of a game of chess than atoms in the known universe.',
  'Sea otters hold hands while they sleep so they don\'t drift apart.',
  'The heart of a blue whale is so big that a small child could swim through its arteries.',
  'Cleopatra lived closer in time to the Moon landing than to the construction of the Great Pyramid.',
  'Scotland\'s national animal is the unicorn.',
  'The average person walks about 100,000 miles in a lifetime -- roughly four trips around the world.',
  'A teaspoon of a neutron star would weigh about 6 billion tons.',
  'The longest hiccuping spree lasted 68 years.',
  'Venus is the only planet that spins clockwise.',
  'Humans share about 60% of their DNA with bananas.',
  'The Eiffel Tower can grow up to 6 inches taller during summer due to thermal expansion.',
  'An average cumulus cloud weighs around 1.1 million pounds.',
  'Your brain uses about 20% of your total energy despite being only 2% of your body weight.',
];

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('fact')
    .setDescription('Get a random fun fact'),
  category: CATEGORIES.fun,
  cooldown: 5,
  async execute(interaction) {
    await interaction.deferReply();
    const guildId = interaction.guild!.id;
    const fact = randomElement(FACTS);

    const title = await tGuild(guildId, 'fun.fact.title');

    const embed = createEmbed(COLORS.fun)
      .setTitle(title)
      .setDescription(fact);

    await interaction.editReply({ embeds: [embed] });
  },
};

export default command;
