import Phaser from 'phaser';
import { SPRITES } from '../config/assets';
import { DEPTH } from '../systems/background';
import { WORLD_W, layout, setupCamera } from '../systems/viewport';
import { text, button, currencyRow } from '../systems/ui';

export interface GameOverData {
  meters: number;
  bones: number;
  gold: number;
  isRecord: boolean;
  best: number;
  totalBones: number;
  totalGold: number;
}

export class GameOverScene extends Phaser.Scene {
  constructor() {
    super('GameOver');
  }

  create(d: GameOverData) {
    setupCamera(this);
    const L = layout();
    const H = L.worldH;
    this.add.rectangle(0, 0, WORLD_W, H, 0x0b2540, 0.6).setOrigin(0);

    const panelTop = Math.max(L.safeTop + 40, H * 0.14);
    const panelH = Math.min(720, H - panelTop - L.safeBottom - 40);
    const panel = this.add.graphics();
    panel.fillStyle(0x000000, 0.2).fillRoundedRect(40, panelTop + 8, WORLD_W - 80, panelH, 36);
    panel.fillStyle(0xfff8e7, 1).fillRoundedRect(40, panelTop, WORLD_W - 80, panelH, 36);
    panel.lineStyle(5, 0xffb703, 1).strokeRoundedRect(40, panelTop, WORLD_W - 80, panelH, 36);

    const cx = WORLD_W / 2;
    let y = panelTop + 64;
    text(this, cx, y, d.isRecord ? '¡Nuevo récord!' : '¡Uy!', 52, d.isRecord ? '#ffb703' : '#ff6b6b', '#5e3c24');

    const key = d.isRecord ? 'hana_record' : 'hana_gameover';
    y += 30;
    const img = this.add.image(cx, y, key).setOrigin(0.5, 0);
    img.setScale((SPRITES[key].height * 1.15) / img.height);
    this.tweens.add({ targets: img, scale: { from: img.scale * 0.6, to: img.scale }, duration: 420, ease: 'Back.easeOut' });
    y += SPRITES[key].height * 1.15 + 50;

    text(this, cx, y, `${d.meters} m`, 64, '#2b5778', '');
    y += 54;
    text(this, cx, y, `Récord: ${d.best} m`, 26, '#5e7c95', '');
    y += 44;
    currencyRow(this, cx, y, [
      { icon: 'bone', label: `+${d.bones}` },
      { icon: 'coin', label: `+${d.gold}` },
    ], 30, '#8a5a35', '');
    y += 36;
    text(this, cx, y, `Total: ${d.totalBones} huesitos · ${d.totalGold} monedas`, 20, '#8a7a6a', '');

    const by = panelTop + panelH - 130;
    let ready = false;
    this.time.delayedCall(350, () => (ready = true));
    const retry = () => {
      if (!ready) return;
      this.scene.stop();
      this.scene.get('Game').scene.restart();
    };
    button(this, cx, by, 300, 84, '↻ Reintentar', retry, { size: 36 }).setDepth(DEPTH.hud);
    button(
      this,
      cx,
      by + 82,
      180,
      52,
      'Menú',
      () => {
        if (!ready) return;
        this.scene.stop('Game');
        this.scene.start('Menu');
      },
      { color: 0x8ecae6, shade: 0x4f97b8, size: 24 },
    ).setDepth(DEPTH.hud);

    this.input.keyboard?.on('keydown-SPACE', retry);
    this.input.keyboard?.on('keydown-ENTER', retry);
  }
}
