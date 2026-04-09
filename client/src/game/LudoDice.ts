import { Container, Graphics } from 'pixi.js';
import gsap from 'gsap';

export class LudoDice extends Container {
  private bg: Graphics;
  private dotsContainer: Container;
  private size: number;

  constructor(size = 60) {
    super();
    this.size = size;

    this.bg = new Graphics();
    this.bg.beginFill(0xffffff);
    this.bg.drawRoundedRect(-size / 2, -size / 2, size, size, 8);
    this.bg.endFill();
    this.bg.lineStyle(2, 0x333333);
    this.bg.drawRoundedRect(-size / 2, -size / 2, size, size, 8);
    this.addChild(this.bg);

    this.dotsContainer = new Container();
    this.addChild(this.dotsContainer);

    this.drawDots(1);
  }

  /** Animate dice roll and show result */
  public async roll(value: number): Promise<void> {
    // Shake animation
    const tl = gsap.timeline();
    tl.to(this, { rotation: 0.3, duration: 0.05 });
    tl.to(this, { rotation: -0.3, duration: 0.05 });
    tl.to(this, { rotation: 0.2, duration: 0.05 });
    tl.to(this, { rotation: -0.2, duration: 0.05 });
    tl.to(this, { rotation: 0, duration: 0.05 });

    // Flash through random values
    for (let i = 0; i < 8; i++) {
      this.drawDots(Math.floor(Math.random() * 6) + 1);
      await gsap.to({}, { duration: 0.05 });
    }

    // Land on actual value
    this.drawDots(value);
    await gsap.to(this.scale, { x: 1.2, y: 1.2, duration: 0.1 });
    await gsap.to(this.scale, { x: 1, y: 1, duration: 0.1 });
  }

  private drawDots(value: number) {
    this.dotsContainer.removeChildren();
    const s = this.size;
    const dotR = 5;
    const positions = this.getDotPositions(value, s);

    for (const [dx, dy] of positions) {
      const dot = new Graphics();
      dot.beginFill(0x333333);
      dot.drawCircle(dx, dy, dotR);
      dot.endFill();
      this.dotsContainer.addChild(dot);
    }
  }

  private getDotPositions(value: number, s: number): [number, number][] {
    const o = s * 0.25;
    const positions: Record<number, [number, number][]> = {
      1: [[0, 0]],
      2: [[-o, -o], [o, o]],
      3: [[-o, -o], [0, 0], [o, o]],
      4: [[-o, -o], [o, -o], [-o, o], [o, o]],
      5: [[-o, -o], [o, -o], [0, 0], [-o, o], [o, o]],
      6: [[-o, -o], [o, -o], [-o, 0], [o, 0], [-o, o], [o, o]],
    };
    return positions[value] || [];
  }
}
