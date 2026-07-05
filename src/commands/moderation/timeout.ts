import { SlashCommandBuilder, PermissionFlagsBits, GuildMember } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { errorEmbed, modEmbed } from '../../core/embed';
import { canModerate } from '../../core/permissions';
import { ensureGuild } from '../../core/database';
import { parseDuration, formatDuration } from '../../utils/time';
import { CATEGORIES } from '../../utils/constants';

const MAX_TIMEOUT_MS = 2_419_200_000; // 28 days

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('timeout')
    .setDescription('Timeout a user for a specified duration')
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
    .addUserOption((o) => o.setName('user').setDescription('The user to timeout').setRequired(true))
    .addStringOption((o) =>
      o.setName('duration').setDescription('Duration (e.g. 1h, 30m, 1d)').setRequired(true),
    )
    .addStringOption((o) => o.setName('reason').setDescription('Reason for the timeout').setMaxLength(512)),
  category: CATEGORIES.moderation,
  cooldown: 3,
  async execute(interaction, client) {
    const target = interaction.options.getUser('user', true);
    const durationInput = interaction.options.getString('duration', true);
    const reason = interaction.options.getString('reason') ?? 'No reason provided';
    const guildId = interaction.guild!.id;

    await interaction.deferReply();

    const durationMs = parseDuration(durationInput);

    if (durationMs === null) {
      const msg = await tGuild(guildId, 'common.invalid_duration');
      await interaction.editReply({ embeds: [errorEmbed(msg)] });
      return;
    }

    if (durationMs > MAX_TIMEOUT_MS) {
      const msg = await tGuild(guildId, 'common.invalid_duration');
      await interaction.editReply({ embeds: [errorEmbed(msg)] });
      return;
    }

    const member = interaction.member as GuildMember;
    const targetMember = await interaction.guild!.members.fetch(target.id).catch(() => null);

    if (!targetMember) {
      const msg = await tGuild(guildId, 'common.user_not_found');
      await interaction.editReply({ embeds: [errorEmbed(msg)] });
      return;
    }

    if (target.id === interaction.user.id) {
      const msg = await tGuild(guildId, 'common.cannot_self');
      await interaction.editReply({ embeds: [errorEmbed(msg)] });
      return;
    }

    if (target.id === interaction.guild!.ownerId) {
      const msg = await tGuild(guildId, 'common.cannot_owner');
      await interaction.editReply({ embeds: [errorEmbed(msg)] });
      return;
    }

    if (!canModerate(member, targetMember)) {
      const msg = await tGuild(guildId, 'common.cannot_moderate');
      await interaction.editReply({ embeds: [errorEmbed(msg)] });
      return;
    }

    const formattedDuration = formatDuration(durationMs);

    await target
      .send({
        embeds: [
          modEmbed(
            await tGuild(guildId, 'moderation.timeout.dm', {
              server: interaction.guild!.name,
              duration: formattedDuration,
              reason,
            }),
            [],
          ),
        ],
      })
      .catch(() => {});

    await targetMember.timeout(durationMs, `${interaction.user.tag}: ${reason}`);

    await ensureGuild(guildId);
    await client.db.modCase.create({
      data: {
        guildId,
        userId: target.id,
        moderatorId: interaction.user.id,
        action: 'timeout',
        reason,
        duration: formattedDuration,
      },
    });

    await interaction.editReply({
      embeds: [
        modEmbed('Timeout', [
          { name: 'User', value: `${target} (${target.tag})` },
          { name: 'Moderator', value: `${interaction.user}` },
          { name: 'Duration', value: formattedDuration },
          { name: 'Reason', value: reason },
        ]),
      ],
    });
  },
};

export default command;
