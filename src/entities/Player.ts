import Phaser from 'phaser';
import { DIFFICULTY as D } from '../config/difficulty';
import { CHAR_SCALE, RUN_SHEET, SPRITES, SpriteKey } from '../config/assets';
import { DEPTH } from '../systems/background';
import { sfx } from '../systems/audio';

export type PlayerState = 'run' | 'air' | 'slide' | 'dead' | 'rescue';

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface PlayerEvents {
  jumped?: boolean;
  landed?: boolean;
}

/** Hana: salto con coyote time + buffer, doble salto, deslizarse, fast-fall. */
export class Player {
  readonly sprite: Phaser.GameObjects.Sprite;
  x: number;
  y: number;
  vy = 0;
  state: PlayerState = 'run';
  onGround = true;
  invincible = 0;

  private groundY: number;
  private lastGroundAt = 0;
  private bufferUntil = -1;
  private usedFirstJump = false;
  private doubleAvailable = true;
  private slideTimer = 0;
  private slideQueued = false;
  private firstJumpAt = -10;
  private pose: SpriteKey | 'run' = 'run';
  private spinUntil = 0;
  private landPoseUntil = 0;
  private sx = 1;
  private sy = 1;
  private now = 0;

  constructor(scene: Phaser.Scene, x: number, groundY: number) {
    this.x = x;
    this.y = groundY;
    this.groundY = groundY;
    this.sprite = scene.add.sprite(x, groundY, RUN_SHEET.key, 0).setOrigin(0.5, 1).setDepth(DEPTH.player);
    this.setPose('run');
  }

  // ------------------------------------------------------------ input

  requestJump() {
    if (this.state === 'dead' || this.state === 'rescue') return;
    this.bufferUntil = this.now + D.jumpBuffer;
  }

  requestSlide() {
    if (this.state === 'dead' || this.state === 'rescue') return;
    this.bufferUntil = -1;
    // swipe que empezó como tap: el salto apenas comenzó, lo anulamos
    if (this.state === 'air' && this.now - this.firstJumpAt < 0.13 && this.doubleAvailable) {
      this.y = this.groundY;
      this.vy = 0;
      this.land(false);
      this.startSlide();
      return;
    }
    if (this.onGround) this.startSlide();
    else {
      this.vy = Math.max(this.vy, D.fastFallVelocity);
      this.slideQueued = true;
    }
  }

  // ------------------------------------------------------------ update

  /**
   * @param hasGround ¿hay suelo bajo los pies en x? (false sobre un hueco)
   * @param ceilingLow ¿hay una rama baja encima? (mantiene la barrida)
   */
  update(dt: number, now: number, hasGround: boolean, ceilingLow: boolean): PlayerEvents {
    this.now = now;
    const ev: PlayerEvents = {};
    if (this.invincible > 0) {
      this.invincible -= dt;
      this.sprite.setAlpha(this.invincible > 0 ? (Math.floor(now * 14) % 2 ? 0.35 : 1) : 1);
    }
    if (this.state === 'dead' || this.state === 'rescue') {
      this.applyVisual(dt);
      return ev;
    }

    // ¿perdimos el suelo? (caminar sobre un hueco)
    if (this.onGround && !hasGround) {
      this.onGround = false;
      this.state = 'air';
      this.lastGroundAt = now;
    }

    // salto (con buffer + coyote time)
    if (this.bufferUntil >= now) {
      const canFirst = this.onGround || (!this.usedFirstJump && now - this.lastGroundAt <= D.coyoteTime);
      if (canFirst) {
        this.doJump(D.jumpVelocity, false);
        ev.jumped = true;
      } else if (this.doubleAvailable && this.state === 'air') {
        this.doJump(D.doubleJumpVelocity, true);
        ev.jumped = true;
      }
    }

    // barrida
    if (this.state === 'slide') {
      this.slideTimer -= dt;
      if (this.slideTimer <= 0 && !ceilingLow) this.endSlide();
    }

    // física vertical
    if (!this.onGround) {
      this.vy += D.gravity * dt;
      this.y += this.vy * dt;
      if (this.vy >= 0 && hasGround && this.y >= this.groundY && this.y - this.vy * dt <= this.groundY + 2) {
        this.y = this.groundY;
        this.land(true);
        ev.landed = true;
      }
    }

    this.updatePose(now);
    this.applyVisual(dt);
    return ev;
  }

  private doJump(v: number, isDouble: boolean) {
    this.bufferUntil = -1;
    if (this.state === 'slide') this.endSlide();
    this.vy = -v;
    this.onGround = false;
    this.state = 'air';
    this.slideQueued = false;
    if (isDouble) {
      this.doubleAvailable = false;
      this.spinUntil = this.now + 0.38;
      sfx.doubleJump();
    } else {
      this.usedFirstJump = true;
      this.firstJumpAt = this.now;
      sfx.jump();
    }
    this.sx = 0.88;
    this.sy = 1.12;
  }

  private land(effects: boolean) {
    this.onGround = true;
    this.vy = 0;
    this.state = 'run';
    this.usedFirstJump = false;
    this.doubleAvailable = true;
    this.lastGroundAt = this.now;
    if (effects) {
      this.sx = 1.12;
      this.sy = 0.88;
      this.landPoseUntil = this.now + 0.07;
      sfx.land();
    }
    if (this.slideQueued) {
      this.slideQueued = false;
      this.startSlide();
    }
  }

  private startSlide() {
    if (this.state !== 'slide') sfx.slide();
    this.state = 'slide';
    this.slideTimer = D.slideDuration;
  }

  private endSlide() {
    this.state = this.onGround ? 'run' : 'air';
  }

  /** Rebote de hongo: salto alto y recupera el doble salto. */
  bounce(v: number) {
    if (this.state === 'slide') this.endSlide();
    this.vy = -v;
    this.onGround = false;
    this.state = 'air';
    this.usedFirstJump = true;
    this.doubleAvailable = true;
    this.slideQueued = false;
    this.sx = 0.85;
    this.sy = 1.18;
  }

  // ------------------------------------------------------------ muerte / rescate

  die() {
    this.state = 'dead';
    this.slideQueued = false;
    this.bufferUntil = -1;
  }

  revive(x: number) {
    this.x = x;
    this.y = this.groundY;
    this.vy = 0;
    this.onGround = true;
    this.state = 'run';
    this.usedFirstJump = false;
    this.doubleAvailable = true;
    this.invincible = D.rescueInvincible;
    this.sprite.setRotation(0);
    this.setPose('run');
  }

  // ------------------------------------------------------------ hitbox

  hitbox(): Rect {
    const h = this.state === 'slide' ? D.playerSlideHitH : D.playerHitH;
    return { x: this.x - D.playerHitW / 2, y: this.y - h, w: D.playerHitW, h };
  }

  /** Hitbox de pie (para saber si una rama obliga a seguir agachada). */
  standingBox(): Rect {
    return { x: this.x - D.playerHitW / 2, y: this.y - D.playerHitH, w: D.playerHitW, h: D.playerHitH };
  }

  // ------------------------------------------------------------ visual

  setPose(p: SpriteKey | 'run') {
    if (p === this.pose && this.sprite.anims) {
      if (p !== 'run' || this.sprite.anims.isPlaying) return;
    }
    this.pose = p;
    if (p === 'run') {
      this.sprite.play('hana-run', true);
    } else {
      this.sprite.stop();
      this.sprite.setTexture(p);
    }
  }

  private baseScale() {
    if (this.pose === 'run') return (RUN_SHEET.height * CHAR_SCALE) / RUN_SHEET.frameHeight;
    return (SPRITES[this.pose].height * CHAR_SCALE) / this.sprite.frame.height;
  }

  private updatePose(now: number) {
    if (this.state === 'slide') return this.setPose('hana_slide');
    if (this.state === 'run') return this.setPose(now < this.landPoseUntil ? 'hana_jump_takeoff' : 'run');
    if (this.state === 'air') {
      if (now < this.spinUntil) return this.setPose('hana_doublejump');
      return this.setPose(this.vy < -120 ? 'hana_jump_peak' : 'hana_fall');
    }
  }

  setRunSpeed(speed: number) {
    if (this.sprite.anims) this.sprite.anims.timeScale = Phaser.Math.Clamp(speed / 380, 0.85, 1.6);
  }

  private applyVisual(dt: number) {
    // squash & stretch vuelve a 1 suavemente
    const k = Math.min(1, dt * 14);
    this.sx += (1 - this.sx) * k;
    this.sy += (1 - this.sy) * k;
    const s = this.baseScale();
    this.sprite.setScale(s * this.sx, s * this.sy);
    this.sprite.x = this.x;
    this.sprite.y = this.y;
    if (this.state === 'air' && this.now < this.spinUntil) {
      this.sprite.setRotation(((this.spinUntil - this.now) / 0.38) * -Math.PI * 2);
      this.sprite.setOrigin(0.5, 0.6);
      this.sprite.y = this.y - 58;
    } else if (this.state !== 'dead') {
      this.sprite.setRotation(0);
      this.sprite.setOrigin(0.5, 1);
    }
  }
}
