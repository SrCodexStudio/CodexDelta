import { SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { createEmbed, successEmbed, errorEmbed } from '../../core/embed';
import { ensureGuild, db } from '../../core/database';
import { confirm } from '../../utils/confirmation';
import { CATEGORIES, COLORS, EMOJIS } from '../../utils/constants';

interface BackupData {
  version: number;
  settings: Record<string, unknown>;
  automodConfig?: Record<string, unknown> | null;
  welcomeConfig?: Record<string, unknown> | null;
  logConfig?: Record<string, unknown> | null;
  ticketConfig?: Record<string, unknown> | null;
  starboardConfig?: Record<string, unknown> | null;
  suggestConfig?: Record<string, unknown> | null;
  levelConfig?: Record<string, unknown> | null;
  economyConfig?: Record<string, unknown> | null;
  rolePermissions?: Record<string, unknown>[];
  customResponses?: Record<string, unknown>[];
}

function stripIds(obj: Record<string, unknown> | null | undefined): Record<string, unknown> | null {
  if (!obj) return null;
  const { id, guildId, ...rest } = obj;
  return rest;
}

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('restore')
    .setDescription('Import server configuration from a JSON backup')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addStringOption((o) =>
      o.setName('data').setDescription('The JSON backup data').setRequired(true),
    ),
  category: CATEGORIES.config,
  async execute(interaction, client) {
    const guildId = interaction.guild!.id;
    await interaction.deferReply({ ephemeral: true });

    const raw = interaction.options.getString('data', true);

    let backup: BackupData;
    try {
      backup = JSON.parse(raw);
    } catch {
      const msg = await tGuild(guildId, 'config.restore.invalid_json');
      await interaction.editReply({ embeds: [errorEmbed(msg)] });
      return;
    }

    if (!backup.version || !backup.settings) {
      const msg = await tGuild(guildId, 'config.restore.invalid_structure');
      await interaction.editReply({ embeds: [errorEmbed(msg)] });
      return;
    }

    const confirmMsg = await tGuild(guildId, 'config.restore.confirm');
    const confirmEmbed = createEmbed(COLORS.warning)
      .setTitle(`${EMOJIS.warning} Restore Configuration`)
      .setDescription(confirmMsg);

    const confirmed = await confirm(interaction, confirmEmbed);
    if (!confirmed) {
      const cancelMsg = await tGuild(guildId, 'config.restore.cancelled');
      await interaction.editReply({ embeds: [errorEmbed(cancelMsg)], components: [] });
      return;
    }

    await ensureGuild(guildId);

    // Restore guild settings
    const { language, ...toggles } = backup.settings as Record<string, unknown>;
    await db.guild.update({
      where: { id: guildId },
      data: {
        language: typeof language === 'string' ? language : undefined,
        ...(toggles as Record<string, boolean>),
      },
    });

    // Restore config tables using upsert
    const configTables = [
      { key: 'automodConfig', model: db.autoModConfig },
      { key: 'welcomeConfig', model: db.welcomeConfig },
      { key: 'logConfig', model: db.logConfig },
      { key: 'ticketConfig', model: db.ticketConfig },
      { key: 'starboardConfig', model: db.starboardConfig },
      { key: 'suggestConfig', model: db.suggestConfig },
      { key: 'levelConfig', model: db.levelConfig },
      { key: 'economyConfig', model: db.economyConfig },
    ] as const;

    for (const { key, model } of configTables) {
      const data = stripIds(backup[key as keyof BackupData] as Record<string, unknown> | null);
      if (data) {
        await (model as any).upsert({
          where: { guildId },
          create: { guildId, ...data },
          update: data,
        });
      }
    }

    // Restore role permissions
    if (Array.isArray(backup.rolePermissions)) {
      await db.rolePermission.deleteMany({ where: { guildId } });
      for (const rp of backup.rolePermissions) {
        const { id, ...rest } = rp;
        await db.rolePermission.create({
          data: { guildId, ...(rest as { roleId: string; category: string }) },
        });
      }
    }

    // Restore custom responses
    if (Array.isArray(backup.customResponses)) {
      await db.customResponse.deleteMany({ where: { guildId } });
      for (const cr of backup.customResponses) {
        const { id, guildId: _gid, createdAt, ...rest } = cr as Record<string, unknown>;
        await db.customResponse.create({
          data: {
            guildId,
            ...(rest as { trigger: string; response: string; isEmbed: boolean; createdBy: string }),
          },
        });
      }
    }

    const msg = await tGuild(guildId, 'config.restore.success');
    await interaction.editReply({ embeds: [successEmbed(msg)], components: [] });
  },
};

export default command;
