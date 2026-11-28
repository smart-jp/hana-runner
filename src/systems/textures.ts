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

// ---------------------------------------------------------------- escenario

export const FOREST = {
  skyTop: '#7ec8f0',
  skyBottom: '#d9f3e4',
  W: 540,
};

function sky(scene: Phaser.Scene) {
  make(scene, 'sky', 4, 256, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, FOREST.skyTop);
    g.addColorStop(0.75, '#bfe7f2');
    g.addColorStop(1, FOREST.skyBottom);
    c.fillStyle = g;
    c.fillRect(0, 0, 4, 256);
  });
}

function farHills(scene: Phaser.Scene) {
  const W = FOREST.W;
  const H = 300;
  make(scene, 'far_hills', W, H, (c) => {
    const r = rng(7);
    // colinas lejanas
    c.fillStyle = '#a9d9c4';
    c.beginPath();
    c.moveTo(0, H);
    for (let x = 0; x <= W; x += 10) {
      const y = 150 + Math.sin((x / W) * Math.PI * 4) * 30 + Math.sin((x / W) * Math.PI * 2) * 25;
      c.lineTo(x, y);
    }
    c.lineTo(W, H);
    c.fill();
    // pinos lejanos
    const trees = Array.from({ length: 16 }, () => ({ x: r() * W, h: 60 + r() * 60, base: 170 + r() * 50 }));
    trees.forEach((t) =>
      wrap(W, (dx) => {
        c.fillStyle = '#86c3a8';
        c.beginPath();
        c.moveTo(t.x + dx, t.base - t.h);
        c.lineTo(t.x + dx - t.h * 0.32, t.base);
        c.lineTo(t.x + dx + t.h * 0.32, t.base);
        c.fill();
      }),
    );
    c.fillStyle = '#8cc7a9';
    c.fillRect(0, 220, W, H - 220);
  });
}

function midTrees(scene: Phaser.Scene) {
  const W = FOREST.W;
  const H = 420;
  make(scene, 'mid_trees', W, H, (c) => {
    const r = rng(42);
    const trees = Array.from({ length: 6 }, (_, i) => ({
      x: (i + 0.3 + r() * 0.4) * (W / 6),
      w: 18 + r() * 14,
      top: 120 + r() * 90,
      cr: 55 + r() * 30,
      hue: r(),
    }));
    trees.forEach((t) =>
      wrap(W, (dx) => {
        const x = t.x + dx;
        // tronco
        c.fillStyle = '#7a5236';
        c.strokeStyle = '#4d3322';
        c.lineWidth = 3;
        c.beginPath();
        c.moveTo(x - t.w / 2, H);
        c.lineTo(x - t.w / 2 + 3, t.top);
        c.lineTo(x + t.w / 2 - 3, t.top);
        c.lineTo(x + t.w / 2, H);
        c.closePath();
        c.fill();
        c.stroke();
        // copa
        const greens = t.hue > 0.5 ? ['#3f8f55', '#4fa865', '#63bd75'] : ['#3a8452', '#479c5f', '#5bb26d'];
        const cy = t.top - t.cr * 0.3;
        blob(c, x - t.cr * 0.55, cy + 10, t.cr * 0.7, greens[0]);
        blob(c, x + t.cr * 0.55, cy + 14, t.cr * 0.68, greens[0]);
        blob(c, x, cy - t.cr * 0.25, t.cr * 0.85, greens[1]);
        blob(c, x - t.cr * 0.2, cy - t.cr * 0.45, t.cr * 0.45, greens[2]);
      }),
    );
    // hongos brillantes al pie
    for (let i = 0; i < 7; i++) {
      const x = r() * W;
      const s = 6 + r() * 6;
      wrap(W, (dx) => {
        c.fillStyle = '#f4ead5';
        c.fillRect(x + dx - s * 0.25, H - s * 1.2, s * 0.5, s * 1.2);
        c.fillStyle = r() > 0.5 ? '#ff9ec7' : '#b39dff';
        c.beginPath();
        c.ellipse(x + dx, H - s * 1.2, s, s * 0.6, 0, Math.PI, 0);
        c.fill();
      });
    }
  });
}

function nearBush(scene: Phaser.Scene) {
  const W = FOREST.W;
  const H = 70;
  make(scene, 'near_bush', W, H, (c) => {
    const r = rng(99);
    const bushes = Array.from({ length: 7 }, () => ({ x: r() * W, r: 18 + r() * 16 }));
    bushes.forEach((b) =>
      wrap(W, (dx) => {
        blob(c, b.x + dx - b.r * 0.7, H - b.r * 0.6, b.r * 0.8, '#2f7a44');
        blob(c, b.x + dx + b.r * 0.7, H - b.r * 0.55, b.r * 0.75, '#2f7a44');
        blob(c, b.x + dx, H - b.r * 0.9, b.r, '#3c9152');
        blob(c, b.x + dx - b.r * 0.25, H - b.r * 1.2, b.r * 0.35, '#56ad69');
      }),
    );
    // florecitas
    for (let i = 0; i < 12; i++) {
      const x = r() * W;
      const y = H - 8 - r() * 30;
      const col = ['#ffd166', '#ff8fab', '#ffffff'][Math.floor(r() * 3)];
      wrap(W, (dx) => blob(c, x + dx, y, 3, col));
    }
  });
}

function ground(scene: Phaser.Scene) {
  const W = 256;
  const H = 520;
  make(scene, 'ground', W, H, (c) => {
    const r = rng(3);
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#9b6a43');
    g.addColorStop(0.4, '#835634');
    g.addColorStop(1, '#5e3c24');
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
    // piedritas
    for (let i = 0; i < 40; i++) {
      const x = r() * W;
      const y = 40 + r() * (H - 50);
      const s = 2 + r() * 5;
      wrap(W, (dx) => {
        c.fillStyle = r() > 0.5 ? '#6e4a30' : '#ad7d55';
        c.beginPath();
        c.ellipse(x + dx, y, s * 1.3, s, 0, 0, Math.PI * 2);
        c.fill();
      });
    }
    // pasto
    c.fillStyle = '#5cb85c';
    c.fillRect(0, 0, W, 18);
    c.fillStyle = '#4aa34c';
    c.fillRect(0, 16, W, 6);
    for (let x = 0; x < W; x += 8) {
      c.fillStyle = '#5cb85c';
      c.beginPath();
      c.arc(x + 4, 20, 5, 0, Math.PI);
      c.fill();
    }
    c.fillStyle = '#7fd27a';
    for (let x = 0; x < W; x += 12) {
      c.beginPath();
      c.moveTo(x, 4);
      c.lineTo(x + 3, -2);
      c.lineTo(x + 6, 4);
      c.fill();
    }
    c.fillStyle = '#7fd27a';
    c.fillRect(0, 0, W, 4);
  });
}

// ---------------------------------------------------------------- obstáculos

function log(scene: Phaser.Scene) {
  make(scene, 'log', 92, 64, (c) => {
    // tronco caído visto de lado, con el corte mirando a la jugadora
    c.lineWidth = 3;
    c.strokeStyle = OUT;
    roundRect(c, 4, 10, 74, 50, 14);
    c.fillStyle = '#8a5a35';
    c.fill();
    c.stroke();
    c.strokeStyle = '#6b4327';
    c.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      c.beginPath();
      c.moveTo(14 + i * 14, 18 + (i % 2) * 4);
      c.lineTo(22 + i * 14, 50 - (i % 2) * 6);
      c.stroke();
    }
    c.beginPath();
    c.ellipse(72, 35, 16, 25, 0, 0, Math.PI * 2);
    c.fillStyle = '#e0b07a';
    c.fill();
    c.lineWidth = 3;
    c.strokeStyle = OUT;
    c.stroke();
    c.strokeStyle = '#b5824e';
    c.lineWidth = 2;
    [10, 5].forEach((rr) => {
      c.beginPath();
      c.ellipse(72, 35, rr * 0.65, rr, 0, 0, Math.PI * 2);
      c.stroke();
    });
    // musgo
    blob(c, 24, 12, 9, '#5cb85c');
    blob(c, 36, 10, 7, '#6cc76a');
  });
}

function stump(scene: Phaser.Scene) {
  make(scene, 'stump', 74, 114, (c) => {
    c.lineWidth = 3;
    c.strokeStyle = OUT;
    c.beginPath();
    c.moveTo(4, 112);
    c.quadraticCurveTo(14, 100, 14, 80);
    c.lineTo(16, 14);
    c.lineTo(58, 14);
    c.lineTo(60, 80);
    c.quadraticCurveTo(60, 100, 70, 112);
    c.closePath();
    c.fillStyle = '#80522f';
    c.fill();
    c.stroke();
    c.strokeStyle = '#5e3a20';
    c.lineWidth = 2;
    [26, 37, 48].forEach((x) => {
      c.beginPath();
      c.moveTo(x, 24);
      c.lineTo(x + 1, 100);
      c.stroke();
    });
    c.beginPath();
    c.ellipse(37, 14, 22, 9, 0, 0, Math.PI * 2);
    c.fillStyle = '#e3b47c';
    c.fill();
    c.lineWidth = 3;
    c.strokeStyle = OUT;
    c.stroke();
    c.strokeStyle = '#b5824e';
    c.lineWidth = 1.5;
    c.beginPath();
    c.ellipse(37, 14, 12, 5, 0, 0, Math.PI * 2);
    c.stroke();
    // hongo pequeñito decorativo
    c.fillStyle = '#f4ead5';
    c.fillRect(54, 60, 5, 10);
    c.fillStyle = '#ff7a7a';
    c.beginPath();
    c.ellipse(56.5, 60, 9, 6, 0, Math.PI, 0);
    c.fill();
  });
}

function branch(scene: Phaser.Scene) {
  make(scene, 'branch', 160, 50, (c) => {
    c.lineWidth = 3;
    c.strokeStyle = OUT;
    roundRect(c, 6, 14, 148, 26, 13);
    c.fillStyle = '#7a4d2c';
    c.fill();
    c.stroke();
    c.strokeStyle = '#5e3a20';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(20, 27);
    c.lineTo(140, 27);
    c.stroke();
    // hojas colgando
    const leaves = [18, 40, 62, 86, 108, 132];
    leaves.forEach((x, i) => {
      c.save();
      c.translate(x, 40);
      c.rotate((i % 2 ? 0.3 : -0.3) as number);
      c.beginPath();
      c.ellipse(0, 6, 7, 11, 0, 0, Math.PI * 2);
      c.fillStyle = i % 2 ? '#4fa865' : '#3f8f55';
      c.fill();
      c.restore();
    });
    blob(c, 30, 14, 9, '#5cb85c');
    blob(c, 120, 13, 10, '#6cc76a');
  });
  make(scene, 'vine', 14, 64, (c) => {
    c.strokeStyle = '#3f7d3c';
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(7, 0);
    c.quadraticCurveTo(11, 16, 7, 32);
    c.quadraticCurveTo(3, 48, 7, 64);
    c.stroke();
    c.fillStyle = '#5cb85c';
    c.beginPath();
    c.ellipse(11, 20, 4, 6, 0.6, 0, Math.PI * 2);
    c.fill();
    c.beginPath();
    c.ellipse(3, 50, 4, 6, -0.6, 0, Math.PI * 2);
    c.fill();
  });
}

function mushroom(scene: Phaser.Scene) {
  make(scene, 'mushroom', 92, 78, (c) => {
    c.lineWidth = 3;
    c.strokeStyle = OUT;
    roundRect(c, 33, 38, 26, 38, 9);
    c.fillStyle = '#f6ecd6';
    c.fill();
    c.stroke();
    c.beginPath();
    c.moveTo(4, 44);
    c.quadraticCurveTo(6, 2, 46, 2);
    c.quadraticCurveTo(86, 2, 88, 44);
    c.quadraticCurveTo(46, 54, 4, 44);
    c.closePath();
    c.fillStyle = '#ff5a5f';
    c.fill();
    c.stroke();
    [
      [26, 22, 7],
      [52, 14, 6],
      [68, 30, 6],
      [42, 34, 4],
    ].forEach(([x, y, r]) => blob(c, x, y, r, '#ffffff'));
    // carita feliz
    blob(c, 40, 56, 2.5, OUT);
    blob(c, 52, 56, 2.5, OUT);
    c.strokeStyle = OUT;
    c.lineWidth = 2;
    c.beginPath();
    c.arc(46, 60, 4, 0.2, Math.PI - 0.2);
    c.stroke();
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
  farHills(scene);
  midTrees(scene);
  nearBush(scene);
  ground(scene);
  log(scene);
  stump(scene);
  branch(scene);
  mushroom(scene);
  bone(scene);
  goose(scene);
  fx(scene);
}
