import Phaser from 'phaser';
import { TEX_RES } from '../config/assets';

/**
 * Arte dibujado por código (Canvas 2D) para escenario, obstáculos, huesitos y ganso.
 * Cada textura tiene una clave; para usar un PNG en su lugar basta con cargar
 * un archivo con la misma clave en Boot y no llamar a su función aquí.
 */

type Ctx = CanvasRenderingContext2D;

function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function make(scene: Phaser.Scene, key: string, w: number, h: number, draw: (c: Ctx) => void) {
  if (scene.textures.exists(key)) return;
  const tex = scene.textures.createCanvas(key, Math.ceil(w * TEX_RES), Math.ceil(h * TEX_RES))!;
  const c = tex.getContext();
  c.scale(TEX_RES, TEX_RES);
  c.lineJoin = 'round';
  c.lineCap = 'round';
  draw(c);
  tex.refresh();
}

/** Dibuja algo tres veces (x-W, x, x+W) para que la textura se repita sin costura. */
function wrap(w: number, fn: (dx: number) => void) {
  fn(-w);
  fn(0);
  fn(w);
}

const OUT = '#3b2a1e';

function blob(c: Ctx, x: number, y: number, r: number, fill: string, stroke?: string, lw = 3) {
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fillStyle = fill;
  c.fill();
  if (stroke) {
    c.lineWidth = lw;
    c.strokeStyle = stroke;
    c.stroke();
  }
}

function roundRect(c: Ctx, x: number, y: number, w: number, h: number, r: number) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

// ---------------------------------------------------------------- escenario: ciudad

const W_BG = 540;

function sky(scene: Phaser.Scene) {
  make(scene, 'sky', 4, 256, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, '#6fc3f2');
    g.addColorStop(0.65, '#b8e3f6');
    g.addColorStop(1, '#ffe8c7');
    c.fillStyle = g;
    c.fillRect(0, 0, 4, 256);
  });
}

/** Siluetas de rascacielos lejanos. */
function skyline(scene: Phaser.Scene) {
  const H = 320;
  make(scene, 'bg_far', W_BG, H, (c) => {
    const r = rng(11);
    let x = 0;
    const blds: { x: number; w: number; h: number; spire: boolean }[] = [];
    while (x < W_BG) {
      const w = 34 + r() * 50;
      blds.push({ x, w, h: 110 + r() * 190, spire: r() > 0.8 });
      x += w + r() * 6;
    }
    blds.forEach((b) =>
      wrap(W_BG, (dx) => {
        c.fillStyle = '#a9bfe0';
        c.fillRect(b.x + dx, H - b.h, b.w, b.h);
        if (b.spire) c.fillRect(b.x + dx + b.w / 2 - 2, H - b.h - 30, 4, 30);
        c.fillStyle = '#c5d6ef';
        for (let wy = H - b.h + 12; wy < H - 10; wy += 18)
          for (let wx = b.x + 6; wx < b.x + b.w - 8; wx += 12) if (r() > 0.45) c.fillRect(wx + dx, wy, 5, 8);
      }),
    );
  });
}

const FACADES = ['#f4a261', '#e76f51', '#2a9d8f', '#e9c46a', '#8ab17d', '#b388eb', '#5fa8d3', '#f28482', '#84a59d'];
const MURAL = ['#ff4d6d', '#ffd166', '#06d6a0', '#118ab2', '#c77dff', '#ff9f1c'];

/** Edificios de colores con ventanas, puertas, toldos y murales. */
function buildings(scene: Phaser.Scene) {
  const H = 440;
  make(scene, 'bg_mid', W_BG, H, (c) => {
    const r = rng(23);
    let x = 0;
    const list: { x: number; w: number; h: number; col: string; awning: boolean; mural: boolean; shop: boolean }[] = [];
    let i = 0;
    while (x < W_BG - 40) {
      const w = Math.min(96 + r() * 50, W_BG - x);
      list.push({
        x,
        w,
        h: 220 + r() * 200,
        col: FACADES[(i * 4 + Math.floor(r() * 3)) % FACADES.length],
        awning: r() > 0.45,
        mural: r() > 0.6,
        shop: r() > 0.5,
      });
      x += w;
      i++;
    }
    list.forEach((b) =>
      wrap(W_BG, (dx) => {
        const bx = b.x + dx;
        const top = H - b.h;
        // fachada
        c.fillStyle = b.col;
        c.fillRect(bx, top, b.w, b.h);
        c.fillStyle = 'rgba(0,0,0,0.12)';
        c.fillRect(bx + b.w - 6, top, 6, b.h);
        // cornisa
        c.fillStyle = 'rgba(255,255,255,0.35)';
        c.fillRect(bx - 2, top, b.w + 4, 8);
        c.fillStyle = 'rgba(0,0,0,0.15)';
        c.fillRect(bx - 2, top + 8, b.w + 4, 3);
        // ventanas
        const cols = Math.max(2, Math.floor((b.w - 16) / 30));
        const gap = (b.w - cols * 18) / (cols + 1);
        for (let wy = top + 26; wy < H - 110; wy += 46) {
          for (let k = 0; k < cols; k++) {
            const wx = bx + gap + k * (18 + gap);
            c.fillStyle = '#ffffff';
            roundRect(c, wx - 2, wy - 2, 22, 30, 4);
            c.fill();
            c.fillStyle = r() > 0.3 ? '#9ed8f5' : '#ffe9a8';
            roundRect(c, wx, wy, 18, 26, 3);
            c.fill();
            c.fillStyle = 'rgba(255,255,255,0.7)';
            c.fillRect(wx + 3, wy + 3, 4, 10);
            if (r() > 0.75) {
              // maceta en la ventana
              c.fillStyle = '#b5651d';
              c.fillRect(wx - 2, wy + 26, 22, 5);
              blob(c, wx + 5, wy + 24, 4, '#43aa8b');
              blob(c, wx + 13, wy + 24, 4, '#ff6b9a');
            }
          }
        }
        // planta baja
        const gy = H - 96;
        if (b.mural) {
          // mural de colores (formas libres, sin letras)
          for (let m = 0; m < 6; m++) {
            c.fillStyle = MURAL[Math.floor(r() * MURAL.length)];
            c.beginPath();
            const mx = bx + 8 + r() * (b.w - 16);
            const my = gy + 10 + r() * 70;
            c.ellipse(mx, my, 12 + r() * 18, 8 + r() * 12, r() * 3, 0, Math.PI * 2);
            c.fill();
          }
          c.strokeStyle = '#ffffff';
          c.lineWidth = 3;
          c.beginPath();
          c.moveTo(bx + 10, gy + 60);
          c.bezierCurveTo(bx + b.w * 0.3, gy + 20, bx + b.w * 0.6, gy + 90, bx + b.w - 10, gy + 40);
          c.stroke();
        } else if (b.shop) {
          c.fillStyle = '#bfe6f7';
          c.fillRect(bx + 8, gy + 26, b.w - 50, 60);
          c.fillStyle = 'rgba(255,255,255,0.6)';
          c.fillRect(bx + 14, gy + 30, 8, 50);
        }
        // puerta
        c.fillStyle = '#6d4c41';
        roundRect(c, bx + b.w - 38, gy + 30, 26, 66, 4);
        c.fill();
        blob(c, bx + b.w - 17, gy + 64, 2, '#ffd166');
        // toldo a rayas
        if (b.awning) {
          const aw = b.w - 10;
          for (let s = 0; s < aw; s += 14) {
            c.fillStyle = (s / 14) % 2 ? '#ffffff' : b.col === '#e76f51' ? '#2a9d8f' : '#e63946';
            c.beginPath();
            c.moveTo(bx + 5 + s, gy + 4);
            c.lineTo(bx + 5 + Math.min(s + 14, aw), gy + 4);
            c.lineTo(bx + 5 + Math.min(s + 14, aw), gy + 22);
            c.arc(bx + 5 + s + 7, gy + 22, 7, 0, Math.PI);
            c.closePath();
            c.fill();
          }
        }
      }),
    );
  });
}

/** Postes de luz, arbolitos en maceta e hidrantes sobre la banqueta. */
function streetProps(scene: Phaser.Scene) {
  const H = 190;
  make(scene, 'bg_near', W_BG, H, (c) => {
    const lamp = (x: number) => {
      c.fillStyle = '#2f4858';
      c.fillRect(x - 3, 30, 6, H - 30);
      c.fillRect(x - 8, H - 10, 16, 10);
      c.beginPath();
      c.moveTo(x, 34);
      c.quadraticCurveTo(x + 4, 14, x + 22, 16);
      c.lineWidth = 5;
      c.strokeStyle = '#2f4858';
      c.stroke();
      c.fillStyle = '#2f4858';
      roundRect(c, x + 12, 14, 22, 10, 4);
      c.fill();
      blob(c, x + 23, 27, 6, '#fff3b0');
    };
    const tree = (x: number) => {
      c.fillStyle = '#8d6e63';
      c.fillRect(x - 3, H - 80, 6, 60);
      blob(c, x - 14, H - 92, 18, '#43aa8b');
      blob(c, x + 14, H - 90, 17, '#43aa8b');
      blob(c, x, H - 108, 22, '#52b788');
      c.fillStyle = '#9c6644';
      roundRect(c, x - 18, H - 26, 36, 26, 5);
      c.fill();
      c.fillStyle = '#b07d56';
      c.fillRect(x - 20, H - 28, 40, 6);
    };
    wrap(W_BG, (dx) => {
      lamp(60 + dx);
      tree(200 + dx);
      lamp(330 + dx);
      tree(460 + dx);
    });
  });
}

/** Banqueta + guarnición + calle (se repite horizontal y verticalmente). */
function ground(scene: Phaser.Scene) {
  const W = 256;
  const H = 520;
  make(scene, 'ground', W, H, (c) => {
    const r = rng(5);
    // calle
    const g = c.createLinearGradient(0, 60, 0, H);
    g.addColorStop(0, '#555a64');
    g.addColorStop(1, '#3a3e46');
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
    for (let i = 0; i < 140; i++) {
      c.fillStyle = r() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.12)';
      c.fillRect(r() * W, 64 + r() * (H - 64), 2, 2);
    }
    // línea amarilla discontinua
    c.fillStyle = '#ffd166';
    roundRect(c, 20, 170, 80, 10, 5);
    c.fill();
    roundRect(c, 148, 170, 80, 10, 5);
    c.fill();
    // banqueta
    c.fillStyle = '#ddd7cd';
    c.fillRect(0, 0, W, 46);
    c.fillStyle = '#efeae2';
    c.fillRect(0, 0, W, 5);
    c.strokeStyle = '#bdb6aa';
    c.lineWidth = 2;
    for (let x = 0; x <= W; x += 64) {
      c.beginPath();
      c.moveTo(x, 5);
      c.lineTo(x - 10, 46);
      c.stroke();
    }
    c.beginPath();
    c.moveTo(0, 24);
    c.lineTo(W, 24);
    c.stroke();
    // guarnición
    c.fillStyle = '#a8a39b';
    c.fillRect(0, 46, W, 12);
    c.fillStyle = '#8c877f';
    c.fillRect(0, 56, W, 6);
  });
}

// ---------------------------------------------------------------- obstáculos de ciudad

/** Banca de parque (baja y ancha → saltar). */
function bench(scene: Phaser.Scene) {
  make(scene, 'bench', 124, 70, (c) => {
    c.lineWidth = 3;
    c.strokeStyle = OUT;
    // patas de hierro
    c.fillStyle = '#2f4858';
    [14, 100].forEach((x) => {
      roundRect(c, x, 34, 10, 34, 3);
      c.fill();
      c.stroke();
    });
    // respaldo
    for (let i = 0; i < 2; i++) {
      roundRect(c, 6, 4 + i * 13, 112, 10, 4);
      c.fillStyle = '#e07a3f';
      c.fill();
      c.stroke();
    }
    // asiento
    roundRect(c, 2, 32, 120, 12, 5);
    c.fillStyle = '#f08a4b';
    c.fill();
    c.stroke();
    c.fillStyle = 'rgba(255,255,255,0.35)';
    c.fillRect(10, 34, 100, 3);
    // brazos
    c.strokeStyle = '#2f4858';
    c.lineWidth = 5;
    c.beginPath();
    c.moveTo(8, 32);
    c.quadraticCurveTo(4, 22, 12, 20);
    c.moveTo(116, 32);
    c.quadraticCurveTo(120, 22, 112, 20);
    c.stroke();
  });
}

/** Bote de basura grande (alto → saltar con todo). */
function bin(scene: Phaser.Scene) {
  make(scene, 'bin', 72, 112, (c) => {
    c.lineWidth = 3;
    c.strokeStyle = OUT;
    // cuerpo
    c.beginPath();
    c.moveTo(10, 26);
    c.lineTo(62, 26);
    c.lineTo(58, 108);
    c.lineTo(14, 108);
    c.closePath();
    c.fillStyle = '#2a9d8f';
    c.fill();
    c.stroke();
    c.strokeStyle = '#1f7a70';
    c.lineWidth = 3;
    [24, 36, 48].forEach((x) => {
      c.beginPath();
      c.moveTo(x, 36);
      c.lineTo(x - (x - 36) * 0.1, 98);
      c.stroke();
    });
    c.fillStyle = 'rgba(255,255,255,0.25)';
    c.fillRect(14, 30, 6, 72);
    // basura asomando
    c.fillStyle = '#ffd166';
    c.beginPath();
    c.ellipse(26, 16, 10, 5, -0.5, 0, Math.PI * 2);
    c.fill();
    blob(c, 46, 16, 7, '#e5e5e5', OUT, 2);
    // tapa
    c.lineWidth = 3;
    c.strokeStyle = OUT;
    roundRect(c, 4, 18, 64, 12, 5);
    c.fillStyle = '#23867a';
    c.fill();
    c.stroke();
    roundRect(c, 28, 12, 16, 7, 3);
    c.fill();
    c.stroke();
    // mosquita
    blob(c, 58, 4, 2.5, OUT);
    c.fillStyle = 'rgba(255,255,255,0.8)';
    c.beginPath();
    c.ellipse(56, 1, 3, 2, -0.5, 0, Math.PI * 2);
    c.fill();
  });
}

/** Viga de obra a rayas colgando de cadenas (baja → deslizarse). */
function barrier(scene: Phaser.Scene) {
  make(scene, 'barrier', 170, 58, (c) => {
    c.lineWidth = 3;
    c.strokeStyle = OUT;
    roundRect(c, 4, 6, 162, 30, 6);
    c.save();
    c.clip();
    for (let x = -30; x < 180; x += 24) {
      c.fillStyle = '#ffb703';
      c.beginPath();
      c.moveTo(x, 6);
      c.lineTo(x + 12, 6);
      c.lineTo(x + 42, 36);
      c.lineTo(x + 30, 36);
      c.closePath();
      c.fill();
    }
    c.restore();
    c.fillStyle = 'rgba(0,0,0,0)';
    roundRect(c, 4, 6, 162, 30, 6);
    c.stroke();
    // letrero de precaución colgando
    c.beginPath();
    c.moveTo(85, 36);
    c.lineTo(101, 56);
    c.lineTo(69, 56);
    c.closePath();
    c.fillStyle = '#ffd166';
    c.fill();
    c.stroke();
    c.fillStyle = OUT;
    c.fillRect(83.5, 42, 3, 7);
    c.fillRect(83.5, 51, 3, 3);
  });
  make(scene, 'chain', 14, 32, (c) => {
    c.strokeStyle = '#8d99ae';
    c.lineWidth = 3;
    c.beginPath();
    c.ellipse(7, 8, 4, 7, 0, 0, Math.PI * 2);
    c.stroke();
    c.strokeStyle = '#6c7a91';
    c.beginPath();
    c.moveTo(7, 15);
    c.lineTo(7, 25);
    c.stroke();
    c.strokeStyle = '#8d99ae';
    c.beginPath();
    c.ellipse(7, 26, 2, 6, 0, 0, Math.PI * 2);
    c.stroke();
  });
}

/** Cono naranja (decoración junto a las alcantarillas abiertas). */
function cone(scene: Phaser.Scene) {
  make(scene, 'cone', 34, 44, (c) => {
    c.lineWidth = 2.5;
    c.strokeStyle = OUT;
    c.beginPath();
    c.moveTo(17, 2);
    c.lineTo(29, 38);
    c.lineTo(5, 38);
    c.closePath();
    c.fillStyle = '#ff7b00';
    c.fill();
    c.stroke();
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.moveTo(12, 18);
    c.lineTo(22, 18);
    c.lineTo(24, 25);
    c.lineTo(10, 25);
    c.closePath();
    c.fill();
    roundRect(c, 1, 36, 32, 7, 3);
    c.fillStyle = '#ff7b00';
    c.fill();
    c.stroke();
  });
}

/** Trampolín (rebota alto, no hace daño). */
function trampoline(scene: Phaser.Scene) {
  make(scene, 'trampoline', 100, 60, (c) => {
    c.lineWidth = 3;
    c.strokeStyle = OUT;
    // patas
    c.strokeStyle = '#2f4858';
    c.lineWidth = 5;
    c.beginPath();
    c.moveTo(14, 24);
    c.lineTo(8, 58);
    c.moveTo(86, 24);
    c.lineTo(92, 58);
    c.moveTo(50, 28);
    c.lineTo(50, 58);
    c.stroke();
    // resortes
    c.strokeStyle = '#adb5bd';
    c.lineWidth = 2;
    for (let x = 14; x <= 86; x += 12) {
      c.beginPath();
      c.moveTo(x, 18);
      c.lineTo(x + 3, 22);
      c.lineTo(x - 3, 25);
      c.lineTo(x, 29);
      c.stroke();
    }
    // lona
    c.lineWidth = 3;
    c.strokeStyle = OUT;
    c.beginPath();
    c.ellipse(50, 16, 48, 12, 0, 0, Math.PI * 2);
    c.fillStyle = '#4361ee';
    c.fill();
    c.stroke();
    c.beginPath();
    c.ellipse(50, 15, 36, 7, 0, 0, Math.PI * 2);
    c.fillStyle = '#1b1f3b';
    c.fill();
    c.fillStyle = 'rgba(255,255,255,0.3)';
    c.beginPath();
    c.ellipse(40, 12, 14, 3, -0.1, 0, Math.PI * 2);
    c.fill();
  });
}

// ---------------------------------------------------------------- objetos

function bone(scene: Phaser.Scene) {
  make(scene, 'bone', 40, 22, (c) => {
    c.lineWidth = 2.5;
    c.strokeStyle = '#8a6a4a';
    c.fillStyle = '#fffaf0';
    c.beginPath();
    c.arc(8, 7, 5.5, 0, Math.PI * 2);
    c.arc(8, 15, 5.5, 0, Math.PI * 2);
    c.arc(32, 7, 5.5, 0, Math.PI * 2);
    c.arc(32, 15, 5.5, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.fillRect(8, 7, 24, 8);
    c.beginPath();
    c.moveTo(9, 6.5);
    c.lineTo(31, 6.5);
    c.moveTo(9, 15.5);
    c.lineTo(31, 15.5);
    c.stroke();
    c.fillStyle = '#fffaf0';
    blob(c, 8, 7, 4, '#fffaf0');
    blob(c, 8, 15, 4, '#fffaf0');
    blob(c, 32, 7, 4, '#fffaf0');
    blob(c, 32, 15, 4, '#fffaf0');
    c.fillRect(8, 8, 24, 6);
    c.fillStyle = 'rgba(255,255,255,0.9)';
    c.fillRect(12, 8.5, 10, 2);
  });
}

/** Moneda dorada con estrella (la moneda "rara"). */
function goldCoin(scene: Phaser.Scene) {
  make(scene, 'coin', 34, 34, (c) => {
    blob(c, 17, 17, 15, '#e09f00', '#8a5a00', 2.5);
    blob(c, 17, 16, 12.5, '#ffc93c');
    c.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const rr = i % 2 ? 3.6 : 8;
      c.lineTo(17 + Math.cos(a) * rr, 16.5 + Math.sin(a) * rr);
    }
    c.closePath();
    c.fillStyle = '#fff3b0';
    c.fill();
    c.strokeStyle = '#d18f00';
    c.lineWidth = 1.5;
    c.stroke();
    c.fillStyle = 'rgba(255,255,255,0.8)';
    c.beginPath();
    c.ellipse(11, 9, 3, 1.6, -0.7, 0, Math.PI * 2);
    c.fill();
  });
}

function goose(scene: Phaser.Scene) {
  const draw = (wingUp: boolean) => (c: Ctx) => {
    c.lineWidth = 3;
    c.strokeStyle = OUT;
    // patas colgando con el juguete
    c.strokeStyle = '#e08a1e';
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(52, 70);
    c.lineTo(50, 84);
    c.moveTo(62, 70);
    c.lineTo(64, 84);
    c.stroke();
    // juguete: pelota de colores
    blob(c, 57, 90, 10, '#ff4d6d', OUT, 2.5);
    c.fillStyle = '#ffd166';
    c.beginPath();
    c.arc(57, 90, 10, -0.6, 0.9);
    c.lineTo(57, 90);
    c.fill();
    c.strokeStyle = OUT;
    c.lineWidth = 2.5;
    c.beginPath();
    c.arc(57, 90, 10, 0, Math.PI * 2);
    c.stroke();
    // ala de atrás
    c.lineWidth = 3;
    c.strokeStyle = OUT;
    c.fillStyle = '#dfe4ea';
    c.beginPath();
    if (wingUp) {
      c.moveTo(50, 48);
      c.quadraticCurveTo(30, 4, 70, 8);
      c.quadraticCurveTo(66, 36, 64, 50);
    } else {
      c.moveTo(50, 52);
      c.quadraticCurveTo(34, 86, 72, 78);
      c.quadraticCurveTo(68, 62, 66, 52);
    }
    c.closePath();
    c.fill();
    c.stroke();
    // cuerpo
    c.beginPath();
    c.ellipse(56, 56, 34, 20, -0.1, 0, Math.PI * 2);
    c.fillStyle = '#ffffff';
    c.fill();
    c.stroke();
    // cola
    c.beginPath();
    c.moveTo(90, 50);
    c.lineTo(104, 42);
    c.lineTo(100, 58);
    c.closePath();
    c.fill();
    c.stroke();
    // cuello y cabeza (mirando a la izquierda: hacia Hana)
    c.beginPath();
    c.moveTo(34, 50);
    c.quadraticCurveTo(18, 40, 22, 22);
    c.lineTo(34, 22);
    c.quadraticCurveTo(32, 38, 44, 46);
    c.fill();
    c.stroke();
    blob(c, 26, 20, 12, '#ffffff', OUT);
    // pico
    c.fillStyle = '#ff9f1c';
    c.beginPath();
    c.moveTo(16, 16);
    c.lineTo(0, 22);
    c.lineTo(16, 27);
    c.closePath();
    c.fill();
    c.stroke();
    // ojo enojado
    blob(c, 23, 17, 3, OUT);
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(17, 10);
    c.lineTo(30, 13);
    c.stroke();
    // ala de adelante
    c.fillStyle = '#f1f3f5';
    c.beginPath();
    if (wingUp) {
      c.moveTo(48, 50);
      c.quadraticCurveTo(46, 10, 84, 14);
      c.quadraticCurveTo(76, 40, 72, 54);
    } else {
      c.moveTo(48, 54);
      c.quadraticCurveTo(52, 92, 86, 80);
      c.quadraticCurveTo(76, 64, 72, 54);
    }
    c.closePath();
    c.fill();
    c.stroke();
  };
  make(scene, 'goose0', 108, 104, draw(true));
  make(scene, 'goose1', 108, 104, draw(false));
}

function fx(scene: Phaser.Scene) {
  make(scene, 'spark', 16, 16, (c) => {
    const g = c.createRadialGradient(8, 8, 0, 8, 8, 8);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 16, 16);
  });
  make(scene, 'puff', 24, 24, (c) => blob(c, 12, 12, 11, 'rgba(214,180,140,0.9)'));
  make(scene, 'aura', 140, 140, (c) => {
    const g = c.createRadialGradient(70, 70, 10, 70, 70, 70);
    g.addColorStop(0, 'rgba(255,230,120,0.75)');
    g.addColorStop(0.6, 'rgba(255,210,80,0.3)');
    g.addColorStop(1, 'rgba(255,210,80,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 140, 140);
  });
  make(scene, 'firefly', 12, 12, (c) => {
    const g = c.createRadialGradient(6, 6, 0, 6, 6, 6);
    g.addColorStop(0, 'rgba(255,255,190,1)');
    g.addColorStop(1, 'rgba(255,240,120,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 12, 12);
  });
}

export function createTextures(scene: Phaser.Scene) {
  sky(scene);
  skyline(scene);
  buildings(scene);
  streetProps(scene);
  ground(scene);
  bench(scene);
  bin(scene);
  barrier(scene);
  cone(scene);
  trampoline(scene);
  bone(scene);
  goldCoin(scene);
  goose(scene);
  fx(scene);
}
