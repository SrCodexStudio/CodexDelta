import { SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { createEmbed, successEmbed, errorEmbed, infoEmbed } from '../../core/embed';
import { ensureGuild, db } from '../../core/database';
import { CATEGORIES, COLORS } from '../../utils/constants';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('custom-response')
    .setDescription('Manage custom auto-responses')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addSubcommand((sub) =>
      sub
        .setName('add')
        .setDescription('Add a custom auto-response')
        .addStringOption((o) =>
          o
            .setName('trigger')
            .setDescription('The trigger word or phrase')
            .setRequired(true)
            .setMaxLength(100),
        )
        .addStringOption((o) =>
          o
            .setName('response')
            .setDescription('The response to send')
            .setRequired(true)
            .setMaxLength(2000),
        ),
    )
    .addSubcommand((sub) =>
      sub
        .setName('remove')
        .setDescription('Remove a custom auto-response')
        .addStringOption((o) =>
          o
            .setName('trigger')
            .setDescription('The trigger to remove')
            .setRequired(true)
            .setMaxLength(100),
        ),
    )
    .addSubcommand((sub) =>
      sub.setName('list').setDescription('List all custom auto-responses'),
    ),
  category: CATEGORIES.config,
  async execute(interaction) {
    await interaction.deferReply();

    const guildId = interaction.guild!.id;
    const subcommand = interaction.options.getSubcommand();

    await ensureGuild(guildId);

    if (subcommand === 'add') {
      const trigger = interaction.options.getString('trigger', true).toLowerCase();
      const response = interaction.options.getString('response', true);

      const existing = await db.customResponse.findUnique({
        where: { guildId_trigger: { guildId, trigger } },
      });

      if (existing) {
        const msg = await tGuild(guildId, 'config.custom_response.already_exists', {
          trigger,
        });
        await interaction.editReply({ embeds: [errorEmbed(msg)] });
        return;
      }

      await db.customResponse.create({
        data: {
          guildId,
          trigger,
          response,
          createdBy: interaction.user.id,
        },
      });

      const msg = await tGuild(guildId, 'config.custom_response.add_success', {
        trigger,
      });
      await interaction.editReply({ embeds: [successEmbed(msg)] });
      return;
    }

    if (subcommand === 'remove') {
      const trigger = interaction.options.getString('trigger', true).toLowerCase();

      const existing = await db.customResponse.findUnique({
        where: { guildId_trigger: { guildId, trigger } },
      });

      if (!existing) {
        const msg = await tGuild(guildId, 'config.custom_response.not_found', {
          trigger,
        });
        await interaction.editReply({ embeds: [errorEmbed(msg)] });
        return;
      }

      await db.customResponse.delete({
        where: { guildId_trigger: { guildId, trigger } },
      });

      const msg = await tGuild(guildId, 'config.custom_response.remove_success', {
        trigger,
      });
      await interaction.editReply({ embeds: [successEmbed(msg)] });
      return;
    }

    if (subcommand === 'list') {
      const responses = await db.customResponse.findMany({
        where: { guildId },
        orderBy: { createdAt: 'desc' },
      });

      if (responses.length === 0) {
        const msg = await tGuild(guildId, 'config.custom_response.none');
        await interaction.editReply({ embeds: [infoEmbed(msg)] });
        return;
      }

      const title = await tGuild(guildId, 'config.custom_response.list_title');

      const description = responses
        .map(
          (r, i) =>
            `**${i + 1}.** \`${r.trigger}\` → ${r.response.length > 50 ? r.response.slice(0, 50) + '...' : r.response}`,
        )
        .join('\n');

      const embed = createEmbed(COLORS.primary)
        .setTitle(`💬 ${title}`)
        .setDescription(description)
        .setFooter({ text: `${responses.length} custom response(s) | CodexDelta` });

      await interaction.editReply({ embeds: [embed] });
    }
  },
};

export default command;
