import { SlashCommandBuilder } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { createEmbed } from '../../core/embed';
import { CATEGORIES, COLORS } from '../../utils/constants';
import { progressBar } from '../../utils/helpers';

function seedPercentage(id1: string, id2: string): number {
  const combined = [id1, id2].sort().join('');
  let hash = 0;
  for (let i = 0; i < combined.length; i++) {
    hash = (hash * 31 + combined.charCodeAt(i)) | 0;
  }
  return Math.abs(hash) % 101;
}

function heartEmoji(percent: number): string {
  if (percent >= 80) return '💖💖💖';
  if (percent >= 60) return '💗💗';
  if (percent >= 40) return '💛';
  if (percent >= 20) return '💔';
  return '🖤';
}

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('ship')
    .setDescription('Ship two users and see their compatibility')
    .addUserOption((o) =>
      o.setName('user1').setDescription('First user').setRequired(true),
    )
    .addUserOption((o) =>
      o.setName('user2').setDescription('Second user').setRequired(true),
    ),
  category: CATEGORIES.fun,
  cooldown: 5,
  async execute(interaction) {
    await interaction.deferReply();
    const guildId = interaction.guild!.id;
    const user1 = interaction.options.getUser('user1', true);
    const user2 = interaction.options.getUser('user2', true);

    const percent = seedPercentage(user1.id, user2.id);
    const bar = progressBar(percent, 100, 10);
    const hearts = heartEmoji(percent);

    const title = await tGuild(guildId, 'fun.ship.title');
    const result = await tGuild(guildId, 'fun.ship.result', {
      user1: user1.displayName,
      user2: user2.displayName,
      percent: String(percent),
      bar: `${bar} ${hearts}`,
    });

    const embed = createEmbed(COLORS.fun)
      .setTitle(`${hearts} ${title}`)
      .setDescription(result);

    await interaction.editReply({ embeds: [embed] });
  },
};

export default command;
