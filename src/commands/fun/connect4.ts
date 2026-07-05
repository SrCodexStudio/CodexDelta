import { SlashCommandBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, ComponentType } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { createEmbed } from '../../core/embed';
import { CATEGORIES, COLORS } from '../../utils/constants';

const ROWS = 6;
const COLS = 7;
type Cell = 0 | 1 | 2;
type Board = Cell[][];

const DISC: Record<Cell, string> = { 0: '⚫', 1: '🔴', 2: '🟡' };

function createBoard(): Board {
  return Array.from({ length: ROWS }, () => Array(COLS).fill(0) as Cell[]);
}

function renderBoard(board: Board): string {
  const header = '1️⃣2️⃣3️⃣4️⃣5️⃣6️⃣7️⃣';
  const rows = board.map((row) => row.map((c) => DISC[c]).join(''));
  return `${header}\n${rows.join('\n')}`;
}

function dropPiece(board: Board, col: number, player: Cell): number {
  for (let r = ROWS - 1; r >= 0; r--) {
    if (board[r]![col] === 0) {
      board[r]![col] = player;
      return r;
    }
  }
  return -1;
}

function isColumnFull(board: Board, col: number): boolean {
  return board[0]![col] !== 0;
}

function isBoardFull(board: Board): boolean {
  for (let c = 0; c < COLS; c++) {
    if (!isColumnFull(board, c)) return false;
  }
  return true;
}

function checkWin(board: Board, player: Cell): boolean {
  // Horizontal
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c <= COLS - 4; c++) {
      if (
        board[r]![c] === player &&
        board[r]![c + 1] === player &&
        board[r]![c + 2] === player &&
        board[r]![c + 3] === player
      ) return true;
    }
  }
  // Vertical
  for (let r = 0; r <= ROWS - 4; r++) {
    for (let c = 0; c < COLS; c++) {
      if (
        board[r]![c] === player &&
        board[r + 1]![c] === player &&
        board[r + 2]![c] === player &&
        board[r + 3]![c] === player
      ) return true;
    }
  }
  // Diagonal down-right
  for (let r = 0; r <= ROWS - 4; r++) {
    for (let c = 0; c <= COLS - 4; c++) {
      if (
        board[r]![c] === player &&
        board[r + 1]![c + 1] === player &&
        board[r + 2]![c + 2] === player &&
        board[r + 3]![c + 3] === player
      ) return true;
    }
  }
  // Diagonal up-right
  for (let r = 3; r < ROWS; r++) {
    for (let c = 0; c <= COLS - 4; c++) {
      if (
        board[r]![c] === player &&
        board[r - 1]![c + 1] === player &&
        board[r - 2]![c + 2] === player &&
        board[r - 3]![c + 3] === player
      ) return true;
    }
  }
  return false;
}

function buildButtons(board: Board): ActionRowBuilder<ButtonBuilder> {
  const buttons: ButtonBuilder[] = [];
  for (let c = 0; c < COLS; c++) {
    buttons.push(
      new ButtonBuilder()
        .setCustomId(`c4_${c}`)
        .setLabel(`${c + 1}`)
        .setStyle(ButtonStyle.Primary)
        .setDisabled(isColumnFull(board, c)),
    );
  }
  return new ActionRowBuilder<ButtonBuilder>().addComponents(buttons);
}

function disabledButtons(): ActionRowBuilder<ButtonBuilder> {
  const buttons: ButtonBuilder[] = [];
  for (let c = 0; c < COLS; c++) {
    buttons.push(
      new ButtonBuilder()
        .setCustomId(`c4_${c}`)
        .setLabel(`${c + 1}`)
        .setStyle(ButtonStyle.Secondary)
        .setDisabled(true),
    );
  }
  return new ActionRowBuilder<ButtonBuilder>().addComponents(buttons);
}

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('connect4')
    .setDescription('Play Connect 4 against another user')
    .addUserOption((o) =>
      o.setName('opponent').setDescription('The user to play against').setRequired(true),
    ),
  category: CATEGORIES.fun,
  cooldown: 30,
  async execute(interaction) {
    const opponent = interaction.options.getUser('opponent', true);

    if (opponent.id === interaction.user.id) {
      await interaction.reply({ content: 'You cannot play against yourself!', ephemeral: true });
      return;
    }

    if (opponent.bot) {
      await interaction.reply({ content: 'You cannot play against a bot!', ephemeral: true });
      return;
    }

    const board = createBoard();
    const players = [interaction.user, opponent];
    let currentTurn: 0 | 1 = 0;

    const embed = createEmbed(COLORS.fun)
      .setTitle('🔴🟡 Connect 4')
      .setDescription(
        `${players[currentTurn]} (${DISC[1]}) vs ${players[1 - currentTurn]} (${DISC[2]})\n\n` +
        `${renderBoard(board)}\n\n` +
        `${players[currentTurn]}'s turn (${DISC[1]})`,
      );

    const reply = await interaction.reply({
      embeds: [embed],
      components: [buildButtons(board)],
      fetchReply: true,
    });

    const collector = reply.createMessageComponentCollector({
      componentType: ComponentType.Button,
      filter: (i) => i.user.id === players[0]!.id || i.user.id === players[1]!.id,
      time: 60_000,
      idle: 60_000,
    });

    collector.on('collect', async (i) => {
      if (i.user.id !== players[currentTurn]!.id) {
        await i.reply({ content: 'It\'s not your turn!', ephemeral: true });
        return;
      }

      const col = parseInt(i.customId.split('_')[1]!, 10);
      const playerMark: Cell = currentTurn === 0 ? 1 : 2;

      const row = dropPiece(board, col, playerMark);
      if (row === -1) {
        await i.reply({ content: 'That column is full!', ephemeral: true });
        return;
      }

      if (checkWin(board, playerMark)) {
        const winEmbed = createEmbed(COLORS.success)
          .setTitle('🔴🟡 Connect 4')
          .setDescription(
            `${renderBoard(board)}\n\n` +
            `🎉 ${players[currentTurn]} (${DISC[playerMark]}) wins!`,
          );
        await i.update({ embeds: [winEmbed], components: [disabledButtons()] });
        collector.stop('win');
        return;
      }

      if (isBoardFull(board)) {
        const drawEmbed = createEmbed(COLORS.warning)
          .setTitle('🔴🟡 Connect 4')
          .setDescription(`${renderBoard(board)}\n\nIt's a draw! 🤝`);
        await i.update({ embeds: [drawEmbed], components: [disabledButtons()] });
        collector.stop('draw');
        return;
      }

      currentTurn = currentTurn === 0 ? 1 : 0;
      const nextMark: Cell = currentTurn === 0 ? 1 : 2;

      const turnEmbed = createEmbed(COLORS.fun)
        .setTitle('🔴🟡 Connect 4')
        .setDescription(
          `${renderBoard(board)}\n\n` +
          `${players[currentTurn]}'s turn (${DISC[nextMark]})`,
        );

      await i.update({ embeds: [turnEmbed], components: [buildButtons(board)] });
    });

    collector.on('end', async (_, reason) => {
      if (reason === 'time' || reason === 'idle') {
        const timeoutEmbed = createEmbed(COLORS.warning)
          .setTitle('🔴🟡 Connect 4')
          .setDescription(`${renderBoard(board)}\n\nGame ended due to inactivity.`);
        await interaction.editReply({ embeds: [timeoutEmbed], components: [disabledButtons()] });
      }
    });
  },
};

export default command;
