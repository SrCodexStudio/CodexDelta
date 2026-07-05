import { SlashCommandBuilder, PermissionFlagsBits, TextChannel } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { successEmbed, errorEmbed } from '../../core/embed';
import { ensureGuild, db } from '../../core/database';
import { CATEGORIES, EMOJIS } from '../../utils/constants';
import { parseJsonSafe } from '../../utils/helpers';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('greroll')
    .setDescription('Reroll giveaway winners')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addStringOption((o) =>
      o.setName('message_id').setDescription('The giveaway message ID').setRequired(true),
    )
    .addIntegerOption((o) =>
      o.setName('winners').setDescription('Number of new winners').setMinValue(1).setMaxValue(20),
    ),
  category: CATEGORIES.giveaway,
  async execute(interaction) {
    await interaction.deferReply();
    const guildId = interaction.guild!.id;
    const messageId = interaction.options.getString('message_id', true);
    const winnerCount = interaction.options.getInteger('winners') ?? 1;

    await ensureGuild(guildId);

    const giveaway = await db.giveaway.findFirst({ where: { messageId, guildId } });

    if (!giveaway) {
      const msg = await tGuild(guildId, 'giveaway.reroll.not_found');
      await interaction.editReply({ embeds: [errorEmbed(msg)] });
      return;
    }

    if (!giveaway.ended) {
      const msg = await tGuild(guildId, 'giveaway.reroll.not_ended');
      await interaction.editReply({ embeds: [errorEmbed(msg)] });
      return;
    }

    const participants = parseJsonSafe<string[]>(giveaway.participants, []);
    if (participants.length === 0) {
      const msg = await tGuild(guildId, 'giveaway.reroll.no_participants');
      await interaction.editReply({ embeds: [errorEmbed(msg)] });
      return;
    }

    const previousWinners = parseJsonSafe<string[]>(giveaway.winnerIds, []);
    const eligible = participants.filter((id) => !previousWinners.includes(id));
    const pool = eligible.length >= winnerCount ? eligible : participants;

    const shuffled = [...pool].sort(() => Math.random() - 0.5);
    const winners = shuffled.slice(0, Math.min(winnerCount, shuffled.length));

    await db.giveaway.update({
      where: { messageId },
      data: { winnerIds: JSON.stringify(winners) },
    });

    const channel = (await interaction.guild!.channels
      .fetch(giveaway.channelId)
      .catch(() => null)) as TextChannel | null;

    if (channel) {
      const announcement = await tGuild(guildId, 'giveaway.reroll.announcement', {
        winners: winners.map((id) => `<@${id}>`).join(', '),
        prize: giveaway.prize,
      });
      await channel.send(`${EMOJIS.giveaway} ${announcement}`).catch(() => {});
    }

    const msg = await tGuild(guildId, 'giveaway.reroll.success', {
      count: winners.length,
      prize: giveaway.prize,
    });
    await interaction.editReply({ embeds: [successEmbed(msg)] });
  },
};

export default command;
