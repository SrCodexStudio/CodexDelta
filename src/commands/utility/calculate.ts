import { SlashCommandBuilder } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { createEmbed, errorEmbed } from '../../core/embed';
import { COLORS, CATEGORIES } from '../../utils/constants';

// --- Safe recursive descent parser ---
// Grammar:
//   expression = term (('+' | '-') term)*
//   term       = power (('*' | '/') power)*
//   power      = unary ('^' unary)*
//   unary      = ('-' unary) | atom
//   atom       = NUMBER | '(' expression ')'

class Parser {
  private pos = 0;
  private readonly input: string;

  constructor(input: string) {
    this.input = input.replace(/\s+/g, '');
  }

  parse(): number {
    const result = this.expression();
    if (this.pos < this.input.length) {
      throw new Error('Unexpected character');
    }
    return result;
  }

  private expression(): number {
    let left = this.term();

    while (this.pos < this.input.length) {
      const ch = this.input[this.pos];
      if (ch === '+') {
        this.pos++;
        left = left + this.term();
      } else if (ch === '-') {
        this.pos++;
        left = left - this.term();
      } else {
        break;
      }
    }

    return left;
  }

  private term(): number {
    let left = this.power();

    while (this.pos < this.input.length) {
      const ch = this.input[this.pos];
      if (ch === '*') {
        this.pos++;
        left = left * this.power();
      } else if (ch === '/') {
        this.pos++;
        const right = this.power();
        if (right === 0) throw new Error('Division by zero');
        left = left / right;
      } else {
        break;
      }
    }

    return left;
  }

  private power(): number {
    let base = this.unary();

    while (this.pos < this.input.length && this.input[this.pos] === '^') {
      this.pos++;
      const exponent = this.unary();
      base = Math.pow(base, exponent);
    }

    return base;
  }

  private unary(): number {
    if (this.pos < this.input.length && this.input[this.pos] === '-') {
      this.pos++;
      return -this.unary();
    }
    return this.atom();
  }

  private atom(): number {
    if (this.pos >= this.input.length) {
      throw new Error('Unexpected end of expression');
    }

    // Parenthesized expression
    if (this.input[this.pos] === '(') {
      this.pos++; // skip '('
      const result = this.expression();
      if (this.pos >= this.input.length || this.input[this.pos] !== ')') {
        throw new Error('Missing closing parenthesis');
      }
      this.pos++; // skip ')'
      return result;
    }

    // Number (integer or decimal)
    const start = this.pos;
    while (this.pos < this.input.length && (this.isDigit(this.input[this.pos]!) || this.input[this.pos] === '.')) {
      this.pos++;
    }

    if (this.pos === start) {
      throw new Error('Unexpected character');
    }

    const numStr = this.input.slice(start, this.pos);
    const num = parseFloat(numStr);
    if (isNaN(num)) {
      throw new Error('Invalid number');
    }

    return num;
  }

  private isDigit(ch: string): boolean {
    return ch >= '0' && ch <= '9';
  }
}

function safeEvaluate(expression: string): number | null {
  try {
    const parser = new Parser(expression);
    const result = parser.parse();
    if (!isFinite(result)) return null;
    return result;
  } catch {
    return null;
  }
}

function formatResult(num: number): string {
  if (Number.isInteger(num)) return num.toLocaleString();
  // Show up to 10 decimal places, trimming trailing zeros
  return parseFloat(num.toFixed(10)).toLocaleString(undefined, { maximumFractionDigits: 10 });
}

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('calculate')
    .setDescription('Evaluate a math expression')
    .addStringOption((o) =>
      o.setName('expression').setDescription('The math expression (e.g. 2+3*4, (10-2)^2)').setRequired(true),
    ),
  category: CATEGORIES.utility,
  cooldown: 3,
  async execute(interaction) {
    const guildId = interaction.guild!.id;
    await interaction.deferReply();

    const expression = interaction.options.getString('expression', true);
    const result = safeEvaluate(expression);

    if (result === null) {
      const invalidMsg = await tGuild(guildId, 'utility.calculate.invalid');
      await interaction.editReply({ embeds: [errorEmbed(invalidMsg)] });
      return;
    }

    const title = await tGuild(guildId, 'utility.calculate.title');
    const resultLabel = await tGuild(guildId, 'utility.calculate.result');

    const embed = createEmbed(COLORS.success)
      .setTitle(`🧮 ${title}`)
      .addFields(
        { name: '📥 Expression', value: `\`\`\`${expression}\`\`\``, inline: false },
        { name: `📤 ${resultLabel}`, value: `\`\`\`${formatResult(result)}\`\`\``, inline: false },
      );

    await interaction.editReply({ embeds: [embed] });
  },
};

export default command;
