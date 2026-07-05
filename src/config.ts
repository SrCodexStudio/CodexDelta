import 'dotenv/config';

function required(key: string): string {
  const value = process.env[key];
  if (!value) throw new Error(`Missing required environment variable: ${key}`);
  return value;
}

export const config = {
  botToken: required('BOT_TOKEN'),
  clientId: required('CLIENT_ID'),
  guildId: process.env['GUILD_ID'],
  ownerId: required('BOT_OWNER_ID'),
  defaultLanguage: process.env['DEFAULT_LANGUAGE'] ?? 'en',
} as const;
