import Phaser from 'phaser';
import { registerSW } from 'virtual:pwa-register';
import { BootScene } from './scenes/BootScene';
import { MenuScene } from './scenes/MenuScene';
import { GameScene } from './scenes/GameScene';
import { GameOverScene } from './scenes/GameOverScene';
import { ShopScene } from './scenes/ShopScene';
import { layout, refreshLayout } from './systems/viewport';
import { sfx } from './systems/audio';

const L = layout();

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  backgroundColor: '#7ec8f0',
  scale: {
    mode: Phaser.Scale.NONE,
    width: L.pxW,
    height: L.pxH,
    zoom: 1 / L.dpr,
  },
  render: { antialias: true, powerPreference: 'high-performance' },
  input: { activePointers: 2 },
  audio: { noAudio: true },
  fps: { target: 60 },
  scene: [BootScene, MenuScene, GameScene, GameOverScene, ShopScene],
});

// --- rotación / cambio de tamaño ---
let resizeTimer = 0;
window.addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = window.setTimeout(() => {
    const prev = layout();
    const next = refreshLayout();
    if (prev.pxW === next.pxW && prev.pxH === next.pxH) return;
    game.scale.resize(next.pxW, next.pxH);
    game.scale.setZoom(1 / next.dpr);
    game.events.emit('layout-changed');
  }, 150);
});

// --- pausar al salir de la app ---
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    sfx.suspend();
    game.events.emit('app-hidden');
  } else {
    sfx.resume();
  }
});
window.addEventListener('pagehide', () => game.events.emit('app-hidden'));

// --- iOS: desbloquear audio con el primer toque ---
const unlock = () => sfx.unlock();
['touchend', 'pointerdown', 'keydown'].forEach((ev) => window.addEventListener(ev, unlock, { passive: true }));

// --- evitar gestos del navegador (zoom con doble toque, pinch) ---
document.addEventListener('gesturestart', (e) => e.preventDefault());
document.addEventListener('dblclick', (e) => e.preventDefault());
document.addEventListener(
  'touchmove',
  (e) => {
    e.preventDefault();
  },
  { passive: false },
);

registerSW({ immediate: true });

if (import.meta.env.DEV) (window as any).__game = game;
