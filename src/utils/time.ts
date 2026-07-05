import ms from 'ms';

export function parseDuration(input: string): number | null {
  try {
    const result = ms(input as any);
    return typeof result === 'number' && result > 0 ? result : null;
  } catch {
    return null;
  }
}

export function formatDuration(milliseconds: number): string {
  const seconds = Math.floor(milliseconds / 1_000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  const parts: string[] = [];
  if (days > 0) parts.push(`${days}d`);
  if (hours % 24 > 0) parts.push(`${hours % 24}h`);
  if (minutes % 60 > 0) parts.push(`${minutes % 60}m`);
  if (seconds % 60 > 0 && days === 0) parts.push(`${seconds % 60}s`);

  return parts.join(' ') || '0s';
}

export function relativeTimestamp(date: Date): string {
  return `<t:${Math.floor(date.getTime() / 1_000)}:R>`;
}

export function fullTimestamp(date: Date): string {
  return `<t:${Math.floor(date.getTime() / 1_000)}:F>`;
}

export function shortTimestamp(date: Date): string {
  return `<t:${Math.floor(date.getTime() / 1_000)}:f>`;
}
