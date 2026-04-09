import { Button } from './Button';

export class TierButton extends Button {
  public readonly tierKey: string;
  public readonly betAmount: number;

  constructor(tierKey: string, tierName: string, betAmount: number) {
    super(`${tierName}\n${betAmount}`, { width: 240, height: 70, color: 0x6a1b9a });
    this.tierKey = tierKey;
    this.betAmount = betAmount;
  }
}
