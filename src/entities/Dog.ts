import Phaser from 'phaser';
import { CHAR_SCALE, SPRITES } from '../config/assets';
import { DEPTH } from '../systems/background';

/** El perrito: corre detrás de Hana, salta los obstáculos solo y tiene un aura cuando el imán está activo. */
export class Dog {
  readonly sprite: Phaser.GameObjects.Image;
  readonly aura: Phaser.GameObjects.Image;
  x: number;
  private y: number;
  private vy = 0;
  private groundY: number;
  private phase = 0;
  private baseScale: number;
  following = true;

  constructor(scene: Phaser.Scene, x: number, groundY: number) {
    this.x = x;
    this.y = groundY;
    this.groundY = groundY;
    this.sprite = scene.add.image(x, groundY, 'dog_walk').setOrigin(0.5, 1).setDepth(DEPTH.dog);
    this.baseScale = (SPRITES.dog_walk.height * CHAR_SCALE) / this.sprite.height;
    this.sprite.setScale(this.baseScale);
    this.aura = scene.add
      .image(x, groundY - 30, 'aura')
      .setScale(0.5 * 1.4)
      .setDepth(DEPTH.dog - 0.5)
      .setVisible(false);
  }

  /** hazardAhead: distancia al próximo obstáculo/hueco delante del perrito (Infinity si no hay). */
  update(dt: number, speed: number, hazardAhead: number, magnetOn: boolean, now: number) {
    const onGround = this.y >= this.groundY && this.vy >= 0;
    if (this.following && onGround && hazardAhead < 70 + speed * 0.08) {
      this.vy = -820;
    }
    if (!onGround || this.vy < 0) {
      this.vy += 2700 * dt;
      this.y += this.vy * dt;
      if (this.y >= this.groundY) {
        this.y = this.groundY;
        this.vy = 0;
      }
    }
    // galope falso: rebote + balanceo
    this.phase += dt * (8 + speed / 40);
    const grounded = this.y >= this.groundY;
    const bob = grounded && speed > 0 ? Math.abs(Math.sin(this.phase)) * 7 : 0;
    this.sprite.x = this.x;
    this.sprite.y = this.y - bob;
    this.sprite.setRotation(speed > 0 ? Math.sin(this.phase * 2) * 0.06 + (this.vy < 0 ? -0.15 : 0) : 0);
    const squash = grounded ? 1 + Math.sin(this.phase * 2) * 0.04 : 1;
    this.sprite.setScale(this.baseScale * (2 - squash), this.baseScale * squash);

    this.aura.setVisible(magnetOn);
    if (magnetOn) {
      this.aura.setPosition(this.sprite.x, this.sprite.y - 32);
      this.aura.setScale(0.7 + Math.sin(now * 8) * 0.06);
    }
  }

  hop() {
    if (this.y >= this.groundY) this.vy = -700;
  }
}
