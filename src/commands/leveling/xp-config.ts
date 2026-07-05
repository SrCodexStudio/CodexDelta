import { SlashCommandBuilder, PermissionFlagsBits, ChannelType } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { successEmbed } from '../../core/embed';
import { ensureGuild } from '../../core/database';
import { CATEGORIES } from '../../utils/constants';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('xp-config')
    .setDescription('Configure XP and leveling settings')
    .addSubcommand((sub) =>
      sub
        .setName('xp-per-message')
        .setDescription('Set the base XP earned per message')
        .addIntegerOption((option) =>
          option
            .setName('amount')
            .setDescription('XP amount per message')
            .setRequired(true)
            .setMinValue(1)
            .setMaxValue(100),
        ),
    )
    .addSubcommand((sub) =>
      sub
        .setName('cooldown')
        .setDescription('Set the XP cooldown between messages')
        .addIntegerOption((option) =>
          option
            .setName('seconds')
            .setDescription('Cooldown in seconds')
            .setRequired(true)
            .setMinValue(0)
            .setMaxValue(300),
        ),
    )
    .addSubcommand((sub) =>
      sub
        .setName('multiplier')
        .setDescription('Set the global XP multiplier')
        .addNumberOption((option) =>
          option
            .setName('value')
            .setDescription('Multiplier value')
            .setRequired(true)
            .setMinValue(0.1)
            .setMaxValue(10),
        ),
    )
    .addSubcommand((sub) =>
      sub
        .setName('level-up-channel')
        .setDescription('Set the channel for level up announcements')
        .addChannelOption((option) =>
          option
            .setName('channel')
            .setDescription('The channel for level up messages')
            .setRequired(true)
            .addChannelTypes(ChannelType.GuildText),
        ),
    )
    .addSubcommand((sub) =>
      sub
        .setName('level-up-message')
        .setDescription('Set the level up announcement message')
        .addStringOption((option) =>
          option
            .setName('message')
            .setDescription('Message template. Use {user} and {level} as placeholders')
            .setRequired(true),
        ),
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
  category: CATEGORIES.leveling,
  async execute(interaction, client) {
    const guildId = interaction.guild!.id;
    await interaction.deferReply();
    await ensureGuild(guildId);

    const subcommand = interaction.options.getSubcommand();
    let msg: string;

    switch (subcommand) {
      case 'xp-per-message': {
        const amount = interaction.options.getInteger('amount', true);
        await client.db.levelConfig.upsert({
          where: { guildId },
          create: { guildId, xpPerMessage: amount },
          update: { xpPerMessage: amount },
        });
        msg = await tGuild(guildId, 'leveling.config.xp_rate', { amount: amount.toString() });
        break;
      }
      case 'cooldown': {
        const seconds = interaction.options.getInteger('seconds', true);
        await client.db.levelConfig.upsert({
          where: { guildId },
          create: { guildId, xpCooldown: seconds },
          update: { xpCooldown: seconds },
        });
        msg = await tGuild(guildId, 'leveling.config.cooldown', { seconds: seconds.toString() });
        break;
      }
      case 'multiplier': {
        const value = interaction.options.getNumber('value', true);
        await client.db.levelConfig.upsert({
          where: { guildId },
          create: { guildId, xpMultiplier: value },
          update: { xpMultiplier: value },
        });
        msg = await tGuild(guildId, 'leveling.config.multiplier', { multiplier: value.toString() });
        break;
      }
      case 'level-up-channel': {
        const channel = interaction.options.getChannel('channel', true);
        await client.db.levelConfig.upsert({
          where: { guildId },
          create: { guildId, levelUpChannel: channel.id },
          update: { levelUpChannel: channel.id },
        });
        msg = await tGuild(guildId, 'leveling.config.channel', { channel: channel.toString() });
        break;
      }
      case 'level-up-message': {
        const message = interaction.options.getString('message', true);
        await client.db.levelConfig.upsert({
          where: { guildId },
          create: { guildId, levelUpMessage: message },
          update: { levelUpMessage: message },
        });
        msg = await tGuild(guildId, 'leveling.config.message');
        break;
      }
      default:
        return;
    }

    await interaction.editReply({ embeds: [successEmbed(msg)] });
  },
};

export default command;
