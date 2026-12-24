"""Baut die Web-Version als eine einzige HTML-Datei (für das Claude-Artefakt).

Vorher: npx expo export --platform web
Dann:   python3 scripts/build-artifact.py  -> dist/restekueche-app.html
Im Web nutzt die App src/claude.web.ts (Claude über die Artefakt-Laufzeit, kein API-Schlüssel).
"""
import base64, glob, re

js = open(glob.glob('dist/_expo/static/js/web/index-*.js')[0], encoding='utf-8').read()
USED = ['InstrumentSerif_400Regular.', 'InstrumentSerif_400Regular_Italic.', 'Lora_400Regular.',
        'Lora_400Regular_Italic.', 'Lora_600SemiBold.', 'Lora_700Bold.', 'GreatVibes_400Regular.']
for path in sorted(set(re.findall(r'"(/assets/[^"]+\.ttf)"', js))):
    if any(path.split('/')[-1].startswith(u) for u in USED):
        data = base64.b64encode(open('dist' + path, 'rb').read()).decode()
        js = js.replace('"' + path + '"', '"data:font/ttf;base64,' + data + '"')
js = js.replace('</script', '<\\/script')
# iPhone: die Tastatur verkleinert nur die sichtbare Fläche (visualViewport), nicht die Seite.
# Ohne Anpassung liegt der Fuß mit „Weiter“ hinter der Tastatur und lässt sich nicht erreichen.
FIT = ('<script>(function(){var v=window.visualViewport;if(!v)return;var d=document.documentElement;'
       'function fit(){var h=Math.round(v.height)+"px";d.style.height=h;'
       'if(window.scrollY||v.offsetTop)window.scrollTo(0,0);}'
       'v.addEventListener("resize",fit);v.addEventListener("scroll",fit);'
       'window.addEventListener("orientationchange",function(){setTimeout(fit,300);});fit();})();</script>\n')
# kurze Beschreibung, damit Claude die App wiederfindet (nicht sichtbar)
SEARCH = ('Koch-App für Reste: Man trägt ein, was noch im Kühlschrank ist, wählt Laune, Küche und Zeit und bekommt passende Rezepte, '
          'mit Kochmodus, Weckern und eigenem Kochbuch. Gestaltet wie ein Kochbuch in Creme und Tomatenrot, '
          'auf der Startseite steht eine gezeichnete, animierte Köchin am Tresen. Auch: Rezeptfinder, Resteverwertung, Kühlschrank-App.')
page = ('<meta charset="utf-8">\n<title>Vicky’s Resteküche</title>\n<meta name="claude:search" content="' + SEARCH + '">\n<meta name="claude:viewport-fit-sides" content="cover">\n'
        '<style>html{padding:0!important}html,body{height:100%;background:#F7F0DC;overflow:hidden;overscroll-behavior:none}'
        '#root{display:flex;height:100%;flex:1}</style>\n'
        '<div id="root"></div>\n' + FIT + '<script>\n' + js + '\n</script>\n')
open('dist/restekueche-app.html', 'w', encoding='utf-8').write(page)
print('dist/restekueche-app.html', len(page) // 1024, 'KB')
