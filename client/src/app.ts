import { Application } from 'pixi.js';

export const app = new Application({
  resolution: window.devicePixelRatio || 1,
  autoDensity: true,
  backgroundColor: 0x1a0a2e,
  resizeTo: window,
});
