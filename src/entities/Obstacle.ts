import Phaser from 'phaser';
import { TEX_RES } from '../config/assets';
import { DIFFICULTY as D } from '../config/difficulty';
import { DEPTH } from '../systems/background';
import type { Rect } from './Player';

export type ObstacleKind = 'log' | 'stump' | 'branch' | 'gap' | 'mushroom';

/**
 * Un obstáculo del bosque. x es el borde izquierdo en coordenadas del mundo.
 * - log / stump: altos → saltar
 * - branch: rama baja con lianas → deslizarse
 * - gap: hueco en el suelo → saltar
 * - mushroom: hongo que rebota (no hace daño)
 */
export class Obstacle {
  readonly kind: ObstacleKind;
  x: number;
  readonly w: number;
  private objs: Phaser.GameObjects.GameObject[] = [];
  private groundY: number;
  private mainImg?: Phaser.GameObjects.Image;
  private hit: { dx: number; y: number; w: number; h: number } | null = null;
  bouncedAt = -10;

  constructor(scene: Phaser.Scene, kind: ObstacleKind, x: number, groundY: number, worldH: number, gapW = 140) {
    this.kind = kind;
    this.x = x;
    this.groundY = groundY;
    const img = (key: string) => {
      const i = scene.add.image(x, groundY + 3, key).setOrigin(0, 1).setScale(1 / TEX_RES).setDepth(DEPTH.obstacle);
      this.objs.push(i);
      this.mainImg = i;
      return i;
    };
    const ins = D.obstacleInset;
    switch (kind) {
      case 'log':
        img('log');
        this.w = 92;
        this.hit = { dx: 6 + ins, y: groundY - 54 + ins, w: 76 - ins * 2, h: 54 - ins };
        break;
      case 'stump':
        img('stump');
        this.w = 74;
        this.hit = { dx: 14 + ins / 2, y: groundY - 104 + ins, w: 46 - ins, h: 104 - ins };
        break;
      case 'mushroom':
        img('mushroom');
        this.w = 92;
        this.hit = { dx: 8, y: groundY - 72, w: 76, h: 72 };
        break;
      case 'branch': {
        const leavesBottom = groundY - 60;
        const b = img('branch');
        b.y = leavesBottom;
        this.w = 160;
        // todo lo de arriba bloquea: no se puede saltar por encima
        this.hit = { dx: 10, y: -400, w: 140, h: leavesBottom - 6 + 400 };
        const top = leavesBottom - 50 + 14;
        [28, 128].forEach((vx) => {
          const v = scene.add
            .tileSprite(x + vx, 0, 14, top, 'vine')
            .setOrigin(0.5, 0)
            .setTileScale(1 / TEX_RES)
            .setDepth(DEPTH.obstacle - 0.1);
          this.objs.push(v);
        });
        break;
      }
      case 'gap': {
        this.w = gapW;
        const g = scene.add.graphics({ x }).setDepth(DEPTH.pit);
        const depth = worldH - groundY + 10;
        g.fillStyle(0x1d120a, 1);
        g.fillRect(0, groundY - 4, gapW, depth);
        g.fillStyle(0x3a2416, 1);
        g.fillRect(0, groundY - 4, 10, depth);
        g.fillRect(gapW - 10, groundY - 4, 10, depth);
        g.fillStyle(0x2a1a0f, 1);
        g.fillRect(0, groundY + 30, gapW, 20);
        // bordes de pasto
        g.fillStyle(0x5cb85c, 1);
        g.fillRoundedRect(-6, groundY - 4, 20, 14, 6);
        g.fillRoundedRect(gapW - 14, groundY - 4, 20, 14, 6);
        this.objs.push(g);
        break;
      }
    }
  }

  get right() {
    return this.x + this.w;
  }

  get isHazard() {
    return this.kind !== 'mushroom';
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
  gapContains(px: number) {
    return this.kind === 'gap' && px > this.x + 14 && px < this.right - 10;
  }

  squash(scene: Phaser.Scene) {
    if (!this.mainImg) return;
    const base = 1 / TEX_RES;
    scene.tweens.add({
      targets: this.mainImg,
      scaleY: { from: base * 0.7, to: base },
      scaleX: { from: base * 1.2, to: base },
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

  get groundLevel() {
    return this.groundY;
  }
}
