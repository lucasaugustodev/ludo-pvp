import { Container, Graphics } from 'pixi.js';
import {
  generatePathPositions,
  generateHomeStretchPositions,
  generateBasePositions,
  PLAYER_COLORS,
  PLAYER_COLORS_LIGHT,
  CellPos,
} from './LudoBoardLayout';

const COLORS_ORDER = ['green', 'yellow', 'blue', 'red'] as const;

export class LudoBoard extends Container {
  private boardSize: number;
  private boardGraphics: Graphics;

  /** Cached positions for game logic to use */
  public pathPositions: CellPos[] = [];
  public homeStretchPositions: Record<string, CellPos[]> = {};
  public basePositions: Record<string, CellPos[]> = {};

  constructor(boardSize = 540) {
    super();
    this.boardSize = boardSize;
    this.boardGraphics = new Graphics();
    this.addChild(this.boardGraphics);
    this.draw();
  }

  private draw() {
    const g = this.boardGraphics;
    const size = this.boardSize;
    const half = size / 2;
    const cellSize = size / 15;

    // Board background
    g.beginFill(0xfaf3e0);
    g.drawRoundedRect(-half, -half, size, size, 16);
    g.endFill();

    // Draw colored quadrants (bases)
    const quadrants: { color: string; x: number; y: number }[] = [
      { color: 'green', x: -half, y: half - 6 * cellSize },
      { color: 'yellow', x: -half, y: -half },
      { color: 'blue', x: half - 6 * cellSize, y: -half },
      { color: 'red', x: half - 6 * cellSize, y: half - 6 * cellSize },
    ];

    for (const q of quadrants) {
      const c = PLAYER_COLORS[q.color as keyof typeof PLAYER_COLORS];
      g.beginFill(c, 0.3);
      g.drawRoundedRect(q.x, q.y, 6 * cellSize, 6 * cellSize, 12);
      g.endFill();

      // Inner white area for pieces
      g.beginFill(0xffffff);
      g.drawRoundedRect(q.x + cellSize, q.y + cellSize, 4 * cellSize, 4 * cellSize, 8);
      g.endFill();
    }

    // Draw path cells
    this.pathPositions = generatePathPositions(size);
    for (let i = 0; i < this.pathPositions.length; i++) {
      const pos = this.pathPositions[i];
      const isStart = [0, 12, 24, 38].includes(i); // start cells (0-indexed)
      const isSafe = [0, 8, 12, 20, 25, 33, 38, 46].includes(i);

      g.beginFill(isSafe ? 0xffd54f : 0xffffff);
      g.lineStyle(1, 0xcccccc);
      g.drawRoundedRect(pos.x - cellSize / 2 + 2, pos.y - cellSize / 2 + 2, cellSize - 4, cellSize - 4, 4);
      g.endFill();

      if (isSafe) {
        // Draw star dot
        g.beginFill(0xff9800);
        g.lineStyle(0);
        g.drawCircle(pos.x, pos.y, 6);
        g.endFill();
      }
    }

    // Draw home stretches
    for (const color of COLORS_ORDER) {
      const positions = generateHomeStretchPositions(size, color);
      this.homeStretchPositions[color] = positions;
      const c = PLAYER_COLORS[color];

      for (const pos of positions) {
        g.beginFill(c, 0.5);
        g.lineStyle(1, c);
        g.drawRoundedRect(pos.x - cellSize / 2 + 2, pos.y - cellSize / 2 + 2, cellSize - 4, cellSize - 4, 4);
        g.endFill();
      }
    }

    // Draw center (4 triangles)
    const cx = 0;
    const cy = 0;
    const triSize = cellSize * 1.5;
    const triColors = [PLAYER_COLORS.green, PLAYER_COLORS.yellow, PLAYER_COLORS.blue, PLAYER_COLORS.red];
    const triAngles = [Math.PI / 2, 0, -Math.PI / 2, Math.PI]; // bottom, right, top, left

    for (let i = 0; i < 4; i++) {
      const angle = triAngles[i];
      g.beginFill(triColors[i]);
      g.lineStyle(0);
      g.moveTo(cx, cy);
      g.lineTo(cx + Math.cos(angle - 0.5) * triSize, cy + Math.sin(angle - 0.5) * triSize);
      g.lineTo(cx + Math.cos(angle + 0.5) * triSize, cy + Math.sin(angle + 0.5) * triSize);
      g.closePath();
      g.endFill();
    }

    // Cache base positions
    for (const color of COLORS_ORDER) {
      this.basePositions[color] = generateBasePositions(size, color);
    }

    g.lineStyle(0);
  }

  public getBoardSize(): number {
    return this.boardSize;
  }
}
