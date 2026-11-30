"""Baut die Web-Version als eine einzige HTML-Datei (für das Claude-Artefakt).

Vorher: EXPO_OFFLINE=1 npx expo install react-dom react-native-web @expo/metro-runtime
        npx expo export --platform web
Dann:   python3 scripts/build-artifact.py  -> dist/restekueche-app.html
Im Web nutzt die App src/claude.web.ts (Claude über die Artefakt-Laufzeit, kein API-Schlüssel).
"""
import base64, glob, re

js = open(glob.glob('dist/_expo/static/js/web/index-*.js')[0]).read()
USED = ['InstrumentSerif_400Regular.', 'InstrumentSerif_400Regular_Italic.', 'Lora_400Regular.',
        'Lora_400Regular_Italic.', 'Lora_600SemiBold.', 'Lora_700Bold.']
for path in sorted(set(re.findall(r'"(/assets/[^"]+\.ttf)"', js))):
    if any(path.split('/')[-1].startswith(u) for u in USED):
        data = base64.b64encode(open('dist' + path, 'rb').read()).decode()
        js = js.replace('"' + path + '"', '"data:font/ttf;base64,' + data + '"')
js = js.replace('</script', '<\\/script')
page = ('<title>Resteküche</title>\n<meta name="claude:viewport-fit-sides" content="cover">\n'
        '<style>html,body{height:100%;background:#F7F0DC}body{overflow:hidden}'
        '#root{display:flex;height:100%;flex:1;max-width:520px;margin:0 auto;box-shadow:0 0 0 1px #e6dcc2}</style>\n'
        '<div id="root"></div>\n<script>\n' + js + '\n</script>\n')
open('dist/restekueche-app.html', 'w').write(page)
print('dist/restekueche-app.html', len(page) // 1024, 'KB')
