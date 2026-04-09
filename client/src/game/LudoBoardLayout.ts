/** Board cell position in pixels, relative to board center */
export interface CellPos {
  x: number;
  y: number;
}

/** Colors used for the 4 players */
export const PLAYER_COLORS = {
  green: 0x4caf50,
  yellow: 0xffeb3b,
  blue: 0x2196f3,
  red: 0xf44336,
} as const;

export const PLAYER_COLORS_LIGHT = {
  green: 0xa5d6a7,
  yellow: 0xfff9c4,
  blue: 0x90caf9,
  red: 0xef9a9a,
} as const;

const S = 40; // cell size
const G = 2;  // gap between cells

/**
 * Generate all cell positions for the Ludo board.
 * The board is a 15x15 grid. Cells are indexed by their grid position.
 * Returns a map from absolute cell index (1-52) to {x, y} pixel coords.
 */
export function generatePathPositions(boardSize: number): CellPos[] {
  const cellSize = boardSize / 15;
  const offset = boardSize / 2;

  // The 52 cells of the shared path, laid out clockwise starting from green's exit (top of left column)
  // Grid coordinates (col, row) for each cell, 0-indexed from top-left
  const pathGrid: [number, number][] = [
    // Green exit → up the left side of top arm (cells 1-5)
    [6, 13], [6, 12], [6, 11], [6, 10], [6, 9],
    // Turn right across top (cells 6-8)
    [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8],
    // Down left side (cells 9-13)
    [0, 7], [0, 6],
    // Turn right across top of board (cells 14-18)
    [1, 6], [2, 6], [3, 6], [4, 6], [5, 6],
    // Down the top arm (cells 19-23)
    [6, 5], [6, 4], [6, 3], [6, 2], [6, 1], [6, 0],
    // Turn right (cells 24-26)
    [7, 0], [8, 0],
    // Down right side of top arm (cells 27-31)
    [8, 1], [8, 2], [8, 3], [8, 4], [8, 5],
    // Turn right across right (cells 32-38)
    [9, 6], [10, 6], [11, 6], [12, 6], [13, 6], [14, 6],
    // Down right side (cells 39-40)
    [14, 7], [14, 8],
    // Turn left across bottom of right arm (cells 41-45)
    [13, 8], [12, 8], [11, 8], [10, 8], [9, 8],
    // Up bottom arm (cells 46-50)
    [8, 9], [8, 10], [8, 11], [8, 12], [8, 13], [8, 14],
    // Turn left (cells 51-52)
    [7, 14], [6, 14],
  ];

  return pathGrid.map(([col, row]) => ({
    x: col * cellSize - offset + cellSize / 2,
    y: row * cellSize - offset + cellSize / 2,
  }));
}

/**
 * Generate home stretch positions for a given color.
 * Home stretches are the 6 colored cells leading to center.
 */
export function generateHomeStretchPositions(boardSize: number, color: string): CellPos[] {
  const cellSize = boardSize / 15;
  const offset = boardSize / 2;

  const stretches: Record<string, [number, number][]> = {
    green: [[7, 13], [7, 12], [7, 11], [7, 10], [7, 9], [7, 8]],
    yellow: [[1, 7], [2, 7], [3, 7], [4, 7], [5, 7], [6, 7]],
    blue: [[7, 1], [7, 2], [7, 3], [7, 4], [7, 5], [7, 6]],
    red: [[13, 7], [12, 7], [11, 7], [10, 7], [9, 7], [8, 7]],
  };

  return (stretches[color] || []).map(([col, row]) => ({
    x: col * cellSize - offset + cellSize / 2,
    y: row * cellSize - offset + cellSize / 2,
  }));
}

/**
 * Generate base positions for 4 pieces in a player's home base.
 */
export function generateBasePositions(boardSize: number, color: string): CellPos[] {
  const cellSize = boardSize / 15;
  const offset = boardSize / 2;

  // Center of each base quadrant (3x3 area in corner)
  const baseCenters: Record<string, [number, number]> = {
    green: [2.5, 11.5],
    yellow: [2.5, 2.5],
    blue: [11.5, 2.5],
    red: [11.5, 11.5],
  };

  const center = baseCenters[color] || [0, 0];
  const positions: [number, number][] = [
    [center[0] - 0.8, center[1] - 0.8],
    [center[0] + 0.8, center[1] - 0.8],
    [center[0] - 0.8, center[1] + 0.8],
    [center[0] + 0.8, center[1] + 0.8],
  ];

  return positions.map(([col, row]) => ({
    x: col * cellSize - offset + cellSize / 2,
    y: row * cellSize - offset + cellSize / 2,
  }));
}

/** Center position of the board */
export function getCenterPosition(): CellPos {
  return { x: 0, y: 0 };
}
