import Phaser from 'phaser';
import { DIFFICULTY as D } from '../config/difficulty';
import { TEX_RES } from '../config/assets';
import { Player, Rect } from '../entities/Player';
import { Dog } from '../entities/Dog';
import { Goose } from '../entities/Goose';
import { Obstacle, ObstacleKind } from '../entities/Obstacle';
import { Coin, PickupKind } from '../entities/Coin';
import { CityBackground, DEPTH } from '../systems/background';
import { WORLD_W, layout, setupCamera } from '../systems/viewport';
import { text, iconButton, counter } from '../systems/ui';
import { sfx } from '../systems/audio';
import { load, save } from '../systems/storage';

const PLAYER_X = 160;
const DOG_X = 78;

const overlap = (a: Rect, b: Rect) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

type Pattern = { name: string; weight: number; build: (x: number) => number };

export class GameScene extends Phaser.Scene {
  private groundY = 0;
  private worldH = 0;
  private bg!: CityBackground;
  private player!: Player;
  private dog!: Dog;
  private goose!: Goose;
  private obstacles: Obstacle[] = [];
  private coins: Coin[] = [];

  private t = 0; // tiempo de juego (s), sin contar pausas
  private speed = D.startSpeed;
  private distance = 0; // px
  private bones = 0;
  private gold = 0;
  private nextSpawnIn = 0;
  private lives = D.secondLives;
  private magnetCooldown = D.magnetEvery;
  private magnetLeft = 0;
  private gooseIn = 0;
  private paused = false;
  private over = false;
  private savedSpeed = 0;

  private hudScore!: Phaser.GameObjects.Text;
  private hudBones!: Phaser.GameObjects.Text;
  private hudGold!: Phaser.GameObjects.Text;
  private hudLife!: Phaser.GameObjects.Text;
  private hudMagnet!: Phaser.GameObjects.Graphics;
  private pauseLayer?: Phaser.GameObjects.Container;
  private hint?: Phaser.GameObjects.Text;

  private touch: { y: number; t: number; swiped: boolean } | null = null;
  private patterns: Pattern[] = [];

  constructor() {
    super('Game');
  }

  init() {
    this.obstacles = [];
    this.coins = [];
    this.t = 0;
    this.speed = D.startSpeed;
    this.distance = 0;
    this.bones = 0;
    this.gold = 0;
    this.nextSpawnIn = 520;
    this.lives = D.secondLives;
    this.magnetCooldown = D.magnetEvery;
    this.magnetLeft = 0;
    this.gooseIn = 6;
    this.paused = false;
    this.over = false;
    this.touch = null;
  }

  create() {
    setupCamera(this);
    const L = layout();
    this.worldH = L.worldH;
    this.groundY = Math.round(L.worldH * 0.66);

    this.bg = new CityBackground(this, this.groundY, this.worldH);
    this.dog = new Dog(this, DOG_X, this.groundY);
    this.player = new Player(this, PLAYER_X, this.groundY);
    this.goose = new Goose(this);
    this.buildPatterns();
    this.buildHud();
    this.setupInput();

    this.hint = text(this, WORLD_W / 2, this.groundY + 110, 'Toca: saltar  ·  2 toques: doble salto\nDesliza ↓: barrida', 22, '#ffffff', '#2b2f38')
      .setDepth(DEPTH.hud)
      .setLineSpacing(8);
    this.tweens.add({ targets: this.hint, alpha: 0, delay: 6000, duration: 800 });

    this.game.events.on('app-hidden', this.onHidden, this);
    this.game.events.on('layout-changed', this.onLayout, this);
    this.events.once('shutdown', () => {
      this.game.events.off('app-hidden', this.onHidden, this);
      this.game.events.off('layout-changed', this.onLayout, this);
    });
  }

  // ================================================================ input

  private setupInput() {
    this.input.addPointer(1);
    this.input.on('pointerdown', (p: Phaser.Input.Pointer, over: unknown[]) => {
      sfx.unlock();
      if (over.length) return;
      if (this.paused) return this.resume();
      this.touch = { y: p.y, t: this.t, swiped: false };
      this.player.requestJump();
    });
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      const tc = this.touch;
      if (!tc || tc.swiped || !p.isDown) return;
      const dy = (p.y - tc.y) / layout().dpr;
      if (dy > D.swipeMinDistance && this.t - tc.t < D.swipeMaxTime) {
        tc.swiped = true;
        this.player.requestSlide();
      }
    });
    this.input.on('pointerup', () => (this.touch = null));

    const kb = this.input.keyboard;
    if (kb) {
      kb.on('keydown-SPACE', () => this.player.requestJump());
      kb.on('keydown-UP', () => this.player.requestJump());
      kb.on('keydown-W', () => this.player.requestJump());
      kb.on('keydown-DOWN', () => this.player.requestSlide());
      kb.on('keydown-S', () => this.player.requestSlide());
      kb.on('keydown-P', () => (this.paused ? this.resume() : this.pause()));
      kb.on('keydown-ESC', () => (this.paused ? this.resume() : this.pause()));
    }
  }

  private onHidden() {
    if (!this.over) this.pause();
  }

  private onLayout() {
    setupCamera(this);
  }

  pause() {
    if (this.paused || this.over) return;
    this.paused = true;
    this.tweens.pauseAll();
    this.time.paused = true;
    const g = this.add.rectangle(0, 0, WORLD_W, this.worldH, 0x0b2540, 0.55).setOrigin(0);
    const t1 = text(this, WORLD_W / 2, this.worldH * 0.42, 'Pausa', 64);
    const t2 = text(this, WORLD_W / 2, this.worldH * 0.42 + 80, 'Toca para continuar', 30, '#ffe08a');
    this.tweens.add({ targets: t2, alpha: 0.4, yoyo: true, repeat: -1, duration: 600 });
    this.pauseLayer = this.add.container(0, 0, [g, t1, t2]).setDepth(DEPTH.overlay);
  }

  resume() {
    if (!this.paused) return;
    sfx.resume();
    this.paused = false;
    this.pauseLayer?.destroy();
    this.pauseLayer = undefined;
    this.tweens.resumeAll();
    this.time.paused = false;
    this.touch = null;
  }

  // ================================================================ HUD

  private buildHud() {
    const L = layout();
    const top = L.safeTop + 34;
    const best = load().best;
    this.hudScore = text(this, WORLD_W / 2, top, '0 m', 40).setDepth(DEPTH.hud);
    text(this, WORLD_W / 2, top + 36, `Récord ${best} m`, 18, '#e8f6ff').setDepth(DEPTH.hud);
    const hb = counter(this, 22, top, 'bone', 28);
    const hg = counter(this, 22, top + 38, 'coin', 28, '#ffe08a');
    [hb.img, hb.t, hg.img, hg.t].forEach((o) => o.setDepth(DEPTH.hud));
    this.hudBones = hb.t;
    this.hudGold = hg.t;
    this.hudLife = text(this, 22, top + 78, '🐶❤️', 22).setOrigin(0, 0.5).setDepth(DEPTH.hud);
    text(this, 22, top + 114, '🧲', 22).setOrigin(0, 0.5).setDepth(DEPTH.hud);
    this.hudMagnet = this.add.graphics().setDepth(DEPTH.hud);

    const pauseBtn = iconButton(this, WORLD_W - 40, top, '⏸', () => this.pause()).setDepth(DEPTH.hud);
    const muteBtn = iconButton(this, WORLD_W - 106, top, sfx.muted ? '🔇' : '🔊', () => {
      muteBtn.setIcon(sfx.toggleMute() ? '🔇' : '🔊');
    }).setDepth(DEPTH.hud);
    void pauseBtn;
  }

  private updateHud() {
    const m = Math.floor(this.distance / D.pxPerMeter);
    this.hudScore.setText(`${m} m`);
    this.hudBones.setText(`${this.bones}`);
    this.hudGold.setText(`${this.gold}`);
    this.hudLife.setAlpha(this.lives > 0 ? 1 : 0.25);
    const top = layout().safeTop + 34 + 114;
    const g = this.hudMagnet;
    g.clear();
    const x = 54;
    const w = 90;
    g.fillStyle(0x000000, 0.25).fillRoundedRect(x, top - 7, w, 14, 7);
    if (this.magnetLeft > 0) {
      g.fillStyle(0xffd166, 1).fillRoundedRect(x, top - 7, w * (this.magnetLeft / D.magnetDuration), 14, 7);
    } else {
      g.fillStyle(0x9ad1ff, 1).fillRoundedRect(x, top - 7, w * (1 - this.magnetCooldown / D.magnetEvery), 14, 7);
    }
  }

  // ================================================================ patrones

  /** Arco de premios. gold: probabilidad de que el del centro sea moneda dorada. */
  private arc(cx: number, n: number, spacing: number, baseY: number, height: number, gold = D.goldInArcChance) {
    const goldMid = Math.random() < gold;
    for (let i = 0; i < n; i++) {
      const u = (i - (n - 1) / 2) / ((n - 1) / 2 + 0.6);
      const mid = i === Math.floor(n / 2);
      this.coins.push(new Coin(this, cx + (i - (n - 1) / 2) * spacing, baseY - height * (1 - u * u), goldMid && mid ? 'coin' : 'bone'));
    }
  }

  private line(x: number, n: number, y: number, spacing = 42, kind: PickupKind = 'bone') {
    for (let i = 0; i < n; i++) this.coins.push(new Coin(this, x + i * spacing, y, kind));
  }

  private ob(kind: ObstacleKind, x: number, holeW?: number) {
    const o = new Obstacle(this, kind, x, this.groundY, this.worldH, holeW);
    this.obstacles.push(o);
    return o;
  }

  private buildPatterns() {
    const gy = this.groundY;
    const air = () => (2 * D.jumpVelocity) / D.gravity; // tiempo en el aire
    this.patterns = [
      {
        name: 'bonesLine',
        weight: 2,
        build: (x) => {
          this.line(x, 6, gy - 34);
          return 6 * 42;
        },
      },
      {
        name: 'goldHigh',
        weight: 1,
        build: (x) => {
          // monedas doradas altas: hay que hacer doble salto
          this.line(x, 4, gy - 34);
          this.line(x + 200, 3, gy - 320, 44, 'coin');
          return 340;
        },
      },
      {
        name: 'bench',
        weight: 4,
        build: (x) => {
          this.ob('bench', x);
          if (Math.random() < 0.75) this.arc(x + 62, 5, 46, gy - 76, 120);
          return 124;
        },
      },
      {
        name: 'barrier',
        weight: 3,
        build: (x) => {
          this.ob('barrier', x);
          this.line(x + 24, 5, gy - 28, 32);
          return 170;
        },
      },
      {
        name: 'holeSmall',
        weight: 3,
        build: (x) => {
          const w = 110 + Math.random() * 30;
          this.ob('hole', x, w);
          this.arc(x + w / 2, 5, 44, gy - 60, 130);
          return w;
        },
      },
      {
        name: 'trampoline',
        weight: 2,
        build: (x) => {
          this.ob('trampoline', x);
          // los premios siguen la curva del rebote; arriba, monedas doradas
          const n = 7;
          for (let i = 0; i < n; i++) {
            const u = (i - (n - 1) / 2) / ((n - 1) / 2 + 0.6);
            const kind = Math.abs(i - 3) <= 1 ? 'coin' : 'bone';
            this.coins.push(new Coin(this, x + 270 + (i - 3) * 50, gy - 120 - 260 * (1 - u * u), kind));
          }
          return 100 + 300;
        },
      },
      {
        name: 'bin',
        weight: 3,
        build: (x) => {
          this.ob('bin', x);
          this.arc(x + 36, 5, 46, gy - 116, 110);
          return 72;
        },
      },
      {
        name: 'holeBig',
        weight: 2,
        build: (x) => {
          const w = Math.min(150 + Math.random() * 40, this.speed * air() * 0.7);
          this.ob('hole', x, w);
          this.arc(x + w / 2, 6, 44, gy - 70, 150);
          return w;
        },
      },
      {
        name: 'benchPair',
        weight: 2,
        build: (x) => {
          const sep = Math.max(290, this.speed * air() + 90);
          this.ob('bench', x);
          this.ob('bench', x + sep);
          return sep + 124;
        },
      },
      {
        name: 'barrierAfterBin',
        weight: 2,
        build: (x) => {
          const sep = Math.max(330, this.speed * (air() + 0.35));
          this.ob('bin', x);
          this.ob('barrier', x + sep);
          return sep + 170;
        },
      },
    ];
  }

  private spawn() {
    const meters = this.distance / D.pxPerMeter;
    const avail = this.patterns.filter((p) => meters >= (D.unlockAt[p.name] ?? 0));
    const total = avail.reduce((s, p) => s + p.weight, 0);
    let r = Math.random() * total;
    let pick = avail[0];
    for (const p of avail) {
      r -= p.weight;
      if (r <= 0) {
        pick = p;
        break;
      }
    }
    const width = pick.build(WORLD_W + 40);
    const gap = this.speed * D.reactionTime + D.minGapExtra + Math.random() * D.randomGapExtra;
    this.nextSpawnIn = width + gap;
  }

  // ================================================================ loop

  update(_time: number, deltaMs: number) {
    if (this.paused) return;
    const dt = Math.min(deltaMs / 1000, 1 / 30);
    this.t += dt;
    const alive = !this.over && this.player.state !== 'dead' && this.player.state !== 'rescue';

    if (alive) this.speed = Math.min(D.maxSpeed, this.speed + D.accel * dt);
    const dx = this.speed * dt;
    if (alive) this.distance += dx;

    // mundo
    this.bg.scroll(dx);
    for (const o of this.obstacles) o.move(dx);
    for (const c of this.coins) c.move(dx);
    this.obstacles = this.obstacles.filter((o) => (o.right < -60 ? (o.destroy(), false) : true));
    this.coins = this.coins.filter((c) => {
      if (c.collected) return false; // su tween de recolección destruye la imagen
      if (c.x < -40) {
        c.destroy();
        return false;
      }
      return true;
    });

    if (alive) {
      this.nextSpawnIn -= dx;
      if (this.nextSpawnIn <= 0) this.spawn();
    }

    // jugadora
    const px = this.player.x;
    const overGap = this.obstacles.some((o) => o.holeContains(px));
    const stand = this.player.standingBox();
    const ceilingLow = this.obstacles.some((o) => o.kind === 'barrier' && overlap(stand, o.hitbox()!));
    const ev = this.player.update(dt, this.t, !overGap, ceilingLow);
    this.player.setRunSpeed(this.speed);
    if (ev.landed) this.puff(px, this.groundY, 3);
    if (ev.jumped && this.player.onGround === false) this.time.delayedCall(90, () => this.dog.hop());

    if (alive) this.checkCollisions();

    // perrito
    let hazard = Infinity;
    for (const o of this.obstacles) {
      if (o.kind === 'barrier') continue; // pasa por debajo
      const d = o.x - (this.dog.x + 20);
      if (d > -o.w && d < hazard) hazard = Math.max(0, d);
    }
    this.dog.update(dt, alive ? this.speed : this.speed * 0.5, hazard, this.magnetLeft > 0, this.t);

    // imán del perrito
    if (alive) {
      if (this.magnetLeft > 0) {
        this.magnetLeft -= dt;
      } else {
        this.magnetCooldown -= dt;
        if (this.magnetCooldown <= 0) {
          this.magnetLeft = D.magnetDuration;
          this.magnetCooldown = D.magnetEvery;
          sfx.bark();
          sfx.magnet();
          this.floatText(this.dog.x + 10, this.groundY - 100, '¡Imán!', '#ffd166');
        }
      }
    }

    // huesitos
    const pcx = px;
    const pcy = this.player.y - 55;
    const hudPos = { x: 40, y: layout().safeTop + 34 };
    for (const c of this.coins) {
      if (c.collected) continue;
      if (this.magnetLeft > 0 && alive) {
        const ddx = pcx - c.x;
        const ddy = pcy - c.y;
        const d = Math.hypot(ddx, ddy);
        if (d < D.magnetRadius) {
          const step = Math.min(d, D.magnetPull * dt);
          c.x += (ddx / d) * step + dx;
          c.y += (ddy / d) * step;
        }
      }
      c.update(dt);
      if (alive && Math.abs(c.x - pcx) < 34 && Math.abs(c.y - pcy) < 62) {
        if (c.kind === 'coin') {
          c.collect(this, hudPos.x, hudPos.y + 38);
          this.gold += 1;
          sfx.coin();
        } else {
          c.collect(this, hudPos.x, hudPos.y);
          this.bones += D.bonePoints;
          sfx.bone();
        }
        this.sparkle(c.x, c.y);
      }
    }

    // ganso
    if (alive) {
      this.gooseIn -= dt;
      if (this.gooseIn <= 0) {
        this.goose.appear(this.groundY, D.gooseStay);
        this.gooseIn = Phaser.Math.Between(D.gooseEveryMin, D.gooseEveryMax);
      }
    }
    this.goose.update(dt, this.t);

    this.updateHud();
  }

  // ================================================================ colisiones

  private checkCollisions() {
    const p = this.player;
    const box = p.hitbox();

    // hueco: si ya está bajo el nivel del suelo dentro del hueco, se cayó
    const inGap = this.obstacles.find((o) => o.kind === 'hole' && p.x > o.x && p.x < o.right);
    if (inGap && p.y > this.groundY + 6) {
      if (p.y > this.groundY + 40 || p.x + 12 > inGap.right) return this.kill('fall');
    }

    for (const o of this.obstacles) {
      if (o.kind === 'hole') continue;
      const hb = o.hitbox();
      if (!hb || !overlap(box, hb)) continue;
      if (o.kind === 'trampoline') {
        if (this.t - o.bouncedAt > 0.35 && (p.vy >= 0 || p.onGround)) {
          o.bouncedAt = this.t;
          p.bounce(1250);
          o.squash(this);
          sfx.bounce();
          this.puff(o.x + 50, this.groundY - 56, 4);
        }
        continue;
      }
      if (p.invincible > 0) continue;
      return this.kill('hit');
    }
  }

  private kill(kind: 'hit' | 'fall') {
    const p = this.player;
    p.die();
    this.savedSpeed = this.speed;
    this.tweens.addCounter({ from: this.speed, to: 0, duration: 350, onUpdate: (tw) => (this.speed = tw.getValue()) });
    if (kind === 'hit') {
      sfx.hit();
      this.cameras.main.shake(180, 0.008);
      p.setPose('hana_hit');
      p.sprite.setOrigin(0.5, 1);
      this.tweens.add({ targets: p, x: p.x - 50, duration: 450, ease: 'Cubic.easeOut' });
      this.tweens.add({
        targets: p,
        y: { from: p.y, to: p.y - 70 },
        duration: 220,
        yoyo: true,
        ease: 'Quad.easeOut',
        onComplete: () => (p.y = Math.min(p.y, this.groundY)),
      });
    } else {
      sfx.fall();
      p.setPose('hana_fall');
      this.tweens.add({ targets: p, y: this.groundY + 190, duration: 600, ease: 'Quad.easeIn' });
      this.tweens.add({ targets: p.sprite, alpha: 0, delay: 250, duration: 350 });
    }
    this.time.delayedCall(kind === 'hit' ? 850 : 650, () => (this.lives > 0 ? this.rescue(kind) : this.gameOver()));
  }

  private rescue(kind: 'hit' | 'fall') {
    this.lives--;
    const p = this.player;
    p.state = 'rescue';
    sfx.bark();
    // limpiar obstáculos cercanos
    this.obstacles = this.obstacles.filter((o) => {
      if (o.x < PLAYER_X + 420) {
        o.poof(this);
        return false;
      }
      return true;
    });
    this.puff(PLAYER_X, this.groundY, 6);
    this.floatText(PLAYER_X, this.groundY - 190, '¡Te tengo!', '#ffffff');

    // el perrito "jala" a Hana de vuelta
    p.setPose('hana_rescue');
    p.sprite.setAlpha(1);
    const startY = kind === 'fall' ? this.groundY + 120 : p.y;
    p.x = PLAYER_X;
    p.y = startY;
    this.dog.following = false;
    this.tweens.add({ targets: this.dog, x: PLAYER_X - 40, duration: 300, ease: 'Quad.easeOut' });
    this.tweens.add({
      targets: p,
      y: this.groundY - 40,
      duration: 500,
      ease: 'Back.easeOut',
      onComplete: () => {
        sfx.rescue();
        this.tweens.add({
          targets: p,
          y: this.groundY,
          duration: 200,
          onComplete: () => {
            p.revive(PLAYER_X);
            this.tweens.add({ targets: this.dog, x: DOG_X, duration: 500, ease: 'Quad.easeInOut', onComplete: () => (this.dog.following = true) });
            this.tweens.addCounter({
              from: 0,
              to: this.savedSpeed * D.rescueSpeedFactor,
              duration: 500,
              onUpdate: (tw) => (this.speed = tw.getValue()),
            });
            this.nextSpawnIn = Math.max(this.nextSpawnIn, 380);
          },
        });
      },
    });
  }

  private gameOver() {
    if (this.over) return;
    this.over = true;
    const meters = Math.floor(this.distance / D.pxPerMeter);
    const prev = load();
    const isRecord = meters > prev.best;
    save({ best: Math.max(prev.best, meters), bones: prev.bones + this.bones, gold: prev.gold + this.gold, runs: prev.runs + 1 });
    if (isRecord) sfx.record();
    else sfx.gameOver();
    this.scene.launch('GameOver', {
      meters,
      bones: this.bones,
      gold: this.gold,
      isRecord,
      best: Math.max(prev.best, meters),
      totalBones: prev.bones + this.bones,
      totalGold: prev.gold + this.gold,
    });
    this.scene.pause();
  }

  // ================================================================ efectos

  private puff(x: number, y: number, n: number) {
    for (let i = 0; i < n; i++) {
      const p = this.add
        .image(x + Phaser.Math.Between(-14, 14), y - 4, 'puff')
        .setScale((0.4 + Math.random() * 0.4) / TEX_RES * 2)
        .setDepth(DEPTH.fx);
      this.tweens.add({
        targets: p,
        x: p.x - 30 - Math.random() * 30,
        y: p.y - 10 - Math.random() * 16,
        alpha: 0,
        scale: p.scale * 1.6,
        duration: 380,
        onComplete: () => p.destroy(),
      });
    }
  }

  private sparkle(x: number, y: number) {
    for (let i = 0; i < 4; i++) {
      const s = this.add.image(x, y, 'spark').setScale(1 / TEX_RES).setTint(0xfff3b0).setDepth(DEPTH.fx);
      const a = (Math.PI * 2 * i) / 4 + Math.random();
      this.tweens.add({
        targets: s,
        x: x + Math.cos(a) * 26,
        y: y + Math.sin(a) * 26,
        alpha: 0,
        duration: 260,
        onComplete: () => s.destroy(),
      });
    }
  }

  private floatText(x: number, y: number, str: string, color: string) {
    const t = text(this, x, y, str, 28, color).setDepth(DEPTH.fx);
    this.tweens.add({ targets: t, y: y - 50, alpha: 0, duration: 1100, ease: 'Cubic.easeOut', onComplete: () => t.destroy() });
  }
}
