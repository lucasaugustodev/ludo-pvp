# Ludo PvP Gambling — Design Spec

## Overview

Online Ludo game for 4 players with virtual currency betting. First player to bring all 4 pieces home wins the entire pot. Built with PixiJS (client) + Colyseus (server). Server-authoritative: dice rolls, move validation, captures, and win detection all happen on the server.

Visual style: inspired by [Ludo Flutter](https://nizwar.github.io/ludo_flutter/) — vibrant classic board with rounded corners, colorful bases, clean design.

## Architecture

```
Client A ◄──┐
Client B ◄──┼──► Colyseus Server (LudoRoom, GameLogic, Wallet, Matchmaking)
Client C ◄──┤
Client D ◄──┘
```

- **Server-authoritative:** All game logic runs on the server. Client sends intentions ("roll dice", "move piece 2"), server validates and broadcasts results to all 4 clients.
- **Client:** PixiJS renders the board, pieces, dice, animations. Receives state updates via Colyseus messages.

## Game Rules

### Board Layout
- 52 shared path cells arranged in a cross pattern
- 4 colored bases in the corners (green top-left, yellow top-right, red bottom-right, blue bottom-left)
- 4 home stretches of 6 cells each (only the owning color can enter)
- 1 center cell (final destination)

### Starting Positions (exit cell for each color)
- Green: cell 1
- Yellow: cell 14
- Blue: cell 27
- Red: cell 40

### Safe Zones (star cells — no captures allowed)
Cells: 1, 9, 14, 22, 27, 35, 40, 48

### Piece Positions
- `0` = in base (not yet on board)
- `1-52` = on shared path (relative to player's start)
- `53-58` = on home stretch (6 cells)
- `59` = reached center (finished)

Each player tracks positions relative to their own start cell. The server converts to absolute positions for collision detection.

### Turn Rules
1. Current player clicks "Roll Dice"
2. Server generates random 1-6 and broadcasts
3. Player has 15 seconds to choose which piece to move
4. Server validates the move:
   - **Piece in base:** Can only exit on a 6
   - **Piece on board:** Move forward by dice value
   - **Entering home stretch:** Must have completed the full loop
   - **Reaching center:** Must land exactly (overshoot = can't move that piece)
   - **No valid moves:** Turn is skipped automatically
5. Server applies move and checks:
   - **Capture:** If piece lands on opponent's piece (not on safe zone), opponent's piece returns to base
   - **Home:** If piece reaches center, increment finishedPieces
6. **Rolled a 6:** Player gets another turn (max 3 consecutive 6s, then turn forfeited)
7. Turn passes to next player (clockwise)

### Win Condition
First player to get all 4 pieces to center (finishedPieces === 4) wins.

### Disconnect Handling
- Disconnected player's turns are skipped (15s timeout auto-skips)
- If not reconnected within 60 seconds, player is eliminated (pieces removed from board)
- If only 1 player remains, they win automatically

## Colyseus Server

### Schemas

```typescript
LudoPieceState {
  position: number    // 0=base, 1-52=path, 53-58=home stretch, 59=center
}

LudoPlayerState {
  id: string
  displayName: string
  color: string           // "green" | "yellow" | "blue" | "red"
  pieces: ArraySchema<LudoPieceState>  // 4 pieces
  connected: boolean
  finishedPieces: number  // 0-4
  eliminated: boolean
}

LudoState {
  status: string          // "waiting" | "countdown" | "playing" | "finished"
  betAmount: number
  rake: number
  currentTurn: string     // sessionId of current player
  diceValue: number       // 0 = not rolled, 1-6 = result
  diceRolled: boolean     // true after dice rolled, false after move made
  consecutiveSixes: number
  turnTimeRemaining: number
  players: MapSchema<LudoPlayerState>
  turnOrder: ArraySchema<string>  // sessionIds in play order
  winnerId: string
}
```

### LudoRoom Lifecycle

- **onCreate(options):** Set betAmount, rake, status="waiting"
- **onJoin(client):** Assign color (green→yellow→blue→red order), create 4 pieces at position 0. When 4 players joined → start countdown
- **Countdown:** 3 seconds, then status="playing", set first turn (green)
- **Game loop:** Message-driven (not tick-based)
  - `rollDice` → validate it's player's turn and hasn't rolled yet → generate 1-6 → broadcast `diceResult` → start 15s move timer
  - `movePiece { pieceIndex }` → validate move → apply → broadcast → check win → next turn
  - Turn timer expires → auto-skip
- **resolveGame:** When a player gets finishedPieces===4 → winner takes pot → broadcast rankings → status="finished"
- **onLeave:** Mark disconnected, start 60s elimination timer

### Game Logic (Pure Functions — Separate from Room)

```
ludoRollDice(): number
ludoGetValidMoves(playerState, diceValue): number[]  // which pieces can move
ludoMovePiece(state, playerId, pieceIndex): MoveResult
ludoCheckCapture(state, playerId, absolutePosition): CaptureResult | null
ludoCheckWin(playerState): boolean
ludoGetNextTurn(state): string
ludoRelativeToAbsolute(relativePos, color): number
ludoAbsoluteToRelative(absolutePos, color): number
```

Game logic is pure (no Colyseus dependency) so it can be unit tested independently.

### Messages

**Client → Server:**
| Message | Payload | When |
|---------|---------|------|
| `rollDice` | none | Player's turn, dice not yet rolled |
| `movePiece` | `{ pieceIndex: 0-3 }` | Player's turn, dice rolled, piece is valid |

**Server → Clients (broadcast):**
| Message | Payload | When |
|---------|---------|------|
| `countdown` | `{ seconds: 3 }` | 4 players joined |
| `gameStart` | `{ turnOrder: string[] }` | Countdown finished |
| `turnChange` | `{ playerId, timeLimit: 15 }` | New turn begins |
| `diceResult` | `{ playerId, value: 1-6, validMoves: number[] }` | Dice rolled |
| `pieceMoved` | `{ playerId, pieceIndex, from, to }` | Move applied |
| `pieceCaptured` | `{ capturedPlayerId, pieceIndex }` | Capture happened |
| `pieceHome` | `{ playerId, pieceIndex }` | Piece reached center |
| `playerEliminated` | `{ playerId }` | Player disconnected too long |
| `gameResult` | `{ winnerId, rankings[], prize }` | Game over |

## Client (PixiJS + Vite + TypeScript)

### Screens

**LobbyScreen:**
- Logo, balance display
- 3 tier buttons (Bronze 100, Prata 500, Ouro 1000)
- Queue status: "Procurando jogadores... 2/4"
- Cancel button

**GameScreen:**
- Ludo board (PixiJS Canvas)
- 4 player info panels (name, color, piece count) in corners
- Current turn indicator (glowing border on active player)
- Dice component (animated roll, shows result)
- "Roll Dice" button (only visible on your turn)
- Clickable pieces (highlight valid moves after dice roll)
- Move animations (piece slides along path)
- Capture animation (captured piece flies back to base)
- Timer bar (15s countdown per action)

**ResultScreen:**
- Rankings: 1st, 2nd, 3rd, 4th with colors
- Prize amount for winner
- Updated balance
- "Play Again" button

### Board Rendering (PixiJS)

The board is drawn using PixiJS Graphics + Sprites:
- Board background: rounded rectangle with colored quadrants
- Path cells: small squares/circles along the cross pattern
- Home bases: colored squares with 4 piece slots
- Home stretches: colored cells leading to center
- Center: triangular sections meeting in the middle
- Pieces: colored circles with subtle gradient/shadow
- Dice: animated sprite or drawn with dots

All cell positions are pre-calculated as (x, y) coordinates mapped to logical cell indices.

### Animations (GSAP)
- Dice roll: shake + rotate + land on number
- Piece move: slide along path cells (sequential, not straight line)
- Capture: flash + piece shrinks and flies to base
- Win: confetti + piece glow
- Turn indicator: pulsing glow on active player's panel

## Wallet & Matchmaking

Same model as match-3 project:
- In-memory wallet, 10,000 starting coins
- Matchmaking queue per tier, need 4 players to start
- Bet deducted on queue entry, refunded on cancel
- Pot = betAmount x 4, winner takes pot x (1 - rake), rake default 0%

### Tiers

| Tier | Bet | Pot (4 players) |
|------|-----|-----------------|
| Bronze | 100 | 400 |
| Prata | 500 | 2000 |
| Ouro | 1000 | 4000 |

## Project Structure

```
ludo-pvp/
├── client/
│   ├── src/
│   │   ├── main.ts
│   │   ├── app.ts
│   │   ├── game/
│   │   │   ├── LudoBoard.ts          # Board rendering (PixiJS Graphics)
│   │   │   ├── LudoBoardLayout.ts     # Cell positions (x,y) for all 52+24+4 cells
│   │   │   ├── LudoPiece.ts           # Piece sprite + animations
│   │   │   ├── LudoDice.ts            # Dice component + roll animation
│   │   │   ├── LudoPlayerPanel.ts     # Player info panel (name, color, pieces)
│   │   │   └── LudoTurnIndicator.ts   # Current turn highlight
│   │   ├── screens/
│   │   │   ├── LobbyScreen.ts
│   │   │   ├── GameScreen.ts
│   │   │   └── ResultScreen.ts
│   │   ├── multiplayer/
│   │   │   └── ColyseusClient.ts
│   │   ├── ui/
│   │   │   ├── Button.ts
│   │   │   ├── Label.ts
│   │   │   ├── BalanceDisplay.ts
│   │   │   ├── TierButton.ts
│   │   │   └── TimerBar.ts
│   │   └── utils/
│   │       ├── navigation.ts
│   │       ├── assets.ts
│   │       └── audio.ts
│   ├── public/
│   │   └── assets/              # Sprites, sounds
│   ├── index.html
│   ├── vite.config.ts
│   ├── tsconfig.json
│   └── package.json
├── server/
│   ├── src/
│   │   ├── index.ts
│   │   ├── config.ts
│   │   ├── rooms/
│   │   │   └── LudoRoom.ts
│   │   ├── game/
│   │   │   ├── LudoGameLogic.ts       # Pure game rules (no Colyseus deps)
│   │   │   └── LudoBoardConfig.ts     # Board layout constants
│   │   ├── schema/
│   │   │   ├── LudoState.ts
│   │   │   └── LudoPlayerState.ts
│   │   └── services/
│   │       ├── WalletService.ts
│   │       └── MatchmakingService.ts
│   ├── tsconfig.json
│   └── package.json
└── package.json                  # Monorepo scripts
```

## Out of Scope (V1)

- Persistent wallets / database
- Real money
- Spectator mode
- Chat
- Leaderboards
- AI players (bots to fill empty slots)
- Custom board skins
- Sound effects (can add later)
- 2-player or 3-player variants (always 4)
