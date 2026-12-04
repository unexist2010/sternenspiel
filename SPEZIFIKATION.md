
## Testphase (0.14.1, ANNAHME)
`legeTestphaseAn` erzeugt einen Testspielstand mit Gegnern Alpha/Beta (`z.gegner`). Spionage zeigt Schiffe/Verteidigung; Angriff nutzt den Kampfkern (Phase 1/2) mit Verlusten, Trümmerfeld und Heimflug. Kein Beute-/KI-System.

## Zivilschiffe + Trümmer bergen (0.14.2, Sandro t33u)
**FEST:**
- Zivilschiffe = alle Schiffe mit `gruppe !== "kampf"` (Frachter, Wracksammler, Bodensammler, Spionagesonden, Kolonieschiff, Treibstofftanker, Solarsatelliten). Sie kämpfen nie und sind keine Ziele („fliegen hinten in der Formation“).
- Solange noch eigene Kampfschiffe leben: keine Zivil-Verluste. Angriff total verloren (0 angreifende Kampfschiffe übrig) → alle Zivilschiffe der Angriffsflotte vernichtet.
- Orbit-Trümmer (Schiffe) → Wracksammler. Boden-Schrott (Verteidigung) gehört immer dem Planetenbesitzer (Bodensammler) – der Angreifer kann ihn nie sammeln.
- Angriff mit Wracksammlern + Sieg (`sieger === "angreifer"`): nach Phase 2 automatische Bergung der Orbit-Trümmer (`bericht.geborgen`), Gutschrift bei Rückkehr.
- Ohne Wracksammler bleiben die Orbit-Trümmer am Ziel; neue Mission **„Trümmer bergen“** (`sammeln`, braucht Wracksammler) holt sie später.

**ANNAHME:**
- Verteidiger-Zivil (Startplätze + Solarsatelliten): kämpft nicht; vernichtet, wenn nach Phase 1 keine Verteidiger-Orbit-Kampfeinheit mehr steht und der Angreifer noch Kampfschiffe hat. Hangar bleibt geschützt (FEST t34u).
- Sieger-Wertung zählt nur Kampfschiffe/Verteidigung.
- Bergung nimmt das gesamte Orbit-Feld am Ziel (nicht nur „dieses Kampfes“), bis Kapazität = 100.000 × Wracksammler (Feld `ladung`), Metall vor Silizium. Gutschrift in `z.rohstoffe` bei Rückkehr.

## Hangar-Schutz + Spionage (0.14.3, Sandro t34u – FEST)

- Verteidiger-Zivilschiffe werden bei verlorenem Orbit nur vernichtet, wenn sie zur Kampf-Flotte gehören (auf den Startplätzen, `verteilung.startplatz`). Zivilschiffe im Hangar werden nie vernichtet. Solarsatelliten stehen im Orbit und fallen mit ihm.
- Spionagebericht: sichtbar sind Schiffe auf den Startplätzen (Preset-/Kapazitätslogik wie im Kampf), Verteidigung, Solarsatelliten, Trümmer. Welche/wie viele Schiffe im Hangar stehen, ist nie sichtbar. Nur Hinweis: „Bodenbewegungen erkennbar – möglicherweise weitere Schiffe im Hangar.“ (Hangar nicht leer) bzw. „Keine Bodenbewegungen erkennbar.“ (Hangar leer). Feld `bodenbewegungen` (bool) + `hinweis`.

## Weltraum-Ansicht (0.16.0, Sandro pt40u)

- Begriffe (FEST): Universum → **Sektor** → **Sonnensystem** → **Planet**. „Galaxie“ wird in der UI nicht verwendet.
- Je Sonnensystem 12 Planeten (Positionen 1–12) + Position 13 = Expeditionsraum.
- Datenmodell (unverändert): 5 Sektoren, 300 Sonnensysteme gesamt (60 je Sektor), deterministisch erzeugt, nicht gespeichert. Ansicht: Fenster mit 5 Sonnensystemen (`SS.ui.weltraum.SICHTBAR`) + Navigation per Nummer (wie OGame Galaxie:System).
- Zeile je Position: Planetname bzw. „– frei –“, Koordinaten, Spieler. Knöpfe: fremder Planet → Spionage, Angriff, Transport; eigener Planet → Transport, Stationieren; frei → Kolonisieren; Position 13 → Expedition.
- Alle Knöpfe öffnen das Flottenfenster per `#flotte/senden/<mission>/<S:SYS:P>` mit Mission + Koordinaten vorausgefüllt; Schiffe wählt der Nutzer.
- Ausnahme Spionage (wie OGame): 1 Spionagesonde wird sofort gesendet, die Ansicht **bleibt** im Weltraum (0.29.1): Toast + Sonden-Symbol mit Restzeit an der Zielzeile (Hin- und Rückflug). Ohne Sonde: Toast „Keine Spionagesonde … – in der Werft bauen“, keine Weiterleitung.

## 0.21.1 – Start-Besiedlung, Rivalen-Verteilung (Sandro pt62u, FEST)
- Spielstart: sofort erste Siedler (4) und ein paar Piraten (2) rund um das Heimatsystem (1:50).
- Rivalen: genau 5, keine neuen; über den ganzen Sektor 1 verteilt, nur 1–2 im Umkreis ≤ 6 Systeme um den Spieler.
- Pro Spieltag kommen nur Siedler und Piraten langsam dazu.

## 0.21.0 – Start, KI-Verteilung, Rangliste (Sandro pt61u, FEST)
- Neue Spieler: Heimat 1:50:(zufällig 1–12).
- KI füllt sich rund um das Heimatsystem auf (auf- und abwärts), nahe zuerst; nahe KI wächst mit dem Spieler, ferne eher schwächer, aber durchmischt.
- Rangliste (Gesamt/Gebäude/Forschung/Flotte/Verteidigung) mit Spieler, KI, Alpha/Beta; Klick → #weltraum/system/N.

## Warteschlangen (0.22.0, Sandro pt65u – FEST)
- Gebäude/Startplätze: 10 Warteplätze je Planet, Forschung: 5 Warteplätze. Einreihen ohne Rohstoffe erlaubt; Start (FIFO) erst, wenn die Rohstoffe reichen.
- Startplatz-Kosten ×2 (Grund A1: 800 M / 400 Si / 200 Öl), Bauzeit unverändert (Teiler 22).

## Nachrichten (0.23.0, Sandro pt67u)
- Menüpunkt „Nachrichten“ mit Ungelesen-Badge. Kategorien: `kampf`, `spionage`, `expedition`, `flotte`, `spieler` (Tabs + „Alle“).
- Nachricht: `{ id, kat, zeit, titel, text, koord, gelesen, von, daten }` in `z.nachrichten` (neueste zuerst); `daten` = voller Kampf-/Spionagebericht.
- Detail öffnen = gelesen. Löschen einzeln / markiert / gelesene / alle (je Tab). Koordinaten → `#weltraum/system/<sys>/planet/<pos>`, Zeile markiert.
- Erzeugt von: Kampf (`expedition.merkeKampfbericht`), Spionage (`testphase`), Expeditions-Ereignis + sonstige Flottenmeldungen (`flotte.faellige`).
- Limits je Kategorie (ANNAHME): Kampf/Spionage 50, Flottenrückkehr/Flotte/Expedition/Spieler 100, gesamt 300.
- 0.29.1 (pt109u): eigene Kategorie `rueckkehr` (Tab „Flottenrückkehr“, Titel „Rückkehr – <Mission> [Koord]“). Alte „Flotte zurück …“-Meldungen werden beim Laden dorthin verschoben.

## Punkte (0.23.1, Sandro t68u – FEST)
- **1 Punkt = 1.000 verbrauchte Rohstoffe**, ungewichtet: Metall + Silizium + Rohöl + Kunststoff T1/T2/T3 + Antimaterie zählen je 1:1 (vorher gewichtet: Kunststoff ×2/×4/×8, Antimaterie ×10). Strom zählt nicht.
- Gezählt wird alles, was Rohstoffe kostet: Gebäudestufen (inkl. Startplätze A–Z), Forschungsstufen, Schiffe (inkl. Solarsatelliten), Verteidigung. Formel: `SS.kern.bau.punkteFuer(kosten)` = Σ Kosten / `BALANCE.PUNKTE.JE_ROHSTOFFE` (1000).
- **Spielerpunkte (`z.punkte`)**: steigen je Fertigstellung (Bau/Forschung/Werft/Verteidigung, auch Master). Basis für Startplatz- und Kunststoffwerk-Freischaltung, KI-Stärke, Expeditions-Fundgrenze, Anzeigen (Übersicht, Planet, Raumflughafen, Forschung).
- **Rangliste**: Gebäude/Forschung/Flotte/Verteidigung aus aktuellem Bestand mit derselben Formel (verlorene Schiffe zählen nicht); Gesamt = Summe. KI: Gesamt = max(KI-Punkte, Flotte+Verteidigung), KI-Punkte = Spielerpunkte × KI-Faktor.
- **Migration Spielstand v12**: `z.punkte` wird einmalig aus dem Bestand neu berechnet (= Rangliste gesamt, ungerundet). Bereits erreichte Freischaltungen bleiben erhalten.

## Universums-Tempo (0.24.0, Sandro pt72u)
- `SS.BALANCE.WIRTSCHAFT`: PRODUKTION_FAKTOR 5 (Eco-Speed: Minen, Kunststoffwerke, Grundproduktion), BAU_TEMPO 5 (Gebäude, Startplätze, Werft, Verteidigung: Zeit ÷5), FORSCHUNG_TEMPO 5 (Forschungszeit ÷5); 0.24.0: 2/2/2. Strom/Ölverbrennung unverändert. 1/1/1 = OGame-Standard-Uni (Stand bis 0.23.1).

## Gebäude-Seite / Planetenkarte (0.25.0, Sandro pt85u – FEST, Konzept STE-1)
- Hauptmenü = Symbolleiste **unten** (Übersicht, Gebäude, Forschung, Werft, Verteidigung, Flotte, Weltraum, Rangliste, Nachrichten). „Ressourcen“ und „Anlagen“ sind zu **„Gebäude“** zusammengelegt; alte Adressen `#ressourcen`/`#anlagen[/raumflughafen]` leiten auf `#gebaeude/produktion` bzw. `#gebaeude/anlagen[/raumflughafen]` um (`SS.DATEN.menueAlias`).
- Sub-Tabs **Produktion | Anlagen**. Produktion: Metallmine, Siliziummine, Bohrstation, Solarfarm, Ölverbrennungsstation, Kunststoffwerk T1–T3. Anlagen: Forschungseinrichtung, Werft, Verteidigungswerft, Raumflughafen, Geologiestation. Solarsatelliten in der Werft.
- Isometrische Karte je Tab (SVG, `js/ui/planetenkarte.js`): Produktion Wüste/Planet, Anlagen Sonnenuntergang/Gasriese/Mond/Frostplateau. Feste quadratische Bauplätze, leer = „+“. Sprites wachsen in 4 Stufen (1–4 · 5–9 · 10–14 · 15+). Schild Name + Stufe, grüner Pfeil = nächste Stufe bezahlbar, Hammer-Badge mit Restzeit (laufend) bzw. geschätzter Restzeit (Warteschlange). Raumflughafen = großes Startfeld mit Starttürmen je gebautem Startplatz (A–C beschriftet) + 1 Turm für den nächsten (frei/gesperrt). Keine Verteidigung/Schilde auf der Karte.
- Klick → Info-Popup (Stufe, Effekt, nächste Stufe, Kosten, Bauzeit, Ausbauen/Einreihen, Warteschlange); Karte darf leicht verschieben, **keine Hervorhebung** des gewählten Gebäudes (Sandro t85u).
- Unter der Karte bleiben alle bisherigen Inhalte erreichbar (Bauauftrag, Energie, Rohstoffe, Regler, Gebäudeliste mit Fund-Log, Startplatz-Seite).
- **0.26.0 (Sandro pt86u):** Optik wie Konzept – vorgerenderte Bitmap-Sprites (`assets/karte/*.webp`, 4 Wuchsstufen je Gebäude), Hintergrundbild je Tab, Bühne 16:9; Schilder/Badges/Tabs/Menüleiste per CSS im Konzeptstil. SVG-Zeichnung nur noch Ersatz.

### Gebäude-Seite (ab 0.28.0)
Szenen aus dem Konzept `sketch-v2`: Hintergrund ohne Pads je Tab (`assets/szene/bg-*.webp`), Pad-Overlay je Platz nur wenn leer (`pad-<id>.webp`), Gebäude-Ausschnitte `<id>-1…4.webp` (Stufe 1–4 · 5–9 · 10–14 · 15+), Lage in `js/data/szene.js`. Raumflughafen = Hangar-Komplex (Kleine Drohne → Große Frachter → Schlachtschiff); Buchstaben A/B/C an den Buchten = gebaute Startplätze (nur A–C, darüber hinaus keine Beschriftung). Kein Auswahl-Leuchten. HD-Satz `assets/szene/hd/` (2×) wenn Breite ≥ 900 px und Breite × DPR > 1472, sonst Standard (Handys immer Standard).

### Gebäude-Seite (ab 0.27.0)
Vollbild-16:9-Szene ohne Seitenleisten/Rohstoffleiste; Overlays Planet-Box (oben links) und Rohstoff-Spalte (oben rechts). Gebaute Gebäude stehen ohne Pad direkt auf dem Boden (Schatten, Farbangleichung, Staubrand); leere Plätze als eingelassene „+“-Pads.

## Übersicht als Planeten-Szene (0.29.0, Sandro pt105u–pt107u – FEST, Konzept A2)
- Übersicht = Vollbild-Szene (wie Gebäude: Kopf/Seitenmenü/Flottenleiste aus, Hauptleiste unten). Mitte: Planetenbild `planet.bild` vor Raumhintergrund `planet.hintergrund`; Name, Planettyp, Sektor/System/Position.
- **Planetenleiste oben:** je Planet Kachel (Bild, Name, Koordinaten, ★ Heimat, erster laufender Auftrag mit Restzeit + Balken, weitere als Symbole). Aktiv = türkis, angegriffen = rot + „!“. Wechsel: Klick, ‹ ›, Q / E (rundum; Q/E global außer in Eingabefeldern/Dialogen). 7 Kacheln sichtbar, danach scrollen; „+ Kolonie gründen (n frei)“ wenn `maxKolonien − kolonien > 0`.
- Links: Kommandant (Punkte, Rang), Laufende Aufträge (Bau, Forschung, Werft, Verteidigung des aktiven Planeten), Nachrichten (letzte 4). Rechts: Rohstoffe, Flottenbewegungen. Angriffsbanner aus `z.eingehendeAngriffe` = [{ id, planet, von, anzahl, ankunft }] (nur ausstehende, auf eigene Planeten).
- **Planetenbilder:** 10 Bilder (Wüste, Eis, Ozean, Dschungel, Lava, Gasriese, Giftwelt, Ringplanet, Kristall, Fels), 4 Hintergründe. Zuteilung `SS.kern.zustand.bildZuteilen(z, p, zufall)`: bei erster Besiedelung (Heimat, Kolonie, Testkolonie) zufällig aus unbenutzten Bildern, sonst aus allen; Hintergrund unabhängig. Spielstand v13: fehlende/ungültige Werte werden beim Laden zugeteilt.
- Handy (≤ 820 px): Elemente untereinander, Leiste wischbar. HD-Hintergrund nach `SS.ui.planetenkarte.hdAktiv()`.


## Spionage nach Stufe, Angriffs-Einschätzung, KI-Balance (0.29.1, Sandro pt109u – FEST)
> **Ab 0.30.0 ersetzt:** Spionage-Stufen, KI-Militär nach Punkten und KI-Lager → siehe nächsten Abschnitt. Einschätzung und Sondenzahl gelten weiter.

- **Sonden-Anzahl ist egal:** 1 Sonde liefert denselben Bericht wie 5. Mehr Details gibt es nur über die Spionage-Technologie (`SS.BALANCE.SPIONAGE`, Stufen ANNAHME):
  - immer: **Rohstoffe** (Metall, Silizium, Rohöl, Kunststoff falls vorhanden), Trümmerfeld, bei KI Punkte/Art;
  - ab Stufe 2 (Mindeststufe für Sonden): Flotte auf den Startplätzen + Verteidigung + Solarsatelliten;
  - ab Stufe 4: Bodenbewegungen-Hinweis (Hangar);
  - ab Stufe 6: genaue Zahlen statt KI-Schätzung (±5 % Tagesdrift, gilt auch für Rohstoffe).
  - Master-Modus = volle, genaue Sicht. Verborgene Teile sind im Bericht `null` („nicht aufgeklärt – ab Spionage-Technologie N“). Felder: `stufe`, `sichtbar`, `ab`, `rohstoffe`, `einschaetzung`.
- **Angriffs-Einschätzung** (`testphase.einschaetzung`): eigene Flotte = Schiffe, die auf die freien Startplätze des Herkunftsplaneten passen (ohne Sonden/Kolonieschiffe); Gegner = sichtbare Startplatz-Flotte + Verteidigung. Deterministische Kampfsimulation (`kampf.simuliere`) + Beute (`bergung.beuteBerechnen`) + Verluste (Schiffswert).
  - „Lohnt sich“: Sieg und Verluste ≤ 50 % der Beute · „Riskant“: Sieg mit höheren Verlusten oder Unentschieden · „Zu stark“: Niederlage · „Keine Kampfflotte startklar“.
  - „unsicher“, wenn Flotte oder Verteidigung nicht aufgeklärt sind; Hinweise auf Hangar/Schätzung.
- **KI-Militär** (`SS.BALANCE.KI_MILITAER`): nur ein Teil der KI-Punkte steckt in Flotte + Verteidigung, der Rest gilt als Gebäude/Forschung (Rangliste bleibt konsistent: Gesamt = KI-Punkte).
  - Anteil = ANTEIL[art] × clamp((Punkte − 40) / (3000 − 40)); ANTEIL Siedler 6 %, Piraten 15 %, Rivalen 15 %. Bis ≈ 40 Punkte gar kein Militär, bis ≈ 500 Punkte praktisch keins.
  - Mix: Siedler 75 % Verteidigung / 25 % Schiffe (davon 80 % zivil) → leichte, lukrative Ziele; Piraten 15 % Verteidigung / 85 % Schiffe.
  - Lager (Beute) unverändert aus den vollen Punkten (Siedler 60 %, Piraten 15 % des Punktewerts).
  - Migration `z.ki.v = 3`: beim ersten Tick nach dem Laden wird zu starkes KI-Militär sofort auf das neue Soll gekappt (Rohstoffe bleiben).

## Spionage nach Differenz, KI nach Flottenkraft, Beute, Flotten-Plätze (0.30.0, Sandro pt111u – FEST, Zahlen ANNAHME)
- **Spionage** (`SS.BALANCE.SPIONAGE`, `testphase.sichtbarkeit`): d = Spionage des Gegners − eigene Spionage-Technologie.
  - d ≤ −2 (`ALLES_BIS`): alles genau inkl. Forschung + Ausbau (Gebäude-/Forschungspunkte) + Bodenbewegungen;
  - d ≤ 0 (`GENAU_BIS`): Rohstoffe, Flotte, Verteidigung genau + Bodenbewegungen;
  - d = +1 (`VERTEIDIGUNG_BIS`): Rohstoffe, Flotte, Verteidigung, geschätzt ±5 %;
  - d = +2 (`FLOTTE_BIS`): Rohstoffe + Flotte (geschätzt);
  - d = +3 (`ROHSTOFFE_BIS`): nur Rohstoffe;
  - d ≥ +4: nichts außer Trümmerfeld, Art und Punkten.
  - Siedler, Testgegner ohne `ki` und Master: immer alles genau.
  - Bericht-Felder: `spio {eigen, gegner, d, grund}`, `sichtbar {rohstoffe, flotte, verteidigung, boden, genau, alles}`, `forschung`, `ausbau`; Verborgenes = `null`, Text „nicht aufgeklärt – Spionage des Gegners zu hoch“.
- **KI-Forschung** (`ki.npcForschung`): je Technik (Waffen, Schild, Panzerung, Waffentyp-Forschungen, Spionage) Spieler-Stufe + Versatz, nur wenn der Spieler die Technik hat, nie < 0.
  - Versatz nach Stärke-Faktor f: f ≥ 1,0 → +1 · ≥ 0,9 → 0 · ≥ 0,6 → −1 · sonst −2.
  - Siedler zusätzlich −1 und keine Spionage; Rivalen: f ≥ 1,0 → +1, sonst 0.
  - `n.ki.forschung` (fest) hat Vorrang (Tests, später echte Spieler). Kampf: `testphase.kampfPlanet(gg, forschung)`.
  - Bei KI-Forschung, die vom Spieler abgeleitet ist, kommen in der Praxis nur d = −3 … +1 vor; +2 … +4 gelten für feste Forschung bzw. später echte Spieler.
- **Flottenkraft** (`ki.flottenkraft`): Σ Kampfschiffe (gruppe „kampf“, alle Planeten + `z.flotten`) × (Metall + Silizium + Rohöl) × √(Angriffsfaktor × (Schild+Hülle)-Faktor) aus der Spieler-Forschung. Verteidigung, Gebäude und zivile Schiffe zählen nicht.
- **KI-Militär** (`SS.BALANCE.KI_STAERKE`, `ki.militaerWert`):
  - Siedler: Verteidigung = min(5 % × Punkte × 1000 × Rampe, 15 % × FK); zivile Schiffe = 1 % × Punkte × 1000 × Rampe; keine Kampfschiffe. Rampe 0 bis 30 Punkte, 1 ab 300 Punkte.
  - Piraten: Militär = lerp(25 %, 40 %; (f − 0,35)/0,55) × FK, Mix 15 % Verteidigung / 85 % Schiffe.
  - Rivalen: lerp(75 %, 95 %; (f − 0,9)/0,2) × FK, Mix 45/55, inaktiv × 0,5.
  - Piraten und Rivalen höchstens 80 % ihrer Punkte × 1000. Die Budgets werden gleichmäßig verteilt, der Rest gierig aufgefüllt.
  - Wachstum wie bisher täglich (`NACHWUCHS`); über dem Soll sofort kappen. Sinkt die Flottenkraft um > 10 % (`z.ki.fk`), wird sofort gekappt.
- **KI-Lager / Beute** (`SS.BALANCE.KI_LAGER`): MIN + JE_PUNKT × P^0,8 (Siedler 1.500 + 220, Piraten 3.000 + 450, Rivalen 6.000 + 800), Aufteilung M 50 / Si 33 / Öl 17. Plünderbar 50 % (`BEUTE.PLUENDER_ANTEIL`), begrenzt durch den Laderaum.
- **Flotten-Plätze** (`SS.BALANCE.FLOTTEN_SLOTS`, `flotte.slots`): max = 1 + Computer-Technologie. Belegt = alle Einträge in `z.flotten` (Sonden, Expeditionen, Transporte …). Master: unbegrenzt. `flotte.pruefe` lehnt mit „Alle Flotten-Plätze belegt (x/y) – Computer-Technologie erhöht die Zahl.“ ab. Chip „Flotten x/y“ (Weltraum-Navigation, Flottenseite, rechte Leiste).
- **Migration** `z.ki.v = 4` (Spielstand-Version bleibt 13): KI-Militär und KI-Lager werden einmalig aufs neue Soll gekappt.
- **Beispieltabelle** (Kampfsimulation, Spieler greift mit seiner ganzen Flotte an):

| Spieler-Stufe (Punkte, Flotte, FK) | Siedler f 0,6 / 1,0 | Pirat f 0,5 / 0,9 | Rivale f 0,9 / 1,1 |
|---|---|---|---|
| Start (150 P, 2 Kl. Frachter + 1 Kl. Drohne, FK 3.000) | Militär 0 / 0 · Beute 4.773 / 6.806 · Verlust 0 | 0 / 0 · Beute 8.614 / 10.050* · Verlust 0 | 0 / 0 · Beute 10.050* · Verlust 0 |
| Früh (400 P, 10 Kl. Drohnen + 3 Kl. Frachter, FK 33.000) | Verteidigung 4.000 / 4.000 · Beute 9.570 / 14.024 · Verlust 0 | Militär 6.000 / 9.200 · Beute 15.500* · Verlust 0 / 3.000 | Militär 23.000 / 30.000 · Beute ≈15.400* · Verlust 6.000 / 12.000 |
| Mitte (1.500 P, 20 Korvetten + 5 Kl. Frachter, FK 416.000) | Verteidigung 44.000 / 62.000 · Beute 26.145 / 30.700* · Verlust 0 / 16.000 | Militär 116.000 / 160.400 · Beute ≈30.700* · Verlust 16.000 / 48.000 | Militär 309.000 / 392.000 · Sieg (Verlust 96.000) / Unentschieden (Verlust 192.000) |
| Spät (5.000 P, 50 Fregatten + 20 Korvetten + 5 Mittl. Frachter, FK 2,43 Mio.) | Verteidigung 150.000 / 250.000 · Beute 67.290 / 100.879 · Verlust 0 / 42.000 | Militär 704.400 / 966.200 · Beute 119.133 / 189.755 · Verlust 136.000 / 314.000 | Militär 1,82 / 2,30 Mio. · Sieg (Verlust 628.000) / Unentschieden |
| „Bauer“ (5.000 P, nur 10 Kl. Drohnen + 3 Kl. Frachter, FK 45.000) | Verteidigung 6.000 / 6.000 · Beute 15.500* · Verlust 0 | Militär 9.200 / 14.200 · Beute ≈15.400* · Verlust 3.000 / 6.000 | Militär 30.000 / 37.000 · Sieg (Verlust 9.000 / 21.000) |

\* = durch den Laderaum der Angriffsflotte begrenzt. Spieler-Forschung Waffen/Schild/Panzerung 0/1/3/5/5, KI-Forschung relativ dazu. Simulation: `/workspace/sternenspiel-0300/balance.js` (Kampfkern, deterministisch).
