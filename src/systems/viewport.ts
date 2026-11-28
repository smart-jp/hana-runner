import Phaser from 'phaser';

/** Ancho fijo del mundo. El alto depende de la pantalla. */
export const WORLD_W = 540;

export interface Layout {
  cssW: number;
  cssH: number;
  dpr: number;
  pxW: number;
  pxH: number;
  /** zoom de cámara: px del canvas por px del mundo */
  zoom: number;
  /** alto visible del mundo */
  worldH: number;
  safeTop: number;
  safeBottom: number;
}

function readSafe(): { top: number; bottom: number } {
  const probe = document.getElementById('safe-probe');
  if (!probe) return { top: 0, bottom: 0 };
  const cs = getComputedStyle(probe);
  return { top: parseFloat(cs.paddingTop) || 0, bottom: parseFloat(cs.paddingBottom) || 0 };
}

export function computeLayout(): Layout {
  const cssW = window.innerWidth;
  const cssH = window.innerHeight;
  // Limitamos a 2x: en iPhone 3x se ve igual de nítido y mantiene 60 fps.
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const pxW = Math.round(cssW * dpr);
  const pxH = Math.round(cssH * dpr);
  const zoom = pxW / WORLD_W;
  const toWorld = WORLD_W / cssW;
  const safe = readSafe();
  return {
    cssW,
    cssH,
    dpr,
    pxW,
    pxH,
    zoom,
    worldH: cssH * toWorld,
    safeTop: safe.top * toWorld,
    safeBottom: safe.bottom * toWorld,
  };
}

let current = computeLayout();
export const layout = () => current;
export const refreshLayout = () => (current = computeLayout());

/** Cámara que muestra el mundo de 0..WORLD_W con nitidez de devicePixelRatio. */
export function setupCamera(scene: Phaser.Scene) {
  const cam = scene.cameras.main;
  cam.setOrigin(0, 0);
  cam.setZoom(current.zoom);
  cam.setScroll(0, 0);
}
