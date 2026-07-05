import { SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { createEmbed, errorEmbed } from '../../core/embed';
import { ensureGuild, db } from '../../core/database';
import { CATEGORIES, COLORS, EMOJIS } from '../../utils/constants';
import { capitalize } from '../../utils/helpers';

const MODULE_LIST = [
  { key: 'moderationEnabled', label: 'Moderation', emoji: EMOJIS.moderation },
  { key: 'automodEnabled', label: 'Auto-Moderation', emoji: '🛡️' },
  { key: 'economyEnabled', label: 'Economy', emoji: EMOJIS.economy },
  { key: 'levelingEnabled', label: 'Leveling', emoji: EMOJIS.leveling },
  { key: 'ticketsEnabled', label: 'Tickets', emoji: EMOJIS.ticket },
  { key: 'welcomeEnabled', label: 'Welcome', emoji: EMOJIS.welcome },
  { key: 'loggingEnabled', label: 'Logging', emoji: EMOJIS.log },
  { key: 'suggestionsEnabled', label: 'Suggestions', emoji: EMOJIS.suggestion },
  { key: 'starboardEnabled', label: 'Starboard', emoji: EMOJIS.starboard },
  { key: 'giveawayEnabled', label: 'Giveaway', emoji: EMOJIS.giveaway },
] as const;

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('dashboard')
    .setDescription('Show the server configuration overview')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
  category: CATEGORIES.config,
  async execute(interaction) {
    await interaction.deferReply();

    const guildId = interaction.guild!.id;
    await ensureGuild(guildId);

    const guild = await db.guild.findUnique({
      where: { id: guildId },
      include: {
        welcomeConfig: true,
        logConfig: true,
        starboardConfig: true,
        ticketConfig: true,
        automodConfig: true,
        suggestConfig: true,
        levelConfig: true,
        economyConfig: true,
      },
    });

    if (!guild) {
      const msg = await tGuild(guildId, 'config.dashboard.no_data');
      await interaction.editReply({ embeds: [errorEmbed(msg)] });
      return;
    }

    const title = await tGuild(guildId, 'config.dashboard.title');

    // Build module status lines
    const moduleLines = MODULE_LIST.map((m) => {
      const enabled = guild[m.key as keyof typeof guild] as boolean;
      const status = enabled ? EMOJIS.success : EMOJIS.error;
      return `${m.emoji} ${m.label}: ${status}`;
    });

    const embed = createEmbed(COLORS.primary)
      .setTitle(`${EMOJIS.info} ${title}`)
      .setThumbnail(interaction.guild!.iconURL({ size: 256 }))
      .addFields(
        {
          name: '🌐 Language',
          value: `\`${guild.language}\``,
          inline: true,
        },
        {
          name: `${EMOJIS.crown} Server`,
          value: interaction.guild!.name,
          inline: true,
        },
        {
          name: '​',
          value: '​',
          inline: true,
        },
        {
          name: '📦 Modules',
          value: moduleLines.join('\n'),
        },
      );

    // Welcome config details
    if (guild.welcomeEnabled && guild.welcomeConfig) {
      const wc = guild.welcomeConfig;
      const details: string[] = [];
      if (wc.welcomeChannelId) details.push(`Welcome Channel: <#${wc.welcomeChannelId}>`);
      if (wc.goodbyeEnabled && wc.goodbyeChannelId) details.push(`Goodbye Channel: <#${wc.goodbyeChannelId}>`);
      if (wc.autoRoleEnabled) details.push('Auto-Role: Enabled');
      if (wc.boostEnabled) details.push('Boost Messages: Enabled');
      if (wc.welcomeDmEnabled) details.push('DM Welcome: Enabled');

      if (details.length > 0) {
        embed.addFields({
          name: `${EMOJIS.welcome} Welcome Config`,
          value: details.join('\n'),
          inline: true,
        });
      }
    }

    // Logging config details
    if (guild.loggingEnabled && guild.logConfig) {
      const lc = guild.logConfig;
      const details: string[] = [];
      if (lc.modLogChannelId) details.push(`Mod Log: <#${lc.modLogChannelId}>`);
      if (lc.messageLogChannelId) details.push(`Message Log: <#${lc.messageLogChannelId}>`);
      if (lc.memberLogChannelId) details.push(`Member Log: <#${lc.memberLogChannelId}>`);
      if (lc.serverLogChannelId) details.push(`Server Log: <#${lc.serverLogChannelId}>`);
      if (lc.voiceLogChannelId) details.push(`Voice Log: <#${lc.voiceLogChannelId}>`);

      if (details.length > 0) {
        embed.addFields({
          name: `${EMOJIS.log} Logging Config`,
          value: details.join('\n'),
          inline: true,
        });
      }
    }

    // Starboard config details
    if (guild.starboardEnabled && guild.starboardConfig) {
      const sc = guild.starboardConfig;
      const details: string[] = [];
      if (sc.channelId) details.push(`Channel: <#${sc.channelId}>`);
      details.push(`Threshold: ${sc.threshold} reactions`);
      details.push(`Emoji: ${sc.emoji}`);
      if (sc.selfStar) details.push('Self-Star: Allowed');

      embed.addFields({
        name: `${EMOJIS.starboard} Starboard Config`,
        value: details.join('\n'),
        inline: true,
      });
    }

    // Ticket config details
    if (guild.ticketsEnabled && guild.ticketConfig) {
      const tc = guild.ticketConfig;
      const details: string[] = [];
      if (tc.categoryId) details.push(`Category: <#${tc.categoryId}>`);
      if (tc.staffRoleId) details.push(`Staff Role: <@&${tc.staffRoleId}>`);
      if (tc.logChannelId) details.push(`Log Channel: <#${tc.logChannelId}>`);
      details.push(`Max Open: ${tc.maxOpenTickets}`);

      embed.addFields({
        name: `${EMOJIS.ticket} Ticket Config`,
        value: details.join('\n'),
        inline: true,
      });
    }

    // AutoMod config summary
    if (guild.automodEnabled && guild.automodConfig) {
      const ac = guild.automodConfig;
      const active: string[] = [];
      if (ac.antiSpamEnabled) active.push('Anti-Spam');
      if (ac.antiLinkEnabled) active.push('Anti-Link');
      if (ac.antiInviteEnabled) active.push('Anti-Invite');
      if (ac.antiCapsEnabled) active.push('Anti-Caps');
      if (ac.antiMentionEnabled) active.push('Anti-Mention');
      if (ac.wordFilterEnabled) active.push('Word Filter');
      if (ac.antiRaidEnabled) active.push('Anti-Raid');

      embed.addFields({
        name: '🛡️ AutoMod Filters',
        value: active.length > 0 ? active.join(', ') : 'No filters active',
        inline: true,
      });
    }

    // Suggestions config details
    if (guild.suggestionsEnabled && guild.suggestConfig) {
      const sc = guild.suggestConfig;
      const details: string[] = [];
      if (sc.channelId) details.push(`Channel: <#${sc.channelId}>`);
      if (sc.reviewChannelId) details.push(`Review: <#${sc.reviewChannelId}>`);
      if (sc.staffRoleId) details.push(`Staff: <@&${sc.staffRoleId}>`);

      if (details.length > 0) {
        embed.addFields({
          name: `${EMOJIS.suggestion} Suggestions Config`,
          value: details.join('\n'),
          inline: true,
        });
      }
    }

    // Leveling config details
    if (guild.levelingEnabled && guild.levelConfig) {
      const lc = guild.levelConfig;
      const details: string[] = [];
      details.push(`XP per message: ${lc.xpPerMessage}`);
      details.push(`Cooldown: ${lc.xpCooldown}s`);
      if (lc.xpMultiplier !== 1.0) details.push(`Multiplier: x${lc.xpMultiplier}`);
      if (lc.levelUpChannel) details.push(`Level-up Channel: <#${lc.levelUpChannel}>`);

      embed.addFields({
        name: `${EMOJIS.leveling} Leveling Config`,
        value: details.join('\n'),
        inline: true,
      });
    }

    // Economy config details
    if (guild.economyEnabled && guild.economyConfig) {
      const ec = guild.economyConfig;
      const details: string[] = [];
      details.push(`Currency: ${ec.currencySymbol} ${capitalize(ec.currencyName)}`);
      details.push(`Daily: ${ec.dailyAmount}`);
      details.push(`Work: ${ec.workMinReward}-${ec.workMaxReward}`);

      embed.addFields({
        name: `${EMOJIS.economy} Economy Config`,
        value: details.join('\n'),
        inline: true,
      });
    }

    embed.setFooter({ text: 'Use /setup for a guided configuration walkthrough' });

    await interaction.editReply({ embeds: [embed] });
  },
};

export default command;
