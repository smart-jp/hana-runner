import Phaser from 'phaser';
import { TEX_RES } from '../config/assets';
import { DEPTH } from '../systems/background';

export type PickupKind = 'bone' | 'coin';

/** Premio coleccionable: huesito (común) o moneda dorada (rara). */
export class Coin {
  readonly img: Phaser.GameObjects.Image;
  readonly kind: PickupKind;
  x: number;
  y: number;
  collected = false;
  private phase: number;

  constructor(scene: Phaser.Scene, x: number, y: number, kind: PickupKind = 'bone') {
    this.x = x;
    this.y = y;
    this.kind = kind;
    this.phase = Math.random() * Math.PI * 2;
    this.img = scene.add.image(x, y, kind).setScale(1 / TEX_RES).setDepth(DEPTH.bone);
  }

  move(dx: number) {
    this.x -= dx;
  }

  update(dt: number) {
    this.phase += dt * 5;
    this.img.x = this.x;
    this.img.y = this.y + Math.sin(this.phase) * 4;
    if (this.kind === 'coin') {
      // moneda girando
      this.img.scaleX = (Math.abs(Math.cos(this.phase * 0.8)) * 0.8 + 0.2) / TEX_RES;
    } else {
      this.img.setRotation(Math.sin(this.phase * 0.7) * 0.25);
    }
  }

  collect(scene: Phaser.Scene, tx: number, ty: number) {
    this.collected = true;
    scene.tweens.add({
      targets: this.img,
      x: tx,
      y: ty,
      scale: 0.25,
      duration: 380,
      ease: 'Cubic.easeIn',
      onComplete: () => this.img.destroy(),
    });
  }

  destroy() {
    this.img.destroy();
  }
}
