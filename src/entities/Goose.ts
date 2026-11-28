import Phaser from 'phaser';
import { TEX_RES } from '../config/assets';
import { DEPTH } from '../systems/background';
import { WORLD_W } from '../systems/viewport';
import { text } from '../systems/ui';
import { sfx } from '../systems/audio';

const TAUNTS = ['¡Jijiji!', '¡Atrápame!', '¡Es mío!', '¡Honk honk!', '¡Muy lentos!', '¡No me alcanzan!'];

/** El ganso malhumorado: aparece adelante, se burla y se va volando con el juguete. */
export class Goose {
  private sprite: Phaser.GameObjects.Image;
  private bubble: Phaser.GameObjects.Text;
  private scene: Phaser.Scene;
  private flapT = 0;
  active = false;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.sprite = scene.add.image(-200, -200, 'goose0').setScale(1 / TEX_RES).setDepth(DEPTH.goose).setVisible(false);
    this.bubble = text(scene, 0, 0, '', 22, '#ffffff', '#c0392b').setDepth(DEPTH.goose).setVisible(false);
  }

  appear(groundY: number, stay: number) {
    if (this.active) return;
    this.active = true;
    const y = groundY - 300;
    this.sprite.setPosition(WORLD_W + 80, y - 80).setVisible(true).setFlipX(false);
    this.scene.tweens.add({
      targets: this.sprite,
      x: WORLD_W - 110,
      y,
      duration: 900,
      ease: 'Cubic.easeOut',
      onComplete: () => {
        sfx.honk();
        this.bubble.setText(Phaser.Utils.Array.GetRandom(TAUNTS)).setVisible(true);
        this.scene.tweens.add({ targets: this.bubble, scale: { from: 0.4, to: 1 }, duration: 200, ease: 'Back.easeOut' });
        this.scene.time.delayedCall(stay * 1000, () => this.leave());
      },
    });
  }

  private leave() {
    this.bubble.setVisible(false);
    this.scene.tweens.add({
      targets: this.sprite,
      x: WORLD_W + 120,
      y: this.sprite.y - 160,
      duration: 900,
      ease: 'Cubic.easeIn',
      onComplete: () => {
        this.sprite.setVisible(false);
        this.active = false;
      },
    });
  }

  update(dt: number, now: number) {
    if (!this.sprite.visible) return;
    this.flapT += dt;
    if (this.flapT > 0.14) {
      this.flapT = 0;
      this.sprite.setTexture(this.sprite.texture.key === 'goose0' ? 'goose1' : 'goose0');
    }
    this.sprite.setRotation(Math.sin(now * 3) * 0.05);
    this.bubble.setPosition(this.sprite.x - 20, this.sprite.y - 64 + Math.sin(now * 5) * 3);
  }
}
