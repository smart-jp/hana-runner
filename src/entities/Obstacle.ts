import Phaser from 'phaser';
import { TEX_RES } from '../config/assets';
import { DIFFICULTY as D } from '../config/difficulty';
import { DEPTH } from '../systems/background';
import type { Rect } from './Player';

export type ObstacleKind = 'bench' | 'bin' | 'barrier' | 'hole' | 'trampoline';

/**
 * Un obstáculo de la ciudad. x es el borde izquierdo en coordenadas del mundo.
 * - bench (banca) / bin (bote de basura): altos → saltar
 * - barrier: viga de obra colgando → deslizarse
 * - hole: alcantarilla abierta → saltar
 * - trampoline: rebota alto (no hace daño)
 */
export class Obstacle {
  readonly kind: ObstacleKind;
  x: number;
  readonly w: number;
  private objs: Phaser.GameObjects.GameObject[] = [];
  private mainImg?: Phaser.GameObjects.Image;
  private hit: { dx: number; y: number; w: number; h: number } | null = null;
  bouncedAt = -10;

  constructor(scene: Phaser.Scene, kind: ObstacleKind, x: number, groundY: number, _worldH: number, holeW = 140) {
    this.kind = kind;
    this.x = x;
    const img = (key: string, ox = 0, depth: number = DEPTH.obstacle) => {
      const i = scene.add.image(x + ox, groundY + 3, key).setOrigin(0, 1).setScale(1 / TEX_RES).setDepth(depth);
      this.objs.push(i);
      return i;
    };
    const ins = D.obstacleInset;
    switch (kind) {
      case 'bench':
        this.mainImg = img('bench');
        this.w = 124;
        this.hit = { dx: 6 + ins, y: groundY - 62 + ins, w: 112 - ins * 2, h: 62 - ins };
        break;
      case 'bin':
        this.mainImg = img('bin');
        this.w = 72;
        this.hit = { dx: 10 + ins / 2, y: groundY - 100 + ins, w: 52 - ins, h: 100 - ins };
        break;
      case 'trampoline':
        this.mainImg = img('trampoline');
        this.w = 100;
        this.hit = { dx: 6, y: groundY - 58, w: 88, h: 58 };
        break;
      case 'barrier': {
        const bottom = groundY - 72;
        const b = img('barrier');
        b.y = bottom + 20; // el letrerito cuelga 20 px por debajo de la viga
        this.mainImg = b;
        this.w = 170;
        // todo lo de arriba bloquea: no se puede saltar por encima
        this.hit = { dx: 8, y: -400, w: 154, h: bottom - 2 + 400 };
        const top = bottom - 30;
        [22, 148].forEach((vx) => {
          const v = scene.add
            .tileSprite(x + vx, 0, 14, top, 'chain')
            .setOrigin(0.5, 0)
            .setTileScale(1 / TEX_RES)
            .setDepth(DEPTH.obstacle - 0.1);
          this.objs.push(v);
        });
        break;
      }
      case 'hole': {
        this.w = holeW;
        const g = scene.add.graphics({ x }).setDepth(DEPTH.pit);
        // pozo: termina redondeado dentro de la calle (no atraviesa toda la pantalla)
        const depth = 200;
        g.fillStyle(0x2b2f38, 1);
        g.fillRoundedRect(-4, groundY - 4, holeW + 8, depth + 8, { tl: 0, tr: 0, bl: 26, br: 26 });
        g.fillStyle(0x15171c, 1);
        g.fillRoundedRect(4, groundY - 4, holeW - 8, depth, { tl: 0, tr: 0, bl: 20, br: 20 });
        // escalones de la alcantarilla
        g.fillStyle(0x5c6370, 1);
        for (let y = groundY + 30; y < groundY + depth - 20; y += 34) g.fillRect(16, y, 22, 5);
        // borde rayado de obra
        for (let sx = 0; sx < holeW; sx += 20) {
          g.fillStyle((sx / 20) % 2 ? 0xffffff : 0xff7b00, 1);
          g.fillRect(sx, groundY - 4, Math.min(20, holeW - sx), 7);
        }
        this.objs.push(g);
        // conos a los lados
        img('cone', -30, DEPTH.obstacle);
        img('cone', holeW - 4, DEPTH.obstacle);
        break;
      }
    }
  }

  get right() {
    return this.x + this.w;
  }

  get isHazard() {
    return this.kind !== 'trampoline';
  }

  move(dx: number) {
    this.x -= dx;
    for (const o of this.objs) (o as any).x -= dx;
  }

  hitbox(): Rect | null {
    if (!this.hit) return null;
    return { x: this.x + this.hit.dx, y: this.hit.y, w: this.hit.w, h: this.hit.h };
  }

  /** ¿x está dentro del hueco (sin suelo)? Con margen para que los bordes sean amables. */
  holeContains(px: number) {
    return this.kind === 'hole' && px > this.x + 14 && px < this.right - 10;
  }

  squash(scene: Phaser.Scene) {
    if (!this.mainImg) return;
    const base = 1 / TEX_RES;
    scene.tweens.add({
      targets: this.mainImg,
      scaleY: { from: base * 0.7, to: base },
      scaleX: { from: base * 1.15, to: base },
      duration: 380,
      ease: 'Elastic.easeOut',
    });
  }

  poof(scene: Phaser.Scene) {
    for (const o of this.objs) {
      scene.tweens.add({ targets: o, alpha: 0, duration: 250, onComplete: () => o.destroy() });
    }
    this.objs = [];
  }

  destroy() {
    for (const o of this.objs) o.destroy();
    this.objs = [];
  }
}
