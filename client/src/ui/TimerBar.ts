import { Container, Graphics } from 'pixi.js';
import gsap from 'gsap';

export class TimerBar extends Container {
  private bg: Graphics;
  private fill: Graphics;
  private barWidth: number;

  constructor(width = 200, height = 8) {
    super();
    this.barWidth = width;

    this.bg = new Graphics();
    this.bg.beginFill(0x333333);
    this.bg.drawRoundedRect(-width / 2, -height / 2, width, height, 4);
    this.bg.endFill();
    this.addChild(this.bg);

    this.fill = new Graphics();
    this.fill.beginFill(0x4caf50);
    this.fill.drawRoundedRect(-width / 2, -height / 2, width, height, 4);
    this.fill.endFill();
    this.addChild(this.fill);
  }

  /** Start countdown animation */
  public start(seconds: number) {
    this.fill.scale.x = 1;
    gsap.to(this.fill.scale, { x: 0, duration: seconds, ease: 'none' });
  }

  public stop() {
    gsap.killTweensOf(this.fill.scale);
  }

  public reset() {
    gsap.killTweensOf(this.fill.scale);
    this.fill.scale.x = 1;
  }
}
