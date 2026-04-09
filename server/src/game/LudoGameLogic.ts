import {
  LudoColor,
  PATH_LENGTH,
  HOME_STRETCH_LENGTH,
  CENTER_POSITION,
  BASE_POSITION,
  START_CELLS,
  SAFE_ZONES,
} from './LudoBoardConfig.js';

export interface PieceState {
  position: number; // 0=base, 1-52=path(relative), 53-58=home stretch, 59=center
}

export interface PlayerData {
  id: string;
  color: LudoColor;
  pieces: PieceState[];
  finishedPieces: number;
  eliminated: boolean;
}

export interface MoveResult {
  valid: boolean;
  from: number;
  to: number;
  capture: { playerId: string; pieceIndex: number } | null;
  reachedHome: boolean;
}

/** Roll a dice (1-6) */
export function ludoRollDice(): number {
  return Math.floor(Math.random() * 6) + 1;
}

/**
 * Convert a player's relative position to an absolute position on the 52-cell shared path.
 * Relative 1 = player's start cell. Wraps around at 52.
 * Home stretch (53-58) and center (59) have no absolute equivalent — return -1.
 */
export function relativeToAbsolute(relativePos: number, color: LudoColor): number {
  if (relativePos === BASE_POSITION) return -1; // in base
  if (relativePos > PATH_LENGTH) return -1; // in home stretch or center
  const startCell = START_CELLS[color];
  return ((startCell - 1 + relativePos - 1) % PATH_LENGTH) + 1;
}

/**
 * Get which piece indices can move given a dice value.
 */
export function ludoGetValidMoves(player: PlayerData, diceValue: number): number[] {
  const validPieces: number[] = [];

  for (let i = 0; i < player.pieces.length; i++) {
    const pos = player.pieces[i].position;

    if (pos === CENTER_POSITION) continue; // already finished
    if (player.eliminated) continue;

    if (pos === BASE_POSITION) {
      // Can only leave base on a 6
      if (diceValue === 6) validPieces.push(i);
      continue;
    }

    // Piece is on the path or home stretch
    const newPos = pos + diceValue;

    if (pos <= PATH_LENGTH && newPos > PATH_LENGTH) {
      // Transitioning from path to home stretch
      const homePos = newPos;
      if (homePos <= PATH_LENGTH + HOME_STRETCH_LENGTH) {
        validPieces.push(i); // Valid: enters home stretch
      } else if (homePos === CENTER_POSITION) {
        validPieces.push(i); // Valid: exact landing on center
      }
      // else: overshoot — can't move
    } else if (pos > PATH_LENGTH && pos < CENTER_POSITION) {
      // Already in home stretch
      if (newPos <= PATH_LENGTH + HOME_STRETCH_LENGTH) {
        validPieces.push(i);
      } else if (newPos === CENTER_POSITION) {
        validPieces.push(i);
      }
      // else: overshoot
    } else if (pos <= PATH_LENGTH) {
      // Normal move on shared path
      validPieces.push(i);
    }
  }

  return validPieces;
}

/**
 * Apply a move for a given piece. Returns the move result.
 * Does NOT mutate state — caller should apply changes.
 */
export function ludoMovePiece(
  players: PlayerData[],
  playerId: string,
  pieceIndex: number,
  diceValue: number
): MoveResult {
  const player = players.find((p) => p.id === playerId);
  if (!player) return { valid: false, from: 0, to: 0, capture: null, reachedHome: false };

  const piece = player.pieces[pieceIndex];
  if (!piece) return { valid: false, from: 0, to: 0, capture: null, reachedHome: false };

  const from = piece.position;
  let to: number;

  if (from === BASE_POSITION) {
    if (diceValue !== 6) return { valid: false, from, to: from, capture: null, reachedHome: false };
    to = 1; // Move to start cell (relative position 1)
  } else {
    to = from + diceValue;
  }

  // Check if reached center
  const reachedHome = to === CENTER_POSITION;

  // Check for captures (only on shared path, not safe zones, not home stretch)
  let capture: { playerId: string; pieceIndex: number } | null = null;
  if (to >= 1 && to <= PATH_LENGTH) {
    const absoluteTo = relativeToAbsolute(to, player.color);
    if (!SAFE_ZONES.includes(absoluteTo)) {
      // Check all other players' pieces
      for (const other of players) {
        if (other.id === playerId || other.eliminated) continue;
        for (let j = 0; j < other.pieces.length; j++) {
          const otherPos = other.pieces[j].position;
          if (otherPos >= 1 && otherPos <= PATH_LENGTH) {
            const otherAbsolute = relativeToAbsolute(otherPos, other.color);
            if (otherAbsolute === absoluteTo) {
              capture = { playerId: other.id, pieceIndex: j };
              break;
            }
          }
        }
        if (capture) break;
      }
    }
  }

  return { valid: true, from, to, capture, reachedHome };
}

/** Check if a player has won (all 4 pieces at center) */
export function ludoCheckWin(player: PlayerData): boolean {
  return player.pieces.every((p) => p.position === CENTER_POSITION);
}

/** Get the next player's ID in turn order, skipping eliminated players */
export function ludoGetNextTurn(turnOrder: string[], currentTurn: string, players: PlayerData[]): string {
  const currentIndex = turnOrder.indexOf(currentTurn);
  const count = turnOrder.length;

  for (let i = 1; i <= count; i++) {
    const nextIndex = (currentIndex + i) % count;
    const nextId = turnOrder[nextIndex];
    const nextPlayer = players.find((p) => p.id === nextId);
    if (nextPlayer && !nextPlayer.eliminated) {
      return nextId;
    }
  }

  return currentTurn; // Fallback (shouldn't happen if game logic is correct)
}

/** Count non-eliminated players */
export function ludoCountActivePlayers(players: PlayerData[]): number {
  return players.filter((p) => !p.eliminated).length;
}
