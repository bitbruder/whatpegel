# WhatPegel

Mobile-first Nuxt-3-App zur Anzeige aktueller Wasserstaende von WSV-Pegelstationen.

## Stack
- Nuxt 3
- Vue 3
- Bootstrap 5
- TypeScript
- Paketmanager: `pnpm`

## Datenquelle
Basis-URL:
- `https://www.pegelonline.wsv.de/webservices/rest-api/v2`

Verwendete Endpoints:
- `GET /stations.json?includeTimeseries=true&includeCurrentMeasurement=true`
- `GET /stations/{uuid}/W/measurements.json?start=P7D`

## Features
- Multi-Station-Auswahl (gleichzeitig mehrere Stationen anzeigen)
- Suche nach Stationen
- Favoriten pro Station (`localStorage` im Browser)
- Beim App-Start werden gespeicherte Favoriten automatisch vorausgewaehlt
- Fallback-Default ohne Favoriten: Mannheim (Rhein)
- Sparkline pro Station (Verlauf der letzten 7 Tage) links neben cm-Wert
- Anzeige von Station, zugehoerigem Fluss, Aktualisierungszeit und aktuellem Wasserstand
- Lade-, Fehler- und Empty-State

## Projektstruktur
- `nuxt.config.ts` Nuxt-Konfiguration inkl. Bootstrap-CSS-Einbindung
- `pages/index.vue` Haupt-UI (Suche, Auswahl, Liste)
- `composables/usePegel.ts` API-Logik, Auswahl, Favoriten, Historie
- `components/StationSparkline.vue` Sparkline-Rendering
- `types/pegel.ts` TypeScript-Typen
- `assets/css/main.css` App-Styling

## Entwicklung
1. Abhaengigkeiten installieren
```bash
pnpm install
```

2. Dev-Server starten
```bash
pnpm dev
```

3. Produktions-Build
```bash
pnpm build
```

4. Build lokal starten
```bash
pnpm preview
```

## Hinweise
- Pegelonline liefert Rohdaten; Messwerte koennen fehlen oder verzoegert sein.
- Die App zeigt nur Stationen mit verfuegbarem aktuellem Messwert an.
