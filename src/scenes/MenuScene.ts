import Phaser from 'phaser';
import { SPRITES, TEX_RES } from '../config/assets';
import { CityBackground, DEPTH } from '../systems/background';
import { WORLD_W, layout, setupCamera } from '../systems/viewport';
import { text, button, iconButton, currencyRow } from '../systems/ui';
import { sfx } from '../systems/audio';
import { load } from '../systems/storage';

export class MenuScene extends Phaser.Scene {
  private bg!: CityBackground;

  constructor() {
    super('Menu');
  }

  create() {
    setupCamera(this);
    const L = layout();
    const groundY = Math.round(L.worldH * 0.66);
    this.bg = new CityBackground(this, groundY, L.worldH);
    const data = load();

    // título
    const titleY = L.safeTop + 120;
    const title = text(this, WORLD_W / 2, titleY, 'Hana Runner', 72, '#ffffff', '#2b5778');
    this.tweens.add({ targets: title, y: titleY + 8, yoyo: true, repeat: -1, duration: 1400, ease: 'Sine.easeInOut' });
    text(this, WORLD_W / 2, titleY + 78, '¡Un ganso gruñón se robó\nel juguete del perrito!', 24, '#fff8e1', '#2b5778').setLineSpacing(6);

    // ganso con el juguete
    const goose = this.add.image(WORLD_W - 120, titleY + 210, 'goose0').setScale(1 / TEX_RES).setDepth(DEPTH.goose);
    this.tweens.add({ targets: goose, y: goose.y - 18, x: goose.x - 10, yoyo: true, repeat: -1, duration: 900, ease: 'Sine.easeInOut' });
    this.time.addEvent({ delay: 140, loop: true, callback: () => goose.setTexture(goose.texture.key === 'goose0' ? 'goose1' : 'goose0') });

    // Hana y el perrito
    const hana = this.add.image(WORLD_W / 2 - 50, groundY, 'hana_idle_wave').setOrigin(0.5, 1).setDepth(DEPTH.player);
    hana.setScale((SPRITES.hana_idle_wave.height * 1.3) / hana.height);
    const dog = this.add.image(WORLD_W / 2 + 70, groundY, 'dog_walk').setOrigin(0.5, 1).setDepth(DEPTH.dog);
    dog.setScale((SPRITES.dog_walk.height * 1.3) / dog.height);
    this.tweens.add({ targets: dog, scaleY: dog.scaleY * 1.05, yoyo: true, repeat: -1, duration: 400 });

    // invitación
    const tap = text(this, WORLD_W / 2, groundY + 90, 'Toca para jugar', 40, '#ffe08a', '#2b2f38').setDepth(DEPTH.hud);
    this.tweens.add({ targets: tap, scale: 1.08, yoyo: true, repeat: -1, duration: 650, ease: 'Sine.easeInOut' });
    text(this, WORLD_W / 2, groundY + 145, `Récord: ${data.best} m`, 24, '#ffffff', '#2b2f38').setDepth(DEPTH.hud);
    currencyRow(this, WORLD_W / 2, groundY + 182, [
      { icon: 'bone', label: `${data.bones}` },
      { icon: 'coin', label: `${data.gold}` },
    ], 24).setDepth(DEPTH.hud);

    button(this, WORLD_W / 2, groundY + 260, 220, 64, '🛍 Tienda', () => this.scene.start('Shop'), {
      color: 0x8ecae6,
      shade: 0x4f97b8,
    }).setDepth(DEPTH.hud);

    const mute = iconButton(this, WORLD_W - 40, L.safeTop + 34, sfx.muted ? '🔇' : '🔊', () => {
      mute.setIcon(sfx.toggleMute() ? '🔇' : '🔊');
    }).setDepth(DEPTH.hud);

    this.input.on('pointerdown', (_p: Phaser.Input.Pointer, over: unknown[]) => {
      sfx.unlock();
      if (over.length) return;
      this.startGame();
    });
    this.input.keyboard?.on('keydown-SPACE', () => this.startGame());

    const onLayout = () => this.scene.restart();
    this.game.events.on('layout-changed', onLayout);
    this.events.once('shutdown', () => this.game.events.off('layout-changed', onLayout));
  }

  private startGame() {
    sfx.unlock();
    sfx.click();
    this.scene.start('Game');
  }

  update(_t: number, dms: number) {
    this.bg.scroll((dms / 1000) * 60);
  }
}
