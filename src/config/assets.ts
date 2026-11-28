/**
 * Sprites PNG/WebP del personaje. Para cambiar un dibujo basta con
 * reemplazar el archivo en public/assets (o regenerarlo con
 * art/tools/export_game_assets.py) y ajustar `height` si hace falta.
 *
 * height = alto en píxeles del mundo (el mundo mide 540 de ancho).
 */
export const SPRITES = {
  hana_idle_hips: { file: 'assets/hana_idle_hips.webp', height: 130 },
  hana_idle_wave: { file: 'assets/hana_idle_wave.webp', height: 132 },
  hana_jump_takeoff: { file: 'assets/hana_jump_takeoff.webp', height: 100 },
  hana_jump_peak: { file: 'assets/hana_jump_peak.webp', height: 125 },
  hana_fall: { file: 'assets/hana_fall.webp', height: 145 },
  hana_doublejump: { file: 'assets/hana_doublejump.webp', height: 100 },
  hana_slide: { file: 'assets/hana_slide.webp', height: 78 },
  hana_hit: { file: 'assets/hana_hit.webp', height: 118 },
  hana_rescue: { file: 'assets/hana_rescue.webp', height: 150 },
  hana_record: { file: 'assets/hana_record.webp', height: 165 },
  hana_gameover: { file: 'assets/hana_gameover.webp', height: 108 },
  dog_walk: { file: 'assets/dog_walk.webp', height: 66 },
  dog_jump: { file: 'assets/dog_jump.webp', height: 63 },
} as const;

export type SpriteKey = keyof typeof SPRITES;

/** Ciclo de correr (spritesheet horizontal). Ver public/assets/hana_run.json */
export const RUN_SHEET = {
  key: 'hana_run',
  file: 'assets/hana_run.webp',
  frameWidth: 175,
  frameHeight: 230,
  frames: 4,
  height: 128,
};

/** Galope de Micaela (spritesheet). height = alto del cuadro en px del mundo. */
export const DOG_RUN_SHEET = {
  key: 'dog_run',
  file: 'assets/dog_run.webp',
  frameWidth: 145,
  frameHeight: 133,
  frames: 4,
  height: 74,
};

/** Escala extra de Hana y el perrito en el juego (1 = alturas de arriba tal cual). */
export const CHAR_SCALE = 1.15;

/** Resolución de las texturas dibujadas por código (2 = nítidas en retina). */
export const TEX_RES = 2;

export const FONT = 'ui-rounded, "SF Pro Rounded", "Arial Rounded MT Bold", "Trebuchet MS", system-ui, sans-serif';
