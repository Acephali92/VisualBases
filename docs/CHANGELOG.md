# Changelog

Format angelehnt an [Keep a Changelog](https://keepachangelog.com/de/1.1.0/).

## [Unreleased] – Audit-Nachzug: Import robust, Sicherheit (2026-12-19)

Offene Punkte aus dem [Audit 2026-12-19](audit-2026-12-19.md) (N1, N2 und die Lehre aus K4).

### Geändert
- **Korrekturen, die visualbases.org selbst übernommen hat, blockieren den Import nicht mehr.** Steht der Wert eines Claims schon so in `bases.json` (bei `remove`: ist er schon weg), meldet die Validierung jetzt die Warnung `claim-obsolete` statt des Fehlers `claim-apply`. Vorher hätte genau das den wöchentlichen Import gestoppt, etwa wenn visualbases.org auf eine Rückfrage hin Sarajevo oder Kabul korrigiert. Das Ergebnis ist in beiden Fällen dasselbe. Neu ist der Fehler `claim-duplicate` für dieselbe Aussage in zwei angenommenen Claims.
- **Tests hängen nicht mehr an einzelnen Einträgen von visualbases.org.** Die namentlich geprüften Beispiele (Argentia, Büchel, Lualualei, BA 188, Creech, Koblenz → Büchel …) laufen auf 24 Einträgen, die am 2026-12-19 eingefroren wurden (`src/lib/fixtures/frozen-records.json`), mit den echten Claims und Recherchen. Am Live-Bestand prüfen die Tests nur noch Regeln, die für jeden Bestand gelten müssen. Gegenprobe im Probelauf: geänderte Merkmale, Positionen und Status bei allen 24 Einträgen sowie von der Quelle selbst korrigierte Claims lassen alle Tests grün.
- **Fehlgeschlagener Daten-Import öffnet ein Issue** („Daten-Import fehlgeschlagen“, weitere Fehlschläge kommentieren es). Der Import war vier Wochen lang unbemerkt gescheitert.

### Behoben (nach dem Merge)
- **Ein PR konnte den Deploy von `main` abbrechen.** Alle Läufe von „CI & Deploy“ teilten sich die Concurrency-Gruppe `pages` mit `cancel-in-progress`. Der Dependabot-PR, eine Minute nach dem Merge von #21 geöffnet, brach so den Produktions-Deploy ab. PR-Läufe brechen jetzt nur ältere Läufe desselben PRs ab; Deploys reihen sich ein.
- **Dependabot schlägt nur noch Patch- und Minor-Updates vor.** Hauptversionen der Actions ändern Verhalten, das die PR-Prüfung nicht abdeckt (Recherche- und Daten-Workflow laufen nur planmäßig).

### Sicherheit
- **Content-Security-Policy** als Meta-Tag (GitHub Pages sendet keine Header). In der App sind nur eigene Skripte erlaubt; Verbindungen gehen nur an die Satellitenkacheln (EOX) und an Nominatim. Auf den statischen Seiten (`b/`, `c/`, `404.html`) ist jedes Inline-Skript nur über seinen Hash erlaubt. Geprüft: Smoke-Test, Worker, Service Worker, Satellitenkacheln, Weiterleitung, Entwicklungsserver.
- **GitHub Actions auf Commit-Hashes festgelegt**, mit Versionskommentar; Dependabot schlägt monatlich Updates vor (`.github/dependabot.yml`). Die Hashes sind dieselben Commits, auf die die bisherigen Tags zeigen.
- **Abhängigkeiten aktualisiert (M1):** `npm audit` meldet 0 Lücken (vorher 7, davon 2 kritisch im Entwicklungsserver von Vite). Patch- und Minor-Updates, unter anderem vite 8.4.4, svelte 5.62, maplibre-gl 6.23, vitest, svelte-check, sharp und axe-core. `glob` 15 für `workbox-build` per `overrides`; der von npm vorgeschlagene Fix wäre ein Downgrade von `vite-plugin-pwa` gewesen. Die Precache-Liste des Service Workers ist unverändert.

### Performance
- **Englische Texte werden nachgeladen.** Svelte ab 5.58 vergrößert den App-Kern um 6–10 KB und hätte das Budget von 130 KB gesprengt. Das englische Wörterbuch (21 KB) wird deshalb erst bei Bedarf geladen: vor dem Start für englische Browser, sonst beim Umschalten. Fehlt die Datei (offline, veraltete Version), bleibt die Seite durchgehend deutsch, auch im `lang`-Attribut. App-Kern 127 → 115 KB.
- **Budgetprüfung misst den echten App-Kern:** den Einstieg und alle Chunks, die `index.html` vorlädt, nicht nur `index-*.js`. Sonst wäre ein abgespaltener Kern unbemerkt aus der Messung gefallen.

### Wartung
- **Svelte-Syntax ohne veraltete Formen:** `class:`-Direktiven sind auf `class={[…, { … }]}` umgestellt, `{@const}` auf Deklarations-Tags mit `$derived` (Svelte 5.62). svelte-check: 0 Warnungen (vorher 28). Das erzeugte CSS ist Selektor für Selektor identisch; die Klassen zur Laufzeit sind im Browser geprüft.
- **Smoke-Test startet den Vorschauserver direkt** statt über `npx`, sodass er am Ende wirklich beendet wird. Seit Vite 8.4 blockiert ein übrig gebliebener Server jeden weiteren Lauf (`vite:command-lock`). Er wartet bis zu 30 s auf den Server und bricht sonst mit einer klaren Meldung ab.

## [Unreleased] – Zusammenführung (2026-12-19)

Die Arbeit aus PR #12 bis #16 war in gestapelte Zwischen-Branches gemergt worden und fehlte auf `main` und der Live-Seite ([Audit 2026-12-19](audit-2026-12-19.md), K1). Sie ist jetzt mit dem parallel entstandenen Paketplan aus PR #17 zusammengeführt.

### Geändert
- **Doppelte Umsetzungen zusammengeführt** (Grundlage jeweils `main`): Urteile je Aussagegruppe über `src/lib/verdicts.ts` (die zweite Fassung `verdictFor` entfällt, die Recherche-Übersicht zählt Widersprüche jetzt durchgehend je Gruppe); Globus-Rotation über `src/lib/spin.ts`; axe im Smoke-Test in der Routenprüfung von `main`; Ansichten werden nachgeladen, Methodik-, Impressum- und Datenschutzseite als eigene Ansichten.
- **Quellen-Warnungen nach Belegstufe:** `sources-none` und `sources-wikipedia-only` folgen der Belegstufe einschließlich Recherche (Paket B); der Bericht zeigt Belegstufe, die Rohangaben von visualbases.org, Geografie und den Verlauf. Warnungen 431 → 216.
- **Daten:** 9 Claims der Geo-Recherche (Positionen, Libreville-Region) zu den 40 Präsenzart-Claims von `main`; BA 188 Dschibuti mit Urteil je Gruppe.
- **Globus-Rotation:** Das Laufzeitbudget zählt Echtzeit und beträgt 30 s (vorher 60 s mit höchstens 100 ms je Frame – auf langsamen Geräten und unter Lighthouse lief die Rotation dadurch ein Vielfaches länger).
- **Smoke-Test:** drei Durchgänge (Deutsch Desktop und Mobil, Englisch Desktop) mit je einem Browser-Kontext, also wie ein wiederkehrender Besuch mit installiertem Service Worker; 90 Prüfungen.

### Behoben
- **Geteilte Standort-Links bei wiederkehrenden Besuchern:** Der Service Worker beantwortete jede Navigation mit `index.html`, auch `b/<id>.html` und `c/<cc>.html`. Deren relative Asset-Pfade zeigten dann ins Leere – wer die App schon kannte, sah bei einem geteilten Link eine leere Seite. Der Rückfall gilt jetzt nur für die Startadresse (`navigateFallbackAllowlist`).
- **Daten-Import scheiterte seit 2026-11-23** an zwei Tests, die am Live-Datenbestand hingen (Audit K4): Der Migrationstest prüft Einzelwerte nur noch für Beiträge, die seit der Migration unverändert sind (plus Mindestanteil gegen Datenverlust), der Entfernungstest Platz 1 und die Reihenfolge.
- **Falsche Fotos mit fremder Urheberangabe:** Wikimedia liefert Vorschaubilder langer Dateinamen als `1920px-thumbnail.jpg`. Fünf Fotos (Camp Shaheen, Guantánamo, Vaziani, Camp Ederle, Yokota) wurden deshalb in dieselbe Datei geschrieben, und alle fünf Standorte zeigten dasselbe Bild unter jeweils eigener Bildunterschrift und Lizenzangabe. `build-media.mjs` benennt solche Bilder jetzt nach der Originaldatei und hängt einen kurzen Hash an, wenn Zeichen verloren gehen (kyrillische oder arabische Namen ergaben sonst leere Namen wie `.webp`) oder der Name schon vergeben ist. Bilder, die sich eine Datei teilen, werden beim nächsten Lauf neu erzeugt; auch der Download-Cache nutzt die eindeutigen Namen.
- 404-Seite mit `<main>`; `launch:check` rechnet das Alter des Berichts in Kalendertagen.

## [Unreleased] – Roadmap Paket C: Zugänglichkeit und Performance (F25, P1-5, P1-8, P1-4)

### Behoben
- **Precache wieder klein (F25):** Die Karten-Engine (`maplibre-gl-*`, 1,1 MB) war seit dem Build-Update nicht mehr vom Precache ausgenommen. Precache 2 MB → 0,97 MB.
- **Globus-Rotation:** Die Pause hätte im Browser nie gegriffen (`cancelAnimationFrame` ohne Bindung warf „Illegal invocation“). Neu in `src/lib/spin.ts` mit Tests.

### Geändert
- **Rotation auf der Startseite** läuft nur bei sichtbarem Tab, sichtbarem Globus und im ersten Kapitel und endet nach 60 s; gemessen: 0 rAF-Aufrufe im Hintergrund-Tab (P1-5).
- **Ansichten werden nachgeladen** (`import()` in `src/App.svelte`): Haupt-Bundle 261 → 124 KB (45 KB gz). Die detaillierten Länderformen (50m) lädt die Startseite erst, wenn man in die Story scrollt (P1-8).
- Statistik-Link der Startseite ist keine Live-Region mehr (das Hochzählen wurde Bild für Bild vorgelesen); Sprachumschalter mit passendem Namen und `lang`; Einbettung als `main`-Landmark.

### Hinzugefügt
- **Build-Prüfung** `scripts/check-precache.mjs` (in `npm run build`): Precache ≤ 1280 KB, App-Shell ≤ 130 KB – eine Umbenennung von Chunks fällt sofort auf.
- **Barrierefreiheit (P1-4):** Sprunglink „Karte überspringen: zur Ergebnisliste“ im Atlas, Kartenbeschreibung für Tastatur, Fokus auf die Profil-Überschrift beim Öffnen, Trefferzahl als Live-Region (verzögert, nicht bei jedem Tastendruck).
- **axe-core im Smoke-Test** (CI): WCAG 2.1 A/AA und Best Practices auf allen Routen in beiden Breiten, auch statische Seiten; jeder Verstoß lässt den Test scheitern. Stand: 0 Verstöße.

## [Unreleased] – Roadmap Paket B: Belegstatus (P1-2, P1-12)

### Hinzugefügt
- **Belegstufe je Standort** (`sourceLevel`): geprüft belegt, umstritten, nur Kontext, Quelle von visualbases.org, nur Wikipedia, ohne Beleg ([TAXONOMY.md](TAXONOMY.md), Abschnitt 11). Stand: 205 / 0 / 29 / 69 / 55 / 7. Mit `keySource` (Herausgeber, Datum, Abrufdatum der Quelle hinter „geprüft belegt“).
- Profil: Belegstufe als Kennzeichen im Kopf (Link auf den Atlas-Filter) und im Abschnitt „Belege aus der Recherche“; unterhalb von „geprüft belegt“ ein Aufruf **„Beleg melden“** mit vorausgefüllter Standort-ID.
- Neues Issue-Formular **„Beleg melden“** (`.github/ISSUE_TEMPLATE/beleg.yml`, Label `beleg`).
- **„Belege gesucht“** auf „Mitmachen“: 91 Standorte mit nur Kontext, nur Wikipedia oder ohne Beleg, nach Ländern, je mit „Beleg melden“; Link auf den Atlas und Versand per E-Mail.
- Atlas-Filter **„Belegstufe“** (`?evidence=`), CSV-Spalte `source_level`, Smoke-Test-Route.
- **Urteil je Aussagegruppe** (`verdicts`) und **Genauigkeit von Positionsquellen** (`precision`) in `data/research/manual.json`/`sources.json`, gelesen über `verdictsOf()` (`src/lib/verdicts.ts`) in Auflösung, Recherche-Zusammenfassung, Validierung (`research-verdict`, `research-precision`) und Profil. Eingetragen: Shamsi (widerspricht dem Status, bestätigt die frühere US-Präsenz) und die Genauigkeit der 11 Positionsquellen (7 Anlage, 4 Ort, 1 Region).
- Qualitätsbericht: Belegstufen mit Recherche und Zahl der gesuchten Belege; die bisherigen Quellenzahlen heißen jetzt „laut visualbases.org“ (Audit-Befund 4).

### Behoben
- **Zitierte Quellen gingen für alle Aussagegruppen verloren:** Eine Quelle, die eine Korrektur belegt, wurde bisher für den ganzen Standort ignoriert. Jetzt nur für die korrigierte Gruppe. Dadurch neu belegt: Präsenz und Nation von Storck Barracks, Warrior Preparation Center, Thumrait, Khmeimim, Tartus, Sarajevo und Shamsi; Einrichtung von Kleine Brogel; Lage von USAMMCE Pirmasens jetzt „umstritten“ (Quelle: Umzug nach Kaiserslautern), Präsenz von Rzeszów „nur Kontext“.

## [Unreleased] – Roadmap Paket A: Präsenzart (P1-1, P1-10)

### Hinzugefügt
- **Präsenzart je Präsenz** (`presences[].form`): fest, Rotation, Zugangsrecht, Übung, gemeinsam betrieben, historisch, geplant – mit Bezeichnungen und Definitionen DE/EN in `src/lib/taxonomy.ts` und `taxonomy.json` ([TAXONOMY.md](TAXONOMY.md), Abschnitt 6.1). Ohne Beleg bleibt sie „nicht angegeben“.
- **Neue Claim-Art `presenceForm`** (`{ nation, form }`): ergänzt eine vorhandene Präsenz mit Quelle, ohne den Belegstatus der Präsenz zu ändern. Startbestand: 40 Claims aus den von Hand geprüften Quellen der Recherche, u. a. die schwedischen DCA-Standorte und Kolumbien (Zugangsrecht), Tapa, Ämari, Robertson Barracks und Keflavík (Rotation), Pine Gap und Globus II (gemeinsam betrieben), Weilerbach, Learmonth und Rūdninkai (geplant).
- **Abgeleitet „historisch“:** Präsenzen an geschlossenen Standorten (31, u. a. Kabul, Bagram, Niger) ohne belegte Art; im Profil als „abgeleitet“ gekennzeichnet.
- **Atlas-Filter „Präsenzart“** (`?forms=access,rotational`, auch „nicht angegeben“), mit Zählern wie die übrigen Filter.
- Profil: Präsenzart je Staat mit Link auf den Filter; Korrekturliste zeigt „Bisher: Präsenzart nicht angegeben“. CSV-Spalte `presence_forms` (`US:access`), statische Seiten nennen die belegte Präsenzart. Qualitätsbericht: Verteilung der Präsenzarten.
- Smoke-Test: Atlas mit Präsenzfilter, Profil Kiruna.

### Geändert
- `claim-expect-missing` gilt nicht für `presenceForm` (visualbases.org nennt keine Präsenzart, es gibt keinen Ausgangswert).

## [Unreleased] – Launch-Vorbereitung

### Geändert
- **Bildrechte:** Jedes Bild hat einen Rechtestatus (`free-licence` · `google-earth` · `own-archive` · `unclear`). 30 Bilder Dritter mit ungeklärter Lizenz (Kampagnen-Logos, Redner-Porträts, Flickr- und Commons-Übernahmen ohne Lizenzangabe, Screenshots und Dokumente Dritter) werden **nicht mehr veröffentlicht** und auch nicht mit ausgeliefert, bis sie geklärt sind. Die OSM-Kartenausschnitte tragen jetzt ihre Lizenz. Liste und Freigabeweg: [DATA-SOURCES.md](DATA-SOURCES.md).
- **Barrierefreiheit:** axe-core (WCAG 2.1 A/AA) prüft im Smoke-Test 16 Seiten auf Deutsch (Desktop und Mobil) und Englisch (Desktop), 48 Prüfungen; behoben: Sprachumschalter und Kennzahlen-Link (Label in Name).
- **Eigene 404-Seite** (zweisprachig, absolute Links): Ein geteilter Link auf einen Standort, den es nicht mehr gibt, führt zur Atlas-Suche nach diesem Namen.

### Hinzugefügt
- **Seite „Methodik & Datenqualität“** (`#/quality`): wie die Daten entstehen und geprüft werden, Kennzahlen mit Verlauf (aus `docs/data-quality-history.json`, veröffentlicht als `data/quality.json`), Genauigkeit der Positionen, **öffentliches Korrekturprotokoll** (alle angewandten Korrekturen mit Begründung, Quelle und Datum) und offene Prüfhinweise.
- **Impressum und Datenschutzerklärung** (`#/impressum`, `#/datenschutz`), verlinkt im Seitenfuß und auf „Über & Daten“. Die Datenschutzerklärung beschreibt, was die App tatsächlich tut (keine Cookies, kein Tracking; GitHub Pages, EOX nur bei Satellitenansicht, Nominatim nur bei Suche; lokale Einstellungen). Die Impressum-Angaben stehen zentral in `src/lib/legal.ts` und fehlen noch.
- **Ladezeit und Stabilität:**
  - **Geteilter Standort-Link:** Das Profil erscheint, bevor die Karten-Engine startet, und das Panel öffnet sich ohne Layoutverschiebung (Animation per `transform` statt Höhe). Titel- und Vergleichsbilder laden in passender Größe (`srcset`). Lighthouse mobil: Performance 17 → 44, LCP 8,6 → 5,6 s, CLS 0,34 → 0.
  - **Startseite:** Der Globus dreht nur, solange der Startbereich sichtbar und der Tab aktiv ist, insgesamt höchstens 30 s. Danach kommt die Seite zur Ruhe (Akku; Lighthouse misst jetzt: Performance 51, Barrierefreiheit, Best Practices, SEO je 100).
- **`npm run launch:check`:** prüft Impressum, Datenvalidierung, ausgeblendete Bilder in Daten und Build sowie das Alter des Qualitätsberichts; erinnert an die GitHub-Einstellungen.

## [Unreleased] – Audit des Datenqualitätsmanagements, Paket 4 (Quellen und Bericht)

### Hinzugefügt
- **Urteil je Aussagegruppe** in `data/research/sources.json` (`verdicts`): Eine Quelle kann die Präsenz belegen und der Nation widersprechen. Umgestellt: BA 188 Dschibuti (Präsenz belegt, Nation widersprochen), Shamsi (Präsenz und Nation belegt, Status widersprochen). `precision` für Lagebelege.
- **Bericht:** Abschnitt „Geografie“ (unabhängige Lagebelege, Genauigkeit, Abweichungen), Abschnitt „Entwicklung“ gegenüber dem letzten Lauf mit `docs/data-quality-history.json` (Ausgangsstand 2026-11-07 nachgerechnet), Standorte mit widersprochener Aussage, Markierung der Warnungen, die später blockieren sollen.

### Geändert
- Eine geprüfte, stützende Recherchequelle zählt als Quelle: `sources-none`/`sources-wikipedia-only` entfallen für 200 Standorte (Warnungen 420 → 220).

## [Unreleased] – Importer: genauere Koordinate aus dem Beitrag

### Geändert
- Bei groben Kartenlinks (Zoomstufe ≤ 11) übernimmt der Importer eine nahe, genaue und eindeutige Koordinate aus dem Text oder einem Google-Earth-Link des Beitrags (`refineCoordinates`, Feld `positionFrom`, CSV-Spalte `position_from`). Wirkt beim nächsten Import: laut Probelauf 20 Positionen, darunter 13 Übungsplätze und Großanlagen; `data/bases.json` ist in diesem Schritt unverändert.

## [Unreleased] – Recherche der Geo-Warnungen

Alle 25 geografischen Warnungen aus Paket 3 recherchiert (OSM/Nominatim, Wikidata, Base Structure Report, Originalbeiträge). Ergebnisse: [DATA-QUALITY.md](DATA-QUALITY.md), Abschnitt „Recherche der Geo-Warnungen“.

### Geändert
- **Positionen korrigiert** (angenommene Claims mit OSM-Beleg): Robertson Barracks, Bezmer, Money Island, Second Thomas Shoal, Aruba (Flughafen Reina Beatrix), Camp Shaheen, Ouagadougou, Pemba.
- **Libreville:** Region Zentralafrika statt Westafrika (`libreville-region`).
- **Ouagadougou** auf den Flughafen gesetzt (Vorschlag angenommen am 2026-11-08), **Pemba** auf die Marinebasis (10 km); Gracias a Dios und Vieques als regional ungefähr gekennzeichnet.
- 17 Positionen redaktionell bestätigt (`corrections.json`, `confirmed`): falsches Wikidata-Objekt oder -Koordinate, in OSM nicht als militärisch erfasst, Insel fehlt in den Grenzdaten; fünf Einträge, zu denen nur Ort oder Region bekannt ist, sind jetzt als ungefähr gekennzeichnet.
- Wikidata-Objekte vom Typ „urban area“ zählen als Ort; Objekte, die zugleich Anlage sind, bleiben Anlage. Sammeleinträge werden nicht als „auf See“ gemeldet.

### Hinzugefügt
- `corrections.json`: Grund `reference-mismatch` und `precision` für bestätigte Positionen (Genauigkeit festhalten, ohne den Punkt zu verschieben).
- Abgleich aller 365 Originalbeiträge mit den darin genannten Koordinaten (Ergebnis in DATA-QUALITY.md); daraus die Importer-Regel oben.

### Offen
- Darmstadt Training Center: Lage nicht belegt.

## [Unreleased] – Audit des Datenqualitätsmanagements, Paket 3 (Geo-Prüfungen)

### Geändert
- **Libreville:** Vorschlag `libreville-host` angenommen (Entscheidung 2026-11-08): Gastland Gabun statt Ghana.
- Die Recherche-Skripte prüfen die **korrigierte** Position, Namen und Gastland (angenommene Claims angewandt); vorher galten die Prüfungen bei korrigierten Positionen der alten Stelle. `docs/research/coverage.csv` zeigt entsprechend die korrigierten Werte.

### Hinzugefügt
- **Koordinate ↔ Gastland** (`scripts/lib/geo-check.mjs`): Ländergrenzen Natural Earth 1:10m (`world-atlas`), Küsten- und Grenztoleranz, umstrittene Gebiete getrennt, Datumsgrenze berücksichtigt. Neue Warnungen `coords-country`, `coords-country-disputed`, `coords-offshore`. Auf den aufgelösten Daten: kein Länderwiderspruch, 3 Positionen auf See (Bahrain-Sammeleintrag, Pratas-Inseln, Second Thomas Shoal).
- **Recherche-Signale in der Validierung:** `position-wikidata-far` (11), `position-osm-none` (9), `position-check-stale` (1: Exmouth, OSM-Prüfung galt der alten Position).
- **`duplicate-name-near`:** gleicher kennzeichnender Name, 200 m–3 km. Treffer: Bann Communications Station / Station 2 (2,6 km).
- **Redaktionell bestätigte Positionen:** `corrections.json` mit `status: "confirmed"` quittiert Geo-Warnungen (alle oder die in `rules` genannten) und erscheint im Profil als „✓ Position redaktionell geprüft“ mit Link zum Beleg.
- Alle neuen Regeln sind Warnungen: 0 Fehler, 431 Warnungen (vorher 406).

## [Unreleased] – Audit des Datenqualitätsmanagements, Paket 2 (redaktionelle Schicht)

Freigegeben von den Projektverantwortlichen am 2026-11-08. `data/bases.json` ist unverändert; kein angewandter Wert ändert sich.

### Hinzugefügt
- **Ausgangswert je Korrektur (`expect`):** Alle 39 `set`-Claims in `data/claims.json` halten jetzt den Wert fest, den `bases.json` bei der Entscheidung hatte (mechanisch nachgetragen). Ändert visualbases.org das Feld später, meldet die Validierung `claim-upstream-changed`, statt die neue Angabe stillschweigend zu überdecken. Neue `set`-Claims ohne `expect` erzeugen die Warnung `claim-expect-missing`.
- **Genauigkeitsstufen (`precision`)** `site | reference | town | region` für Positionen statt nur `approx`. Die 7 Positions-Claims sind eingestuft (4× `site` nach OSM-Objekt der Anlage, Puerto Castilla und Karlovac `town`, Jungle Warfare Training Center `region`). Veröffentlicht als `positionPrecision` und CSV-Spalte `position_precision`; „Position ungefähr“ ergibt sich aus `town`/`region` und bleibt in der App unverändert (8 Standorte).
- Bericht: Verteilung der Positionsgenauigkeit und Zahl der Korrekturen mit geändertem Quellwert.

### Vorgeschlagen (nicht angewandt)
- **Libreville (`librevillegabon`):** Der Beitrag trägt „GH | Libreville“ (Ghana), die Koordinaten liegen aber in Libreville, Gabun, und die Adresse lautet `librevillegabon`. Vorschlag `libreville-host` (Gastland GA) mit Beleg (OSM/Nominatim-Rückwärtssuche in `data/research/manual.json`). Die App zeigt das als offenen Prüfhinweis.

## [Unreleased] – Audit des Datenqualitätsmanagements, Paket 1

Audit und priorisierter Verbesserungsvorschlag: [docs/data-quality-audit.md](data-quality-audit.md). Umgesetzt sind die notwendigen Punkte ohne Datenänderung; `data/*.json` ist unverändert.

### Behoben
- **Kaputte Datendateien gehen nicht mehr unbemerkt durch:** Bisher machten Validierung, `data:build` und die Recherche-Skripte aus einer unlesbaren oder fehlerhaften JSON-Datei stillschweigend eine leere. Ein Syntaxfehler in `claims.json` hätte so alle Korrekturen verworfen, ohne dass ein Fehler gemeldet wurde. Jetzt gilt nur eine *fehlende* optionale Datei als leer; alles andere ist ein Fehler (`file-invalid`, `bases-empty`). Die Recherche-Zusammenführung behält bei unlesbaren Ergebnissen eines Collectors die bisherigen Daten.
- `coords-precision` und `coords-approx` prüfen die veröffentlichte Position, also nach Anwendung der Claims. Die Kennzahl „Position ungefähr“ steigt dadurch von 5 auf 8 (Puerto Castilla, Karlovac und JWTC sind per Claim als ungefähr gesetzt). „Position ungeprüft“ zählt nur noch `proposed`.
- CSV-Spalte `position_check`: `unverified:…` nur noch bei `status: "proposed"`.

### Geändert
- Die Dublettenprüfung nimmt `special-facility` nicht mehr pauschal aus. Ohne Relation gibt es jetzt die Warnung `duplicate-position-facility`; ein angenommener Prüfhinweis `duplicate-entry` gilt als geklärt (`duplicate-position-reviewed`).
- Das Schema von `data/corrections.json` wird geprüft: Status `proposed | applied | confirmed`, Vokabular für `issue` und `proposal.precision`, Belege für `confirmed` (Vokabulare in `src/lib/taxonomy.ts`).
- `docs/DATA-QUALITY.md` an den tatsächlichen Stand angeglichen: veraltete Positionstabelle, bisher undokumentierte Regeln (`research-*`, `schema`, `relation-type`, `rule-civilian`, `resolve`), vollständiges Schema von `corrections.json`.

## [Unreleased] – Korrekturen aus der Quellenrecherche angewandt

### Geändert
- **Entscheidung der Projektverantwortlichen (2026-11-07): alle belegten Befunde direkt korrigieren.** Die bisher offenen Vorschläge sind angewandt: Khmeimim, Tartus, Tapa, Rzeszów und Thumrait mit Status „unklar“, JASDF Naha ohne US-Präsenz, Fort-Lamy/Kossei bis 2025-06. Geschlossene Standorte bleiben grau sichtbar.
- **Neue Korrekturarten `position` und `name`** in `data/claims.json` (`scripts/lib/resolve.mjs`, Validierung, Profil). Positionen nach OpenStreetMap korrigiert: Creech AFB (27 km), Muwaffaq Salti (17 km), Camp Humphreys (16 km), Jungle Warfare Training Center (15 km), Harold E. Holt/Exmouth (14 km), Puerto Castilla und Karlovac (vorher Koordinaten von Soto Cano bzw. Zadar; jetzt Ortsmitte, „ungefähr“). Namen: Storck Barracks, USAFE-AFAFRICA Warfare Center (ehem. Warrior Preparation Center), Puerto Castilla.
- Neuer Prüfhinweis `duplicate-entry` (doppelter Warrior-Preparation-Center-Eintrag).
- Die Dublettenprüfung der Validierung prüft die korrigierten Positionen.

### Offen
- PAE du Lamentin bleibt Vorschlag: Das PAE liegt laut Ministerium auf Martinique, die Koordinaten des Eintrags aber in Guadeloupe.

## [Unreleased] – Ergebnisse der automatischen Recherche übernommen

### Hinzugefügt
- `data/research/checks.json` und `candidates.json` vom Daten-Branch `research-data`: 265 Wikidata-Objekte, 141 OSM-Lageprüfungen, 4416 ungeprüfte Hinweise zu 279 Standorten. Damit stehen bei 56 der 63 noch offenen Standorte jetzt zumindest Hinweise zur Prüfung bereit.
- Bericht, Abschnitt 3.5: Statusfragen aus Wikidata (Argentia, Inezgane, Nurmsi, Bizerte, Bicester) und fünf vermutlich falsche Positionen (Creech, Muwaffaq Salti, Humphreys, Jungle Warfare Training Center, Exmouth) als Prüfaufträge; `coverage.csv` neu erzeugt.

## [Unreleased] – „Deine Basis“: Ortssuche und Rangliste korrigiert

### Behoben
- **Falsche PLZ-Zuordnung:** Die Ortssuche übernahm ungeprüft den ersten Nominatim-Treffer (`limit=1`, ohne Länderkontext). `56068` landete so in Minnesota Lake (USA) statt in Koblenz, angezeigt wurde nur „56068“. Jetzt: strukturierte PLZ-Suche, Länderhinweise und Länderauswahl, Auswahlliste bei mehrdeutigen Treffern, „zu ungenau“ bei ganzen Ländern, und Entfernungen erst nach eindeutiger Position.
- **Nationale Standorte in der Rangliste:** `nearest()` filterte nur Sammeleinträge. US-Inlandsstandorte (Lualualei, Cape Cod, Beale …), chinesische Standorte auf chinesischem Gebiet (Pratas …), Überseegebiete und geschlossene Standorte belegten Plätze vor den tatsächlichen ausländischen Standorten. Neue Regel in `src/lib/proximity.ts` (TAXONOMY, Abschnitt 10).
- Fehler der Ortssuche (Netzwerk, Ratenbegrenzung, Zeitüberschreitung, unbrauchbare Antwort) werden einzeln erklärt statt pauschal „nicht gefunden“. Nach einem Fehler bleibt kein altes Ergebnis stehen.

### Hinzugefügt
- Anzeige der verwendeten Position (Ort, Region, Land, PLZ, Genauigkeit, Koordinaten, OSM-Objekt) und „Nicht der richtige Ort?“ mit Alternativen.
- Rangliste mit Platz, Gastland, Stationierungsnation, Typ, Luftlinie; Kennzeichen für unsichere Einträge, zivile Standorte, ungefähre und ungeprüfte Positionen; Schalter „Ehemalige Standorte einbeziehen“; Karte mit Ausgangspunkt (nur Anzeige); Erklärung von Rechen- und Positionsgenauigkeit; Anzahl der berücksichtigten Einträge.
- `public/config/geocoder.json` (Abschalter und Endpoint der Ortssuche), Cache, Drosselung und Abbruch für Nominatim. Dazu `docs/GEOCODING.md` mit Nutzungsbedingungen, Grenzen und Alternativen.
- Tests: `geo.test.ts`, `geocode.test.ts` (aufgezeichnete Nominatim-Antworten), `proximity.test.ts` (inkl. Brute-Force-Abgleich auf dem echten Datensatz), Browser-Flow für `#/near` in `tests/smoke.cjs` (Desktop und Mobil).

### Geändert
- `distanceKm`: numerisch stabile atan2-Form, mittlerer Erdradius 6371,0088 km, `NaN` statt Scheinwert bei ungültigen Koordinaten.

## [Unreleased] – Karte nach Updates

### Behoben
- **Karte fehlte nach einem Update** („Die interaktive Karte kann in diesem Browser nicht angezeigt werden … WebGL“): Browser mit der vorigen Version im Service-Worker-Cache führten nach dem Deployment noch die alte App aus. Deren nachgeladenes Kartenmodul gab es auf dem Server nicht mehr (404), und jeder Ladefehler wurde als fehlendes WebGL gemeldet.
  - Der Service Worker wird jetzt per `virtual:pwa-register` registriert; mit `autoUpdate` lädt die Seite neu, sobald die neue Version übernimmt.
  - Schlägt das Nachladen eines Moduls fehl, lädt die Seite einmal neu (`src/lib/update.ts`, Sperre gegen Endlosschleifen: höchstens einmal pro Minute).
  - Der WebGL-Hinweis erscheint nur noch bei fehlendem WebGL; ein Ladefehler zeigt „Die Karte konnte nicht geladen werden“ mit Knopf „Neu laden“.


## [Unreleased] – Workflow „Recherche“

### Geändert
- Läuft nur noch monatlich (2. des Monats) und auf Knopfdruck, immer vom Stand `main` – nicht mehr bei jedem Push auf `claude/**`. Er ist Datensammlung, kein Codetest, und blockierte Pull Requests bis zu 90 Minuten; jeder Push brach den laufenden Lauf samt OSM-Zeitbudget ab.
- Sammler als parallele Jobs (BSR, Wikidata, Wikipedia, OSM); `scripts/research/merge.mjs` übernimmt aus jedem Job nur dessen eigene Einträge. Ein fehlgeschlagener Sammler lässt seine bisherigen Ergebnisse stehen.
- `research-data` wird immer auf `main` aufgesetzt (vorher auf den jeweils gepushten Feature-Branch) und erst nach `npm run validate` gepusht; der Bericht wird mit aktualisiert.
- `wiki-refs.mjs` speichert die Links je Artikel 25 Tage zwischen; Wiederholungsläufe fragen nur Neues ab.

## [Unreleased] – Quellenrecherche

### Hinzugefügt
- **Recherche-Ebene `data/research/`** (noch nicht in der App): `sources.json` (Quellen je Standort mit Herausgeber, Datum, Abrufdatum, Urteil), `candidates.json`, `checks.json`, handgepflegt `manual.json` und `bsr-review.json`. Die Validierung prüft das Schema; `supports`/`contradicts` nur nach Handprüfung.
- Sammler unter `scripts/research/`: Base Structure Report FY2019/FY2023 (`bsr.mjs`), Wikidata, Wikipedia-Einzelnachweise, OpenStreetMap (inkrementell mit Zeitbudget), Quellenprüfung `inspect.mjs`, Zusammenführung `manual.mjs`, Kennzahlen `summarize.mjs`. Workflow „Recherche“ (GitHub Actions) mit Ergebnissen auf dem Branch `research-data`.
- **Bericht `docs/research/SOURCE-RESEARCH.md`** und Tabelle `docs/research/coverage.csv`: 199 der 291 Standorte ohne eigene Quelle sind jetzt handgeprüft belegt, 29 nur mit Kontext oder Widerspruch, 63 weiterhin ohne Beleg. Befunde: falsche Nation/Land bei mindestens 8 Standorten, veralteter Status bei mindestens 16.
- `docs/DATA-SOURCES.md`: alle Daten, Bilder und externen Dienste mit Lizenz.

### Geändert
- Roadmap nach der Recherche neu priorisiert: Korrekturvorschläge (P1-0) und Status-/Präsenzfilter (P1-10) vorgezogen, Aussagen-Modell mit Präsenzart und Startbestand aus der Recherche (P1-1), Recherche-Workflow regelmäßig (P1-11); neue Befunde F20–F24 und Entscheidungen 6–8.

## Durchgang 1: Audit und P0

### Hinzugefügt
- **Datenlizenz CC BY 4.0** (`data/LICENSE.md`): gilt für Standorte, Prüfhinweise, Initiativen, Metadaten der Presseschau, Recherche und Exporte; Bilder, Anrisstexte und Code sind ausgenommen. Downloads enthalten `LICENSE.txt`, das GeoJSON nennt Lizenz und Namensnennung, „Über & Daten“ zeigt beides.
- `docs/IMPROVEMENT-ROADMAP.md`: Audit-Befunde und priorisierte Maßnahmen (P0–P3).
- `scripts/validate-data.mjs` und `npm run validate` / `npm run data:report`: automatische Datenprüfung als Sperre vor Deployment und Daten-Update; Bericht `docs/data-quality-report.md`.
- `data/corrections.json`: Prüf-Schicht für zweifelhafte Positionen; Profile zeigen „Position ungeprüft“ mit Korrekturvorschlag. CSV-Spalte `position_check`, Feld `positionCheck` in JSON und GeoJSON.
- Hinweis „Karte nicht verfügbar“ ohne WebGL in Atlas, Startseite und Einbettung (`MapNotice.svelte`, `MapUnavailableError`).
- `docs/DATA-QUALITY.md`; Tests für Validierung, Koordinatenwahl und Ländercodes; Smoke-Test ohne WebGL.

### Behoben
- **Ghedi Air Base** lag an der Position von Aviano, **Taara** an der von Tapa: Der Importer nimmt jetzt den eigenen Kartenlink eines Beitrags.
- Ungültiger Ländercode `RP` → `PH` (Mount Santa Rita); dadurch 82 statt 83 Länderseiten (RP war ein Duplikat der Philippinen).
- Presseschau-Link mit führendem `%20`.
- Shannonwatch-Logo wurde nicht verarbeitet (Mindestbreite für Logos jetzt 80 px).

### Geändert
- PWA-Precache von 3,7 MB auf 721 KB: Kartenbibliothek, Länderformen, Vorschaubild und nicht-lateinische Schriften werden erst bei Bedarf geladen und dann zwischengespeichert.
- `npm run build` validiert die Daten vor dem Build.

## 2026-11-07 – Erste Version (PR #1)
Neuentwicklung als Svelte-5-Web-App: Globus-Story, Atlas, Standort-Profile, Bilder aus dem Archiv und von Wikimedia, Deine Basis, Aktuelles, Mitmachen, Quiz, Zeitreisen, Für Schulen, Einbettung, statische Seiten pro Basis und Land, PWA, DE/EN, wöchentliche Daten-Aktualisierung.
