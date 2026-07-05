import { SlashCommandBuilder, PermissionFlagsBits, ChannelType } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { successEmbed, errorEmbed } from '../../core/embed';
import { ensureGuild, db } from '../../core/database';
import { CATEGORIES } from '../../utils/constants';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('welcome-config')
    .setDescription('Enable/disable welcome messages and configure channel/message')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addBooleanOption((o) => o.setName('enable').setDescription('Enable or disable welcome messages').setRequired(true))
    .addChannelOption((o) => o.setName('channel').setDescription('Channel to send welcome messages in').addChannelTypes(ChannelType.GuildText))
    .addStringOption((o) => o.setName('message').setDescription('Custom welcome message ({user}, {server}, {count})')),
  category: CATEGORIES.welcome,
  async execute(interaction) {
    await interaction.deferReply();
    const guildId = interaction.guild!.id;
    await ensureGuild(guildId);

    const enable = interaction.options.getBoolean('enable', true);
    const channel = interaction.options.getChannel('channel');
    const message = interaction.options.getString('message');

    if (enable) {
      const existing = await db.welcomeConfig.findUnique({ where: { guildId } });
      const channelId = channel?.id ?? existing?.welcomeChannelId;

      if (!channelId) {
        const text = await tGuild(guildId, 'welcome.config.channel');
        await interaction.editReply({ embeds: [errorEmbed(text)] });
        return;
      }

      const updateData: Record<string, unknown> = {
        welcomeEnabled: true,
        welcomeChannelId: channelId,
      };

      if (message) {
        updateData.welcomeMessage = message;
      }

      await db.welcomeConfig.upsert({
        where: { guildId },
        update: updateData,
        create: { guildId, ...updateData } as never,
      });

      const text = await tGuild(guildId, 'welcome.config.enabled');
      await interaction.editReply({ embeds: [successEmbed(text)] });
    } else {
      await db.welcomeConfig.upsert({
        where: { guildId },
        update: { welcomeEnabled: false },
        create: { guildId, welcomeEnabled: false },
      });

      const text = await tGuild(guildId, 'welcome.config.disabled');
      await interaction.editReply({ embeds: [successEmbed(text)] });
    }

    if (channel && enable) {
      const text = await tGuild(guildId, 'welcome.config.channel', { channel: `<#${channel.id}>` });
      await interaction.followUp({ embeds: [successEmbed(text)] });
    }

    if (message) {
      const text = await tGuild(guildId, 'welcome.config.message');
      await interaction.followUp({ embeds: [successEmbed(text)] });
    }
  },
};

export default command;
