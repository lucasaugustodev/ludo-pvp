import { Room, Client } from '@colyseus/core';
import { LudoState } from '../schema/LudoState.js';
import { LudoPlayerSchema, LudoPieceSchema } from '../schema/LudoPlayerState.js';
import { walletService } from '../services/WalletService.js';
import { COLORS, LudoColor } from '../game/LudoBoardConfig.js';
import {
  ludoRollDice,
  ludoGetValidMoves,
  ludoMovePiece,
  ludoCheckWin,
  ludoGetNextTurn,
  PlayerData,
} from '../game/LudoGameLogic.js';
import {
  RAKE,
  COUNTDOWN_DURATION,
  TURN_TIME_LIMIT,
  DISCONNECT_TIMEOUT,
  MAX_CONSECUTIVE_SIXES,
  PLAYERS_REQUIRED,
} from '../config.js';

export class LudoRoom extends Room<LudoState> {
  maxClients = PLAYERS_REQUIRED;
  private turnTimer: ReturnType<typeof setTimeout> | null = null;
  private disconnectTimers = new Map<string, ReturnType<typeof setTimeout>>();
  private colorIndex = 0;

  onCreate(options: { betAmount?: number; matchId?: string }) {
    this.setState(new LudoState());
    this.state.betAmount = options.betAmount ?? 100;
    this.state.rake = RAKE;

    this.onMessage('rollDice', (client) => this.handleRollDice(client));
    this.onMessage('movePiece', (client, data: { pieceIndex: number }) => {
      this.handleMovePiece(client, data.pieceIndex);
    });

    console.log(`[LudoRoom] Created ${this.roomId} | bet=${this.state.betAmount}`);
  }

  onJoin(client: Client, options: { displayName?: string }) {
    const color = COLORS[this.colorIndex++] as string;
    const player = new LudoPlayerSchema();
    player.id = client.sessionId;
    player.displayName = options.displayName || `Player ${this.colorIndex}`;
    player.color = color;

    // Create 4 pieces at base (position 0)
    for (let i = 0; i < 4; i++) {
      const piece = new LudoPieceSchema();
      piece.position = 0;
      player.pieces.push(piece);
    }

    this.state.players.set(client.sessionId, player);
    this.state.turnOrder.push(client.sessionId);

    this.broadcast('playerJoined', {
      playerId: client.sessionId,
      displayName: player.displayName,
      color,
      playerCount: this.state.players.size,
    });

    console.log(`[LudoRoom] ${player.displayName} (${color}) joined (${this.state.players.size}/${PLAYERS_REQUIRED})`);

    if (this.state.players.size === PLAYERS_REQUIRED) {
      this.startCountdown();
    }
  }

  private startCountdown() {
    this.state.status = 'countdown';
    this.broadcast('countdown', { seconds: COUNTDOWN_DURATION });

    setTimeout(() => {
      this.startGame();
    }, COUNTDOWN_DURATION * 1000);
  }

  private startGame() {
    this.state.status = 'playing';
    const firstPlayer = this.state.turnOrder[0];
    this.state.currentTurn = firstPlayer;

    this.broadcast('gameStart', {
      turnOrder: Array.from(this.state.turnOrder),
    });

    this.startTurn(firstPlayer);
  }

  private startTurn(playerId: string) {
    this.state.currentTurn = playerId;
    this.state.diceValue = 0;
    this.state.diceRolled = false;
    this.state.turnTimeRemaining = TURN_TIME_LIMIT;

    this.broadcast('turnChange', { playerId, timeLimit: TURN_TIME_LIMIT });

    // Auto-skip timer for rolling
    this.clearTurnTimer();
    this.turnTimer = setTimeout(() => {
      this.autoSkipTurn();
    }, TURN_TIME_LIMIT * 1000);
  }

  private handleRollDice(client: Client) {
    if (this.state.status !== 'playing') return;
    if (client.sessionId !== this.state.currentTurn) return;
    if (this.state.diceRolled) return;

    const value = ludoRollDice();
    this.state.diceValue = value;
    this.state.diceRolled = true;

    // Check consecutive sixes
    if (value === 6) {
      this.state.consecutiveSixes++;
      if (this.state.consecutiveSixes >= MAX_CONSECUTIVE_SIXES) {
        this.broadcast('diceResult', { playerId: client.sessionId, value, validMoves: [] });
        this.broadcast('turnSkipped', { playerId: client.sessionId, reason: 'three_sixes' });
        this.state.consecutiveSixes = 0;
        this.nextTurn();
        return;
      }
    } else {
      this.state.consecutiveSixes = 0;
    }

    const playerData = this.getPlayerData(client.sessionId);
    const validMoves = playerData ? ludoGetValidMoves(playerData, value) : [];

    this.broadcast('diceResult', { playerId: client.sessionId, value, validMoves });

    if (validMoves.length === 0) {
      // No valid moves — auto skip after a short delay
      this.clearTurnTimer();
      this.turnTimer = setTimeout(() => {
        this.nextTurn();
      }, 1500);
      return;
    }

    // Reset timer for piece selection
    this.clearTurnTimer();
    this.turnTimer = setTimeout(() => {
      // Auto-move first valid piece
      this.applyMove(client.sessionId, validMoves[0]);
    }, TURN_TIME_LIMIT * 1000);
  }

  private handleMovePiece(client: Client, pieceIndex: number) {
    if (this.state.status !== 'playing') return;
    if (client.sessionId !== this.state.currentTurn) return;
    if (!this.state.diceRolled) return;

    const playerData = this.getPlayerData(client.sessionId);
    if (!playerData) return;

    const validMoves = ludoGetValidMoves(playerData, this.state.diceValue);
    if (!validMoves.includes(pieceIndex)) return;

    this.applyMove(client.sessionId, pieceIndex);
  }

  private applyMove(playerId: string, pieceIndex: number) {
    this.clearTurnTimer();

    const allPlayers = this.getAllPlayerData();
    const result = ludoMovePiece(allPlayers, playerId, pieceIndex, this.state.diceValue);

    if (!result.valid) return;

    // Update piece position in schema
    const playerSchema = this.state.players.get(playerId);
    if (!playerSchema) return;
    playerSchema.pieces[pieceIndex].position = result.to;

    this.broadcast('pieceMoved', { playerId, pieceIndex, from: result.from, to: result.to });

    // Handle capture
    if (result.capture) {
      const capturedPlayer = this.state.players.get(result.capture.playerId);
      if (capturedPlayer) {
        capturedPlayer.pieces[result.capture.pieceIndex].position = 0;
        this.broadcast('pieceCaptured', {
          capturedPlayerId: result.capture.playerId,
          pieceIndex: result.capture.pieceIndex,
        });
      }
    }

    // Handle reaching center
    if (result.reachedHome) {
      playerSchema.finishedPieces++;
      this.broadcast('pieceHome', { playerId, pieceIndex });

      // Check win
      const playerData = this.getPlayerData(playerId);
      if (playerData && ludoCheckWin(playerData)) {
        this.resolveGame(playerId);
        return;
      }
    }

    // Rolled a 6 = extra turn (unless 3 sixes)
    if (this.state.diceValue === 6) {
      this.startTurn(playerId);
    } else {
      this.nextTurn();
    }
  }

  private nextTurn() {
    this.clearTurnTimer();
    const allPlayers = this.getAllPlayerData();
    const nextId = ludoGetNextTurn(
      Array.from(this.state.turnOrder),
      this.state.currentTurn,
      allPlayers
    );
    this.state.consecutiveSixes = 0;
    this.startTurn(nextId);
  }

  private autoSkipTurn() {
    this.broadcast('turnSkipped', { playerId: this.state.currentTurn, reason: 'timeout' });
    this.nextTurn();
  }

  private resolveGame(winnerId: string) {
    if (this.state.status === 'finished') return;
    this.state.status = 'finished';
    this.state.winnerId = winnerId;
    this.clearTurnTimer();

    const pot = this.state.betAmount * PLAYERS_REQUIRED;
    const prize = Math.floor(pot * (1 - this.state.rake));
    walletService.credit(winnerId, prize);

    // Build rankings
    const rankings = Array.from(this.state.players.values())
      .sort((a, b) => b.finishedPieces - a.finishedPieces)
      .map((p, i) => ({ playerId: p.id, displayName: p.displayName, color: p.color, rank: i + 1, finishedPieces: p.finishedPieces }));

    this.broadcast('gameResult', { winnerId, rankings, prize });
    console.log(`[LudoRoom] Winner: ${winnerId} | Prize: ${prize}`);

    setTimeout(() => this.disconnect(), 10000);
  }

  async onLeave(client: Client, consented: boolean) {
    const player = this.state.players.get(client.sessionId);
    if (!player) return;
    player.connected = false;

    this.broadcast('playerDisconnected', { playerId: client.sessionId });

    if (this.state.status === 'playing') {
      // Start disconnect timeout
      const timer = setTimeout(() => {
        this.eliminatePlayer(client.sessionId);
      }, DISCONNECT_TIMEOUT * 1000);
      this.disconnectTimers.set(client.sessionId, timer);

      // If it's their turn, skip it
      if (this.state.currentTurn === client.sessionId) {
        this.nextTurn();
      }
    }
  }

  private eliminatePlayer(playerId: string) {
    const player = this.state.players.get(playerId);
    if (!player || player.eliminated) return;
    player.eliminated = true;

    // Remove pieces from board
    for (const piece of player.pieces) {
      piece.position = 0;
    }

    this.broadcast('playerEliminated', { playerId });

    // Check if only 1 player remains
    const activePlayers = this.getAllPlayerData().filter((p) => !p.eliminated);
    if (activePlayers.length === 1) {
      this.resolveGame(activePlayers[0].id);
    }
  }

  private getPlayerData(sessionId: string): PlayerData | null {
    const schema = this.state.players.get(sessionId);
    if (!schema) return null;
    return {
      id: schema.id,
      color: schema.color as LudoColor,
      pieces: schema.pieces.map((p) => ({ position: p.position })),
      finishedPieces: schema.finishedPieces,
      eliminated: schema.eliminated,
    };
  }

  private getAllPlayerData(): PlayerData[] {
    const result: PlayerData[] = [];
    this.state.players.forEach((schema) => {
      result.push({
        id: schema.id,
        color: schema.color as LudoColor,
        pieces: schema.pieces.map((p) => ({ position: p.position })),
        finishedPieces: schema.finishedPieces,
        eliminated: schema.eliminated,
      });
    });
    return result;
  }

  private clearTurnTimer() {
    if (this.turnTimer) {
      clearTimeout(this.turnTimer);
      this.turnTimer = null;
    }
  }

  onDispose() {
    this.clearTurnTimer();
    this.disconnectTimers.forEach((timer) => clearTimeout(timer));
    console.log(`[LudoRoom] Room ${this.roomId} disposed`);
  }
}
