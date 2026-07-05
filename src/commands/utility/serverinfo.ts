import { ChannelType, SlashCommandBuilder } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { createEmbed } from '../../core/embed';
import { COLORS, CATEGORIES } from '../../utils/constants';
import { relativeTimestamp, fullTimestamp } from '../../utils/time';
import { formatNumber } from '../../utils/helpers';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('serverinfo')
    .setDescription('Display detailed information about this server'),
  category: CATEGORIES.utility,
  cooldown: 5,
  async execute(interaction) {
    const guildId = interaction.guild!.id;
    const guild = interaction.guild!;
    await interaction.deferReply();

    const owner = await guild.fetchOwner();

    const title = await tGuild(guildId, 'utility.serverinfo.title', { server: guild.name });
    const ownerLabel = await tGuild(guildId, 'utility.serverinfo.owner');
    const createdLabel = await tGuild(guildId, 'utility.serverinfo.created');
    const membersLabel = await tGuild(guildId, 'utility.serverinfo.members');
    const channelsLabel = await tGuild(guildId, 'utility.serverinfo.channels');
    const rolesLabel = await tGuild(guildId, 'utility.serverinfo.roles');
    const boostsLabel = await tGuild(guildId, 'utility.serverinfo.boosts');
    const boostLevelLabel = await tGuild(guildId, 'utility.serverinfo.boost_level');
    const emojisLabel = await tGuild(guildId, 'utility.serverinfo.emojis');
    const verificationLabel = await tGuild(guildId, 'utility.serverinfo.verification');

    const textChannels = guild.channels.cache.filter((c) => c.type === ChannelType.GuildText).size;
    const voiceChannels = guild.channels.cache.filter((c) => c.type === ChannelType.GuildVoice).size;
    const categories = guild.channels.cache.filter((c) => c.type === ChannelType.GuildCategory).size;

    const totalMembers = guild.memberCount;
    const botCount = guild.members.cache.filter((m) => m.user.bot).size;
    const humanCount = totalMembers - botCount;

    const animated = guild.emojis.cache.filter((e) => e.animated === true).size;
    const staticEmojis = guild.emojis.cache.filter((e) => !e.animated).size;

    const embed = createEmbed(COLORS.info)
      .setTitle(title)
      .setThumbnail(guild.iconURL({ size: 256 }))
      .addFields(
        { name: ownerLabel, value: `${owner.user}`, inline: true },
        { name: createdLabel, value: `${fullTimestamp(guild.createdAt)}\n${relativeTimestamp(guild.createdAt)}`, inline: true },
        { name: membersLabel, value: `Total: **${formatNumber(totalMembers)}**\nHumans: **${formatNumber(humanCount)}**\nBots: **${formatNumber(botCount)}**`, inline: true },
        { name: channelsLabel, value: `Text: **${textChannels}**\nVoice: **${voiceChannels}**\nCategories: **${categories}**`, inline: true },
        { name: rolesLabel, value: `**${guild.roles.cache.size}**`, inline: true },
        { name: boostsLabel, value: `**${guild.premiumSubscriptionCount ?? 0}**`, inline: true },
        { name: boostLevelLabel, value: `**${guild.premiumTier}**`, inline: true },
        { name: emojisLabel, value: `Static: **${staticEmojis}**\nAnimated: **${animated}**\nTotal: **${guild.emojis.cache.size}**`, inline: true },
        { name: verificationLabel, value: `**${guild.verificationLevel}**`, inline: true },
      );

    if (guild.bannerURL()) {
      embed.setImage(guild.bannerURL({ size: 1024 }));
    }

    await interaction.editReply({ embeds: [embed] });
  },
};

export default command;
