import { Container } from 'pixi.js';
import { app } from '../app';

interface AppScreen extends Container {
  prepare?(): void | Promise<void>;
  resize?(width: number, height: number): void;
  update?(delta: number): void;
  show?(): Promise<void>;
  hide?(): Promise<void>;
}

interface AppScreenConstructor {
  new (): AppScreen;
}

class Navigation {
  public container = new Container();
  public width = 0;
  public height = 0;
  public currentScreen?: AppScreen;

  public async showScreen(ctor: AppScreenConstructor) {
    if (this.currentScreen) {
      if (this.currentScreen.update) {
        app.ticker.remove(this.currentScreen.update, this.currentScreen);
      }
      if (this.currentScreen.hide) await this.currentScreen.hide();
      if (this.currentScreen.parent) this.currentScreen.parent.removeChild(this.currentScreen);
    }

    const screen = new ctor();
    this.currentScreen = screen;

    if (!this.container.parent) app.stage.addChild(this.container);
    this.container.addChild(screen);

    if (screen.prepare) await screen.prepare();
    if (screen.resize) screen.resize(this.width, this.height);
    if (screen.update) app.ticker.add(screen.update, screen);
    if (screen.show) await screen.show();
  }

  public resize(width: number, height: number) {
    this.width = width;
    this.height = height;
    this.currentScreen?.resize?.(width, height);
  }
}

export const navigation = new Navigation();
