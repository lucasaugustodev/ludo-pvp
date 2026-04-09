import { walletService } from './WalletService.js';
import { TIERS, PLAYERS_REQUIRED, type TierConfig } from '../config.js';

interface QueueEntry {
  playerId: string;
  displayName: string;
  resolve: (data: { matchId: string; tier: TierConfig }) => void;
  reject: (reason: string) => void;
}

let matchCounter = 0;

class MatchmakingService {
  private queues = new Map<string, QueueEntry[]>();

  init() {
    for (const tier of TIERS) {
      this.queues.set(tier.key, []);
    }
  }

  async enqueue(playerId: string, displayName: string, tierKey: string): Promise<{ matchId: string; tier: TierConfig }> {
    const tier = TIERS.find((t) => t.key === tierKey);
    if (!tier) throw new Error(`Invalid tier: ${tierKey}`);

    const balance = walletService.getBalance(playerId);
    if (balance < tier.betAmount) throw new Error('Insufficient balance');

    walletService.deduct(playerId, tier.betAmount);

    const queue = this.queues.get(tierKey)!;

    return new Promise((resolve, reject) => {
      queue.push({ playerId, displayName, resolve, reject });

      if (queue.length >= PLAYERS_REQUIRED) {
        matchCounter++;
        const matchId = `ludo_${tierKey}_${matchCounter}`;
        const matched = queue.splice(0, PLAYERS_REQUIRED);
        console.log(`[Matchmaking] Paired ${PLAYERS_REQUIRED} players → ${matchId}`);
        for (const entry of matched) {
          entry.resolve({ matchId, tier });
        }
      }
    });
  }

  dequeue(playerId: string): boolean {
    for (const [tierKey, queue] of this.queues) {
      const index = queue.findIndex((e) => e.playerId === playerId);
      if (index !== -1) {
        const entry = queue.splice(index, 1)[0];
        const tier = TIERS.find((t) => t.key === tierKey)!;
        walletService.credit(playerId, tier.betAmount);
        entry.reject('cancelled');
        return true;
      }
    }
    return false;
  }

  getQueueSize(tierKey: string): number {
    return this.queues.get(tierKey)?.length ?? 0;
  }
}

export const matchmakingService = new MatchmakingService();
