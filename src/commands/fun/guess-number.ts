import { SlashCommandBuilder, TextChannel, Message } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { createEmbed } from '../../core/embed';
import { CATEGORIES, COLORS } from '../../utils/constants';
import { randomInt } from '../../utils/helpers';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('guess-number')
    .setDescription('Guess the number! Bot picks 1-100, you have 7 tries'),
  category: CATEGORIES.fun,
  cooldown: 30,
  async execute(interaction) {
    const target = randomInt(1, 100);
    let attempts = 0;
    const maxAttempts = 7;

    const embed = createEmbed(COLORS.fun)
      .setTitle('🔢 Guess the Number!')
      .setDescription(
        `I'm thinking of a number between **1** and **100**.\n` +
        `You have **${maxAttempts}** attempts. Type your guess in chat!`,
      )
      .setFooter({ text: `${maxAttempts} attempts remaining` });

    await interaction.reply({ embeds: [embed] });

    const channel = interaction.channel! as TextChannel;
    const collector = channel.createMessageCollector({
      filter: (m: Message) => {
        if (m.author.id !== interaction.user.id) return false;
        const num = parseInt(m.content, 10);
        return !isNaN(num) && num >= 1 && num <= 100;
      },
      time: 60_000,
    });

    let ended = false;

    collector.on('collect', async (m: Message) => {
      if (ended) return;
      attempts++;
      const guess = parseInt(m.content, 10);

      if (guess === target) {
        ended = true;
        const winEmbed = createEmbed(COLORS.success)
          .setTitle('🎉 You Got It!')
          .setDescription(
            `The number was **${target}**!\nYou guessed it in **${attempts}** attempt${attempts === 1 ? '' : 's'}!`,
          );
        await channel.send({ embeds: [winEmbed] });
        collector.stop('won');
        return;
      }

      if (attempts >= maxAttempts) {
        ended = true;
        const loseEmbed = createEmbed(COLORS.error)
          .setTitle('💀 Game Over!')
          .setDescription(
            `You ran out of attempts! The number was **${target}**.`,
          );
        await channel.send({ embeds: [loseEmbed] });
        collector.stop('lost');
        return;
      }

      const remaining = maxAttempts - attempts;
      const hint = guess < target ? '⬆️ **Higher!**' : '⬇️ **Lower!**';
      const hintEmbed = createEmbed(COLORS.fun)
        .setDescription(`${hint}\n${remaining} attempt${remaining === 1 ? '' : 's'} remaining.`);
      await channel.send({ embeds: [hintEmbed] });
    });

    collector.on('end', async (_: any, reason: string) => {
      if (reason === 'time' && !ended) {
        const timeoutEmbed = createEmbed(COLORS.warning)
          .setTitle('⏰ Time\'s Up!')
          .setDescription(`You took too long! The number was **${target}**.`);
        await channel.send({ embeds: [timeoutEmbed] });
      }
    });
  },
};

export default command;
