import { EmbedBuilder, ColorResolvable } from 'discord.js';
import { COLORS, EMOJIS } from '../utils/constants';

export function createEmbed(color?: ColorResolvable): EmbedBuilder {
  return new EmbedBuilder()
    .setColor(color ?? COLORS.primary)
    .setTimestamp()
    .setFooter({ text: 'CodexDelta' });
}

export function successEmbed(description: string): EmbedBuilder {
  return createEmbed(COLORS.success)
    .setDescription(`${EMOJIS.success} ${description}`);
}

export function errorEmbed(description: string): EmbedBuilder {
  return createEmbed(COLORS.error)
    .setDescription(`${EMOJIS.error} ${description}`);
}

export function warnEmbed(description: string): EmbedBuilder {
  return createEmbed(COLORS.warning)
    .setDescription(`${EMOJIS.warning} ${description}`);
}

export function infoEmbed(description: string): EmbedBuilder {
  return createEmbed(COLORS.info)
    .setDescription(`${EMOJIS.info} ${description}`);
}

export function modEmbed(
  action: string,
  fields: { name: string; value: string; inline?: boolean }[],
): EmbedBuilder {
  return createEmbed(COLORS.moderation)
    .setTitle(`${EMOJIS.moderation} ${action}`)
    .addFields(fields.map((f) => ({ ...f, inline: f.inline ?? true })));
}

export function economyEmbed(description: string): EmbedBuilder {
  return createEmbed(COLORS.economy)
    .setDescription(description);
}

export function levelEmbed(description: string): EmbedBuilder {
  return createEmbed(COLORS.leveling)
    .setDescription(description);
}

export function ticketEmbed(description: string): EmbedBuilder {
  return createEmbed(COLORS.ticket)
    .setDescription(`${EMOJIS.ticket} ${description}`);
}

export function logEmbed(title: string, description: string): EmbedBuilder {
  return createEmbed(COLORS.log)
    .setTitle(title)
    .setDescription(description);
}
