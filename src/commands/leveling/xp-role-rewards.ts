import { SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { successEmbed, errorEmbed } from '../../core/embed';
import { ensureGuild } from '../../core/database';
import { CATEGORIES } from '../../utils/constants';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('xp-role-rewards')
    .setDescription('Manage role rewards for leveling')
    .addSubcommand((sub) =>
      sub
        .setName('add')
        .setDescription('Add a role reward for reaching a level')
        .addIntegerOption((option) =>
          option
            .setName('level')
            .setDescription('The level required to earn the role')
            .setRequired(true)
            .setMinValue(1)
            .setMaxValue(100),
        )
        .addRoleOption((option) =>
          option
            .setName('role')
            .setDescription('The role to award')
            .setRequired(true),
        ),
    )
    .addSubcommand((sub) =>
      sub
        .setName('remove')
        .setDescription('Remove a role reward for a level')
        .addIntegerOption((option) =>
          option
            .setName('level')
            .setDescription('The level to remove the reward from')
            .setRequired(true)
            .setMinValue(1)
            .setMaxValue(100),
        ),
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
  category: CATEGORIES.leveling,
  async execute(interaction, client) {
    const guildId = interaction.guild!.id;
    await interaction.deferReply();
    await ensureGuild(guildId);

    const subcommand = interaction.options.getSubcommand();

    const config = await client.db.levelConfig.upsert({
      where: { guildId },
      create: { guildId },
      update: {},
    });

    switch (subcommand) {
      case 'add': {
        const level = interaction.options.getInteger('level', true);
        const role = interaction.options.getRole('role', true);

        await client.db.levelReward.upsert({
          where: { levelConfigId_level: { levelConfigId: config.id, level } },
          create: { levelConfigId: config.id, level, roleId: role.id },
          update: { roleId: role.id },
        });

        const msg = await tGuild(guildId, 'leveling.rewards.added', {
          level: level.toString(),
          role: role.toString(),
        });
        await interaction.editReply({ embeds: [successEmbed(msg)] });
        break;
      }
      case 'remove': {
        const level = interaction.options.getInteger('level', true);

        const existing = await client.db.levelReward.findUnique({
          where: { levelConfigId_level: { levelConfigId: config.id, level } },
        });

        if (!existing) {
          const msg = await tGuild(guildId, 'leveling.rewards.empty');
          await interaction.editReply({ embeds: [errorEmbed(msg)] });
          return;
        }

        await client.db.levelReward.delete({
          where: { levelConfigId_level: { levelConfigId: config.id, level } },
        });

        const msg = await tGuild(guildId, 'leveling.rewards.removed', {
          level: level.toString(),
        });
        await interaction.editReply({ embeds: [successEmbed(msg)] });
        break;
      }
    }
  },
};

export default command;
