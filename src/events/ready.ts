import { ActivityType } from 'discord.js';
import type { BotEvent } from '../core/event';
import { logger } from '../core/logger';

const event: BotEvent<'clientReady'> = {
  name: 'clientReady',
  once: true,
  execute(client) {
    logger.success(`Logged in as ${client.user!.tag}`);
    logger.info(`Serving ${client.guilds.cache.size} guilds | ${client.commands.size} commands`);

    client.user!.setActivity({
      name: `/help | ${client.guilds.cache.size} servers`,
      type: ActivityType.Watching,
    });

    setInterval(() => {
      const activities = [
        { name: `/help | ${client.guilds.cache.size} servers`, type: ActivityType.Watching },
        { name: `${client.guilds.cache.reduce((a, g) => a + g.memberCount, 0)} members`, type: ActivityType.Watching },
        { name: `${client.commands.size} commands`, type: ActivityType.Listening },
      ];
      const activity = activities[Math.floor(Math.random() * activities.length)]!;
      client.user!.setActivity({ name: activity.name, type: activity.type as ActivityType });
    }, 30_000);
  },
};

export default event;
