import { Collection } from 'discord.js';

export class CooldownManager {
  private cooldowns = new Collection<string, Collection<string, number>>();

  constructor() {
    setInterval(() => this.sweep(), 60_000);
  }

  check(commandName: string, userId: string, cooldownSeconds: number): number {
    if (!this.cooldowns.has(commandName)) {
      this.cooldowns.set(commandName, new Collection());
    }

    const timestamps = this.cooldowns.get(commandName)!;
    const cooldownMs = cooldownSeconds * 1_000;
    const now = Date.now();

    const expiresAt = timestamps.get(userId);
    if (expiresAt !== undefined && now < expiresAt) {
      return Math.ceil((expiresAt - now) / 1_000);
    }

    timestamps.set(userId, now + cooldownMs);
    return 0;
  }

  reset(commandName: string, userId: string): void {
    this.cooldowns.get(commandName)?.delete(userId);
  }

  private sweep(): void {
    const now = Date.now();
    for (const [cmd, timestamps] of this.cooldowns) {
      for (const [userId, expiresAt] of timestamps) {
        if (now >= expiresAt) timestamps.delete(userId);
      }
      if (timestamps.size === 0) this.cooldowns.delete(cmd);
    }
  }
}
