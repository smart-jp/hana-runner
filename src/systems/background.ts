import Phaser from 'phaser';
import { TEX_RES } from '../config/assets';
import { WORLD_W } from './viewport';

export const DEPTH = {
  sky: 0,
  far: 1,
  mid: 2,
  bush: 3,
  ground: 4,
  pit: 5,
  obstacle: 6,
  bone: 7,
  dog: 8,
  player: 9,
  goose: 9,
  fx: 10,
  hud: 100,
  overlay: 200,
};

/** Fondo con parallax del bosque mágico (3 capas + suelo). */
export class ForestBackground {
  private layers: { ts: Phaser.GameObjects.TileSprite; factor: number }[] = [];
  readonly groundY: number;

  constructor(scene: Phaser.Scene, groundY: number, worldH: number) {
    this.groundY = groundY;
    scene.add.image(0, 0, 'sky').setOrigin(0).setDisplaySize(WORLD_W, groundY + 40).setDepth(DEPTH.sky);

    const add = (key: string, y: number, h: number, factor: number, depth: number) => {
      const ts = scene.add.tileSprite(0, y, WORLD_W, h, key).setOrigin(0).setDepth(depth);
      ts.setTileScale(1 / TEX_RES);
      this.layers.push({ ts, factor });
      return ts;
    };
    add('far_hills', groundY - 330, 300, 0.12, DEPTH.far);
    add('mid_trees', groundY - 420, 420, 0.35, DEPTH.mid);
    add('near_bush', groundY - 66, 70, 0.7, DEPTH.bush);
    add('ground', groundY - 4, worldH - groundY + 8, 1, DEPTH.ground);

    // luciérnagas flotando
    for (let i = 0; i < 9; i++) {
      const f = scene.add
        .image(Phaser.Math.Between(20, WORLD_W - 20), Phaser.Math.Between(groundY - 300, groundY - 40), 'firefly')
        .setScale(1 / TEX_RES)
        .setDepth(DEPTH.bush)
        .setAlpha(0);
      scene.tweens.add({
        targets: f,
        alpha: { from: 0, to: 0.9 },
        y: f.y - Phaser.Math.Between(20, 60),
        x: f.x + Phaser.Math.Between(-30, 30),
        duration: Phaser.Math.Between(1800, 3200),
        yoyo: true,
        repeat: -1,
        delay: Phaser.Math.Between(0, 2500),
        ease: 'Sine.easeInOut',
      });
    }
  }

  /** Avanza el escenario dx píxeles del mundo. */
  scroll(dx: number) {
    for (const l of this.layers) l.ts.tilePositionX += dx * l.factor * TEX_RES;
  }
}
