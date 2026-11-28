import Phaser from 'phaser';
import { FONT } from '../config/assets';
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
