import Phaser from 'phaser';
import { DOG_RUN_SHEET, RUN_SHEET, SPRITES } from '../config/assets';
import { createTextures } from '../systems/textures';
import { WORLD_W, layout, setupCamera } from '../systems/viewport';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  preload() {
    setupCamera(this);
    const L = layout();
    const bar = this.add.rectangle(WORLD_W / 2 - 150, L.worldH / 2, 0, 16, 0xffffff).setOrigin(0, 0.5);
    this.add.rectangle(WORLD_W / 2, L.worldH / 2, 304, 22).setStrokeStyle(3, 0xffffff);
    this.load.on('progress', (v: number) => (bar.width = 300 * v));

    for (const [key, s] of Object.entries(SPRITES)) this.load.image(key, s.file);
    this.load.spritesheet(RUN_SHEET.key, RUN_SHEET.file, {
      frameWidth: RUN_SHEET.frameWidth,
      frameHeight: RUN_SHEET.frameHeight,
    });
    this.load.spritesheet(DOG_RUN_SHEET.key, DOG_RUN_SHEET.file, {
      frameWidth: DOG_RUN_SHEET.frameWidth,
      frameHeight: DOG_RUN_SHEET.frameHeight,
    });
  }

  create() {
    createTextures(this);
    this.anims.create({
      key: 'hana-run',
      frames: this.anims.generateFrameNumbers(RUN_SHEET.key, { start: 0, end: RUN_SHEET.frames - 1 }),
      frameRate: 10,
      repeat: -1,
    });
    this.anims.create({
      key: 'dog-run',
      frames: this.anims.generateFrameNumbers(DOG_RUN_SHEET.key, { start: 0, end: DOG_RUN_SHEET.frames - 1 }),
      frameRate: 12,
      repeat: -1,
    });
    this.scene.start('Menu');
  }
}
