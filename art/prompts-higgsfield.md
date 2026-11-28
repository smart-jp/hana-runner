# Prompts Higgsfield — Hana Runner

Referencias: `art/reference/5.webp` (hoja de personaje, rizos sueltos) + `art/reference/6.webp` (perfil).
Una pose por imagen, mismo seed por animación, fondo verde #00FF00 para recortar.

## Bloque base Hana (rizos sueltos)

```
Same character as the reference image. Hana, a cheerful 5-year-old girl with toddler-like chibi proportions: big round head, short body, short chubby legs, about 3 heads tall. Warm tan skin, big brown eyes with long lashes, rosy cheeks, small smile. Dark brown voluminous long curly hair, loose and flowing behind her, curls bouncing with movement. Outfit: cropped black leather biker jacket with silver zippers, black top, flared leopard-print mini skirt, slouchy black knit leg warmers, black-and-white low-top skate sneakers. 2D mobile game character sprite, painted cartoon illustration style, clean bold outline, simplified textures, readable silhouette at small size, hair volume kept compact so the face stays visible, side view facing right, full body, centered, solid flat chroma green background (#00FF00), no ground shadow, no text, no other characters. Single character, one single pose only, strict side profile, not a turnaround, not a character sheet, no multiple views. Hair always loose, no pigtails, no ponytails, no hair ties.
```

Referencia: usar UNA sola figura de perfil (no la hoja de 4 vistas), si no el modelo copia el formato de turnaround.

## Poses (`[BASE]` + línea)

### Correr (4 cuadros)
- `[BASE] Running cycle frame 1 of 4: right leg forward heel touching ground, left arm swinging forward with fist, curls bouncing up, determined happy smile.`
- `[BASE] Running cycle frame 2 of 4: passing pose, right foot under the body, left knee lifting, body slightly higher, curls settling down.`
- `[BASE] Running cycle frame 3 of 4: left leg forward heel touching ground, right arm swinging forward with fist, curls bouncing up.`
- `[BASE] Running cycle frame 4 of 4: both feet off the ground mid-stride, leaning forward, hair streaming behind her, skirt fluttering, joyful face.`

### Salto (3 cuadros)
- `[BASE] Jump takeoff: crouched with knees bent, arms swung back, ready to spring, excited face, hair falling forward slightly.`
- `[BASE] Jump peak: body stretched upward, one fist raised high, knees tucked, open-mouth laugh, curls floating weightless around her head.`
- `[BASE] Falling: arms out to the sides for balance, legs apart ready to land, surprised happy face, curls flying upward.`

### Doble salto
- `[BASE] Mid-air forward somersault, curled into a ball, eyes squeezed shut with a big grin, curls swirling around her, small sparkle stars.`

### Deslizarse
- `[BASE] Baseball-style slide: low to the ground leaning back, one leg extended forward, one hand on the ground behind, hair streaming back, dust puff at her sneakers, playful focused face. Wide and low silhouette, total height half of standing height.`

### Golpe
- `[BASE] Bonk reaction: knocked backward, arms flailing, hair messy and puffed out, dizzy swirl eyes, cartoon stars circling her head, comedic not scary.`

### Rescate del perrito
- `[BASE] Being pulled back up: one arm stretched up and behind as if her jacket sleeve is tugged, legs dangling, curls hanging down, relieved grateful smile.`

### Menú / idle
- `[BASE] Idle: standing confidently, hands on hips, proud smile, curls resting on her shoulders.`
- `[BASE] Idle variant: waving with one hand, eyes closed happy smile, slight head tilt, curls bouncing.`

### Game over / récord
- `[BASE] Game over: sitting on the ground cross-legged, pouting with puffy cheeks, arms crossed, cute not sad.`
- `[BASE] New record: jumping with both fists up, huge open smile, hair exploding outward with joy, confetti around her.`

## Boston terrier

```
Same dog as the reference image. A small chubby Boston terrier puppy, black and white coat with white blaze down the face and white chest, huge upright bat ears with pink insides, big round shiny brown eyes, flat short snout, tongue out happy grin, pink collar with a heart-shaped tag. 2D mobile game sprite, painted cartoon illustration style, clean bold outline, side view facing right, full body, centered, solid flat chroma green background (#00FF00), no shadow, no text.
```

Poses: galope 4 cuadros (`front legs reaching forward, back legs pushed back, ears flopping back`…), `jumping with all four paws tucked`, `sitting idle tilting head curiously`, `biting and tugging upward on something above, determined face`, `magnet power: sitting proudly with a glowing golden aura`.

### Perrito corriendo (galope, 4 cuadros)

Referencia: `art/raw/dog_walk.webp`. Mismo bloque base del perrito + una línea por imagen. Añade `no white outline border, single dog only, strict side view facing right`.

- `Gallop frame 1 of 4: front legs stretched far forward, back legs stretched far back, body long and low, ears flopping back, tongue out happy.`
- `Gallop frame 2 of 4: all four legs gathered under the body, back slightly arched, ears up, mid-air bounce.`
- `Gallop frame 3 of 4: front paws touching the ground, back legs lifted behind, body tilted forward, ears bouncing.`
- `Gallop frame 4 of 4: back paws pushing off the ground, front legs lifting, body rising, collar heart tag swinging.`
- Extra: `Dog jumping: all four paws tucked, ears flying up, excited face.`
