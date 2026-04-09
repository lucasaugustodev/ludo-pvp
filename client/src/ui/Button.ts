import { Container, Graphics } from 'pixi.js';
import { Label } from './Label';
import gsap from 'gsap';

export class Button extends Container {
  private bg: Graphics;
  private label: Label;
  public onPress: (() => void) | null = null;

  constructor(text: string, options: { width?: number; height?: number; color?: number } = {}) {
    super();
    const w = options.width ?? 220;
    const h = options.height ?? 60;
    const color = options.color ?? 0x4a90d9;

    this.bg = new Graphics();
    this.bg.beginFill(color);
    this.bg.drawRoundedRect(-w / 2, -h / 2, w, h, 12);
    this.bg.endFill();
    this.addChild(this.bg);

    this.label = new Label(text, { fontSize: 22, fill: 0xffffff });
    this.addChild(this.label);

    this.eventMode = 'static';
    this.cursor = 'pointer';

    this.on('pointerdown', () => {
      gsap.to(this.scale, { x: 0.95, y: 0.95, duration: 0.1 });
    });
    this.on('pointerup', () => {
      gsap.to(this.scale, { x: 1, y: 1, duration: 0.1 });
      this.onPress?.();
    });
    this.on('pointerupoutside', () => {
      gsap.to(this.scale, { x: 1, y: 1, duration: 0.1 });
    });
  }

  public setText(text: string) {
    this.label.text = text;
  }
}
