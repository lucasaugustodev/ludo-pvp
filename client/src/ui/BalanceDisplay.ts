import { Container } from 'pixi.js';
import { Label } from './Label';

export class BalanceDisplay extends Container {
  private label: Label;

  constructor() {
    super();
    this.label = new Label('0', { fill: 0xffd700, fontSize: 28 });
    this.addChild(this.label);
  }

  public setBalance(value: number) {
    this.label.text = value.toLocaleString();
  }
}
