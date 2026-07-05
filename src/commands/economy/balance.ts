import { SlashCommandBuilder } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { createEmbed } from '../../core/embed';
import { ensureMember } from '../../core/database';
import { CATEGORIES, COLORS, EMOJIS } from '../../utils/constants';
import { formatNumber } from '../../utils/helpers';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('balance')
    .setDescription('Check your or another user\'s balance')
    .addUserOption((option) =>
      option
        .setName('user')
        .setDescription('The user to check the balance of')
        .setRequired(false),
    ),
  category: CATEGORIES.economy,
  cooldown: 5,
  async execute(interaction, client) {
    const guildId = interaction.guild!.id;
    await interaction.deferReply();

    const target = interaction.options.getUser('user') ?? interaction.user;
    const member = await ensureMember(guildId, target.id);

    const total = member.wallet + member.bank;

    const title = await tGuild(guildId, 'economy.balance.title', { user: target.displayName });
    const walletLabel = await tGuild(guildId, 'economy.balance.wallet');
    const bankLabel = await tGuild(guildId, 'economy.balance.bank');
    const totalLabel = await tGuild(guildId, 'economy.balance.total');

    const embed = createEmbed(COLORS.economy)
      .setTitle(title)
      .setThumbnail(target.displayAvatarURL())
      .addFields(
        { name: walletLabel, value: `${EMOJIS.coin} ${formatNumber(member.wallet)}`, inline: true },
        { name: bankLabel, value: `${EMOJIS.bank} ${formatNumber(member.bank)}`, inline: true },
        { name: totalLabel, value: `${EMOJIS.coin} ${formatNumber(total)}`, inline: true },
      );

    await interaction.editReply({ embeds: [embed] });
  },
};

export default command;
