# Aufgaben für dich (Projekt-Inhaber)

Diese Punkte kann ich (Claude) nicht selbst erledigen, weil sie Rechte im GitHub-Konto, Entscheidungen oder Kontakte erfordern. Sortiert nach Dringlichkeit. Den Gesamtplan zeigt [docs/IMPROVEMENT-ROADMAP.md](docs/IMPROVEMENT-ROADMAP.md) (Abschnitt 0 „Launch“), den letzten Prüfstand [docs/audit-2026-12-19.md](docs/audit-2026-12-19.md).

## 1. Jetzt: vor dem Launch

- [ ] **GitHub Actions Pull Requests erlauben** (Settings → Actions → General → Workflow permissions → „Allow GitHub Actions to create and approve pull requests“). Ohne diese Einstellung lief der Datenimport am 21.12. komplett durch, konnte den Daten-PR aber nicht öffnen („GitHub Actions is not permitted to create or approve pull requests“).
- [ ] **PR #20 mergen** (Bild-Fix: fünf Standorte zeigen dasselbe Foto unter fremder Urheberangabe), **vor** dem nächsten Datenimport.
- [ ] **Dependabot-PR #22 schließen.** Er hebt alle Actions um Hauptversionen an; die Recherche- und Daten-Workflows prüft seine CI nicht. Dependabot schlägt künftig nur Patch- und Minor-Updates vor; die Hauptversionen ziehe ich einmal bewusst mit Testlauf nach.
  Künftig gilt: ein PR je Paket direkt gegen `main`. Gestapelte PRs nur von unten nach oben mergen und vor jedem Merge die Basis auf `main` stellen.
- [ ] **Impressum-Angaben** schicken oder direkt in `src/lib/legal.ts` eintragen: verantwortliche Person oder Verein (z. B. Friedens- und Zukunftswerkstatt e. V., mit Vereinsregister), Anschrift, E-Mail und die nach § 18 Abs. 2 MStV inhaltlich verantwortliche Person. Die Seiten `#/impressum` und `#/datenschutz` sind fertig; `npm run launch:check` meldet, solange etwas fehlt.
- [ ] **Datenschutzerklärung juristisch gegenlesen lassen** (`src/routes/Legal.svelte`). Sie beschreibt, was die App tatsächlich tut, ersetzt aber keine Rechtsberatung.
- [ ] **Labels anlegen** (Issues → Labels): `beleg`, `hinweis`, `korrektur` (setzen die Issue-Formulare) und `daten` (setzt der Daten-Workflow).
- [ ] **Branch-Schutz** für `main` (Settings → Branches): Änderungen nur per Pull Request mit grüner CI und aktuellem Stand („Require branches to be up to date“).
- [ ] **Daten-Workflow starten**, sobald die drei Punkte oben erledigt sind (Actions → „Daten aktualisieren“ → „Run workflow“). Der Lauf bringt 11 neue Beiträge von visualbases.org, rund 110 Fotos und die 20 genaueren Positionen der Importer-Regel. Den Daten-PR prüfe ich mit. Schlägt der Lauf fehl, öffnet er jetzt ein Issue „Daten-Import fehlgeschlagen“.
- [ ] **Kontakt-E-Mail bestätigen:** Hinweise „per E-Mail“ gehen an **info@visualbases.org** (zentral in `src/lib/legal.ts`).

## 2. Entscheidungen (Roadmap, Abschnitt 4)

- [ ] **Bildrechte klären:** 30 Bilder Dritter sind ausgeblendet und werden nicht ausgeliefert (Liste in `docs/DATA-SOURCES.md`, Abschnitt „Bilder“). Freigaben (z. B. Kampagnen für ihre Logos, Redner für ihre Porträts) oder Urheber- und Lizenzangaben bitte melden, dann schalte ich sie frei. Bitte auch bestätigen, dass die 8 eigenen Archivbilder (Kongressfolien, Fotos von Stopp Ramstein) veröffentlicht werden dürfen.
- [ ] **PLZ-Index für „Deine Basis“** (GeoNames, CC BY 4.0) – empfohlen, damit Postleitzahlen auch bei Andrang ohne externe Anfrage funktionieren. Notfalls lässt sich die Ortssuche über `public/config/geocoder.json` abschalten.
- [ ] **Präsenzart in „Deine Basis“:** Sollen Standorte, an denen ein Staat nur Zugangsrechte hat, nur übt oder erst plant (z. B. die schwedischen DCA-Standorte), in der Rangliste anders behandelt werden?
- [ ] **Anrisstexte der Presseschau:** eigene Zusammenfassungen oder Zitate?
- [ ] **Eigene Domain** (z. B. `app.visualbases.org`): DNS-Eintrag (CNAME auf `acephali92.github.io`) und „Custom domain“ unter Settings → Pages; danach passe ich `SITE_URL` an.
- [ ] **Datenreleases mit DOI** (GitHub Release → Zenodo), damit Forschende eine feste Datenversion zitieren können.
- [ ] **Offene Orte:** Karlovac (genaue Anlage) und das Darmstadt Training Center (geschlossen 2008, Lage nicht belegt) – Hinweise bitte mit Quelle.

## 3. Nach dem Launch

- [ ] **Partner informieren**, dass es eine einbettbare Karte gibt (Atlas → „Einbetten“): Stopp Ramstein, World BEYOND War, CND, No to NATO …
- [ ] **Newsletter / Messenger-Kanal** (optional): Links nennen, ich binde sie auf „Mitmachen“ und im Fußbereich ein.
- [ ] **Alte Branches aufräumen** (nach dem Merge): die gemergten `claude/*`-Branches können gelöscht werden.

## Erledigt

- [x] Integrations-PR (#19) und Audit-Nachzug (#21) gemergt (2026-12-19/22).
- [x] Seite online unter https://acephali92.github.io/VisualBases/ (GitHub Pages über GitHub Actions)
- [x] Datenlizenz CC BY 4.0 (`data/LICENSE.md`)
- [x] Roadmap freigegeben (2026-11-08) und Paketplan A–C umgesetzt
- [x] Positionskorrekturen nach Recherche (u. a. Puerto Castilla, Karlovac, Libreville, Ouagadougou, Pemba)
- [x] Google-Earth-Bilder: nicht-kommerzielle Nutzung mit Namensnennung, Kennzeichnung bleibt erhalten
