import { SlashCommandBuilder } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { createEmbed } from '../../core/embed';
import { CATEGORIES, COLORS } from '../../utils/constants';
import { randomElement } from '../../utils/helpers';

const RESPONSES = [
  'It is certain.',
  'It is decidedly so.',
  'Without a doubt.',
  'Yes, definitely.',
  'You may rely on it.',
  'As I see it, yes.',
  'Most likely.',
  'Outlook good.',
  'Yes.',
  'Signs point to yes.',
  'Reply hazy, try again.',
  'Ask again later.',
  'Better not tell you now.',
  'Cannot predict now.',
  'Concentrate and ask again.',
  "Don't count on it.",
  'My reply is no.',
  'My sources say no.',
  'Outlook not so good.',
  'Very doubtful.',
];

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('8ball')
    .setDescription('Ask the magic 8-ball a question')
    .addStringOption((o) =>
      o.setName('question').setDescription('Your question').setRequired(true),
    ),
  category: CATEGORIES.fun,
  cooldown: 5,
  async execute(interaction) {
    await interaction.deferReply();
    const guildId = interaction.guild!.id;
    const question = interaction.options.getString('question', true);
    const answer = randomElement(RESPONSES);

    const title = await tGuild(guildId, 'fun.8ball.title');

    const embed = createEmbed(COLORS.fun)
      .setTitle(`🎱 ${title}`)
      .addFields(
        { name: '❓ Question', value: question },
        { name: '🔮 Answer', value: answer },
      );

    await interaction.editReply({ embeds: [embed] });
  },
};

export default command;
