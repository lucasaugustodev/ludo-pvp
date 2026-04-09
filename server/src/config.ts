export interface TierConfig {
  key: string;
  name: string;
  betAmount: number;
}

export const TIERS: TierConfig[] = [
  { key: 'bronze', name: 'Bronze', betAmount: 100 },
  { key: 'silver', name: 'Prata', betAmount: 500 },
  { key: 'gold', name: 'Ouro', betAmount: 1000 },
];

export const RAKE = 0;
export const STARTING_BALANCE = 10000;
export const COUNTDOWN_DURATION = 3;
export const TURN_TIME_LIMIT = 15;
export const DISCONNECT_TIMEOUT = 60;
export const MAX_CONSECUTIVE_SIXES = 3;
export const PLAYERS_REQUIRED = 4;
