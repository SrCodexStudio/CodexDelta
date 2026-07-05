import { SlashCommandBuilder } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { createEmbed } from '../../core/embed';
import { CATEGORIES, COLORS } from '../../utils/constants';
import { randomElement } from '../../utils/helpers';

const SLAP_MESSAGES = [
  '{user} slaps {target} with a large trout! 🐟',
  '{user} gives {target} a mighty slap! WHACK!',
  '{user} slaps {target} with a rubber chicken! 🐔',
  '{user} slaps {target} across the face with a keyboard!',
  '{user} slaps {target} with the power of a thousand suns!',
  '{user} gently slaps {target}... just kidding, it was HARD!',
  '{user} slaps {target} with a wet noodle!',
  '{user} slaps {target} so hard they spin in a full circle!',
  '{user} delivers a legendary slap to {target}! Critical hit!',
  '{user} slaps {target} with a rolled-up newspaper!',
  '{user} gives {target} a reality check slap!',
  '{user} winds up and slaps {target} into next week!',
  '{user} slaps {target} with a pillow! Poof! 💨',
  '{user} slaps {target} with an oversized foam hand!',
  '{user} surprise slaps {target} from behind a corner!',
];

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('slap')
    .setDescription('Slap another user!')
    .addUserOption((o) => o.setName('user').setDescription('The user to slap').setRequired(true)),
  category: CATEGORIES.fun,
  cooldown: 5,
  async execute(interaction) {
    const target = interaction.options.getUser('user', true);
    const guildId = interaction.guild!.id;

    await interaction.deferReply();

    const template = randomElement(SLAP_MESSAGES);
    const message = template
      .replace('{user}', `${interaction.user}`)
      .replace('{target}', `${target}`);

    const embed = createEmbed(COLORS.fun)
      .setDescription(message);

    await interaction.editReply({ embeds: [embed] });
  },
};

export default command;
