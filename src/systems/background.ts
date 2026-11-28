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

/** Fondo con parallax de la ciudad: rascacielos lejanos, edificios, postes y banqueta. */
export class CityBackground {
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
    add('bg_far', groundY - 380, 320, 0.1, DEPTH.far);
    add('bg_mid', groundY - 440, 440, 0.35, DEPTH.mid);
    add('bg_near', groundY - 190, 190, 1, DEPTH.bush);
    add('ground', groundY - 4, worldH - groundY + 8, 1, DEPTH.ground);

    // nubes
    for (let i = 0; i < 4; i++) {
      const cl = scene.add
        .ellipse(Phaser.Math.Between(0, WORLD_W), groundY - Phaser.Math.Between(420, 560), Phaser.Math.Between(90, 150), 34, 0xffffff, 0.8)
        .setDepth(DEPTH.sky);
      scene.tweens.add({
        targets: cl,
        x: cl.x - WORLD_W - 200,
        duration: Phaser.Math.Between(40000, 70000),
        repeat: -1,
        onRepeat: () => (cl.x = WORLD_W + 100),
      });
    }
  }

  /** Avanza el escenario dx píxeles del mundo. */
  scroll(dx: number) {
    for (const l of this.layers) l.ts.tilePositionX += dx * l.factor * TEX_RES;
  }
}
