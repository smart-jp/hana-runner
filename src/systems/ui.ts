import Phaser from 'phaser';
import { FONT, TEX_RES } from '../config/assets';
import { layout } from './viewport';
import { sfx } from './audio';

export function text(
  scene: Phaser.Scene,
  x: number,
  y: number,
  str: string,
  size: number,
  color = '#ffffff',
  stroke = '#2b5778',
) {
  return scene.add
    .text(x, y, str, {
      fontFamily: FONT,
      fontSize: `${size}px`,
      fontStyle: 'bold',
      color,
      stroke,
      strokeThickness: stroke ? Math.max(2, Math.round(size * 0.16)) : 0,
      align: 'center',
    })
    .setOrigin(0.5)
    .setResolution(Math.max(1, layout().zoom));
}

export interface ButtonOpts {
  color?: number;
  shade?: number;
  size?: number;
  textColor?: string;
}

/** Botón redondeado con "hundido" al tocar. */
export function button(
  scene: Phaser.Scene,
  x: number,
  y: number,
  w: number,
  h: number,
  label: string,
  onClick: () => void,
  opts: ButtonOpts = {},
) {
  const color = opts.color ?? 0xffb703;
  const shade = opts.shade ?? 0xd88a00;
  const c = scene.add.container(x, y);
  const g = scene.add.graphics();
  const draw = (pressed: boolean) => {
    g.clear();
    const off = pressed ? 4 : 0;
    g.fillStyle(shade, 1);
    g.fillRoundedRect(-w / 2, -h / 2 + 6, w, h, h * 0.42);
    g.fillStyle(color, 1);
    g.fillRoundedRect(-w / 2, -h / 2 + off, w, h, h * 0.42);
    g.fillStyle(0xffffff, 0.25);
    g.fillRoundedRect(-w / 2 + 10, -h / 2 + off + 6, w - 20, h * 0.3, h * 0.15);
  };
  draw(false);
  const t = text(scene, 0, 0, label, opts.size ?? Math.round(h * 0.42), opts.textColor ?? '#ffffff', '#00000033');
  t.setStroke('#7a4a00', Math.round((opts.size ?? h * 0.42) * 0.14));
  c.add([g, t]);
  c.setSize(w, h + 6);
  c.setInteractive({ useHandCursor: true });
  let down = false;
  c.on('pointerdown', () => {
    sfx.unlock();
    down = true;
    draw(true);
    t.y = 4;
  });
  const release = (fire: boolean) => {
    if (!down) return;
    down = false;
    draw(false);
    t.y = 0;
    if (fire) {
      sfx.click();
      onClick();
    }
  };
  c.on('pointerup', () => release(true));
  c.on('pointerout', () => release(false));
  return c;
}

/** Botón redondo pequeño con emoji (mute, pausa). */
export function iconButton(scene: Phaser.Scene, x: number, y: number, icon: string, onClick: () => void) {
  const c = scene.add.container(x, y);
  const bg = scene.add.circle(0, 0, 26, 0xffffff, 0.85).setStrokeStyle(3, 0x2b5778, 0.9);
  const t = text(scene, 0, 1, icon, 26, '#000000', '');
  c.add([bg, t]);
  c.setSize(60, 60);
  c.setInteractive({ useHandCursor: true });
  c.on('pointerdown', () => {
    sfx.unlock();
    c.setScale(0.9);
  });
  c.on('pointerup', () => {
    c.setScale(1);
    onClick();
  });
  c.on('pointerout', () => c.setScale(1));
  (c as any).setIcon = (s: string) => t.setText(s);
  return c as Phaser.GameObjects.Container & { setIcon: (s: string) => void };
}

/** Fila centrada con huesitos y monedas doradas usando los dibujos del juego (no emojis). */
export function currencyRow(
  scene: Phaser.Scene,
  cx: number,
  y: number,
  parts: { icon: 'bone' | 'coin'; label: string }[],
  size = 26,
  color = '#ffffff',
  stroke = '#2b2f38',
) {
  const c = scene.add.container(cx, y);
  let x = 0;
  const gap = size * 0.9;
  parts.forEach((p, i) => {
    const img = scene.add.image(x, 0, p.icon).setOrigin(0, 0.5);
    img.setScale((size * (p.icon === 'bone' ? 1.25 : 1.05)) / (img.width / TEX_RES) / TEX_RES);
    x += img.displayWidth + size * 0.25;
    const t = text(scene, x, 0, p.label, size, color, stroke).setOrigin(0, 0.5);
    x += t.width + (i < parts.length - 1 ? gap : 0);
    c.add([img, t]);
  });
  c.iterate((o: any) => (o.x -= x / 2));
  return c;
}

/** Ícono + número alineado a la izquierda (para el HUD). Devuelve el texto para actualizarlo. */
export function counter(scene: Phaser.Scene, x: number, y: number, icon: 'bone' | 'coin', size: number, color = '#ffffff') {
  const img = scene.add.image(x, y, icon).setOrigin(0, 0.5);
  img.setScale((size * (icon === 'bone' ? 1.25 : 1.05)) / img.width);
  const t = text(scene, x + img.displayWidth + 8, y, '0', size, color).setOrigin(0, 0.5);
  return { img, t };
}
