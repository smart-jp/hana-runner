import Phaser from 'phaser';
import { SPRITES } from '../config/assets';
import { WORLD_W, layout, setupCamera } from '../systems/viewport';
import { text, button, currencyRow } from '../systems/ui';
import { load } from '../systems/storage';

/** Tienda: placeholder del MVP. En la fase 2 tendrá ropa, collares y perritos. */
export class ShopScene extends Phaser.Scene {
  constructor() {
    super('Shop');
  }

  create() {
    setupCamera(this);
    const L = layout();
    this.add.image(0, 0, 'sky').setOrigin(0).setDisplaySize(WORLD_W, L.worldH);
    const cx = WORLD_W / 2;
    text(this, cx, L.safeTop + 90, 'Tienda', 64);
    currencyRow(this, cx, L.safeTop + 160, [
      { icon: 'bone', label: `${load().bones}` },
      { icon: 'coin', label: `${load().gold}` },
    ], 32);

    const hana = this.add.image(cx - 60, L.worldH * 0.55, 'hana_idle_hips').setOrigin(0.5, 1);
    hana.setScale((SPRITES.hana_idle_hips.height * 1.6) / hana.height);
    const dog = this.add.image(cx + 80, L.worldH * 0.55, 'dog_walk').setOrigin(0.5, 1);
    dog.setScale((SPRITES.dog_walk.height * 1.6) / dog.height);

    text(this, cx, L.worldH * 0.55 + 70, 'Próximamente: ropa para Hana,\ncollares y nuevos perritos', 26, '#ffffff').setLineSpacing(8);

    button(this, cx, L.worldH - L.safeBottom - 90, 220, 64, '← Volver', () => this.scene.start('Menu'), {
      color: 0x8ecae6,
      shade: 0x4f97b8,
    });
  }
}
