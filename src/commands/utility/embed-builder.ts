import { SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { successEmbed, errorEmbed } from '../../core/embed';
import { CATEGORIES, COLORS } from '../../utils/constants';

const HEX_COLOR_REGEX = /^#?([0-9a-fA-F]{6})$/;

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('embed-builder')
    .setDescription('Create and send a custom embed to the current channel')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
    .addStringOption((o) =>
      o.setName('title').setDescription('Embed title'),
    )
    .addStringOption((o) =>
      o.setName('description').setDescription('Embed description'),
    )
    .addStringOption((o) =>
      o.setName('color').setDescription('Embed color as hex (e.g. #FF5733)'),
    )
    .addStringOption((o) =>
      o.setName('footer').setDescription('Embed footer text'),
    )
    .addStringOption((o) =>
      o.setName('image').setDescription('Embed image URL'),
    )
    .addStringOption((o) =>
      o.setName('thumbnail').setDescription('Embed thumbnail URL'),
    ),
  category: CATEGORIES.utility,
  cooldown: 10,
  async execute(interaction) {
    const guildId = interaction.guild!.id;
    await interaction.deferReply({ ephemeral: true });

    const title = interaction.options.getString('title');
    const description = interaction.options.getString('description');
    const color = interaction.options.getString('color');
    const footer = interaction.options.getString('footer');
    const image = interaction.options.getString('image');
    const thumbnail = interaction.options.getString('thumbnail');

    if (!title && !description) {
      await interaction.editReply({
        embeds: [errorEmbed('You must provide at least a title or description.')],
      });
      return;
    }

    const embed = new EmbedBuilder().setTimestamp();

    if (title) embed.setTitle(title);
    if (description) embed.setDescription(description);

    if (color) {
      const match = HEX_COLOR_REGEX.exec(color);
      if (match) {
        embed.setColor(parseInt(match[1]!, 16));
      } else {
        embed.setColor(COLORS.primary);
      }
    } else {
      embed.setColor(COLORS.primary);
    }

    if (footer) embed.setFooter({ text: footer });
    if (image) embed.setImage(image);
    if (thumbnail) embed.setThumbnail(thumbnail);

    const channel = interaction.channel;
    if (!channel || !('send' in channel)) return;
    await channel.send({ embeds: [embed] });

    const successMsg = await tGuild(guildId, 'utility.embed_builder.success');
    await interaction.editReply({ embeds: [successEmbed(successMsg)] });
  },
};

export default command;
