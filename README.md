# Hana Runner 🏃‍♀️🐶

Endless runner casual para iPhone, hecho como PWA. Hana y su perrita Boston terrier, Micaela, persiguen a un ganso gruñón que se robó el juguete favorito de Micaela.

## Cómo se juega

| Gesto | Acción |
|---|---|
| Tocar | Saltar |
| Tocar otra vez en el aire | Doble salto (con giro) |
| Deslizar hacia abajo | Barrida (en el aire: cae rápido y se barre al aterrizar) |
| Teclado | Espacio/↑ saltar · ↓ barrida · P pausa |

- **Huesitos 🦴**: premio común (filas y arcos).
- **Monedas doradas ⭐**: premio raro: en la cima de algunos arcos, encima de los trampolines y en filas altas que piden doble salto. Ambos se guardan para la tienda de la fase 2.
- **Imán del perrito 🧲**: cada 18 s el perrito atrae los huesitos cercanos durante 6 s.
- **Segunda vida 🐶❤️**: una vez por partida, si Hana choca o se cae, el perrito la rescata.
- **Obstáculos de ciudad**: bancas y botes de basura (saltar), vigas de obra colgando (barrerse), alcantarillas abiertas (saltar).
- **Trampolines**: rebotan muy alto y devuelven el doble salto.

## Desarrollo

```bash
npm install
npm run dev      # http://localhost:5173 (también expuesto en la red local)
npm run build    # genera dist/ con service worker y manifest
npm run preview  # sirve dist/ para probar la versión final
```

### Probar en el iPhone por red local

1. Mac y iPhone en la misma Wi-Fi.
2. `npm run dev`: Vite muestra una URL `Network: http://192.168.x.x:5173`.
3. Ábrela en Safari en el iPhone.

> El service worker (offline) y "Añadir a pantalla de inicio" en modo app completa necesitan HTTPS, así que para probar la instalación usa la versión publicada (abajo).

### Publicar

Cada push a `main` despliega automáticamente con GitHub Actions a **GitHub Pages** (`.github/workflows/deploy.yml`). El proyecto usa `base: './'`, así que funciona en cualquier subcarpeta. También se puede subir `dist/` tal cual a Netlify o Vercel.

### Instalar en el iPhone

1. Abrir la URL publicada en **Safari**.
2. Botón compartir → **Añadir a pantalla de inicio**.
3. Abrir desde el ícono: pantalla completa, sin barras de Safari, y funciona sin internet después de la primera carga.

## Estructura

```
src/
  main.ts                 Phaser + resize + pausa al salir + desbloqueo de audio
  config/difficulty.ts    ★ todos los números del gameplay (velocidad, salto, obstáculos…)
  config/assets.ts        sprites PNG/WebP y su tamaño en pantalla
  scenes/                 Boot, Menu, Game, GameOver, Shop
  entities/               Player, Dog, Goose, Obstacle, Coin
  systems/                textures (arte por código: ciudad, obstáculos, premios, ganso), background (parallax),
                          audio (Web Audio), storage (localStorage), viewport, ui
art/
  raw/                    imágenes originales de Higgsfield (fondo verde)
  tools/                  scripts Python para recortar y exportar sprites/íconos/splash
public/
  assets/ icons/ splash/  archivos generados por art/tools/export_game_assets.py
```

### Por qué Phaser 3

Escenas, loader, animaciones por spritesheet, tweens y un renderer WebGL que mantiene 60 fps en iPhone sin escribir esa infraestructura a mano. La física es propia (más simple y predecible que Arcade para un runner: coyote time, buffer de salto y hitboxes ajustadas).

### Cambiar el arte

- **Personajes**: pon las nuevas imágenes (fondo verde) en `art/raw/`, luego:
  ```bash
  python3 -m venv .venv && .venv/bin/pip install pillow numpy
  .venv/bin/python art/tools/export_game_assets.py .
  ```
  Ajusta alturas en `src/config/assets.ts` si hace falta.
- **Escenario / obstáculos / premios / ganso**: se dibujan en `src/systems/textures.ts`. Para usar un PNG, cárgalo en `BootScene` con la misma clave (`bench`, `bin`, `barrier`, `trampoline`, `bone`, `coin`, `goose0`…) y quita su función de dibujo.
- **Ícono**: reemplaza `art/icon_source.jpg` y vuelve a correr el script.

## Roadmap

- [x] MVP: mecánicas, zona Ciudad, perrito (imán + segunda vida), ganso, PWA instalable
- [x] Dos premios: huesitos y monedas doradas
- [x] Animación de galope y salto de Micaela
- [ ] Más zonas (tejados, cielo de nubes) con transición
- [ ] Tienda (ropa, collares), 3 perritos desbloqueables, misiones
