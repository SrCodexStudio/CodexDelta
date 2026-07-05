import { SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { successEmbed, errorEmbed } from '../../core/embed';
import { ensureGuild, db } from '../../core/database';
import { CATEGORIES } from '../../utils/constants';
import { parseJsonSafe } from '../../utils/helpers';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('wordfilter')
    .setDescription('Manage the word filter list')
    .addSubcommand((sub) =>
      sub
        .setName('add')
        .setDescription('Add a word to the filter')
        .addStringOption((o) =>
          o.setName('word').setDescription('The word to filter').setRequired(true),
        ),
    )
    .addSubcommand((sub) =>
      sub
        .setName('remove')
        .setDescription('Remove a word from the filter')
        .addStringOption((o) =>
          o.setName('word').setDescription('The word to remove').setRequired(true),
        ),
    )
    .addSubcommand((sub) => sub.setName('list').setDescription('List all filtered words'))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
  category: CATEGORIES.automod,
  async execute(interaction) {
    await interaction.deferReply();
    const guildId = interaction.guild!.id;
    await ensureGuild(guildId);

    const subcommand = interaction.options.getSubcommand();

    const config = await db.autoModConfig.upsert({
      where: { guildId },
      update: {},
      create: { guildId },
    });

    const words: string[] = parseJsonSafe(config.filteredWords, []);

    if (subcommand === 'add') {
      const word = interaction.options.getString('word', true).toLowerCase();

      if (words.includes(word)) {
        const msg = await tGuild(guildId, 'automod.wordfilter.added', { word });
        await interaction.editReply({ embeds: [errorEmbed(msg)] });
        return;
      }

      words.push(word);

      await db.autoModConfig.upsert({
        where: { guildId },
        update: { filteredWords: JSON.stringify(words), wordFilterEnabled: true },
        create: { guildId, filteredWords: JSON.stringify(words), wordFilterEnabled: true },
      });

      const message = await tGuild(guildId, 'automod.wordfilter.added', { word });
      await interaction.editReply({ embeds: [successEmbed(message)] });
    } else if (subcommand === 'remove') {
      const word = interaction.options.getString('word', true).toLowerCase();
      const index = words.indexOf(word);

      if (index === -1) {
        const msg = await tGuild(guildId, 'automod.wordfilter.removed', { word });
        await interaction.editReply({ embeds: [errorEmbed(msg)] });
        return;
      }

      words.splice(index, 1);

      await db.autoModConfig.upsert({
        where: { guildId },
        update: { filteredWords: JSON.stringify(words) },
        create: { guildId, filteredWords: JSON.stringify(words) },
      });

      const message = await tGuild(guildId, 'automod.wordfilter.removed', { word });
      await interaction.editReply({ embeds: [successEmbed(message)] });
    } else {
      if (words.length === 0) {
        const message = await tGuild(guildId, 'automod.wordfilter.empty');
        await interaction.editReply({ embeds: [successEmbed(message)] });
        return;
      }

      const wordList = words.map((w) => `\`${w}\``).join(', ');
      const message = await tGuild(guildId, 'automod.wordfilter.list', { words: wordList });
      await interaction.editReply({ embeds: [successEmbed(message)] });
    }
  },
};

export default command;
