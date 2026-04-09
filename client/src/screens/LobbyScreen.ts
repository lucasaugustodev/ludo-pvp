import { Container } from 'pixi.js';
import { navigation } from '../utils/navigation';
import { Label } from '../ui/Label';
import { BalanceDisplay } from '../ui/BalanceDisplay';
import { TierButton } from '../ui/TierButton';
import { Button } from '../ui/Button';
import { colyseusClient } from '../multiplayer/ColyseusClient';
import { GameScreen } from './GameScreen';

const TIERS = [
  { key: 'bronze', name: 'Bronze', betAmount: 100 },
  { key: 'silver', name: 'Prata', betAmount: 500 },
  { key: 'gold', name: 'Ouro', betAmount: 1000 },
];

export class LobbyScreen extends Container {
  private title: Label;
  private balance: BalanceDisplay;
  private tierButtons: TierButton[] = [];
  private searchingLabel: Label;
  private cancelButton: Button;
  private searching = false;

  constructor() {
    super();

    this.title = new Label('Ludo PvP', { fontSize: 48, fill: 0xffd700 });
    this.addChild(this.title);

    this.balance = new BalanceDisplay();
    this.addChild(this.balance);

    for (const tier of TIERS) {
      const btn = new TierButton(tier.key, tier.name, tier.betAmount);
      btn.onPress = () => this.onTierSelected(tier.key);
      this.tierButtons.push(btn);
      this.addChild(btn);
    }

    this.searchingLabel = new Label('Procurando jogadores... 0/4', { fontSize: 22, fill: 0xcccccc });
    this.searchingLabel.visible = false;
    this.addChild(this.searchingLabel);

    this.cancelButton = new Button('Cancelar', { width: 180, height: 50, color: 0xc62828 });
    this.cancelButton.onPress = () => this.cancelSearch();
    this.cancelButton.visible = false;
    this.addChild(this.cancelButton);
  }

  async prepare() {
    await colyseusClient.init();
    this.balance.setBalance(colyseusClient.balance);
  }

  resize(width: number, height: number) {
    this.title.x = width / 2;
    this.title.y = height * 0.12;

    this.balance.x = width / 2;
    this.balance.y = height * 0.22;

    const startY = height * 0.36;
    for (let i = 0; i < this.tierButtons.length; i++) {
      this.tierButtons[i].x = width / 2;
      this.tierButtons[i].y = startY + i * 90;
    }

    this.searchingLabel.x = width / 2;
    this.searchingLabel.y = height * 0.5;

    this.cancelButton.x = width / 2;
    this.cancelButton.y = height * 0.6;
  }

  async show() {
    this.alpha = 0;
    const gsap = (await import('gsap')).default;
    await gsap.to(this, { alpha: 1, duration: 0.3 });
  }

  private async onTierSelected(tierKey: string) {
    if (this.searching) return;
    this.searching = true;

    for (const btn of this.tierButtons) btn.visible = false;
    this.searchingLabel.visible = true;
    this.cancelButton.visible = true;

    try {
      const { matchId, betAmount } = await colyseusClient.findMatch(tierKey);
      if (!this.searching) return;
      await colyseusClient.joinRoom(matchId, betAmount);
      navigation.showScreen(GameScreen);
    } catch (err: any) {
      console.error('[Lobby] Match failed:', err.message);
      this.resetSearch();
    }
  }

  private async cancelSearch() {
    this.searching = false;
    await colyseusClient.cancelMatch();
    this.resetSearch();
    await colyseusClient.fetchBalance();
    this.balance.setBalance(colyseusClient.balance);
  }

  private resetSearch() {
    this.searching = false;
    this.searchingLabel.visible = false;
    this.cancelButton.visible = false;
    for (const btn of this.tierButtons) btn.visible = true;
  }
}
