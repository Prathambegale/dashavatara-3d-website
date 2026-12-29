# Dashavatara in 3D
A scroll-driven 3D website about the ten avatars of Lord Vishnu, from Matsya to Kalki, built with Three.js.
Each avatar appears first, and the companions of that age join as you scroll.

## Run it
It is a static site with no build step. Opening `index.html` directly will not work, because the browser has to
load the 3D models from a server. From this folder run:

    python3 -m http.server 8000

Then open http://localhost:8000. To put it online, upload the whole folder to any web host.
The models, skies and textures are about 125 MB in total and load one chapter at a time.

## Files

- `index.html` page and styles
- `js/data.js` the story text (for each avatar: who enters, and the lines told while they are on screen)
- `js/scenes.js` the ten worlds: sky, light, camera path, who stands where
- `js/materials.js` skin, gold, silk, hair and stone shaders
- `models/*.glb` one file per character or prop. Height is in metres, feet at y = 0, facing +z
- `js/photo.js` photo skies, photo light and scanned ground
- `js/live.js` breathing, glances, hand movement and blinking
- `tex/` shared textures, `pano/` photographed skies

## Credits
MakeHuman base bodies, skin photos and hair (CC0). Poly Haven skies, ground, rocks, trees and plants (CC0).
Microsoft Rocketbox horse and cow, Copyright (c) Microsoft Corporation, MIT License (see LICENSE-ROCKETBOX.md).

## Replacing a character
To replace a character, save the new model under the same name, for example `models/rama.glb`.
A model from Meshy, Tripo or Blender keeps its own textures. The site scales it to height, puts its feet on the ground
and gives it the same burning-gold entrance. It should face forward (+z) and be under about 10 MB.
