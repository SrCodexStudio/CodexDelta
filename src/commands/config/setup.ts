import {
  SlashCommandBuilder,
  PermissionFlagsBits,
  ActionRowBuilder,
  StringSelectMenuBuilder,
  ComponentType,
} from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { createEmbed, infoEmbed } from '../../core/embed';
import { ensureGuild } from '../../core/database';
import { CATEGORIES, COLORS, EMOJIS } from '../../utils/constants';

const SETUP_OPTIONS = [
  {
    value: 'language',
    label: 'Language',
    emoji: '🌐',
    description: 'Set the bot language for this server',
  },
  {
    value: 'modules',
    label: 'Modules',
    emoji: '📦',
    description: 'Enable or disable bot modules',
  },
  {
    value: 'logging',
    label: 'Logging',
    emoji: EMOJIS.log,
    description: 'Configure server event logging',
  },
  {
    value: 'welcome',
    label: 'Welcome',
    emoji: EMOJIS.welcome,
    description: 'Configure welcome and goodbye messages',
  },
  {
    value: 'automod',
    label: 'Auto-Moderation',
    emoji: '🛡️',
    description: 'Configure automatic moderation filters',
  },
] as const;

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('setup')
    .setDescription('Interactive setup wizard for configuring the bot')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
  category: CATEGORIES.config,
  async execute(interaction) {
    await interaction.deferReply();

    const guildId = interaction.guild!.id;
    await ensureGuild(guildId);

    const title = await tGuild(guildId, 'config.setup.title');
    const description = await tGuild(guildId, 'config.setup.description');

    const mainEmbed = createEmbed(COLORS.primary)
      .setTitle(`${EMOJIS.info} ${title}`)
      .setDescription(
        `${description}\n\n` +
          SETUP_OPTIONS.map((o) => `${o.emoji} **${o.label}** -- ${o.description}`).join('\n'),
      )
      .setThumbnail(interaction.guild!.iconURL({ size: 256 }));

    const selectMenu = new StringSelectMenuBuilder()
      .setCustomId('setup_menu')
      .setPlaceholder('Select a configuration area...')
      .addOptions(
        SETUP_OPTIONS.map((o) => ({
          label: o.label,
          value: o.value,
          emoji: o.emoji,
          description: o.description,
        })),
      );

    const row = new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(selectMenu);
    const message = await interaction.editReply({ embeds: [mainEmbed], components: [row] });

    const collector = message.createMessageComponentCollector({
      componentType: ComponentType.StringSelect,
      filter: (i) => i.user.id === interaction.user.id,
      time: 120_000,
    });

    collector.on('collect', async (i) => {
      const selected = i.values[0]!;

      let embed;
      switch (selected) {
        case 'language': {
          const infoTitle = await tGuild(guildId, 'config.setup.language_title');
          const infoDesc = await tGuild(guildId, 'config.setup.language_description');
          embed = createEmbed(COLORS.info)
            .setTitle(`🌐 ${infoTitle}`)
            .setDescription(infoDesc)
            .addFields(
              { name: 'Available Languages', value: '`en` -- English\n`es` -- Español', inline: true },
              { name: 'Command', value: '`/language set language:<code>`', inline: true },
            );
          break;
        }
        case 'modules': {
          const infoTitle = await tGuild(guildId, 'config.setup.modules_title');
          const infoDesc = await tGuild(guildId, 'config.setup.modules_description');
          embed = createEmbed(COLORS.info)
            .setTitle(`📦 ${infoTitle}`)
            .setDescription(infoDesc)
            .addFields(
              {
                name: 'Available Modules',
                value:
                  'moderation, automod, economy, leveling,\n' +
                  'tickets, welcome, logging, suggestions,\n' +
                  'starboard, giveaway',
              },
              { name: 'Commands', value: '`/modules enable module:<name>`\n`/modules disable module:<name>`\n`/modules list`' },
            );
          break;
        }
        case 'logging': {
          const infoTitle = await tGuild(guildId, 'config.setup.logging_title');
          const infoDesc = await tGuild(guildId, 'config.setup.logging_description');
          embed = createEmbed(COLORS.log)
            .setTitle(`${EMOJIS.log} ${infoTitle}`)
            .setDescription(infoDesc)
            .addFields(
              {
                name: 'Log Channels',
                value:
                  '**Mod Log** -- Moderation actions\n' +
                  '**Message Log** -- Message edits/deletes\n' +
                  '**Member Log** -- Joins, leaves, role changes\n' +
                  '**Server Log** -- Channel/role updates\n' +
                  '**Voice Log** -- Voice channel activity',
              },
              { name: 'First Step', value: '1. Enable the module: `/modules enable module:logging`\n2. Then configure log channels with the logging commands' },
            );
          break;
        }
        case 'welcome': {
          const infoTitle = await tGuild(guildId, 'config.setup.welcome_title');
          const infoDesc = await tGuild(guildId, 'config.setup.welcome_description');
          embed = createEmbed(COLORS.welcome)
            .setTitle(`${EMOJIS.welcome} ${infoTitle}`)
            .setDescription(infoDesc)
            .addFields(
              {
                name: 'Features',
                value:
                  '**Welcome messages** -- Greet new members\n' +
                  '**Goodbye messages** -- Farewell leaving members\n' +
                  '**Auto-role** -- Assign roles on join\n' +
                  '**DM welcome** -- Send a DM to new members\n' +
                  '**Boost messages** -- Thank server boosters',
              },
              { name: 'First Step', value: '1. Enable the module: `/modules enable module:welcome`\n2. Then configure welcome settings with the welcome commands' },
            );
          break;
        }
        case 'automod': {
          const infoTitle = await tGuild(guildId, 'config.setup.automod_title');
          const infoDesc = await tGuild(guildId, 'config.setup.automod_description');
          embed = createEmbed(COLORS.moderation)
            .setTitle(`🛡️ ${infoTitle}`)
            .setDescription(infoDesc)
            .addFields(
              {
                name: 'Filters',
                value:
                  '**Anti-Spam** -- Block message flooding\n' +
                  '**Anti-Link** -- Remove unauthorized links\n' +
                  '**Anti-Invite** -- Block Discord invites\n' +
                  '**Anti-Caps** -- Limit excessive CAPS\n' +
                  '**Anti-Mention** -- Prevent mention spam\n' +
                  '**Word Filter** -- Custom blocked words\n' +
                  '**Anti-Raid** -- Protect against mass joins',
              },
              { name: 'First Step', value: '1. Enable the module: `/modules enable module:automod`\n2. Then configure filters with the automod commands' },
            );
          break;
        }
      }

      if (embed) {
        await i.update({ embeds: [embed], components: [row] });
      }
    });

    collector.on('end', async () => {
      selectMenu.setDisabled(true);
      await message
        .edit({ components: [new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(selectMenu)] })
        .catch(() => {});
    });
  },
};

export default command;
