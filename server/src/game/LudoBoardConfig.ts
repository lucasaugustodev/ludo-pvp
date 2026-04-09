export const COLORS = ['green', 'yellow', 'blue', 'red'] as const;
export type LudoColor = typeof COLORS[number];

export const PATH_LENGTH = 52;
export const HOME_STRETCH_LENGTH = 6;
export const TOTAL_CELLS = PATH_LENGTH + HOME_STRETCH_LENGTH; // 58 per player
export const CENTER_POSITION = 59;
export const BASE_POSITION = 0;

/** Absolute start cell for each color on the shared 52-cell path */
export const START_CELLS: Record<LudoColor, number> = {
  green: 1,
  yellow: 14,
  blue: 27,
  red: 40,
};

/** Safe zone absolute positions (star cells — no captures) */
export const SAFE_ZONES: number[] = [1, 9, 14, 22, 27, 35, 40, 48];

/** Entry point to home stretch (absolute position) — the cell BEFORE entering home stretch */
export const HOME_ENTRY: Record<LudoColor, number> = {
  green: 51,
  yellow: 12,
  blue: 25,
  red: 38,
};
