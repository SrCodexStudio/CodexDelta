import { SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { successEmbed } from '../../core/embed';
import { ensureGuild, db } from '../../core/database';
import { CATEGORIES } from '../../utils/constants';
import { parseJsonSafe } from '../../utils/helpers';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('log-events')
    .setDescription('Enable or disable logging for a specific event')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addStringOption((o) =>
      o
        .setName('event')
        .setDescription('The event name (e.g. messageDelete, memberJoin)')
        .setRequired(true),
    )
    .addBooleanOption((o) =>
      o.setName('enable').setDescription('Whether to enable or disable this event').setRequired(true),
    ),
  category: CATEGORIES.logging,
  async execute(interaction) {
    await interaction.deferReply();
    const guildId = interaction.guild!.id;
    await ensureGuild(guildId);

    const event = interaction.options.getString('event', true);
    const enable = interaction.options.getBoolean('enable', true);

    const config = await db.logConfig.upsert({
      where: { guildId },
      update: {},
      create: { guildId },
    });

    const events: Record<string, boolean> = parseJsonSafe(config.enabledEvents, {});
    events[event] = enable;

    await db.logConfig.update({
      where: { guildId },
      data: { enabledEvents: JSON.stringify(events) },
    });

    const key = enable ? 'logging.events.enabled' : 'logging.events.disabled';
    const msg = await tGuild(guildId, key, { event });
    await interaction.editReply({ embeds: [successEmbed(msg)] });
  },
};

export default command;
