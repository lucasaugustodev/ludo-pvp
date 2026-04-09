import { app } from './app';
import { navigation } from './utils/navigation';
import { LobbyScreen } from './screens/LobbyScreen';

function resize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  app.renderer.resize(w, h);
  navigation.resize(w, h);
}

async function init() {
  document.body.appendChild(app.view as HTMLCanvasElement);
  resize();
  window.addEventListener('resize', resize);
  await navigation.showScreen(LobbyScreen);
}

init();
