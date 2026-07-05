import { SlashCommandBuilder, ButtonBuilder, ButtonStyle, ActionRowBuilder, ComponentType } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { createEmbed } from '../../core/embed';
import { CATEGORIES, COLORS } from '../../utils/constants';
import { randomElement } from '../../utils/helpers';

interface WouldYouRather {
  optionA: string;
  optionB: string;
}

const WYR_QUESTIONS: WouldYouRather[] = [
  { optionA: 'Be able to fly', optionB: 'Be able to read minds' },
  { optionA: 'Live without music', optionB: 'Live without movies' },
  { optionA: 'Be invisible', optionB: 'Be able to teleport' },
  { optionA: 'Have unlimited money', optionB: 'Have unlimited knowledge' },
  { optionA: 'Live in the past', optionB: 'Live in the future' },
  { optionA: 'Never use social media again', optionB: 'Never watch a movie again' },
  { optionA: 'Be the funniest person in the room', optionB: 'Be the smartest person in the room' },
  { optionA: 'Have a rewind button for life', optionB: 'Have a pause button for life' },
  { optionA: 'Always be 10 minutes late', optionB: 'Always be 20 minutes early' },
  { optionA: 'Only eat pizza forever', optionB: 'Only eat tacos forever' },
  { optionA: 'Have super strength', optionB: 'Have super speed' },
  { optionA: 'Live in a treehouse', optionB: 'Live in a submarine' },
  { optionA: 'Know every language', optionB: 'Play every instrument' },
  { optionA: 'Be famous but unhappy', optionB: 'Be unknown but happy' },
  { optionA: 'Have no internet for a month', optionB: 'Have no phone for a month' },
  { optionA: 'Fight 100 duck-sized horses', optionB: 'Fight 1 horse-sized duck' },
  { optionA: 'Have free WiFi everywhere', optionB: 'Have free food everywhere' },
  { optionA: 'Be able to talk to animals', optionB: 'Speak every human language' },
  { optionA: 'Never feel cold again', optionB: 'Never feel hot again' },
  { optionA: 'Have a personal chef', optionB: 'Have a personal chauffeur' },
  { optionA: 'Live without air conditioning', optionB: 'Live without heating' },
  { optionA: 'Be a famous athlete', optionB: 'Be a famous scientist' },
  { optionA: 'Have X-ray vision', optionB: 'Have super hearing' },
  { optionA: 'Travel to space', optionB: 'Travel to the deepest ocean' },
  { optionA: 'Only whisper for the rest of your life', optionB: 'Only shout for the rest of your life' },
  { optionA: 'Never need to sleep', optionB: 'Never need to eat' },
];

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('would-you-rather')
    .setDescription('Would you rather... vote with others!'),
  category: CATEGORIES.fun,
  cooldown: 30,
  async execute(interaction) {
    const wyr = randomElement(WYR_QUESTIONS);
    const voters = new Map<string, 'A' | 'B'>();

    const embed = createEmbed(COLORS.fun)
      .setTitle('🤔 Would You Rather...')
      .setDescription(`**A:** ${wyr.optionA}\n\n**B:** ${wyr.optionB}`)
      .setFooter({ text: 'Voting ends in 30 seconds! Everyone can vote.' });

    const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
      new ButtonBuilder()
        .setCustomId('wyr_a')
        .setLabel('Option A')
        .setStyle(ButtonStyle.Primary),
      new ButtonBuilder()
        .setCustomId('wyr_b')
        .setLabel('Option B')
        .setStyle(ButtonStyle.Danger),
    );

    const reply = await interaction.reply({ embeds: [embed], components: [row], fetchReply: true });

    const collector = reply.createMessageComponentCollector({
      componentType: ComponentType.Button,
      time: 30_000,
    });

    collector.on('collect', async (i) => {
      const choice = i.customId === 'wyr_a' ? 'A' : 'B';
      voters.set(i.user.id, choice);

      const votesA = [...voters.values()].filter((v) => v === 'A').length;
      const votesB = [...voters.values()].filter((v) => v === 'B').length;

      await i.reply({
        content: `You voted for **Option ${choice}**! (${voters.size} total votes)`,
        ephemeral: true,
      });

      const updatedEmbed = createEmbed(COLORS.fun)
        .setTitle('🤔 Would You Rather...')
        .setDescription(`**A:** ${wyr.optionA}\n\n**B:** ${wyr.optionB}`)
        .setFooter({ text: `${voters.size} vote(s) so far -- voting ends in 30 seconds!` });

      await interaction.editReply({ embeds: [updatedEmbed], components: [row] });
    });

    collector.on('end', async () => {
      const votesA = [...voters.values()].filter((v) => v === 'A').length;
      const votesB = [...voters.values()].filter((v) => v === 'B').length;
      const total = votesA + votesB;

      const pctA = total > 0 ? Math.round((votesA / total) * 100) : 0;
      const pctB = total > 0 ? Math.round((votesB / total) * 100) : 0;

      const barLength = 20;
      const filledA = total > 0 ? Math.round((votesA / total) * barLength) : 0;
      const filledB = barLength - filledA;
      const bar = '🟦'.repeat(filledA) + '🟥'.repeat(filledB);

      const resultEmbed = createEmbed(COLORS.fun)
        .setTitle('🤔 Would You Rather -- Results!')
        .setDescription(
          `**A:** ${wyr.optionA}\n**B:** ${wyr.optionB}\n\n` +
          `${bar}\n\n` +
          `**Option A:** ${votesA} vote(s) (${pctA}%)\n` +
          `**Option B:** ${votesB} vote(s) (${pctB}%)`,
        )
        .setFooter({ text: `${total} total vote(s)` });

      const disabledRow = new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder()
          .setCustomId('wyr_a')
          .setLabel(`Option A -- ${pctA}%`)
          .setStyle(ButtonStyle.Primary)
          .setDisabled(true),
        new ButtonBuilder()
          .setCustomId('wyr_b')
          .setLabel(`Option B -- ${pctB}%`)
          .setStyle(ButtonStyle.Danger)
          .setDisabled(true),
      );

      await interaction.editReply({ embeds: [resultEmbed], components: [disabledRow] });
    });
  },
};

export default command;
