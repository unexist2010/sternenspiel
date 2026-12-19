# Sternenspiel – Offene Punkte (Fragen an Sandro)

Stand: 2026-10-31 (0.13.1 Antworten t30u zu 58–66) · Alles hier ist bis zur Antwort als **ANNAHME** umgesetzt bzw. vorgemerkt.

## Wichtigste Fragen (bitte zuerst)

| # | Thema | Frage |
|---|-------|-------|
| 41 | Werft | **Bauzeit** je Schiff = (Metall + Silizium) / (2.500 · (1 + Werftstufe)) Std. × Roboterfaktor, mindestens 1 Sek. – ok? |
| 46 | Bilder | **Wartet auf Auswahl:** alle 48 Bildvorschläge (24 Schiffe × A/B) liegen unter `/workspace/sternenspiel-bildvorschlaege/<id>-a.png` / `-b.png` (Box, nicht im Repo). Sandro wählt je Schiff aus; im Spiel bleiben bis dahin Platzhalter-SVGs. |
| 37 | Forschung | **Sichtbarkeit:** Forschung erscheint, sobald mindestens eine Voraussetzung erfüllt ist (vorher ausgeblendet, Zähler „X weitere Forschungen“) – so gemeint? |

## Google-Sicherung (0.32.0) – offen

| # | Thema | Frage |
|---|-------|-------|
| 90 | Einrichtung | **Erledigt (0.32.1):** Client-ID eingetragen, Google-Knopf aktiv. Testnutzer: `orsaria.sandro@gmail.com`. |
| 91 | Anmeldung | Google-Zugang gilt ~1 Std.; pro Sitzung bzw. nach Ablauf ist **ein Klick** „Mit Google verbinden“ nötig (Browser erlauben das Anmeldefenster nur nach Klick). Ok so? |
| 92 | Testmodus | Im Status „Testen“ können sich nur eingetragene Testnutzer (max. 100) anmelden, mit Hinweis „App nicht überprüft“. Für alle öffnen = „Veröffentlichen“ (für `drive.appdata` ohne Prüfung möglich). |
| 93 | Löschen | Ein auf einem Gerät gelöschter Spieler wird beim Abgleich auch auf den anderen Geräten gelöscht (wenn dort nicht weitergespielt wurde) – gewünscht? |

## Weitere offene Punkte

| # | Thema | Frage |
|---|---------|-------|
| 0.31-1 | Galaxie | **Breakpoint 700 px** für Hybrid 1 (Fold aufgeklappt 707 px) – passt das, oder soll das Fold hochkant noch die Handy-Ansicht bekommen? |
| 0.31-2 | Piraten | Startwache = 1 Salvenwerfer (id raketenbatterie): 1 Kl. Drohne gewinnt ohne Verlust (Aufklärer seit 0.33.0 entfernt). 2 Kl. Frachter allein verlieren – das gilt aber auch gegen einen leeren Siedler (Regel: ohne Kampfschiff verliert die Flotte immer). So lassen? |
| 0.31-3 | Galaxie Handy | Eigenes Konzept für schmale Handys (< 700 px) ist in Arbeit (separat); bis dahin bleibt dort die Tabelle. |
| 0.31-4 | Spielstand | Sync zwischen Handy und PC (Export/Import-Code, Gist, Google Drive …) – Bewertung im Bericht 0.31.0, noch nicht umgesetzt. |
| 32 | Geologie | Takt beginnt mit Bau der Stufe 1, Ausbau setzt nicht zurück; Fundgröße nach Stufe zum Fundzeitpunkt; offline alle Funde nachgeholt (auch über 24 Std. hinaus) – ok? |
| 33 | Master | Master-Bauten geben Punkte; Raumflughafen bzw. Forschungseinrichtung bleiben Voraussetzung – ok, oder Master ohne Punkte? |
| 26 | Anlagen | Grundwerte/Kosten der Gebäude (Tabelle SPEZIFIKATION C2), Grundproduktion Hauptplanet 30 Metall / 15 Silizium, Startbestand 500/300/100 – ok? |
| 27 | Anlagen | Bauzeit zählt nur Metall + Silizium (OGame); sollen Rohöl/Kunststoff mitzählen? |
| 29 | Anlagen | Solarsatellit: 30 Strom je Satellit (fest) oder abhängig von der Planetentemperatur wie in OGame? |
| 30 | Anlagen | Drosselung: Verbraucher drosseln den Ertrag, ziehen aber vollen Strom (OGame). Sollen Kunststoffwerke bei Rohstoffmangel auch weniger Strom ziehen? |
| 31 | Antimaterie | Wodurch wird Antimaterie freigeschaltet (Forschung, ein Gebäude, ein Ereignis)? |
| 6 | Grundgerüst | Start-Koordinate zufällig (jetzt so) – oder z. B. bevorzugt in einem bestimmten Sektor / weit weg von KI-Gegnern? |
| 7 | Grundgerüst | Systemnummern global 1–300 (`3:133:5`, jetzt so) oder je Sektor 1–60 (`3:13:5`)? |
| 9 | Grundgerüst | Namen ok (Universum „Sternenreich“, Sektoren Alpha–Epsilon, erzeugte System-/Planetennamen)? |
| 11 | Grundgerüst | Offline-Fortschritt: Kappung auf 24 Std. ok? Volle Rate oder reduziert? |
| 16 | Werft | Schiffsliste nach Sandro umgesetzt (0.10.0, 24 Schiffe); offen nur noch Einzelwerte (Tempo-Skala ×125, Kampfwerte) – Tabelle in SPEZIFIKATION C8. Waffen: 5 Waffentypen (Laser, Ionen, Plasma, Raketen, Graviton), 2 Hüllen (Leichtmetall, Verbund); alle Namen, Kosten, Kampfwerte, Voraussetzungen = ANNAHME, Tabelle in SPEZIFIKATION C8. |
| 17 | Verteidigung | Schutzschild-Autoaktivierung: wann genau, Kosten, Abklingzeit? |
| 18 | Verteidigung | Trümmer am Boden 50–75 %: Zufall oder abhängig von etwas? Gilt Salvage für Schiffe und Verteidigung? |
| 19 | Flotte/Startplätze | Treibstoffregeln: welcher Rohstoff, Verbrauchsformel, was bei leerem Tank? |
| 20 | Flotte/KI | Sind andere Planeten von KI-Gegnern besetzt? Kann man weitere Planeten besiedeln? |
| 21 | KI | KI 5–10 Ereignisse täglich: nur Angriffe oder auch andere Ereignisse? Laufen sie offline weiter? |
| 23 | Grundgerüst | Spielerprofile: Name Pflicht und eindeutig, max. 20 Spieler, „Zurücksetzen“ behält Name + Hauptplanet (jetzt so) – passt das? |
| 24 | Grundgerüst | Sollen Profile später exportiert/importiert werden können (Sicherung, anderes Gerät)? |
| 25 | Kapitelplan | In welcher Reihenfolge sollen die späteren Kapitel kommen (je Menüpunkt bzw. Mechanik, z. B. Ressourcen → Anlagen → Forschung …)? |
| 22 | – | Endgültiger Name: „Sternenspiel“, „Sternenreich“ oder „Weltraumspiel“? |

## Kapitel 6 Flotte – offen (Stand 0.13.1)

| # | Thema | Frage |
|---|-------|-------|
| 58 | Presets | **SPÄTER** (Sandro t30u: „checken wir später mal“) – Regeln bleiben ANNAHME, nichts geändert. |
| 63 | Transport | Ladungsauswahl ist da (0.13.1); Ziel-Lager: Rohstoffe sind global → bei eigenem Ziel gutgeschrieben, bei fremdem abgeliefert (ANNAHME). |
| 64 | Rückruf | Rückruf von Flotten (OGame: ja)? – offen. |
| 65 | Sendefenster | **Teilweise:** Senden jetzt im Flottenfenster, Tabs „Startplatz“/„Hangar“ als große zuklappbare Dropdowns. „Rest erklär ich später“ (Sandro). |
| 66 | Handy | Seitenleiste auf dem Handy unten – offen. |
| – | Universumstempo | `UNIVERSUM_TEMPO` = 1 (ANNAHME, nicht bestätigt). |

## Beantwortet (0.13.1, Sandro t30u)

- **59** Verteidigung: **nur wenn ALLE Startplätze** durch Flotten unterwegs belegt sind, gibt es keine Verteidigungsflotte; bei z. B. 70/100 verteidigen die übrigen 30 Startbahn-Schiffe – **FEST**, Kampfkern + Simulator angepasst.
- **60** OGame-Flugformeln bleiben, Tempo je Schiff unterschiedlich (langsamstes zählt) – **FEST**.
- **61** Master: Flugzeit **sofort** (Ankunft sofort, Rückflug ebenfalls sofort, kein Rohöl) – **FEST**.
- **62** Missionen wie OGame: **Stationieren = nur hin** (Rohöl einfach), **Transport = hin und zurück** – **FEST**. Übrige Missionen bis zum Weltraum-Kapitel hin und zurück (ANNAHME).
- **63** Transport: Ressourcen werden am Ziel **sofort entladen**, Flotte kehrt **sofort und automatisch** zurück – **FEST**.

## Kapitel Kampfsystem / Kampfbericht (0.14.0) – bewusst SPÄTER

| # | Bereich | Punkt |
|---|---------|-------|
| 67 | Kampf | ~~Schnellfeuer~~ **gestrichen** (0.22.1, Sandro): keine Daten, keine Anzeige, nicht im Kampf. |
| 68 | Kampf | **Zufall** (Trefferverteilung würfeln) statt Erwartungswerte; Rundenzahl 6 je Phase = ANNAHME. |
| 69 | Kampf | **Beute** nach gewonnenem Angriff. |
| 70 | Trümmer | **Salvage-Details**: Quoten Orbit/Boden/Reparatur/Schrott, Einsammeln mit Wracksammler/Bodensammler (siehe 54). |
| 71 | Werte | **Def-Werte-Feinschliff** (Kosten, Angriff, Hüllen; siehe 56). |
| 72 | Orbital | **Orbitalverteidigung**: Ausbaustufen als echtes Stufen-System? Zerstörung nur bei überlebendem Koloss/Titan – feste Regel oder Chance? |
| 73 | Allgemein | **Universumsgeschwindigkeit** (Faktor für Flug/Bau) und **echte KI-Angriffe** mit Kampfbericht in den Nachrichten. |

## Kapitel 5 Verteidigung (0.12.0) – offen „später“ (Sandro t27u)

| # | Thema | Frage |
|---|-------|-------|
| 54 | Trümmer | **SPÄTER** (Sandro: „machen wir später genauer“): Orbit 30 % (Bergung 80 %); Reparatur 50 % + 2 %/Panzerung (max. 80 %); Schrott 25 % + 2,5 %/Roboter (max. 50 %, Bergung 50–75 %). Ist „Bergung“ eine Forschung, ein Schiff oder eine Option? – bleibt ANNAHME, wird neu erklärt. |
| 56 | Werte | **SPÄTER** (zusammen mit 54): Anlagen-Kosten/Kampfwerte und Schiffs-Bewaffnung (SPEZIFIKATION C9) bleiben ANNAHME; Schnellfeuer gestrichen. |
| 57 | Bilder | **SPÄTER:** Verteidigungsanlagen bekommen eigene Bilder (Sandro: ja) – bis dahin SVG-Platzhalter. |

## Beantwortet (0.12.1, Sandro t27u)

- **51** Kampf-Zahlen ok: ×1,5 metallwirksam / ×0,5 reine Energie nach Energie-Zusammenbruch, max. 6 Runden je Phase – **FEST**.
- **52** Ziele ohne Energiehülle (nie vorhanden oder schon weg) bekommen den Bonus/Malus wie „Hülle gebrochen“ – **FEST**, umgesetzt.
- **53** Schildkuppel/Festungsschild: **kein Cooldown**, nach jedem Angriff automatisch wieder aktiv (wird nie zerstört) – **FEST**, umgesetzt.
- **55** Orbitalverteidigungsplattform: nach Angriff immer **100 %** wieder da (wie OGame-Mond); nur ein sehr großes Schiff (Titan, Liste `PLATTFORM_ZERSTOERER`, ANNAHME: Titan muss den Kampf überleben) zerstört sie dauerhaft – dann Reparatur-Quote, Rest → Orbit-Trümmer. **FEST**, umgesetzt. Welche Schiffe außer Titan (Koloss?) zählen und Zerstörungs-Chance wie Mondzerstörung → später.

## Merken für das Verteidigungs-/Kampf-Kapitel (erledigt in 0.12.0, siehe SPEZIFIKATION C9) (Sandro: „merken wir uns für später“)

| # | Thema | Merkpunkt |
|---|-------|-----------|
| 47 | Kampf | Kampfablauf alles gleichzeitig (OGame-Stil, Sandros Tendenz) oder getrennt? |
| 48 | Kampf | Startplätze starten bei Angriff automatisch; Hangar ist geschützt. |
| 49 | Kampf | Trümmer: Orbit → Wracksammler, Boden → Bodensammler. |
| 50 | Verteidigung | Verteidigung wird zu Schrott: max. 50 %, abhängig von Forschung. |

## Erledigt

- ~~39 Werft-Warteschlange~~ → **unbegrenzt** (Sandro, 0.10.0).
- ~~43 23 oder 24 Schiffe~~ → **24 bleibt fest** (Sandro, 0.11.0). **0.11.4: bewusst 25** – neuer Großer Frachter (Sandro).
- ~~44 Bodensammler-Werte~~ → bestätigt (12.000 M / 8.000 Si / 3.000 Öl, Ladung 75.000) (Sandro, 0.11.0).
- ~~45 Alte Schiffe ohne Entsprechung~~ → dürfen verworfen werden (Sandro, 0.11.0).
- ~~40 Sperre Werft-Ausbau ↔ Schiffbau~~ → ja, bleibt (Sandro, 0.10.0).
- ~~42 Zivile Schiffe mit Raketen / Antimaterie-Frachter~~ → durch Sandros Schiffsliste ersetzt (Hilfsschiffe unbewaffnet, kein Antimaterie-Frachter).

- ~~Forschung (Kapitel 3)~~ → freigegeben und umgesetzt (0.8.0): 18 Forschungen, Forschungseinrichtung, ET/Roboter wirken, Rest berechnet.
- ~~Kunststoff-Freischaltung durch Forschung?~~ → nein, T2/T3 über Punkte (Sandro, 0.8.0).

- ~~Freischaltung Kunststoffwerk T2/T3~~ → über Spielerpunkte (Sandro, 0.8.0); Schwellen T2 500 / T3 5.000 sind ANNAHME (SPEZIFIKATION A8).
- ~~Geologie-Fundgröße ab Stufe 3~~ → ×1,25 je Stufe bleibt (Sandro, 0.8.0).
- ~~Startplatz-Bauzeiten zu lang~~ → Bauzeit ÷ 11, Z10 ≈ 342 Tage (Sandro: ÷ ~10, höchstens ~1 Jahr; 0.8.0).
- ~~Höchststufe 30~~ → keine Obergrenze für Gebäude, Raumflughafen bleibt 1, Startplätze 10 (Sandro, 0.8.0).
- ~~Flottenversand mit zu wenig Kapazität~~ → Info „zu wenige Startplätze“ (Sandro, 0.8.0; Regel für das Flotten-Kapitel, SPEZIFIKATION A8/88).

- ~~Strom: Bilanz oder lagerbar?~~ → OGame-Bilanz passt so (Sandro, 0.7.0).
- ~~Kunststoff-Raten~~ → T2 = 40 Rohöl + 20 Metall, T3 = 1000 Rohöl + 500 Silizium + 500 Metall, T1 unverändert (Sandro, 0.7.0). Ausstoßmengen je Stufe bleiben ANNAHME (SPEZIFIKATION C2).
- ~~Startplätze 10 (A–J) oder 26 (A–Z)?~~ → 26 (A–Z), je 10 Stufen, B erst nach A Stufe 10 + Punkte, A10 ≈ 100, bis Z10 ≈ 10 Mrd. (Sandro, 0.7.0). Werte siehe Frage 3.
- ~~Punkte~~ → OGame-artig, 1 Punkt je 1.000 ausgegebene Rohstoffe (Sandro, 0.7.0). Gewichtung Kunststoff (T1 ×2, T2 ×4, T3 ×8) bleibt ANNAHME.
- ~~Geologiestation am Hauptplaneten~~ → Rohölvorkommen 1.000.000, Bohrstation fördert daraus, Geologie findet alle 24 Std. ein Feld (Sandro, 0.7.0). Abbrechen erstattet weiterhin 100 % (ANNAHME, ohne Einwand).

- ~~Startplätze: Flotte oder Anlagen?~~ → Raumflughafen unter Anlagen (Kapitel 2, Sandro).
- ~~Geologiestation~~ → findet Rohölfelder pro Stunde, begrenzt Bohrstationen auf Nicht-Hauptplaneten (Kapitel 2, Sandro).
- ~~Kunststoff-Kette~~ → T1 Rohöl, T2 Rohöl + Metall, T3 Rohöl + Silizium + Metall (Kapitel 2, Sandro).
- ~~Grundproduktion~~ → kleine Grundproduktion nur am Hauptplaneten (Kapitel 2, Sandro).
- ~~Startet man mit Startplatz A? / Punkteschwellen / Kapazität~~ → jetzt in Frage 3 und 4 oben (Kapitel 2).

- ~~Start-Knopf reagiert auf der Live-Seite nicht~~ → Ursache gemischter Browser-Zwischenspeicher nach Update; behoben mit `?v=`-Cache-Schutz + Versionsprüfung (0.4.0, 2026-10-19).

- ~~Startplatz-Wahl A–Z beim Spielstart / Startplatz-Boni / Stufe als Planeten-Eigenschaft~~ → war ein Missverständnis; Sandro hat klargestellt: automatischer Start, Startplätze = Flotten-Startplattformen (2026-10-19).

- ~~Fragen 34, 35, 36, 38 (Roboter, Energie-/Waffenwerte, Kosten/Graviton, Master braucht Einrichtung)~~ → von Sandro bestätigt (2026-10-30, 0.9.0).

## Schiffsbilder (Sandro, 0.11.1)

**Freigegeben und eingebaut** (`assets/schiffe/<id>.png`, 400×400): Aufklärer B, Kleine Drohne B, Mittlere Drohne B, Schwere Drohne A, Korvette A, Fregatte B, Zerstörer A, Kreuzer A, Schlachtkreuzer A, Schlachtschiff A, Träger A, Koloss A, Mittlerer Frachter A, Wracksammler A, Spionagesonde B, Kolonieschiff A, Treibstofftanker A.

**Noch offen – neue Vorschläge C/D zur Bewertung** (`/workspace/sternenspiel-bildvorschlaege/<id>-c.png`/`-d.png`, bis dahin SVG-Platzhalter):
- Bomber (neu, an A angelehnt, sichtbare Bomben)
- Titan (komplett neues Design, siliziumlastig)
- Kleiner Frachter (Basis Bodensammler B, ohne Sammler und ohne seitliche Triebwerke)
- Massengutfrachter (neu, an A angelehnt)
- Bodensammler (neu, am Boden auf einem Schlachtfeld)
- Solarsatellit (komplett neu)
- Orbitalverteidigungsplattform (Mischung aus A und B)

**Reserve für andere Schiffe:** Korvette B, Zerstörer B, Schlachtkreuzer B (Fronttriebwerk stört Sandro), Schlachtschiff B (für etwas Großes).


## Schiffsbilder (Sandro, 0.11.2)
**Eingebaut (PNG):** Titan C, Kleiner Frachter D, Bodensammler C, Solarsatellit C (jetzt 21 PNGs).
**Offen:**
- Massengutfrachter: Basis C, Fronttriebwerke entfernt → Vorschläge `massengutfrachter-e.png`, `-f.png` (Sandro will nochmal sehen)
- Bomber: C/D abgelehnt → Reserve `bomber-reserve-*.png` (Bomber A/B, Korvette B, Zerstörer B, Schlachtschiff B, Schlachtkreuzer B + Umbau ohne Fronttriebwerk) und neue `bomber-e/f/g.png`
- Orbitalverteidigungsplattform: neue Vorschläge `-e` bis `-h`

## Schiffsbilder (Sandro, 0.11.3)
**Eingebaut (PNG):** Bomber G (`assets/schiffe/bomber.png`) → jetzt 22 Schiffe mit PNG.
**Orbitalverteidigungsplattform – 6 Stufenbilder** (`assets/schiffe/orbitalverteidigungsplattform-1.png` … `-6.png`, Serie klein → Festung).
Bild richtet sich nach der Anzahl am Planeten (`SS.DATEN.schiffBild`, Schwellen in `js/data/schiffe.js`):
Stufe 1: 0–1 · Stufe 2: 2–3 · Stufe 3: 4–6 · Stufe 4: 7–10 · Stufe 5: 11–20 · Stufe 6: 21+. Ohne Anzahl SVG-Fallback.
~~Massengutfrachter g/h/i~~ → **erledigt 0.11.4:** H = Großer Frachter (250.000), G = Massengutfrachter (1.000.000). Jetzt 24 Schiffe mit PNG.

## 0.11.4 – Frachter-Leiter
- **ANNAHME Großer Frachter:** Kosten 25.000 Metall / 20.000 Silizium / 4.000 Rohöl, Impuls, Leichtmetall, Schild 50, Tempo 7.500, Verbrauch 150, Werft 6, Impuls 5 + Komprimierung 4.
- **ANNAHME Massengutfrachter (neu):** Kosten 120.000 / 90.000 / 30.000 + K1 2.000, Hyperraum, Verbund, Schild 150, Tempo 5.000, Verbrauch 500, Werft 8, Hyperraum 4 + Komprimierung 7.
- **Offen:** Titan hat ebenfalls 1.000.000 Ladung – ggf. später senken, damit der Massengutfrachter klar der Transporter ist (nicht ohne Auftrag geändert).
- **Vorgemerkt:** Orbitalverteidigungsplattform → Verteidigung (Kapitel 5) statt Werft; noch nicht umgebaut.

## 0.14.1 – Testphase (t32u)
- **Erledigt:** Testphase mit 2 Minimal-Gegnern, echte Spionage/Angriffe.
- **Später:** vollständiges Weltraum-Kapitel, KI-Gegner/Wellen, Beute, Zufall (Kolonisierung erledigt 0.18.0).
- **Offen:** Orbitalverteidigungsplattform für schwache Gegner zu stark (bei Alpha deshalb weggelassen, sonst Unentschieden).
- **Offen:** Spionagesonden-Verluste/Sichtbarkeit ohne Master; Reparaturquote rundet bei 1 Anlage auf „repariert“ (ANNAHME).

## 0.14.2 – Zivilschiffe + Trümmer bergen (t33u)
- **Erledigt:** Zivilschiffe kämpfen nicht; Totalverlust vernichtet sie; Mission „Trümmer bergen“; Auto-Bergung mit Wracksammlern nach Sieg; Boden-Schrott nur für Besitzer.
- **Beantwortet (t34u):** Verteidiger-Zivil auf Startplätzen vernichtet, im Hangar geschützt (siehe 0.14.3).
- **ANNAHME (bleibt):** Bergung nur Trümmer des aktuellen Kampfes oder ganzes Feld (ANNAHME: ganzes Feld bis Kapazität)?
- **Offen:** Bodensammler-Mission für eigenen Boden-Schrott; Bergung vom eigenen Planeten; Verteilung der Kapazität auf Metall/Silizium (aktuell Metall zuerst).

## 0.14.3 – Hangar-Schutz + Spionage (t34u)
- **Erledigt (FEST):** Verteidiger-Zivil nur auf Startplätzen vernichtet, Hangar bleibt; Spionage ohne Hangar-Inhalt, nur Hinweis auf Bodenbewegungen.
- **ANNAHME (unverändert):** Bergung nimmt das ganze Orbit-Feld bis Kapazität, Metall zuerst, Silizium danach; Gutschrift bei Rückkehr.
- **Offen:** Hinweis später abhängig von Spionage-Forschung/Sondenanzahl abstufen?

## Expeditionen (0.15.0) – offen
- **Ausschlussliste Schiffsfunde** (Sandro liefert): aktuell nur Default `kolonieschiff` (+ stationäre Schiffe) in `SS.BALANCE.EXPEDITION.AUSSCHLUSS`.
- Zahlen prüfen: Haltezeit-Formel, Fundchancen, Event-Gewichte, Cap (Punkte × 100), Piratenstärke, Verzögerung ×2.
- Antimaterie/Strom als Fund? (derzeit weggelassen)
- Expeditionsraum Position 13 bestätigen (Galerie zeigt Pos. 13 noch nicht an).
- Piraten: „1 Schiff entkommt“ als Schutz gegen Totalverlust ok?

## 0.16.2 – Tempo-Leitlinie (Sandro t44u, FEST)
- **Kleiner Frachter** bewusst early-schnell (ähnlich kleinen Kampfschiffen) – bestätigt, keine Änderung.
- **Spionagesonde** OGame-schnell (Tempo 100.000.000, Flüge in Sekunden).
- **Große Schiffe** (Koloss, Titan) langsam, aber nicht RIP-extrem – Titan ohne Auftrag nicht ändern.

## 0.20.0 KI – offen
- Balance KI (Nachwuchsraten, Überfall-Chance, Faktor-Verteilung) nach Spieltest feinjustieren.
- KI-Angriffe auf den Spieler (aktuell AUS), Rivalen-Verhalten „aktiv“ ausbauen.

## Feedback Sandra (erste Tests, 7.12.2026) – UMGESETZT in 0.35.0 (Freigabe Sandro t157u, ergänzt t158u–t161u)
- **A. Tutorial → umgesetzt als Kapitel-Tutorial** (t159u): „Aufbau“ (automatisch beim Spielstart), „Forschung“ (ab Forschungseinrichtung 1, beim ersten Besuch), „Werft & Raumflughafen“ (ab Werft + erstem baubaren Schiff, beim ersten Besuch), „Flotte & Universum“ (automatisch ab dem ersten Schiff). Jeder Schritt einzeln überspringbar, am Ende „Beim nächsten Spielstart nochmal anzeigen“ / „… nicht mehr anzeigen“, je Spieler im Spielstand; neu abspielen unter „Missionen“. Bestehende Spieler sehen es einmal (gilt als nicht abgeschlossen, t158u).
- **B. Missionen → umgesetzt:** 19 Missionen in einer Kette (js/data/missionen.js), mehrere Ziele je Mission, Belohnung bescheiden (t158u; drei Einheiten: Kleine Drohne, Salvenwerfer, Spionagesonde). Bestehende Spieler: schon erfüllte Missionen werden ohne Belohnung abgehakt.
- **C. Avatare + Planetenbild → umgesetzt:** Stift am Planetenbild (Übersicht), 8 Avatare (t160u) mit eigenem Stift im Kommandant-Panel, Auswahl beim Anlegen (t161u, Vorauswahl M1 / Planet 01). Alte Stände bekommen still M1.
- Offen/später: weitere Missionsketten (pve-missionen.md B/C), Kriegsbanner/Premium bewusst NICHT umgesetzt.

## 0.35.1 – eigenes Lager je Planet (Sandro t162u)
- **ANNAHME:** Start-Lager einer neuen Kolonie = 500 Metall, 300 Silizium, 100 Rohöl (`BALANCE.STARTBESTAND_KOLONIE`); die Spezifikation nennt keinen Wert. Bei Bedarf anpassen.
- Weiterhin keine Lagergrenzen (keine Speichergebäude, FEST). Offen: Speichergebäude/Plünderschutz je Planet wären der nächste OGame-Schritt – nur auf Auftrag.
- Migration setzt bestehende Kolonien auf das Start-Lager zurück (ohne Nachproduktion); der Hauptplanet behält das bisherige gemeinsame Lager vollständig.
- **Getrennt, nicht Teil von 0.35.1:** Sandra sieht den zweiten Testspieler in der Galaxieansicht nicht – es gibt keinen Server, in dem sich Spieler begegnen (gemeinsames Universum = gleiche deterministische NPCs aus derselben Saat, Spielstände liegen je Konto lokal/Drive).

## 0.36.0 – KI nach Startbahn-Kapazität, Spionage-Sperre (Sandro pt167u)
- ANNAHMEN: Kapazität = größte Startbahn eines einzelnen Planeten (`bau.kapazitaet`); die Sperre zählt in Echtzeit (6 h) und verlängert sich bei erneuter Spionage nicht; nachgeholt werden höchstens 3 Wachstumsschritte.
- Ohne Startplätze (Kapazität 0) ist die wirksame FK 0 → Piraten/Rivalen haben nur ihre Start-Wache, Siedler gar keine Verteidigung (nur Spieler ohne Raumflughafen, praktisch nur Frühphase).
- Offen/beobachten: Piraten sind nach der neuen Regel für Spieler mit kleiner Startbahn deutlich schwächer (25–40 % der wirksamen FK). Beim Spieltest prüfen, ob Rivalen (75–95 %) genug Druck machen oder die Prozentsätze angehoben werden sollen.

## 0.37.0 – Retro-Ansicht Stufe 1 (Sandro pt169u)
- ANNAHMEN: Ansicht je Gerät (localStorage), nicht im Spielstand/Google-Sync. Nicht umgestellte Seiten = normale Grafik-Seite statt Retro-Rahmen. „Einstellungen“ ist eine Retro-Unterseite der Übersicht (Grafik-Ansicht: „Details & Spielstand“ wie bisher). Spielername ist (wie in der Grafik-Ansicht) nicht änderbar.
- Offen (nächste Stufen): Retro-Fassungen für Gebäude, Forschung, Werft, Verteidigung, Flotte, Weltraum/Galaxie, Nachrichten, Missionen, Rangliste (Konzeptbilder in sternenspiel-konzept/retro/).

## 0.37.1–0.37.3 – Retro-Ansicht vollständig
- ANNAHMEN: Retro-Seiten nutzen dieselben Bausteine wie die Grafik-Seiten im Retro-Stil (gleiche Funktionen, IDs, Tutorial-Ziele); Gebäude als Liste statt Planetenkarte, Weltraum als Systemtabelle statt Galaxie-Szene. Forschung/Werft/Verteidigung kamen gemeinsam als 0.37.2, Flotte/Weltraum/Nachrichten/Missionen/Rangliste gemeinsam als 0.37.3.
- Offen/Feinschliff: Startplatz-Kacheln, Nachrichten-Reiter und Flotten-Schiffsliste behalten teils ihre Grafik-Optik (funktional, aber nicht ganz im Tabellenstil der Mockups).

## 0.38.0 – Rohstoffe-Seite, neue Reihenfolge (Sandro pt170u)
- ANNAHMEN: „Rohstoffe“ steht im Menü direkt nach „Gebäude“; Alias `#ressourcen` zeigt jetzt dorthin. Die Gebäudeliste ist in der Grafik-Ansicht jetzt standardmäßig aufgeklappt (sonst wäre „Liste direkt nach den Reitern“ nicht sichtbar). Der Kasten „Planet“ (Reiter Anlagen) bleibt, steht aber vor dem Bauauftrag. In Retro hat die Seite „Rohstoffe“ den Retro-Skin der übrigen Seiten (Tabellen + Regler), keine neue Sonderoptik. Das Menü-Bild für „Rohstoffe“ ist ein einfaches selbst erzeugtes Platzhalter-Icon (Fässer).
- Startplätze (Grafik-Ansicht) hat weiterhin Brotkrumen statt Reiter – Sandro meinte nur den Retro-Rahmen.
- Offen: ggf. eigenes Bild für das Menü „Rohstoffe“; Kästen ganz unten könnten auf dem Handy per Sprunglink erreichbar sein (bei Bedarf).

## 0.39.0 – stärkere Gegner, Söldner (Sandro pt172u)
- ANNAHMEN: Söldner starten mit 3 am Welt-Tag 0 (+1 alle 12 Welt-Tage, max. 8) im Abstand 4–25 Systeme zur Mitte; Mix 50/50 Verteidigung/Flotte, Nachwuchs 20 %, Forschung +1; „mind. 2× so stark wie Piraten“ gilt am gleichen Platz der Faktor-Spanne (0,8 vs. 0,4 bis 1,2 vs. 0,6), nicht Söldner-Minimum gegen Pirat-Maximum (0,8 vs. 0,6). Söldner-Beute: Sockel wie Rivalen (6.000), +1.200 × P^0,8, damit es keinen Früh-Jackpot gibt; „mehr Trümmer“ ergibt sich aus der größeren Flotte (kein eigener Trümmer-Faktor). Der Deckel für Söldner-Militär ist 1,3 × Punkte statt 0,8, sonst würde er die 1,2 × FK abschneiden.
- Migration hebt bestehende Piraten/Rivalen sofort an (Spiel soll härter werden); Spieler mit Flotte sehen daher am ersten Tag nach dem Update stärkere NPCs und neue Söldner.
- Offen: Söldner-Namen/Symbol (nur Gold-Ring), ob Söldner später aktiv Spieler überfallen sollen (bleibt aus), Feinabstimmung der Zahlen nach Sandros Praxistest.

## 0.40.0 – Werft-Hangars (Sandro t189u)
- ANNAHMEN: Hangar ist Standard, die bisherige Liste bleibt per Umschalter „Liste“ erreichbar (Beschreibung, Kampfwerte, Hülle/Waffen, Filter „Nicht baubare ausblenden“ gibt es nur dort bzw. im Info-Fenster „i“). Umschaltpunkt PC ↔ Handy-Layout bei 1024 px (Tablets im Hochformat bekommen das Quadratbild). Startreiter T1, danach der zuletzt gewählte.
- Die Hallenbilder zeigen alle Schiffe auch dann, wenn sie noch gesperrt sind; gesperrte Karten nennen die fehlenden Voraussetzungen, Bauen ist dann aus.
- Offen: Verteidigung im gleichen Stil (Stufen D1 leicht, D2 schwer, Spezial) – wartet auf freigegebene Konzeptbilder.
