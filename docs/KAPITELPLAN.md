# Sternenspiel – Kapitelplan

Stand: 2026-10-31 (0.14.0) · Jedes Kapitel ist für sich lauffähig, getestet (Node + Browser-Playtest Handy/Desktop) und wird einzeln committet.

**FEST (Sandro, 2026-10-19):** Kapitel 1 ist **nur Seitenstruktur + Layout**. **Jeder Menüpunkt bzw. einzelne Mechaniken
bekommen später eigene Kapitel.** Die Weltraum-Ansicht und die Startplätze kommen ebenfalls erst später.
Reihenfolge und Nummern der späteren Kapitel sind **noch offen** (legt Sandro fest) – die Liste unten ist nur eine Sammlung.

| Kapitel | Inhalt | Status |
|---------|--------|--------|
| 1 | **Reine Seitenstruktur**: 8 Menüseiten im gleichen Layout (ohne Inhalt), Ressourcenleiste als Platzhalter, Übersicht mit Hauptplanet + Koordinaten, Spielerprofile, automatischer Start, Speichern, Start-Fix/Versionsmarke | ✅ **erledigt** (0.5.0, 2026-10-19) |
| 2 | **Anlagen**: 13 Gebäude in 4 Gruppen, Bauauftrag (1 je Planet), Energie-Bilanz, Kunststoff-Kette, Raumflughafen mit Startplätzen A–Z, Punkte; Ressourcen-Seite + Übersicht zurück; Nachbesserung: Master-Modus, Info-Fenster, Rohölvorkommen + Geologie | ✅ **erledigt** (0.6.0 + 0.7.0, 2026-10-19) |
| 3 | **Forschung**: 18 Forschungen in 5 Gruppen, Forschungseinrichtung, 1 Forschung gleichzeitig (Echtzeit + offline), Voraussetzungen inkl. ODER, Energie-Technologie + Roboterforschung wirken, übrige Wirkungen über `bonus()`; vorher Sandros Antworten zu Kapitel 2 (T2/T3 über Punkte, keine Stufengrenze, Startplätze ÷ 11) | ✅ **erledigt** (0.8.0, 2026-10-19) |
| 4 | **Werft**: 23 Schiffe (3 Gruppen), 5 Waffentypen, 2 Hüllen, eigenes SVG je Schiff, Warteschlange (5 je Planet, Echtzeit + offline), Solarsatelliten in der Werft, Übersicht zeigt Werftauftrag | ✅ **erledigt** (0.9.0, 2026-10-30) |
| 5 | **Verteidigung**: Verteidigungswerft, 9 Anlagen (0.33.2, ohne Maschinen-Nest; inkl. Orbitalplattform), Zwei-Hüllen-System, Kampfkern Orbit → Boden, Trümmer/Reparatur/Schrott, Kampf-Simulator | ✅ **erledigt** (0.12.0, 2026-10-31; 0.33.2: 9 Anlagen, Salvenwerfer) |
| 6 | **Flotte**: Flottenfenster (Startbahnen/Hangar, Presets), Senden, Missionen, Seitenleiste | ✅ **erledigt** (0.13.0 + 0.13.1, 2026-10-31) |
| Kampf | **Kampfsystem / Kampfbericht** (Ergänzung Kampf nach Flotte, Sandro t31u): Spec Phasen/Hüllen/Waffen FEST, Rundenprotokoll je Typ, neuer Kampfbericht (Sieger + Verluste, Phase 1/2 mit Runden, Details-Dropdown, Trümmerfelder) | ✅ **erledigt** (0.14.0, 2026-10-31) |
| später | eigene Kapitel je Menüpunkt bzw. Mechanik (siehe unten) | offen |
| – | Offene Punkte | laufend: `docs/OFFENE-PUNKTE.md` |

---

## Kapitel 1 – reine Seitenstruktur ✅

- Linkes Menü (8 Punkte, feste Reihenfolge: Übersicht, Ressourcen, Anlagen, Forschung, Werft, Verteidigung, Flotte, Weltraum)
  + mittleres Inhaltsfeld; Handy: ausklappbares Menü (☰)
- Jede Menüseite ist eine eigene Seite im gleichen Layout: **nur Seitentitel + neutraler Platzhalter**
  („Wird in einem eigenen Kapitel ausgearbeitet.“) – keine Tabellen, keine Navigation, keine Kapitelnummern
- **Übersicht** (Grundgerüst): Hauptplanetname + Koordinaten, Knöpfe Speichern / Spieler wechseln / Zurücksetzen
- **Ressourcenleiste als Platzhalter**: Metall, Silizium, Rohöl, Strom sichtbar; Kunststoff T1–T3 und Antimaterie per Flag
  (`zustand.freigeschaltet.<id> = false`) ausgeblendet, im Datenmodell vorhanden
- Weltraum-Hierarchie 1 Universum / 5 Sektoren / 300 Systeme / 12 Planeten **nur im Datenmodell** (Koordinaten des Hauptplaneten)
- Startplätze: Regeln nur als Doku in `js/data/startplaetze.js` / `konstanten.js` / Datenmodell – **nichts sichtbar**
- **Spielerprofile** (Spielerauswahl, eigener Spielstand + Offline-Fortschritt je Spieler, Wechseln, Löschen mit Bestätigung)
- Automatischer Start auf zufälligem Hauptplaneten, Speichern/Autospeichern, Migration alter Spielstände
- Robuster Start: Cache-Schutz `?v=`, Versionsprüfung, Fehler sichtbar statt toter Knöpfe
- Retro-Weltraum-Stil mit eigenen SVG-Grafiken (`assets/`), alles offline
- Tests: Node-Tests, Browser-Playtests (Handy 412×915, Desktop 1366×768) → `playtest/kapitel1-final-*.png`, `playtest/kapitel1-profile-*.png`

## Kapitel 2 – Anlagen ✅

- **Ressourcen-Seite**: Rohstofftabelle (Bestand/Produktion/Verbrauch/Netto), Energiebilanz, Produktion je Gebäude mit Reglern
- **Übersicht**: Hauptplanet, Koordinaten, Sektor, System, Punkte, laufender Bauauftrag, Spielstand-Knöpfe
- **Ressourcenleiste**: Metall, Silizium, Rohöl, Strom (Erzeugung/Bedarf), Kunststoff T1–T3; Antimaterie ausgeblendet
- **Anlagen** (Kacheln in Gruppen): Metallmine, Siliziummine, Bohrstation · Solarfarm, Ölverbrennungsstation, Solarsatelliten
  (Anzeige) · Kunststoffwerk T1–T3 · Geologiestation, Raumflughafen, Werft, Verteidigungswerft, Forschungseinrichtung
- **Raumflughafen** mit Unterseite Startplätze A–Z (26 × 10 Stufen, Vorgänger Stufe 10 + Punkte, Kapazität) – 0.7.0
- **Nachbesserung 0.7.0:** MASTER-Testmodus, Info-Fenster je Gebäude, Rohölvorkommen + Geologie-Funde alle 24 Std., Kunststoff-Rezepte, T2/T3 gesperrt
- Bauzeit nach OGame-Formel (ab 0.8.0 mit Roboterforschung), keine Stufenobergrenze (0.8.0), 1 Bauplatz je Planet, Offline-Fertigstellung
- Forschung (bis Kapitel 3), Werft, Verteidigung, Flotte, Weltraum blieben Platzhalter
- Formeln/Werte: `docs/SPEZIFIKATION.md` Abschnitt C; Tests `tests/anlagen.test.js`, `tests/playtest-kapitel2.js` → `playtest/kapitel2-*.png`

## Kapitel 3 – Forschung ✅

- **Forschung-Seite**: Kasten laufende Forschung, Kasten Forschungseinrichtung, 5 Gruppen (Grundlagen, Waffen & Verteidigung,
  Antriebe, Flotte & Spionage, Fortgeschritten) mit Kacheln: eigenes SVG, Stufe, Beschreibung, Voraussetzungen grün/rot (ODER),
  Kosten, Dauer, Wirkung jetzt/nächste Stufe („wirkt jetzt“ / „ab späterem Kapitel“), Knopf „Forschen → Stufe n“ mit Sperrgrund, ⓘ
- Ausgeblendete Forschungen mit Zähler; Hinweis + Knopf „Forschungseinrichtung bauen“, wenn sie fehlt
- **Übersicht**: Kasten „Forschung“ mit Fortschritt, Restzeit, Abbrechen
- Energie-Technologie (+5 % Strom je Stufe) und Roboterforschung (Bauzeit ÷ (1 + 1,5 n)) wirken jetzt
- Master: sofort, kostenlos, ohne Voraussetzungen, alle 18 sichtbar
- Formeln/Werte: `docs/SPEZIFIKATION.md` A9 + C7; Tests `tests/forschung.test.js`, `tests/playtest-kapitel3.js` → `playtest/kapitel3-*.png`

## Spätere Kapitel (Sammlung, Reihenfolge offen)

| Thema | Menüseite | Bekannte Vorgaben (FEST) / Notizen |
|-------|-----------|------------------------------------|
| Forschungs-Wirkungen anwenden | Werft/Flotte/… | Waffen/Schild/Panzerung, Antriebe, Computer, Spionage, Astrophysik, Komprimierung, Graviton über `SS.kern.forschung.bonus()`; Antimaterie-Freischaltung offen |
| Werft | Werft | **23 Schiffe, 5 Waffentypen, 2 Hüllentypen**; Solarsatelliten bauen (Anzeige steht schon) |
| Verteidigung & Kampf | Verteidigung | **Schutzschild-Autoaktivierung (Solo-Regel)**, **Trümmer-Salvage 50–75 % Boden / 80 % Orbit** |
| Flotte | Flotte | **Treibstoffregeln** (Inhalt offen) |
| Startplätze im Flottenbetrieb | Flotte | Bau steht (Kapitel 2, Raumflughafen); Nutzung der Kapazität bei Starts + Hangar-Regel (SPEZIFIKATION A7/80) folgt mit der Flotte |
| ~~Weltraum-Ansicht~~ **erledigt 0.16.0** (Sektor/Sonnensystem/Planet, Missions-Knöpfe) | Weltraum | Hierarchie 1/5/300/12; Kolonisieren-Wirkung folgt |
| KI-Gegner | – | **5–10 Angriffe/Ereignisse täglich** |
| Balancing, Feinschliff | alle | – |

Die frühere Umsetzung von Rohstofftabelle, Weltraum-Navigation und Startplatz-Info (0.2.0–0.4.0) liegt in der Git-Historie
und kann beim jeweiligen Kapitel wiederverwendet werden.

## Kapitel 4 – Werft ✅

- (0.9.0) 23 Schiffe, 5 Waffentypen, 2 Hüllentypen (FEST), alle Werte ANNAHME (SPEZIFIKATION C8)
- Werftaufträge je Planet (max. 5), Bauzeit ÷ (1 + Werftstufe) und Roboterforschung, Abbrechen mit Erstattung
- Verteidigung, Flotte, Weltraum bleiben Platzhalter
- **0.10.0 – Schiffsliste nach Sandro:** 24 Schiffe (v2 + Bodensammler) in Kampf-/Hilfs-/Spezialschiffe, Warteschlange unbegrenzt,
  Orbitalverteidigungsplattform stationär (Bestückung Platzhalter), neutrale Platzhalterbilder, Spielstand v8 mit Migration
- **Merken für das Verteidigungs-/Kampf-Kapitel (Sandro, 2026-10-30 – später wieder aufgreifen):**
  - Kampfablauf: alles gleichzeitig (OGame-Stil, alle Einheiten kämpfen zusammen – Sandros Tendenz) oder getrennt (Schiffe/Verteidigung)?
  - Startplätze starten bei einem Angriff automatisch; der Hangar ist geschützt.
  - Trümmer: im Orbit sammelt der Wracksammler, am Boden der Bodensammler.
  - Verteidigungsanlagen werden zu Schrott: max. 50 %, abhängig von Forschung.

- **0.11.4 – Frachter-Leiter:** neuer Großer Frachter (250.000), Massengutfrachter 1.000.000 → 25 Schiffe fest.
- **Vorgemerkt (Sandro, t25u):** Orbitalverteidigungsplattform gehört künftig zur **Verteidigung (Kapitel 5)**, nicht zur Werft – Umzug beim Bau von Kapitel 5 (Schiffsanzahl dann neu prüfen).

## Kapitel 6 – Flotte ✅ (0.13.0, 0.13.1 Antworten t30u)

- Flottenfenster (Startbahnen + Hangar, 4 Presets), Sendefenster (Schiffe, Ziel, Favoriten, 6 Missionen, Lossenden), rechte Seitenleiste mit Flügen live.
- Fliegende Flotte → keine Orbit-Verteidigungsflotte (nur Plattform, dann Boden).
- Missionen wirken am Ziel erst mit Gegnern/Kolonien (Weltraum-Kapitel); bis dahin Hin- und Rückflug. Details: SPEZIFIKATION C10.

## Kapitel 5 – Verteidigung ✅ (0.12.0)

- Kampfregeln nach Sandro (t26s2/t26u): Phase Orbit (Startplätze + Orbitalplattform) → Phase Boden; Hangar geschützt, Nachrücken nach dem Kampf.
- Zwei-Hüllen-System (Metall + Energie gleichzeitig), neue Waffen Maschinenkanone (Gatling) und Magnetkanone (Railgun), Schiffe neu bewaffnet.
- 9 Verteidigungsanlagen + Orbitalverteidigungsplattform (aus der Werft umgezogen → 24 Schiffe), Verteidigungswerft-Warteschlange, Spielstand v9.
- Kampfkern + Simulator live; echte Angriffe, Trümmer einsammeln folgen mit Kapitel 6 „Flotte“. Details: SPEZIFIKATION C9.

## Kapitel Kampfsystem / Kampfbericht ✅ (0.14.0)

- Sandro t31u: bis zu 2 Phasen (Orbit, Boden nur bei ≥1 überlebendem Angreifer), Orbitalverteidigung eigenes System, Zwei-Hüllen + Waffentypen FEST (SPEZIFIKATION C11).
- Kampfkern: Rundenprotokoll je Gruppe (Start, Verluste, Hüllen, zugefügter Schaden, Waffeneinsatz).
- Kampfbericht (`js/ui/kampfbericht.js`) im Simulator: Sieger + Gesamtverluste oben, Phase 1/2 mit Rundentabellen (Verluste grün = eigene/Verteidiger, rot = Angreifer), Details-Dropdown je Phase, Trümmerfelder am Ende.
- Echte KI-Angriffe, Zufall, Beute, Trümmer einsammeln: später (OFFENE-PUNKTE 67–73).


## 0.16.0 – Weltraum-Ansicht (Sandro pt40u)
- Menü Weltraum mit Sektor-/Sonnensystem-Navigation, Systemansicht 1–12 + Expeditionsraum 13.
- Missions-Knöpfe mit Flotten-Deeplink, Spionage mit Auto-Sonde, Testgegner Alpha/Beta angreifbar.
- Pausiert bis Freigabe durch Sandro.
