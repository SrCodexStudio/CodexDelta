import { SlashCommandBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, ComponentType } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { createEmbed } from '../../core/embed';
import { CATEGORIES, COLORS } from '../../utils/constants';

type Cell = 0 | 1 | 2;
type Board = Cell[][];

const MARKS: Record<Cell, string> = { 0: '​', 1: '❌', 2: '⭕' };

function checkWin(board: Board, player: Cell): boolean {
  for (let i = 0; i < 3; i++) {
    if (board[i]![0] === player && board[i]![1] === player && board[i]![2] === player) return true;
    if (board[0]![i] === player && board[1]![i] === player && board[2]![i] === player) return true;
  }
  if (board[0]![0] === player && board[1]![1] === player && board[2]![2] === player) return true;
  if (board[0]![2] === player && board[1]![1] === player && board[2]![0] === player) return true;
  return false;
}

function isDraw(board: Board): boolean {
  return board.every((row) => row.every((cell) => cell !== 0));
}

function buildRows(board: Board): ActionRowBuilder<ButtonBuilder>[] {
  const rows: ActionRowBuilder<ButtonBuilder>[] = [];
  for (let r = 0; r < 3; r++) {
    const buttons: ButtonBuilder[] = [];
    for (let c = 0; c < 3; c++) {
      const cell = board[r]![c]!;
      const btn = new ButtonBuilder()
        .setCustomId(`ttt_${r}_${c}`)
        .setLabel(MARKS[cell])
        .setStyle(
          cell === 1 ? ButtonStyle.Danger
            : cell === 2 ? ButtonStyle.Primary
              : ButtonStyle.Secondary,
        )
        .setDisabled(cell !== 0);
      buttons.push(btn);
    }
    rows.push(new ActionRowBuilder<ButtonBuilder>().addComponents(buttons));
  }
  return rows;
}

function disableAll(board: Board): ActionRowBuilder<ButtonBuilder>[] {
  const rows: ActionRowBuilder<ButtonBuilder>[] = [];
  for (let r = 0; r < 3; r++) {
    const buttons: ButtonBuilder[] = [];
    for (let c = 0; c < 3; c++) {
      const cell = board[r]![c]!;
      buttons.push(
        new ButtonBuilder()
          .setCustomId(`ttt_${r}_${c}`)
          .setLabel(MARKS[cell])
          .setStyle(
            cell === 1 ? ButtonStyle.Danger
              : cell === 2 ? ButtonStyle.Primary
                : ButtonStyle.Secondary,
          )
          .setDisabled(true),
      );
    }
    rows.push(new ActionRowBuilder<ButtonBuilder>().addComponents(buttons));
  }
  return rows;
}

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('tictactoe')
    .setDescription('Play Tic Tac Toe against another user')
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

    const board: Board = [
      [0, 0, 0],
      [0, 0, 0],
      [0, 0, 0],
    ];

    const players = [interaction.user, opponent];
    let currentTurn: 0 | 1 = 0;

    const embed = createEmbed(COLORS.fun)
      .setTitle('❌⭕ Tic Tac Toe')
      .setDescription(`${players[currentTurn]}'s turn (${MARKS[1]})`);

    const reply = await interaction.reply({
      embeds: [embed],
      components: buildRows(board),
      fetchReply: true,
    });

    const collector = reply.createMessageComponentCollector({
      componentType: ComponentType.Button,
      filter: (i) => i.user.id === players[0]!.id || i.user.id === players[1]!.id,
      time: 60_000,
    });

    collector.on('collect', async (i) => {
      if (i.user.id !== players[currentTurn]!.id) {
        await i.reply({ content: 'It\'s not your turn!', ephemeral: true });
        return;
      }

      const [, rowStr, colStr] = i.customId.split('_');
      const row = parseInt(rowStr!, 10);
      const col = parseInt(colStr!, 10);

      const playerMark: Cell = currentTurn === 0 ? 1 : 2;
      board[row]![col] = playerMark;

      if (checkWin(board, playerMark)) {
        const winEmbed = createEmbed(COLORS.success)
          .setTitle('❌⭕ Tic Tac Toe')
          .setDescription(`🎉 ${players[currentTurn]} wins!`);
        await i.update({ embeds: [winEmbed], components: disableAll(board) });
        collector.stop('win');
        return;
      }

      if (isDraw(board)) {
        const drawEmbed = createEmbed(COLORS.warning)
          .setTitle('❌⭕ Tic Tac Toe')
          .setDescription('It\'s a draw! 🤝');
        await i.update({ embeds: [drawEmbed], components: disableAll(board) });
        collector.stop('draw');
        return;
      }

      currentTurn = currentTurn === 0 ? 1 : 0;
      const nextMark = currentTurn === 0 ? MARKS[1] : MARKS[2];

      const turnEmbed = createEmbed(COLORS.fun)
        .setTitle('❌⭕ Tic Tac Toe')
        .setDescription(`${players[currentTurn]}'s turn (${nextMark})`);

      await i.update({ embeds: [turnEmbed], components: buildRows(board) });
    });

    collector.on('end', async (_, reason) => {
      if (reason === 'time') {
        const timeoutEmbed = createEmbed(COLORS.warning)
          .setTitle('❌⭕ Tic Tac Toe')
          .setDescription('Game ended due to inactivity.');
        await interaction.editReply({ embeds: [timeoutEmbed], components: disableAll(board) });
      }
    });
  },
};

export default command;
