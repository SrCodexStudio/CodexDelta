import { SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { createEmbed } from '../../core/embed';
import { ensureGuild, db } from '../../core/database';
import { CATEGORIES, COLORS, EMOJIS } from '../../utils/constants';
import { parseJsonSafe } from '../../utils/helpers';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('automod-config')
    .setDescription('View the current automod configuration')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
  category: CATEGORIES.automod,
  async execute(interaction) {
    await interaction.deferReply();
    const guildId = interaction.guild!.id;
    await ensureGuild(guildId);

    const config = await db.autoModConfig.upsert({
      where: { guildId },
      update: {},
      create: { guildId },
    });

    const title = await tGuild(guildId, 'automod.config.title');
    const embed = createEmbed(COLORS.log).setTitle(title);

    const status = (enabled: boolean) => (enabled ? EMOJIS.success : EMOJIS.error);

    const words: string[] = parseJsonSafe(config.filteredWords, []);
    const whitelistedChannels: string[] = parseJsonSafe(config.whitelistedChannels, []);
    const whitelistedRoles: string[] = parseJsonSafe(config.whitelistedRoles, []);

    embed.addFields(
      {
        name: `${status(config.antiSpamEnabled)} Anti-Spam`,
        value: [
          `Threshold: **${config.antiSpamThreshold}** messages`,
          `Interval: **${config.antiSpamInterval}**s`,
          `Action: **${config.antiSpamAction}**`,
        ].join('\n'),
        inline: true,
      },
      {
        name: `${status(config.antiLinkEnabled)} Anti-Link`,
        value: `Action: **${config.antiLinkAction}**`,
        inline: true,
      },
      {
        name: `${status(config.antiInviteEnabled)} Anti-Invite`,
        value: `Action: **${config.antiInviteAction}**`,
        inline: true,
      },
      {
        name: `${status(config.antiCapsEnabled)} Anti-Caps`,
        value: [
          `Threshold: **${config.antiCapsThreshold}%**`,
          `Min length: **${config.antiCapsMinLength}** chars`,
        ].join('\n'),
        inline: true,
      },
      {
        name: `${status(config.antiMentionEnabled)} Anti-Mention`,
        value: `Threshold: **${config.antiMentionThreshold}** mentions`,
        inline: true,
      },
      {
        name: `${status(config.antiRaidEnabled)} Anti-Raid`,
        value: [
          `Threshold: **${config.antiRaidThreshold}** joins`,
          `Interval: **${config.antiRaidInterval}**s`,
          `Action: **${config.antiRaidAction}**`,
        ].join('\n'),
        inline: true,
      },
      {
        name: `${status(config.wordFilterEnabled)} Word Filter`,
        value: words.length > 0 ? `**${words.length}** word(s)` : 'No words configured',
        inline: true,
      },
      {
        name: 'Log Channel',
        value: config.logChannelId ? `<#${config.logChannelId}>` : 'Not set',
        inline: true,
      },
      {
        name: 'Whitelisted Channels',
        value:
          whitelistedChannels.length > 0
            ? whitelistedChannels.map((id) => `<#${id}>`).join(', ')
            : 'None',
        inline: false,
      },
      {
        name: 'Whitelisted Roles',
        value:
          whitelistedRoles.length > 0
            ? whitelistedRoles.map((id) => `<@&${id}>`).join(', ')
            : 'None',
        inline: false,
      },
    );

    await interaction.editReply({ embeds: [embed] });
  },
};

export default command;
