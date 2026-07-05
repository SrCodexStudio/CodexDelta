const COLORS = {
  reset: '\x1b[0m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m',
  gray: '\x1b[90m',
} as const;

function timestamp(): string {
  return new Date().toISOString().replace('T', ' ').slice(0, 19);
}

export const logger = {
  info(message: string): void {
    console.log(`${COLORS.gray}[${timestamp()}]${COLORS.reset} ${COLORS.blue}INFO${COLORS.reset}  ${message}`);
  },
  success(message: string): void {
    console.log(`${COLORS.gray}[${timestamp()}]${COLORS.reset} ${COLORS.green}OK${COLORS.reset}    ${message}`);
  },
  warn(message: string): void {
    console.log(`${COLORS.gray}[${timestamp()}]${COLORS.reset} ${COLORS.yellow}WARN${COLORS.reset}  ${message}`);
  },
  error(message: string, err?: unknown): void {
    console.error(`${COLORS.gray}[${timestamp()}]${COLORS.reset} ${COLORS.red}ERROR${COLORS.reset} ${message}`);
    if (err instanceof Error) console.error(`${COLORS.red}${err.stack}${COLORS.reset}`);
  },
  debug(message: string): void {
    if (process.env['NODE_ENV'] === 'development') {
      console.log(`${COLORS.gray}[${timestamp()}] DEBUG ${message}${COLORS.reset}`);
    }
  },
  command(user: string, command: string, guild: string): void {
    console.log(`${COLORS.gray}[${timestamp()}]${COLORS.reset} ${COLORS.magenta}CMD${COLORS.reset}   ${COLORS.cyan}${user}${COLORS.reset} used ${COLORS.green}/${command}${COLORS.reset} in ${guild}`);
  },
};
