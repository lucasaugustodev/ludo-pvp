import { Client, Room } from 'colyseus.js';

export interface GameResult {
  winnerId: string;
  rankings: Array<{ playerId: string; displayName: string; color: string; rank: number; finishedPieces: number }>;
  prize: number;
}

export interface DiceResultData {
  playerId: string;
  value: number;
  validMoves: number[];
}

export interface PieceMovedData {
  playerId: string;
  pieceIndex: number;
  from: number;
  to: number;
}

export interface PieceCapturedData {
  capturedPlayerId: string;
  pieceIndex: number;
}

export interface PlayerJoinedData {
  playerId: string;
  displayName: string;
  color: string;
  playerCount: number;
}

const SERVER_URL = import.meta.env.VITE_SERVER_URL || 'ws://localhost:3003';
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3003';

class ColyseusClient {
  private client: Client;
  private room: Room | null = null;
  private _playerId: string = '';
  private _balance: number = 0;

  // Callbacks
  public onPlayerJoined: ((data: PlayerJoinedData) => void) | null = null;
  public onCountdown: ((seconds: number) => void) | null = null;
  public onGameStart: ((turnOrder: string[]) => void) | null = null;
  public onTurnChange: ((playerId: string, timeLimit: number) => void) | null = null;
  public onDiceResult: ((data: DiceResultData) => void) | null = null;
  public onPieceMoved: ((data: PieceMovedData) => void) | null = null;
  public onPieceCaptured: ((data: PieceCapturedData) => void) | null = null;
  public onPieceHome: ((data: { playerId: string; pieceIndex: number }) => void) | null = null;
  public onPlayerEliminated: ((playerId: string) => void) | null = null;
  public onPlayerDisconnected: ((playerId: string) => void) | null = null;
  public onTurnSkipped: ((data: { playerId: string; reason: string }) => void) | null = null;
  public onGameResult: ((result: GameResult) => void) | null = null;

  constructor() {
    this.client = new Client(SERVER_URL);
  }

  get playerId() { return this._playerId; }
  get balance() { return this._balance; }
  get sessionId(): string { return this.room?.sessionId || ''; }

  async init() {
    const urlParams = new URLSearchParams(window.location.search);
    const overrideId = urlParams.get('playerId');
    if (overrideId) {
      this._playerId = overrideId;
    } else {
      this._playerId = localStorage.getItem('ludo_player_id') || this.generateId();
      localStorage.setItem('ludo_player_id', this._playerId);
    }
    await this.fetchBalance();
  }

  private generateId(): string {
    return 'ludo_' + Math.random().toString(36).substring(2, 10);
  }

  async fetchBalance(): Promise<number> {
    const res = await fetch(`${API_URL}/api/balance/${this._playerId}`);
    const data = await res.json();
    this._balance = data.balance;
    return this._balance;
  }

  async findMatch(tierKey: string): Promise<{ matchId: string; betAmount: number }> {
    const res = await fetch(`${API_URL}/api/queue/find`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        playerId: this._playerId,
        displayName: this._playerId,
        tier: tierKey,
      }),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error);
    }
    return await res.json();
  }

  async cancelMatch(): Promise<void> {
    await fetch(`${API_URL}/api/queue/find/cancel`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ playerId: this._playerId }),
    });
  }

  async joinRoom(matchId: string, betAmount: number): Promise<void> {
    this.room = await this.client.joinOrCreate('ludo', {
      matchId,
      betAmount,
      displayName: this._playerId,
    });

    this.room.onMessage('playerJoined', (data) => this.onPlayerJoined?.(data));
    this.room.onMessage('countdown', (data) => this.onCountdown?.(data.seconds));
    this.room.onMessage('gameStart', (data) => this.onGameStart?.(data.turnOrder));
    this.room.onMessage('turnChange', (data) => this.onTurnChange?.(data.playerId, data.timeLimit));
    this.room.onMessage('diceResult', (data) => this.onDiceResult?.(data));
    this.room.onMessage('pieceMoved', (data) => this.onPieceMoved?.(data));
    this.room.onMessage('pieceCaptured', (data) => this.onPieceCaptured?.(data));
    this.room.onMessage('pieceHome', (data) => this.onPieceHome?.(data));
    this.room.onMessage('playerEliminated', (data) => this.onPlayerEliminated?.(data.playerId));
    this.room.onMessage('playerDisconnected', (data) => this.onPlayerDisconnected?.(data.playerId));
    this.room.onMessage('turnSkipped', (data) => this.onTurnSkipped?.(data));
    this.room.onMessage('gameResult', (data) => {
      this.onGameResult?.(data);
      this.fetchBalance();
    });
  }

  sendRollDice() { this.room?.send('rollDice'); }
  sendMovePiece(pieceIndex: number) { this.room?.send('movePiece', { pieceIndex }); }

  async leaveRoom() {
    await this.room?.leave();
    this.room = null;
  }
}

export const colyseusClient = new ColyseusClient();
