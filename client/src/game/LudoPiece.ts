import { Container, Graphics } from 'pixi.js';
import gsap from 'gsap';
import { CellPos, PLAYER_COLORS } from './LudoBoardLayout';

export class LudoPiece extends Container {
  private circle: Graphics;
  private colorName: string;
  public pieceIndex: number;

  constructor(color: string, index: number) {
    super();
    this.colorName = color;
    this.pieceIndex = index;

    const c = PLAYER_COLORS[color as keyof typeof PLAYER_COLORS] ?? 0xffffff;

    this.circle = new Graphics();
    // Outer circle
    this.circle.beginFill(c);
    this.circle.drawCircle(0, 0, 14);
    this.circle.endFill();
    // Inner highlight
    this.circle.beginFill(0xffffff, 0.4);
    this.circle.drawCircle(-3, -3, 6);
    this.circle.endFill();

    this.addChild(this.circle);

    this.eventMode = 'static';
    this.cursor = 'pointer';
  }

  /** Animate piece moving through a series of positions */
  public async animateMove(positions: CellPos[]) {
    for (const pos of positions) {
      await gsap.to(this, { x: pos.x, y: pos.y, duration: 0.15, ease: 'power2.out' });
    }
  }

  /** Animate piece being captured (shrink and fly to base) */
  public async animateCapture(basePos: CellPos) {
    await gsap.to(this.scale, { x: 0.3, y: 0.3, duration: 0.2 });
    await gsap.to(this, { x: basePos.x, y: basePos.y, duration: 0.4, ease: 'back.in' });
    await gsap.to(this.scale, { x: 1, y: 1, duration: 0.2, ease: 'back.out' });
  }

  /** Highlight piece as selectable */
  public highlight(on: boolean) {
    if (on) {
      gsap.to(this.scale, { x: 1.3, y: 1.3, duration: 0.3, yoyo: true, repeat: -1 });
    } else {
      gsap.killTweensOf(this.scale);
      gsap.to(this.scale, { x: 1, y: 1, duration: 0.2 });
    }
  }
}
