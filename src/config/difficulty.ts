/**
 * Todos los números que afectan cómo se siente el juego están aquí.
 * Unidades: píxeles del mundo (el mundo mide 540 de ancho) y segundos.
 */
export const DIFFICULTY = {
  // ---- velocidad ----
  startSpeed: 330, // px/s al empezar
  maxSpeed: 640, // tope
  accel: 5.5, // px/s que se suman cada segundo

  // ---- salto ----
  gravity: 2700,
  jumpVelocity: 1000, // primer salto (altura ≈ v²/2g ≈ 185 px)
  doubleJumpVelocity: 900,
  fastFallVelocity: 1500, // swipe abajo en el aire
  coyoteTime: 0.1, // s de gracia después de dejar el suelo
  jumpBuffer: 0.14, // s que se recuerda un tap antes de aterrizar

  // ---- deslizarse ----
  slideDuration: 0.65,
  swipeMinDistance: 28, // px de pantalla (CSS) hacia abajo para contar como swipe
  swipeMaxTime: 0.35,

  // ---- hitboxes (más chicas que el dibujo = más justo) ----
  playerHitW: 34,
  playerHitH: 116,
  playerSlideHitH: 48,
  obstacleInset: 8,

  // ---- generación de obstáculos ----
  /** espacio mínimo entre patrones = speed * reactionTime + minGapExtra */
  reactionTime: 0.62,
  minGapExtra: 110,
  randomGapExtra: 220,
  /** distancia (m) a partir de la cual aparece cada tipo de patrón */
  unlockAt: {
    bench: 0,
    bonesLine: 0,
    barrier: 40,
    goldHigh: 60,
    holeSmall: 80,
    trampoline: 120,
    bin: 160,
    holeBig: 260,
    benchPair: 330,
    barrierAfterBin: 420,
  } as Record<string, number>,

  // ---- premios ----
  bonePoints: 1,
  /** probabilidad de que el premio del centro de un arco sea moneda dorada */
  goldInArcChance: 0.35,

  // ---- habilidades del perrito ----
  magnetEvery: 18, // s entre imanes
  magnetDuration: 6,
  magnetRadius: 280,
  magnetPull: 950, // px/s
  secondLives: 1, // por partida
  rescueInvincible: 2.0,
  rescueSpeedFactor: 0.85,

  // ---- ganso ----
  gooseEveryMin: 20,
  gooseEveryMax: 32,
  gooseStay: 3.2,

  // ---- zonas (MVP: solo ciudad) ----
  zoneLength: 75, // s por zona (para la fase 2)

  /** metros = px recorridos / pxPerMeter */
  pxPerMeter: 40,
};

export type Difficulty = typeof DIFFICULTY;
