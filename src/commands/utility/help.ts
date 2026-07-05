import {
  SlashCommandBuilder,
  ActionRowBuilder,
  StringSelectMenuBuilder,
  ComponentType,
  EmbedBuilder,
} from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { createEmbed } from '../../core/embed';
import { COLORS, CATEGORIES, BOT_NAME, BOT_GITHUB, EMOJIS } from '../../utils/constants';

const CATEGORY_EMOJIS: Record<string, string> = {
  [CATEGORIES.moderation]: EMOJIS.moderation,
  [CATEGORIES.automod]: '🛡️',
  [CATEGORIES.economy]: EMOJIS.economy,
  [CATEGORIES.leveling]: EMOJIS.leveling,
  [CATEGORIES.tickets]: EMOJIS.ticket,
  [CATEGORIES.welcome]: EMOJIS.welcome,
  [CATEGORIES.logging]: EMOJIS.log,
  [CATEGORIES.fun]: '🎮',
  [CATEGORIES.utility]: '🔧',
  [CATEGORIES.giveaway]: EMOJIS.giveaway,
  [CATEGORIES.suggestion]: EMOJIS.suggestion,
  [CATEGORIES.roles]: '🏷️',
  [CATEGORIES.config]: '⚙️',
};

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('help')
    .setDescription('Show all available commands')
    .addStringOption((o) =>
      o.setName('command').setDescription('Get info about a specific command'),
    ),
  category: CATEGORIES.utility,
  async execute(interaction, client) {
    const specificCommand = interaction.options.getString('command');
    const guildId = interaction.guild!.id;

    await interaction.deferReply();

    if (specificCommand) {
      const cmd = client.commands.get(specificCommand);
      if (!cmd) {
        await interaction.editReply({ content: `Command \`${specificCommand}\` not found.` });
        return;
      }

      const embed = createEmbed(COLORS.primary)
        .setTitle(`/${cmd.data.name}`)
        .setDescription(cmd.data.description)
        .addFields(
          { name: 'Category', value: cmd.category, inline: true },
          { name: 'Cooldown', value: cmd.cooldown ? `${cmd.cooldown}s` : 'None', inline: true },
        );

      await interaction.editReply({ embeds: [embed] });
      return;
    }

    const categories = new Map<string, string[]>();
    for (const [name, cmd] of client.commands) {
      const cat = cmd.category;
      if (!categories.has(cat)) categories.set(cat, []);
      categories.get(cat)!.push(`\`/${name}\``);
    }

    const title = await tGuild(guildId, 'utility.help.title');
    const description = await tGuild(guildId, 'utility.help.description');

    const mainEmbed = createEmbed(COLORS.primary)
      .setTitle(`📖 ${title}`)
      .setDescription(
        `${description}\n\n` +
          Array.from(categories.entries())
            .map(([cat, cmds]) => `${CATEGORY_EMOJIS[cat] ?? '📁'} **${cat}** — ${cmds.length} commands`)
            .join('\n') +
          `\n\n🔗 [GitHub](${BOT_GITHUB})`,
      )
      .setThumbnail(client.user!.displayAvatarURL({ size: 256 }))
      .setFooter({ text: `${BOT_NAME} | ${client.commands.size} total commands` });

    const selectMenu = new StringSelectMenuBuilder()
      .setCustomId('help_category')
      .setPlaceholder('Select a category...')
      .addOptions(
        Array.from(categories.keys()).map((cat) => ({
          label: cat,
          value: cat,
          emoji: CATEGORY_EMOJIS[cat],
          description: `${categories.get(cat)!.length} commands`,
        })),
      );

    const row = new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(selectMenu);
    const message = await interaction.editReply({ embeds: [mainEmbed], components: [row] });

    const collector = message.createMessageComponentCollector({
      componentType: ComponentType.StringSelect,
      filter: (i) => i.user.id === interaction.user.id,
      time: 120_000,
    });

    collector.on('collect', async (i) => {
      const selectedCategory = i.values[0]!;
      const cmds = categories.get(selectedCategory) ?? [];

      const catTitle = await tGuild(guildId, 'utility.help.category_title', {
        category: selectedCategory,
      });

      const catEmbed = createEmbed(COLORS.primary)
        .setTitle(`${CATEGORY_EMOJIS[selectedCategory] ?? '📁'} ${catTitle}`)
        .setDescription(cmds.join(', '))
        .setFooter({ text: `${cmds.length} commands | ${BOT_NAME}` });

      await i.update({ embeds: [catEmbed], components: [row] });
    });

    collector.on('end', async () => {
      selectMenu.setDisabled(true);
      await message.edit({ components: [new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(selectMenu)] }).catch(() => {});
    });
  },
};

export default command;
