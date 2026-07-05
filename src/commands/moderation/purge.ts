import { SlashCommandBuilder, PermissionFlagsBits, TextChannel } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { successEmbed, errorEmbed } from '../../core/embed';
import { ensureGuild } from '../../core/database';
import { CATEGORIES } from '../../utils/constants';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('purge')
    .setDescription('Bulk delete messages from a channel')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
    .addIntegerOption((o) =>
      o
        .setName('amount')
        .setDescription('Number of messages to delete (1-100)')
        .setMinValue(1)
        .setMaxValue(100)
        .setRequired(true),
    )
    .addUserOption((o) => o.setName('user').setDescription('Filter messages by this user'))
    .addStringOption((o) =>
      o.setName('contains').setDescription('Filter messages containing this text'),
    ),
  category: CATEGORIES.moderation,
  cooldown: 5,
  async execute(interaction, client) {
    const amount = interaction.options.getInteger('amount', true);
    const filterUser = interaction.options.getUser('user');
    const contains = interaction.options.getString('contains');
    const guildId = interaction.guild!.id;

    await interaction.deferReply({ flags: 64 });

    if (!interaction.channel || !('bulkDelete' in interaction.channel)) {
      const msg = await tGuild(guildId, 'moderation.purge.no_messages');
      await interaction.editReply({ embeds: [errorEmbed(msg)] });
      return;
    }

    const channel = interaction.channel as TextChannel;

    const fetched = await channel.messages.fetch({ limit: 100 });

    let messages = [...fetched.values()];

    if (filterUser) {
      messages = messages.filter((m) => m.author.id === filterUser.id);
    }

    if (contains) {
      const search = contains.toLowerCase();
      messages = messages.filter((m) => m.content.toLowerCase().includes(search));
    }

    messages = messages.slice(0, amount);

    if (messages.length === 0) {
      const msg = await tGuild(guildId, 'moderation.purge.no_messages');
      await interaction.editReply({ embeds: [errorEmbed(msg)] });
      return;
    }

    const deleted = await channel.bulkDelete(messages, true);

    await ensureGuild(guildId);
    await client.db.modCase.create({
      data: {
        guildId,
        userId: interaction.user.id,
        moderatorId: interaction.user.id,
        action: 'purge',
        reason: `Purged ${deleted.size} messages`,
      },
    });

    const msg = await tGuild(guildId, 'moderation.purge.success', { count: deleted.size });
    await interaction.editReply({ embeds: [successEmbed(msg)] });
  },
};

export default command;
