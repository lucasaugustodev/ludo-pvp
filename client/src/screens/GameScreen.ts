import { Container } from 'pixi.js';
import { navigation } from '../utils/navigation';
import { LudoBoard } from '../game/LudoBoard';
import { LudoPiece } from '../game/LudoPiece';
import { LudoDice } from '../game/LudoDice';
import { LudoPlayerPanel } from '../game/LudoPlayerPanel';
import { TimerBar } from '../ui/TimerBar';
import { Button } from '../ui/Button';
import { Label } from '../ui/Label';
import { colyseusClient, DiceResultData, PieceMovedData, PieceCapturedData } from '../multiplayer/ColyseusClient';
import { ResultScreen } from './ResultScreen';

interface PlayerInfo {
  id: string;
  displayName: string;
  color: string;
  panel: LudoPlayerPanel;
  pieces: LudoPiece[];
}

export class GameScreen extends Container {
  private board: LudoBoard;
  private dice: LudoDice;
  private rollButton: Button;
  private timerBar: TimerBar;
  private statusLabel: Label;
  private players: Map<string, PlayerInfo> = new Map();
  private myTurn = false;
  private validMoves: number[] = [];

  constructor() {
    super();

    this.board = new LudoBoard(500);
    this.addChild(this.board);

    this.dice = new LudoDice(50);
    this.addChild(this.dice);

    this.rollButton = new Button('Rolar Dado', { width: 160, height: 50, color: 0x4caf50 });
    this.rollButton.onPress = () => this.onRollDice();
    this.rollButton.visible = false;
    this.addChild(this.rollButton);

    this.timerBar = new TimerBar(200);
    this.addChild(this.timerBar);

    this.statusLabel = new Label('Aguardando jogadores...', { fontSize: 18, fill: 0xcccccc });
    this.addChild(this.statusLabel);
  }

  async prepare() {
    // Wire up all Colyseus callbacks
    colyseusClient.onPlayerJoined = (data) => {
      this.addPlayer(data.playerId, data.displayName, data.color);
      this.statusLabel.text = `Jogadores: ${data.playerCount}/4`;
    };

    colyseusClient.onCountdown = (seconds) => {
      this.statusLabel.text = `Comeca em ${seconds}...`;
    };

    colyseusClient.onGameStart = (_turnOrder) => {
      this.statusLabel.text = '';
    };

    colyseusClient.onTurnChange = (playerId, timeLimit) => {
      this.onTurnChange(playerId, timeLimit);
    };

    colyseusClient.onDiceResult = (data) => {
      this.onDiceResult(data);
    };

    colyseusClient.onPieceMoved = (data) => {
      this.onPieceMoved(data);
    };

    colyseusClient.onPieceCaptured = (data) => {
      this.onPieceCaptured(data);
    };

    colyseusClient.onPieceHome = (data) => {
      const player = this.players.get(data.playerId);
      if (player) {
        const finishedCount = player.pieces.filter((_, i) => i === data.pieceIndex).length;
        player.panel.setFinishedPieces(finishedCount);
      }
    };

    colyseusClient.onTurnSkipped = (data) => {
      this.statusLabel.text = data.reason === 'three_sixes'
        ? 'Tres 6 seguidos! Perdeu a vez.'
        : 'Tempo esgotado!';
    };

    colyseusClient.onGameResult = (result) => {
      (navigation as any)._lastGameResult = result;
      setTimeout(() => navigation.showScreen(ResultScreen), 2000);
    };
  }

  resize(width: number, height: number) {
    this.board.x = width / 2;
    this.board.y = height / 2;

    this.dice.x = width / 2 + 320;
    this.dice.y = height / 2 - 50;

    this.rollButton.x = width / 2 + 320;
    this.rollButton.y = height / 2 + 20;

    this.timerBar.x = width / 2;
    this.timerBar.y = height - 40;

    this.statusLabel.x = width / 2;
    this.statusLabel.y = 30;

    // Position player panels in corners
    const positions = [
      { x: 100, y: height - 60 },         // green (bottom-left)
      { x: 100, y: 60 },                   // yellow (top-left)
      { x: width - 100, y: 60 },           // blue (top-right)
      { x: width - 100, y: height - 60 },  // red (bottom-right)
    ];
    let i = 0;
    this.players.forEach((info) => {
      if (positions[i]) {
        info.panel.x = positions[i].x;
        info.panel.y = positions[i].y;
      }
      i++;
    });
  }

  private addPlayer(playerId: string, displayName: string, color: string) {
    const panel = new LudoPlayerPanel(displayName, color);
    this.addChild(panel);

    const pieces: LudoPiece[] = [];
    const basePositions = this.board.basePositions[color] || [];
    for (let i = 0; i < 4; i++) {
      const piece = new LudoPiece(color, i);
      if (basePositions[i]) {
        piece.x = basePositions[i].x;
        piece.y = basePositions[i].y;
      }
      piece.on('pointerdown', () => this.onPieceClicked(playerId, i));
      this.board.addChild(piece);
      pieces.push(piece);
    }

    this.players.set(playerId, { id: playerId, displayName, color, panel, pieces });
  }

  private onTurnChange(playerId: string, timeLimit: number) {
    this.myTurn = playerId === colyseusClient.sessionId;
    this.validMoves = [];
    this.rollButton.visible = this.myTurn;
    this.timerBar.start(timeLimit);

    // Update active state on panels
    this.players.forEach((info, id) => {
      info.panel.setActive(id === playerId);
    });

    const player = this.players.get(playerId);
    if (player && !this.myTurn) {
      this.statusLabel.text = `Vez de ${player.displayName}`;
    } else {
      this.statusLabel.text = 'Sua vez! Role o dado.';
    }
  }

  private onRollDice() {
    if (!this.myTurn) return;
    this.rollButton.visible = false;
    colyseusClient.sendRollDice();
  }

  private async onDiceResult(data: DiceResultData) {
    await this.dice.roll(data.value);
    this.validMoves = data.validMoves;

    if (data.playerId === colyseusClient.sessionId && data.validMoves.length > 0) {
      // Highlight movable pieces
      const player = this.players.get(data.playerId);
      if (player) {
        for (const idx of data.validMoves) {
          player.pieces[idx]?.highlight(true);
        }
      }
      this.statusLabel.text = 'Escolha uma peca para mover.';
      this.timerBar.start(15);
    } else if (data.validMoves.length === 0) {
      this.statusLabel.text = `${data.value} — Sem movimentos validos.`;
    }
  }

  private onPieceClicked(playerId: string, pieceIndex: number) {
    if (!this.myTurn) return;
    if (playerId !== colyseusClient.sessionId) return;
    if (!this.validMoves.includes(pieceIndex)) return;

    // Remove highlights
    const player = this.players.get(playerId);
    if (player) {
      for (const piece of player.pieces) piece.highlight(false);
    }

    this.timerBar.stop();
    colyseusClient.sendMovePiece(pieceIndex);
  }

  private async onPieceMoved(data: PieceMovedData) {
    const player = this.players.get(data.playerId);
    if (!player) return;

    const piece = player.pieces[data.pieceIndex];
    if (!piece) return;

    // Determine target position
    const targetPos = this.getPixelPosition(data.to, player.color);
    if (targetPos) {
      await piece.animateMove([targetPos]);
    }
  }

  private async onPieceCaptured(data: PieceCapturedData) {
    const player = this.players.get(data.capturedPlayerId);
    if (!player) return;

    const piece = player.pieces[data.pieceIndex];
    if (!piece) return;

    const basePos = this.board.basePositions[player.color]?.[data.pieceIndex];
    if (basePos) {
      await piece.animateCapture(basePos);
    }
  }

  /** Convert logical position to pixel coordinates */
  private getPixelPosition(position: number, color: string): { x: number; y: number } | null {
    if (position === 0) {
      // Base — return base position
      const bases = this.board.basePositions[color];
      return bases?.[0] || null;
    }
    if (position >= 1 && position <= 52) {
      // Shared path — need to convert relative to absolute
      const startOffsets: Record<string, number> = { green: 0, yellow: 13, blue: 26, red: 39 };
      const offset = startOffsets[color] ?? 0;
      const absoluteIndex = ((offset + position - 1) % 52);
      return this.board.pathPositions[absoluteIndex] || null;
    }
    if (position >= 53 && position <= 58) {
      // Home stretch
      const homeIndex = position - 53;
      return this.board.homeStretchPositions[color]?.[homeIndex] || null;
    }
    if (position === 59) {
      // Center
      return { x: 0, y: 0 };
    }
    return null;
  }
}
