import Phaser from 'phaser';
import { CHAR_SCALE, DOG_RUN_SHEET, SPRITES } from '../config/assets';
import { DEPTH } from '../systems/background';

/** Micaela, la perrita: galopa detrás de Hana, salta sola los obstáculos y brilla cuando el imán está activo. */
export class Dog {
  readonly sprite: Phaser.GameObjects.Sprite;
  readonly aura: Phaser.GameObjects.Image;
  x: number;
  private y: number;
  private vy = 0;
  private groundY: number;
  private airborne = false;
  following = true;

  constructor(scene: Phaser.Scene, x: number, groundY: number) {
    this.x = x;
    this.y = groundY;
    this.groundY = groundY;
    this.sprite = scene.add.sprite(x, groundY, DOG_RUN_SHEET.key, 0).setOrigin(0.5, 1).setDepth(DEPTH.dog);
    this.sprite.play('dog-run');
    this.applyScale();
    this.aura = scene.add
      .image(x, groundY - 30, 'aura')
      .setScale(0.7)
      .setDepth(DEPTH.dog - 0.5)
      .setVisible(false);
  }

  private applyScale() {
    const h = this.airborne ? SPRITES.dog_jump.height : DOG_RUN_SHEET.height;
    this.sprite.setScale((h * CHAR_SCALE) / this.sprite.frame.height);
  }

  /** hazardAhead: distancia al próximo obstáculo delante de Micaela (Infinity si no hay). */
  update(dt: number, speed: number, hazardAhead: number, magnetOn: boolean, now: number) {
    const onGround = this.y >= this.groundY && this.vy >= 0;
    if (this.following && onGround && hazardAhead < 70 + speed * 0.08) this.vy = -820;
    if (!onGround || this.vy < 0) {
      this.vy += 2700 * dt;
      this.y += this.vy * dt;
      if (this.y >= this.groundY) {
        this.y = this.groundY;
        this.vy = 0;
      }
    }

    const inAir = this.y < this.groundY - 1;
    if (inAir !== this.airborne) {
      this.airborne = inAir;
      if (inAir) {
        this.sprite.stop();
        this.sprite.setTexture('dog_jump');
      } else {
        this.sprite.play('dog-run');
      }
      this.applyScale();
    }
    if (!inAir) {
      if (speed <= 1) this.sprite.anims.pause();
      else {
        if (this.sprite.anims.isPaused) this.sprite.anims.resume();
        this.sprite.anims.timeScale = Phaser.Math.Clamp(speed / 380, 0.8, 1.7);
      }
    }
    this.sprite.x = this.x;
    this.sprite.y = this.y;
    this.sprite.setRotation(inAir ? Phaser.Math.Clamp(this.vy / 4000, -0.2, 0.2) : 0);

    this.aura.setVisible(magnetOn);
    if (magnetOn) {
      this.aura.setPosition(this.sprite.x, this.sprite.y - 34);
      this.aura.setScale(0.7 + Math.sin(now * 8) * 0.06);
    }
  }

  hop() {
    if (this.y >= this.groundY) this.vy = -700;
  }
}
