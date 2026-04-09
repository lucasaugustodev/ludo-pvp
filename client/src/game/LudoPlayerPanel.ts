import { Container, Graphics } from 'pixi.js';
import { Label } from '../ui/Label';
import { PLAYER_COLORS } from './LudoBoardLayout';
import gsap from 'gsap';

export class LudoPlayerPanel extends Container {
  private bg: Graphics;
  private nameLabel: Label;
  private piecesLabel: Label;
  private glowGraphics: Graphics;

  constructor(displayName: string, color: string) {
    super();

    const c = PLAYER_COLORS[color as keyof typeof PLAYER_COLORS] ?? 0xcccccc;

    this.glowGraphics = new Graphics();
    this.glowGraphics.beginFill(c, 0.3);
    this.glowGraphics.drawRoundedRect(-70, -25, 140, 50, 8);
    this.glowGraphics.endFill();
    this.glowGraphics.visible = false;
    this.addChild(this.glowGraphics);

    this.bg = new Graphics();
    this.bg.beginFill(c, 0.8);
    this.bg.drawRoundedRect(-60, -20, 120, 40, 8);
    this.bg.endFill();
    this.addChild(this.bg);

    this.nameLabel = new Label(displayName, { fontSize: 14, fill: 0xffffff });
    this.nameLabel.y = -6;
    this.addChild(this.nameLabel);

    this.piecesLabel = new Label('0/4', { fontSize: 11, fill: 0xffffff });
    this.piecesLabel.y = 10;
    this.addChild(this.piecesLabel);
  }

  public setFinishedPieces(count: number) {
    this.piecesLabel.text = `${count}/4`;
  }

  public setActive(active: boolean) {
    this.glowGraphics.visible = active;
    if (active) {
      gsap.to(this.glowGraphics, { alpha: 0.5, duration: 0.5, yoyo: true, repeat: -1 });
    } else {
      gsap.killTweensOf(this.glowGraphics);
      this.glowGraphics.alpha = 1;
    }
  }
}
