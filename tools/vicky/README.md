# Vicky am Tresen

Die Zeichnung entsteht aus Code, damit man jedes Detail ändern kann. Koordinaten = Pixel des ursprünglichen Bilds.

- `kit.py` Werkzeuge: Tuschelinien, Flächen, Haarsträhnen
- `scene.py` Hintergrund (Bogen, Tisch, Obst, Kochbuch), setzt alles zusammen: `python3 scene.py bild.svg 2`
- `vicky.py` die Figur; das freigegebene Standbild
- `anim.py` bewegliche Teile: Trinkarm in jeder Haltung, Mundformen, Lider
- `layers.py` zerlegt alles in Ebenen und schreibt `src/vickyArt.ts` und `src/vickyStill.ts`

Nach jeder Änderung (braucht Pillow und Playwright mit Chromium):

    cd tools/vicky && NODE_PATH=$(npm root -g) python3 layers.py ../../src

Die Bewegung selbst steht in `src/vickyRig.ts` (Gliederpuppe und Regie), gemalt wird sie von `src/vickyGL.ts`,
eingebunden in `src/VickyScene.web.tsx`. Prüfen: `npm test` (test/vicky.test.ts).
