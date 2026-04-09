import { Text, TextStyle } from 'pixi.js';

export class Label extends Text {
  constructor(text: string, style: Partial<TextStyle> = {}) {
    super(text, new TextStyle({
      fontFamily: 'Arial, sans-serif',
      fontSize: 24,
      fill: 0xffffff,
      align: 'center',
      ...style,
    }));
    this.anchor.set(0.5);
  }
}
