import { SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { successEmbed } from '../../core/embed';
import { ensureGuild, db } from '../../core/database';
import { CATEGORIES } from '../../utils/constants';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('antiinvite')
    .setDescription('Enable or disable anti-invite protection')
    .addBooleanOption((o) =>
      o.setName('enable').setDescription('Enable or disable anti-invite').setRequired(true),
    )
    .addStringOption((o) =>
      o
        .setName('action')
        .setDescription('Action to take when an invite is detected')
        .addChoices(
          { name: 'Delete', value: 'delete' },
          { name: 'Warn', value: 'warn' },
          { name: 'Mute', value: 'mute' },
        ),
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
  category: CATEGORIES.automod,
  async execute(interaction) {
    await interaction.deferReply();
    const guildId = interaction.guild!.id;
    await ensureGuild(guildId);

    const enable = interaction.options.getBoolean('enable', true);
    const action = interaction.options.getString('action');

    const updateData: Record<string, unknown> = { antiInviteEnabled: enable };
    if (action !== null) updateData.antiInviteAction = action;

    await db.autoModConfig.upsert({
      where: { guildId },
      update: updateData,
      create: { guildId, ...updateData },
    });

    const message = enable
      ? await tGuild(guildId, 'automod.antiinvite.enabled')
      : await tGuild(guildId, 'automod.antiinvite.disabled');

    await interaction.editReply({ embeds: [successEmbed(message)] });
  },
};

export default command;
