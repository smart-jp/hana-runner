const KEY = 'hana-runner-v1';

export interface SaveData {
  best: number; // metros
  bones: number; // huesitos acumulados (para la tienda)
  gold: number; // monedas doradas acumuladas
  muted: boolean;
  runs: number;
}

const defaults: SaveData = { best: 0, bones: 0, gold: 0, muted: false, runs: 0 };

let cache: SaveData | null = null;

export function load(): SaveData {
  if (cache) return cache;
  try {
    const raw = localStorage.getItem(KEY);
    cache = { ...defaults, ...(raw ? JSON.parse(raw) : {}) };
  } catch {
    cache = { ...defaults };
  }
  return cache!;
}

export function save(patch: Partial<SaveData>) {
  const data = { ...load(), ...patch };
  cache = data;
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    /* modo privado: seguimos en memoria */
  }
  return data;
}
