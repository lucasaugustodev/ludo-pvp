import { STARTING_BALANCE } from '../config.js';

class WalletService {
  private balances = new Map<string, number>();

  getBalance(playerId: string): number {
    if (!this.balances.has(playerId)) {
      this.balances.set(playerId, STARTING_BALANCE);
    }
    return this.balances.get(playerId)!;
  }

  deduct(playerId: string, amount: number): boolean {
    const balance = this.getBalance(playerId);
    if (balance < amount) return false;
    this.balances.set(playerId, balance - amount);
    return true;
  }

  credit(playerId: string, amount: number): void {
    const balance = this.getBalance(playerId);
    this.balances.set(playerId, balance + amount);
  }
}

export const walletService = new WalletService();
