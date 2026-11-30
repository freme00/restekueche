# Resteküche

iPhone-App (Expo / React Native): Du trägst ein, was an Essen noch übrig ist, wählst eine Küchenrichtung (asiatisch, italienisch, …) und bekommst passende Rezepte.

- **Rezepte von Claude**, wenn in den Einstellungen (Zahnrad) ein Anthropic API-Schlüssel hinterlegt ist. Sonst und bei Fehlern: eingebaute Sammlung mit 18 Rezepten.
- **Basics** (Salz, Pfeffer, Öl, Zucker, Mehl) gelten standardmäßig als vorhanden, per Schalter abschaltbar.
- **Speichern nur lokal**: Vorräte und Filter in AsyncStorage, API-Schlüssel verschlüsselt in SecureStore.

## Auf dem iPhone starten (Expo Go, ohne Apple-Developer-Account)

Voraussetzungen: ein Mac oder PC mit [Node.js](https://nodejs.org) (Version 20 oder neuer) und die App **Expo Go** aus dem App Store auf dem iPhone. Computer und iPhone im selben WLAN.

```bash
git clone https://github.com/freme00/restekueche.git
cd restekueche
npm install
npx expo start
```

Im Terminal erscheint ein QR-Code. Öffne die **Kamera-App** auf dem iPhone, scanne den Code und tippe auf den Hinweis „In Expo Go öffnen“. Die App lädt dann auf dem Handy. Änderungen am Code erscheinen sofort.

Klappt die Verbindung nicht (z. B. im Firmen- oder Uni-WLAN), starte mit `npx expo start --tunnel`.

## KI-Rezepte einschalten

1. API-Schlüssel erstellen: https://platform.claude.com/settings/keys (Anfragen werden pro Nutzung abgerechnet, eine Anfrage kostet wenige Cent).
2. In der App oben rechts auf das Zahnrad tippen, Schlüssel einfügen, Speichern.

Der Schlüssel liegt nur auf deinem Gerät. Für eine App, die du an andere weitergibst, sollte die KI-Anfrage später über einen eigenen kleinen Server laufen, damit der Schlüssel nicht in der App steckt.

## Entwicklung

```bash
npm run typecheck   # TypeScript prüfen
npm test            # Tests für die Rezeptsuche
```

Aufbau:
- `App.tsx`: Oberfläche
- `src/recipes.ts`: Küchenrichtungen, eingebaute Rezepte, Zutaten-Abgleich
- `src/claude.ts`: Anfrage an Claude (strukturierte JSON-Antwort)
- `src/storage.ts`: lokales Speichern
