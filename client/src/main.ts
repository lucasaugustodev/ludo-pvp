import { app } from './app';
import { navigation } from './utils/navigation';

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

  // Will show LobbyScreen once it's created in Task 9
  console.log('[Ludo] Client initialized');
}

init();
