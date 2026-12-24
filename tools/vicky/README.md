# Vicky am Tresen und beim Schneiden

Beide Zeichnungen entstehen aus Code, damit man jedes Detail ändern kann. Koordinaten = Pixel des ursprünglichen Bilds.

Zeichnen:

- `kit.py` Werkzeuge: Tuschelinien, Flächen, Haarsträhnen
- `scene.py` Hintergrund (Bogen, Tisch, Obst, Kochbuch), setzt alles zusammen: `python3 scene.py bild.svg 2`
- `vicky.py` die Figur am Tresen (Startseite); das freigegebene Standbild
- `anim.py` bewegliche Teile: Trinkarm in jeder Haltung, Mundformen, Lider
- `schneiden.py` Vicky beim Schneiden (Ladebildschirm), dieselbe Figur mit anderen Armen: `python3 schneiden.py bild.svg 2`
- `biegen.py` dreht den Kopf im Standbild mit derselben Formel wie `src/puppet.ts`

In Ebenen zerlegen (`ebenen.py` ist das gemeinsame Werkzeug dafür):

- `layers.py` am Tresen, schreibt `src/vickyArt.ts` und `src/vickyStill.ts`
- `layers_cut.py` beim Schneiden, schreibt `src/cuttingArt.ts` und `src/cuttingStill.ts`

Nach jeder Änderung (braucht Pillow und Playwright mit Chromium):

    cd tools/vicky && NODE_PATH=$(npm root -g) python3 layers.py ../../src && NODE_PATH=$(npm root -g) python3 layers_cut.py ../../src

Bewegen:

- `src/puppet.ts` die Gliederpuppe: Kopf, Rumpf, Atmen, Blinzeln, alles was nachschwingt
- `src/vickyRig.ts` und `src/cuttingRig.ts` Arme, Requisiten und Regie der beiden Zeichnungen
- `src/puppetGL.ts` malt die Puppe mit WebGL, `src/PuppetStage.web.tsx` ist ihre Bühne
- eingebunden in `src/VickyScene.web.tsx` und `src/CuttingScene.web.tsx`; ohne Browser zeigen `VickyScene.tsx` und `CuttingScene.tsx` das Standbild

Prüfen: `npm test` (test/vicky.test.ts).
