import { SlashCommandBuilder } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { createEmbed } from '../../core/embed';
import { COLORS, CATEGORIES } from '../../utils/constants';

const NUMBER_EMOJIS = ['1️⃣', '2️⃣', '3️⃣', '4️⃣', '5️⃣'] as const;

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('poll')
    .setDescription('Create a poll with up to 5 options')
    .addStringOption((o) =>
      o.setName('question').setDescription('The poll question').setRequired(true),
    )
    .addStringOption((o) =>
      o.setName('option1').setDescription('First option').setRequired(true),
    )
    .addStringOption((o) =>
      o.setName('option2').setDescription('Second option').setRequired(true),
    )
    .addStringOption((o) =>
      o.setName('option3').setDescription('Third option'),
    )
    .addStringOption((o) =>
      o.setName('option4').setDescription('Fourth option'),
    )
    .addStringOption((o) =>
      o.setName('option5').setDescription('Fifth option'),
    ),
  category: CATEGORIES.utility,
  cooldown: 10,
  async execute(interaction) {
    const guildId = interaction.guild!.id;
    await interaction.deferReply();

    const question = interaction.options.getString('question', true);

    const options: string[] = [];
    for (let i = 1; i <= 5; i++) {
      const opt = interaction.options.getString(`option${i}`);
      if (opt) options.push(opt);
    }

    const title = await tGuild(guildId, 'utility.poll.title');

    const description = options
      .map((opt, idx) => `${NUMBER_EMOJIS[idx]} ${opt}`)
      .join('\n\n');

    const embed = createEmbed(COLORS.primary)
      .setTitle(`📊 ${title}`)
      .setDescription(`**${question}**\n\n${description}`)
      .setFooter({ text: `${await tGuild(guildId, 'utility.poll.created')} | CodexDelta` });

    const message = await interaction.editReply({ embeds: [embed] });

    for (let i = 0; i < options.length; i++) {
      await message.react(NUMBER_EMOJIS[i]!);
    }
  },
};

export default command;
