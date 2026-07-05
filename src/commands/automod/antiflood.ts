import { SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { successEmbed } from '../../core/embed';
import { ensureGuild, db } from '../../core/database';
import { CATEGORIES } from '../../utils/constants';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('antiflood')
    .setDescription('Enable or disable anti-flood protection (strict anti-spam)')
    .addBooleanOption((o) =>
      o.setName('enable').setDescription('Enable or disable anti-flood').setRequired(true),
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
  category: CATEGORIES.automod,
  async execute(interaction) {
    await interaction.deferReply();
    const guildId = interaction.guild!.id;
    await ensureGuild(guildId);

    const enable = interaction.options.getBoolean('enable', true);

    await db.autoModConfig.upsert({
      where: { guildId },
      update: {
        antiSpamEnabled: enable,
        antiSpamThreshold: 3,
        antiSpamInterval: 3,
        antiSpamAction: 'warn',
      },
      create: {
        guildId,
        antiSpamEnabled: enable,
        antiSpamThreshold: 3,
        antiSpamInterval: 3,
        antiSpamAction: 'warn',
      },
    });

    const message = enable
      ? await tGuild(guildId, 'automod.antispam.enabled', { threshold: 3, interval: 3 })
      : await tGuild(guildId, 'automod.antispam.disabled');

    await interaction.editReply({ embeds: [successEmbed(message)] });
  },
};

export default command;
