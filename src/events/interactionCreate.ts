import { GuildMember, PermissionFlagsBits } from 'discord.js';
import type { BotEvent } from '../core/event';
import { logger } from '../core/logger';
import { tGuild } from '../core/i18n';
import { errorEmbed, warnEmbed } from '../core/embed';
import { isOwner, canUseCategory } from '../core/permissions';

const event: BotEvent<'interactionCreate'> = {
  name: 'interactionCreate',
  async execute(client, interaction) {
    if (!interaction.isChatInputCommand()) return;
    if (!interaction.guild) return;

    const command = client.commands.get(interaction.commandName);
    if (!command) return;

    const guildId = interaction.guild.id;
    const member = interaction.member as GuildMember;

    logger.command(interaction.user.tag, interaction.commandName, interaction.guild.name);

    if (command.ownerOnly && !isOwner(interaction.user.id)) {
      const msg = await tGuild(guildId, 'common.owner_only');
      await interaction.reply({ embeds: [errorEmbed(msg)], ephemeral: true });
      return;
    }

    const hasAccess = await canUseCategory(guildId, member, command.category);
    if (!hasAccess) {
      const msg = await tGuild(guildId, 'common.no_category_permission');
      await interaction.reply({ embeds: [errorEmbed(msg)], ephemeral: true });
      return;
    }

    if (command.cooldown) {
      const remaining = client.cooldowns.check(
        interaction.commandName,
        interaction.user.id,
        command.cooldown,
      );

      if (remaining > 0) {
        const msg = await tGuild(guildId, 'common.cooldown', { seconds: remaining });
        await interaction.reply({ embeds: [warnEmbed(msg)], ephemeral: true });
        return;
      }
    }

    try {
      await command.execute(interaction, client);
    } catch (err) {
      logger.error(`Error executing /${interaction.commandName}`, err);
      const msg = await tGuild(guildId, 'common.error');

      if (interaction.replied || interaction.deferred) {
        await interaction.followUp({ embeds: [errorEmbed(msg)], ephemeral: true }).catch(() => {});
      } else {
        await interaction.reply({ embeds: [errorEmbed(msg)], ephemeral: true }).catch(() => {});
      }
    }
  },
};

export default event;
