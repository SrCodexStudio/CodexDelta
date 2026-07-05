import { SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { createEmbed, successEmbed, errorEmbed } from '../../core/embed';
import { ensureGuild, db } from '../../core/database';
import { CATEGORIES, COLORS, EMOJIS } from '../../utils/constants';
import { capitalize } from '../../utils/helpers';

const VALID_MODULES = [
  'moderation',
  'automod',
  'economy',
  'leveling',
  'tickets',
  'welcome',
  'logging',
  'suggestions',
  'starboard',
  'giveaway',
] as const;

type ModuleName = (typeof VALID_MODULES)[number];

const MODULE_FIELD_MAP: Record<ModuleName, string> = {
  moderation: 'moderationEnabled',
  automod: 'automodEnabled',
  economy: 'economyEnabled',
  leveling: 'levelingEnabled',
  tickets: 'ticketsEnabled',
  welcome: 'welcomeEnabled',
  logging: 'loggingEnabled',
  suggestions: 'suggestionsEnabled',
  starboard: 'starboardEnabled',
  giveaway: 'giveawayEnabled',
};

const MODULE_EMOJIS: Record<ModuleName, string> = {
  moderation: EMOJIS.moderation,
  automod: '🛡️',
  economy: EMOJIS.economy,
  leveling: EMOJIS.leveling,
  tickets: EMOJIS.ticket,
  welcome: EMOJIS.welcome,
  logging: EMOJIS.log,
  suggestions: EMOJIS.suggestion,
  starboard: EMOJIS.starboard,
  giveaway: EMOJIS.giveaway,
};

function isValidModule(name: string): name is ModuleName {
  return VALID_MODULES.includes(name as ModuleName);
}

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('modules')
    .setDescription('Enable or disable bot modules')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addSubcommand((sub) =>
      sub
        .setName('enable')
        .setDescription('Enable a module')
        .addStringOption((o) =>
          o
            .setName('module')
            .setDescription('The module to enable')
            .setRequired(true)
            .addChoices(
              ...VALID_MODULES.map((m) => ({ name: capitalize(m), value: m })),
            ),
        ),
    )
    .addSubcommand((sub) =>
      sub
        .setName('disable')
        .setDescription('Disable a module')
        .addStringOption((o) =>
          o
            .setName('module')
            .setDescription('The module to disable')
            .setRequired(true)
            .addChoices(
              ...VALID_MODULES.map((m) => ({ name: capitalize(m), value: m })),
            ),
        ),
    )
    .addSubcommand((sub) =>
      sub.setName('list').setDescription('List all modules and their status'),
    ),
  category: CATEGORIES.config,
  async execute(interaction) {
    await interaction.deferReply();

    const guildId = interaction.guild!.id;
    const subcommand = interaction.options.getSubcommand();

    await ensureGuild(guildId);

    if (subcommand === 'enable' || subcommand === 'disable') {
      const moduleName = interaction.options.getString('module', true);

      if (!isValidModule(moduleName)) {
        const msg = await tGuild(guildId, 'config.modules.invalid', { module: moduleName });
        await interaction.editReply({ embeds: [errorEmbed(msg)] });
        return;
      }

      const fieldName = MODULE_FIELD_MAP[moduleName];
      const enabled = subcommand === 'enable';

      await db.guild.update({
        where: { id: guildId },
        data: { [fieldName]: enabled },
      });

      const key = enabled ? 'config.modules.enabled' : 'config.modules.disabled';
      const msg = await tGuild(guildId, key, { module: capitalize(moduleName) });
      await interaction.editReply({ embeds: [successEmbed(msg)] });
      return;
    }

    // subcommand === 'list'
    const guild = await db.guild.findUnique({
      where: { id: guildId },
    });

    if (!guild) {
      const msg = await tGuild(guildId, 'config.modules.no_data');
      await interaction.editReply({ embeds: [errorEmbed(msg)] });
      return;
    }

    const title = await tGuild(guildId, 'config.modules.list_title');

    const lines = VALID_MODULES.map((m) => {
      const field = MODULE_FIELD_MAP[m] as keyof typeof guild;
      const enabled = guild[field] as boolean;
      const status = enabled ? `${EMOJIS.success} Enabled` : `${EMOJIS.error} Disabled`;
      return `${MODULE_EMOJIS[m]} **${capitalize(m)}** -- ${status}`;
    });

    const embed = createEmbed(COLORS.primary)
      .setTitle(`📦 ${title}`)
      .setDescription(lines.join('\n'))
      .setFooter({ text: 'Use /modules enable or /modules disable to toggle' });

    await interaction.editReply({ embeds: [embed] });
  },
};

export default command;
