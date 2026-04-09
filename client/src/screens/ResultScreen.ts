import { Container, Graphics } from 'pixi.js';
import gsap from 'gsap';
import { navigation } from '../utils/navigation';
import { Label } from '../ui/Label';
import { Button } from '../ui/Button';
import { colyseusClient, GameResult } from '../multiplayer/ColyseusClient';
import { LobbyScreen } from './LobbyScreen';

export class ResultScreen extends Container {
  private bg: Graphics;
  private titleLabel: Label;
  private rankingLabels: Label[] = [];
  private prizeLabel: Label;
  private balanceLabel: Label;
  private playAgainButton: Button;

  constructor() {
    super();

    this.bg = new Graphics();
    this.addChild(this.bg);

    this.titleLabel = new Label('', { fontSize: 48, fill: 0xffd700 });
    this.addChild(this.titleLabel);

    for (let i = 0; i < 4; i++) {
      const label = new Label('', { fontSize: 22, fill: 0xffffff });
      this.rankingLabels.push(label);
      this.addChild(label);
    }

    this.prizeLabel = new Label('', { fontSize: 28, fill: 0xffd700 });
    this.addChild(this.prizeLabel);

    this.balanceLabel = new Label('', { fontSize: 22, fill: 0xffd700 });
    this.addChild(this.balanceLabel);

    this.playAgainButton = new Button('Jogar Novamente', { width: 250, height: 60, color: 0x6a1b9a });
    this.playAgainButton.onPress = () => {
      colyseusClient.leaveRoom();
      navigation.showScreen(LobbyScreen);
    };
    this.addChild(this.playAgainButton);
  }

  async prepare() {
    const result: GameResult | undefined = (navigation as any)._lastGameResult;
    const sessionId = colyseusClient.sessionId;

    if (result) {
      const isWinner = result.winnerId === sessionId;
      this.titleLabel.text = isWinner ? 'Vitoria!' : 'Derrota';

      for (let i = 0; i < result.rankings.length && i < 4; i++) {
        const r = result.rankings[i];
        const medal = ['🥇', '🥈', '🥉', ''][i] || '';
        this.rankingLabels[i].text = `${medal} ${r.rank}. ${r.displayName} (${r.color}) — ${r.finishedPieces}/4`;
      }

      this.prizeLabel.text = isWinner ? `+${result.prize} moedas!` : '';
    } else {
      this.titleLabel.text = 'Fim de Jogo';
    }

    await colyseusClient.fetchBalance();
    this.balanceLabel.text = `Saldo: ${colyseusClient.balance.toLocaleString()}`;
  }

  resize(width: number, height: number) {
    this.bg.clear();
    this.bg.beginFill(0x1a0a2e);
    this.bg.drawRect(0, 0, width, height);
    this.bg.endFill();

    this.titleLabel.x = width / 2;
    this.titleLabel.y = height * 0.12;

    for (let i = 0; i < this.rankingLabels.length; i++) {
      this.rankingLabels[i].x = width / 2;
      this.rankingLabels[i].y = height * 0.28 + i * 35;
    }

    this.prizeLabel.x = width / 2;
    this.prizeLabel.y = height * 0.55;

    this.balanceLabel.x = width / 2;
    this.balanceLabel.y = height * 0.65;

    this.playAgainButton.x = width / 2;
    this.playAgainButton.y = height * 0.8;
  }

  async show() {
    this.alpha = 0;
    await gsap.to(this, { alpha: 1, duration: 0.5 });
  }
}
