import { SlashCommandBuilder } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { createEmbed } from '../../core/embed';
import { CATEGORIES, COLORS } from '../../utils/constants';
import { randomElement } from '../../utils/helpers';

const HUG_MESSAGES = [
  '{user} gives {target} a big warm hug! 🤗',
  '{user} wraps their arms around {target} tightly!',
  '{user} sneaks up behind {target} and gives them a surprise hug!',
  '{user} gives {target} the coziest hug ever! So warm~',
  '{user} hugs {target} so tight they can barely breathe!',
  '{user} pulls {target} into a gentle, comforting hug.',
  '{user} runs up to {target} and bear-hugs them!',
  '{user} gives {target} a soft and sweet hug. 💕',
  '{user} wraps {target} in a blanket and hugs them!',
  '{user} tackles {target} with a flying hug!',
  '{user} gives {target} a hug that could melt the coldest heart.',
  '{user} and {target} share the warmest hug of the day!',
  '{user} hugs {target} like there is no tomorrow!',
  '{user} gives {target} a group-hug-worthy squeeze!',
  '{user} sends virtual hugs to {target}! Consider yourself hugged!',
];

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('hug')
    .setDescription('Give someone a warm hug!')
    .addUserOption((o) => o.setName('user').setDescription('The user to hug').setRequired(true)),
  category: CATEGORIES.fun,
  cooldown: 5,
  async execute(interaction) {
    const target = interaction.options.getUser('user', true);
    const guildId = interaction.guild!.id;

    await interaction.deferReply();

    const template = randomElement(HUG_MESSAGES);
    const message = template
      .replace('{user}', `${interaction.user}`)
      .replace('{target}', `${target}`);

    const embed = createEmbed(COLORS.fun)
      .setDescription(message);

    await interaction.editReply({ embeds: [embed] });
  },
};

export default command;
