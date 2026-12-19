# Sternenspiel – Spezifikation

Stand: 2026-10-19 · Kapitel 3 = Forschung (0.8.0, erledigt) · Kapitel 2 = Anlagen (0.6.0, Nachbesserung 0.7.0, Antworten 0.8.0) · Kapitel 1 = reine Seitenstruktur (0.5.0)

**Wichtig:** Abschnitt A enthält nur, was Sandro festgelegt hat (**FEST**). Alles in Abschnitt B ist von mir
gesetzt (**ANNAHME**) und kann jederzeit geändert werden – Zahlen stehen zentral in `js/data/konstanten.js`. Abschnitt C beschreibt die Formeln und Werte von Kapitel 2; Zahlen dort sind ANNAHME, außer wo FEST steht.

---

## A. Verbindlich (FEST, aus Sandros Vorgaben)

### A1. Allgemein (erste Runde)

| # | Punkt | Kapitel |
|---|-------|---------|
| 1 | Rohstoffe: **Metall, Silizium, Rohöl, Strom, Kunststoff in Tier T1, T2, T3, Antimaterie** | 1 (Datenmodell; Leiste zeigt nur Metall, Silizium, Rohöl, Strom) |
| 2 | **Geologiestation** (Gebäude, z. B. zum Erkunden/Bestimmen der Lagerstätten bzw. Rohstoffvorkommen) | später (eigenes Kapitel) |
| 3 | **Startplätze** mit **Stufe 1–15** (Bedeutung präzisiert, siehe A3) | später (eigenes Kapitel) |
| 4 | **23 Schiffe**, **5 Waffentypen**, **zwei Hüllentypen** | später (eigenes Kapitel) |
| 5 | **Schutzschild-Autoaktivierung** als Solo-Regel | später (eigenes Kapitel) |
| 6 | **Trümmer-Salvage: 50–75 % am Boden, 80 % im Orbit** | später (eigenes Kapitel) |
| 7 | **Treibstoffregeln** (Inhalt noch nicht festgelegt) | später (eigenes Kapitel) |
| 8 | **KI-Gegner: 5–10 Angriffe/Ereignisse täglich** | später (eigenes Kapitel) |
| 9 | ~~Kapitelstruktur 1–7~~ → ersetzt: jeder Menüpunkt / jede Mechanik bekommt ein eigenes Kapitel (A5) | Doku |

### A2. Kapitel 1 = NUR Layout/Grundgerüst (Präzisierung – Punkte 12, 15–17 durch A5 ersetzt)

| # | Punkt | Umsetzung |
|---|-------|-----------|
| 10 | Seitenstruktur: **linkes Menü + mittleres Inhaltsfeld** (Retro-Layout); auf dem Handy erreichbar (ausklappbar) | `index.html`, `css/style.css` (☰-Menü unter 860 px) |
| 11 | Menüpunkte **genau in dieser Reihenfolge**: **Übersicht, Ressourcen, Anlagen, Forschung, Werft, Verteidigung, Flotte, Weltraum** | `js/data/menue.js` |
| 12 | ~~Weltraum-Hierarchie: **1 Universum, 5 Sektoren, 300 Sonnensysteme, 12 Planeten pro System**; im Datenmodell und auf der Weltraum-Seite navigierbar~~ → ersetzt durch A5 | `js/data/weltraum.js`, Seite „Weltraum“ |
| 13 | **Planetengrößen und Feldlimits werden komplett ignoriert** (nicht implementiert, nicht angezeigt) | kein Feld im Datenmodell (Test prüft das) |
| 14 | **Hauptplanet** des Spielers ist in der Hierarchie verortet | `zustand.heimat = {sektor, system, planet, name}` |
| 15 | ~~Ressourcenleiste oben: **Metall, Silizium, Rohöl, Strom, Kunststoff T1, T2, T3**; **Antimaterie versteckt bis zur Freischaltung**~~ → ersetzt durch A5 | `zustand.freigeschaltet.antimaterie = false` |
| 16 | ~~**Platzhalter-Seiten** für Anlagen, Forschung, Werft, Verteidigung, Flotte mit „kommt in Kapitel X“~~ → ersetzt durch A5 | Seiten mit „Kommt in Kapitel 2…6“ |
| 17 | ~~**Übersicht** zeigt Hauptplanet + Koordinaten (Sektor:System:Planet) – **keine** Startplatz/Stufe-Anzeige; **Ressourcen** zeigt Rohstofftabelle~~ → ersetzt durch A5 | Seiten „Übersicht“, „Ressourcen“ |
| 18 | Retro-Weltraum-Stil (dunkles Weltall, Blau-/Türkistöne, Menüleiste links, Kopf mit Ressourcen) mit **eigenen Bildern**, keine fremden Assets, alles offline | `assets/` (eigene SVGs), `tools/erzeuge-grafiken.js` |
| 19 | **Keine** Gebäude, Schiffe, Kampf oder Forschung in Kapitel 1 | nur Platzhalter-Daten (`gebaeude.js`, `schiffe.js`) |

### A3. Spielstart und Startplätze (Korrektur, ersetzt die frühere Startplatz-Wahl A–Z; Punkt 31 durch A5 ersetzt)

| # | Punkt | Umsetzung |
|---|-------|-----------|
| 20 | Spielstart wie im klassischen Browser-Weltraumspiel: **automatisch auf EINEM Hauptplaneten, ohne jede Auswahl** | Startbildschirm → „Neues Spiel starten“ → direkt im Spiel |
| 21 | Spielername / Planetenname **optional** eingebbar, **keine Planetenauswahl** | Startbildschirm |
| 22 | **Keine Startplatz-Boni**; Produktion läuft mit der **Grundrate** (Boni-Formel komplett entfernt) | `js/kern/produktion.js` |
| 23 | **Startplätze = Start-/Abschussplattformen (Launch Pads) für Flotten** auf dem Planeten | späteres Kapitel (Startplätze) |
| 24 | **bis zu 10 Startplätze**, mit Buchstaben beschriftet | `BALANCE.STARTPLAETZE.MAX_ANZAHL = 10` |
| 25 | jeder Startplatz hat **eigene Ausbaustufen 1–15**, **Kosten steigen stark** | Konstanten-Platzhalter, Logik später |
| 26 | neue Startplätze werden **punktebasiert freigeschaltet** (Schwellen offen) | `zustand.punkte`, `FREISCHALT_PUNKTE: null` |
| 27 | **Kapazität zählt NUR die Anzahl Schiffe** (Größe egal) | später |
| 28 | die **Summe aller Startplätze** begrenzt, wie viele Schiffe **gleichzeitig starten** können | später |
| 29 | man muss sie **immer wieder ausbauen**, je größer die Flotte wird | später |
| 30 | **keine Zuordnung Schiff → Startbahn**, nur Kapazität | später |
| 31 | ~~Jetzt nur: Datenmodell-Platzhalter, Konstanten-Platzhalter, Info-Abschnitt „Startplätze (kommt in Kapitel 6)“ auf der Seite „Flotte“; **keine** Ausbau-/Kosten-/Flottenlogik~~ → ersetzt durch A5 | `zustand.startplaetze`, `js/data/startplaetze.js`, Seite „Flotte“ |

### A4. Start-Fix und Spielerprofile (Runde 4)

| # | Punkt | Umsetzung |
|---|-------|-----------|
| 32 | Der Start darf **nie** an Browser-Zwischenspeicher oder kaputtem Spielstand scheitern; Fehler werden **in der Oberfläche** angezeigt | `?v=`-Cache-Schutz, Versionsprüfung `data-version` ↔ `SS.VERSION` (einmal automatisch neu laden), Fehlerfang, Notfall-Meldung |
| 33 | **Startbildschirm = Spielerauswahl**: Liste aller Spieler (Name, Planet, Koordinaten, zuletzt gespielt) mit „Spielen“ | `#profil-liste` |
| 34 | Darunter **„Neuen Spieler erschaffen“** (Name, optional Planetenname) → automatischer Start auf zufälligem Hauptplaneten | `#form-neu`, `SS.kern.profile.erstelle` |
| 35 | **Jeder Spieler hat eigenen Spielstand** in `localStorage` mit **eigenem Offline-Fortschritt** | `sternenspiel_spielstand_p_<id>`, Index `sternenspiel_profile_v1` |
| 36 | Im Spiel **„Spieler wechseln“** (vorher speichern) | Menü unten + Übersicht |
| 37 | **Spieler löschen nur mit Bestätigung** | Dialog |
| 38 | **„Zurücksetzen“ betrifft nur den aktiven Spieler** | `SS.kern.profile.zuruecksetzen` |
| 39 | Alter **Einzel-Spielstand (v1/v2/v3)** wird automatisch zum **ersten Profil** | `migriereEinzelstand` (Original als `…_uebernommen` gesichert) |
| 40 | Weiterhin **keine** Gebäude, Schiffe, Kampf, Forschung | – |

### A5. Kapitel 1 = NUR Seitenstruktur + Layout (Klarstellung 2026-10-19, gilt vor A2/A3)

| # | Punkt | Umsetzung |
|---|-------|-----------|
| 41 | Alle 8 Menüseiten bleiben **eigene Seiten im gleichen Layout, aber ohne Inhalt**: nur Seitentitel + kurzer neutraler Platzhalter | `seitePlatzhalter`, Text „Wird in einem eigenen Kapitel ausgearbeitet.“ (`SS.DATEN.PLATZHALTER_TEXT`) |
| 42 | Entfernt: Rohstofftabelle (Ressourcen), Weltraum-Navigation/Systemansicht (Weltraum), Startplätze-Abschnitt (Flotte), Kapitelnummern-Hinweise (Menü + Seiten) | `js/ui/app.js`, `js/data/menue.js` |
| 43 | **Übersicht** maximal Hauptplanetname + Koordinaten und die nötigen Knöpfe (Speichern / Spieler wechseln) | Seite „Übersicht“ (+ „Zurücksetzen“, siehe B3) |
| 44 | **Ressourcenleiste nur als Platzhalter**: Metall, Silizium, Rohöl, Strom sichtbar; **Kunststoff T1–T3 und Antimaterie ausgeblendet per Flag** im Datenmodell (nicht gelöscht) | `zustand.freigeschaltet.{kunststoff_t1,kunststoff_t2,kunststoff_t3,antimaterie} = false`, `rohstoffe.js` `freischaltung` |
| 45 | **Keine Startplätze im Kapitel**: nichts davon sichtbar; Regeln dürfen als Doku in Datenmodell/Konstanten stehen | `js/data/startplaetze.js`, `BALANCE.STARTPLAETZE`, `zustand.startplaetze` (unsichtbar) |
| 46 | **Weltraum-Hierarchie 1/5/300/12 bleibt im Datenmodell** (Koordinaten des Hauptplaneten), nur nicht als Seite | `js/data/weltraum.js`, `zustand.heimat` |
| 47 | Spielerprofile, automatischer Start, Speichern, Start-Fix, Versionsmarke bleiben; **Version 0.5.0** | `SS.VERSION`, `data-version`, `?v=0.5.0` |
| 48 | **Jeder Menüpunkt bzw. einzelne Mechaniken bekommen später eigene Kapitel**; Weltraum-Ansicht und Startplätze später | `docs/KAPITELPLAN.md` |

### A6. Kapitel 2 „Anlagen“ (Freigabe 2026-10-19, gilt vor A5 für Ressourcen/Anlagen/Übersicht)

| # | Punkt | Umsetzung |
|---|-------|-----------|
| 49 | **Ressourcen-Seite zurück** (Rohstofftabelle Bestand/Produktion/Verbrauch/Netto je Std.), ergänzt um Produktion je Gebäude, Energiebilanz, Verbrauch | `seiteRessourcen` in `js/ui/app.js` |
| 50 | **Übersicht** wie früher: Hauptplanet, Koordinaten, Sektor, System, Spielstand-Knöpfe – **ohne** Startplatz/Stufe; zusätzlich laufender Bauauftrag + Punkte | `seiteUebersicht` |
| 51 | Forschung, Werft, Verteidigung, Flotte, Weltraum bleiben **leere Platzhalter** | `seitePlatzhalter` |
| 52 | Ressourcenleiste: Metall, Silizium, Rohöl, Strom **+ Kunststoff T1–T3 sichtbar**; Antimaterie bleibt ausgeblendet | `freigeschaltet.kunststoff_t1..t3 = true`, `antimaterie = false` |
| 53 | ~~(ersetzt durch A7/73–74)~~ **Metallmine, Siliziummine** (gleiche Mechanik), **Bohrstation**: am Hauptplaneten unbegrenzt, auf anderen Planeten begrenzt durch Rohölfelder der Geologiestation | `planet.istHauptplanet`, `planet.rohoelfelder`, `produktion.nutzbareBohrStufe` |
| 54 | **Solarfarm** ohne laufende Kosten; **Ölverbrennungsstation** mehr Strom, verbraucht dauerhaft Rohöl | `gebaeude.js` |
| 55 | **Solarsatelliten** nur Anzeige/Verwaltung (Anzahl, Energie je Satellit, Regler) – Bau später in der Werft | `SS.DATEN.solarsatellit`, `planet.solarsatelliten` |
| 56 | ~~(Rezepte ersetzt durch A7/77)~~ **Kunststoffwerk T1–T3** mit eigenen Stufen: T1 aus Rohöl, T2 aus Rohöl + Metall, T3 je Einheit **2000 Rohöl + 2000 Silizium + 750 Metall**; bei Mangel drosseln/stoppen, nie negativ | `werk.input`, `produktion.raten` |
| 57 | ~~(ersetzt durch A7/75–76)~~ **Geologiestation** findet Rohölfelder pro Stunde | `geologie`, `felderProStunde` |
| 58 | ~~(ersetzt durch A7/79)~~ **Raumflughafen mit Startplätzen**: bis zu 10 (A–J, A–Z offen), Stufe 1–15, je Stufe deutlich teurer, neue Plätze über Spielerpunkte, Kapazität = Anzahl Schiffe, Gesamtkapazität angezeigt | `#anlagen/raumflughafen`, `bau.startplatzKosten/startplatzFrei/kapazitaet` |
| 59 | **Werft, Verteidigungswerft, Forschungseinrichtung**: nur Gebäude; Forschungseinrichtung zeigt den Forschungszeit-Wert | `forschungszeit: true`, `bau.forschungszeitFaktor` |
| 60 | ~~(ersetzt durch A8/86: keine Obergrenze)~~ Stufen bis **mindestens 30**, zentral konfiguriert; Kostenfaktor **1,5–2,0** je Stufe | `GEBAEUDE_MAX_STUFE = 30`, `faktor` je Gebäude |
| 61 | Bauzeit nach **OGame-Formel**, Haken-Faktor = 1 für spätere Robotik-Forschung | `bau.bauzeitMs`, `BAUZEIT.FAKTOR`, `bauzeitFaktorForschung()` |
| 62 | **Keine** Speichergebäude, Allianzdepot, Roboter-/Nanitenfabrik; Lagergrenzen entfernt | `lagerKapazitaet() = Infinity`, Migration |
| 63 | **Strom** als OGame-Bilanz mit Produktionsfaktor; Leiste zeigt verfügbar / Bedarf | `raten().strom` |
| 64 | **Ein Bauplatz je Planet**, Echtzeit + Offline (stückweise berechnet) | `planet.bauauftrag`, `produktion.simuliereBis` |
| 65 | Kleine **Grundproduktion am Hauptplaneten**, Startbestand reicht für erste Minen; Punkte = verbaute Rohstoffe | `GRUNDPRODUKTION_HAUPTPLANET`, `STARTBESTAND`, `PUNKTE` |
| 66 | **Keine** Schiffe, Verteidigung, Forschung, Kampf, Flottenbewegung | – |
| 67 | Anlagen-Oberfläche als **Kacheln in Gruppen** (Ressourcenabbau, Energie, Kunststoffproduktion, Weitere Anlagen) mit eigenem SVG, Stufe, Beschreibung, Kosten nächste Stufe, Bauzeit, Produktion/Verbrauch jetzt + nächste Stufe, Knopf „Ausbauen“ (deaktiviert mit Grund) | `seiteAnlagen`, `anlageKachel`, `assets/gebaeude/*.svg` |
| 68 | Alle Werte zentral in `js/data`, Formeln hier dokumentiert (Abschnitt C) | `konstanten.js`, `gebaeude.js`, `startplaetze.js` |

### A7. Kapitel-2-Nachbesserung (Sandro, 2026-10-19, Version 0.7.0 – gilt vor A6)

| # | Punkt | Umsetzung |
|---|-------|-----------|
| 69 | **MASTER-Knopf (Testmodus)** gut erreichbar im Kopfbereich, an/aus, **je Profil gespeichert** | `#knopf-master`, `einstellungen.master`, `bau.masterSetzen` |
| 70 | Master an: **keine Bauzeiten** (sofort, auch laufende Aufträge werden sofort fertig), **keine Kosten** (nichts abgezogen, Knöpfe nie wegen Rohstoffmangel gesperrt), **Punkte-/Freischalt-Sperren ignoriert** (Startplätze, Kunststoffwerk T2/T3) | `bau.pruefe/starte`, `produktion.simuliereBis` |
| 71 | Sichtbarer Hinweis **„MASTER aktiv“** | `#master-hinweis`, `body.master-an` |
| 72 | **Info-Fenster ⓘ** neben jedem Gebäudenamen (Desktop Hover, Handy Antippen + Schließen ×), OGame-artig: ausführliche Beschreibung + Tabelle aktuelle Stufe und nächste 5 Stufen mit Ertrag/Wirkung, Differenz (+X/h), Strombedarf/-erzeugung, Kosten, Bauzeit; Geologie mit Fundgrößen, Startplätze mit Kapazität; bleibt im Bildschirm | `infoGebaeude`, `infoStartplatz`, `positioniereInfo` |
| 73 | **Rohölvorkommen je Planet**: Hauptplanet startet mit **1.000.000** | `planet.rohoelVorkommen`, `GEOLOGIE.START_VORKOMMEN_HAUPTPLANET` |
| 74 | **Bohrstation** fördert aus dem Vorkommen, das schrumpft: Förderung = `min(Rate, Vorkommen)`, auch offline korrekt; leer → Stillstand | `produktion.bohrGrenze` |
| 75 | **Geologiestation** findet **alle 24 Std.** (Echtzeit, offline nachgeholt, je volle 24 Std. seit Bau bzw. letztem Fund) ein neues Feld; Größe zufällig im Bereich der Stufe: **Stufe 1 = 50.000–100.000, Stufe 2 = 80.000–125.000**, höher sinnvoll steigend; Fund kommt zum Vorkommen; ohne Station keine Funde; theoretisch unbegrenzt | `SS.kern.geologie`, `GEOLOGIE.FUND_BEREICH_FEST` |
| 76 | **Fund-Log** (Datum/Uhrzeit, Stufe, Menge) beim Klick auf die Geologiestation + Countdown; Übersicht zeigt Vorkommen, Förderung/h, Zeit bis nächster Fund; Master: Knopf **„Fund sofort auslösen“**; andere Planeten (später) Vorkommen 0, Geologiestation nötig – im Modell vorbereitet | `fundLog`, `#rohoel-box`, `geologie.fundAusloesen`, `START_VORKOMMEN_ANDERE = 0` |
| 77 | **Kunststoff:** T2 = **40 Rohöl + 20 Metall** je Einheit; T3 = **1000 Rohöl + 500 Silizium + 500 Metall** (ersetzt 2000/2000/750); T1 unverändert | `gebaeude.js` `input` |
| 78 | ~~(Bedingung ersetzt durch A8/84)~~ **Kunststoffwerk T2/T3 gesperrt**: „Wird später mit Spielfortschritt freigeschaltet.“ (Bedingung offen, Flag vorbereitet); Master ignoriert die Sperre; Ressourcenleiste zeigt T2/T3 weiter | `sperre`, `freigeschaltet.kunststoffwerk_t2/t3` |
| 79 | **Startplätze A–Z** (26), je **10 Stufen**; nächster Buchstabe erst baubar, wenn der vorige **Stufe 10** hat **und** die Mindestpunkte erreicht sind; Kapazität = gleichzeitig startende Schiffe; Ziel **A10 ≈ 100 Schiffe**, **alles bis Z10 ≈ 10 Milliarden**; Kosten anfangs gering, steigend; Tabelle in C4 | `STARTPLAETZE`, `bau.startplatzStatus/kapazitaet` |
| 80 | **Hangar-Regel** (nur dokumentiert/vorbereitet, Umsetzung im Flotten-Kapitel): Schiffe, die nicht auf die Startplätze passen, stehen automatisch im Hangar und sind vor Angriffen geschützt (keine Wahl); beim Flottenversand sind alle Schiffe sichtbar, nur die Zahl gleichzeitig fliegender Schiffe ist durch die Kapazität begrenzt; Kapazität wird erst frei, wenn Schiffe zurück, zerstört oder umstationiert sind | `planet.hangar`, `STARTPLAETZE.HANGAR_AKTIV = false` |
| 81 | Raumflughafen-Unterseite neu: 26 Plätze kompakt, handytauglich, gesperrte mit Grund („A Stufe 10 nötig“ / „X Punkte nötig“), Gesamtkapazität | `seiteRaumflughafen` |
| 82 | **Punkte OGame-artig** (1 je 1.000 ausgegebene Rohstoffe), in der Übersicht prominent | `bau.punkteFuer`, `#uebersicht-punkte` |
| 83 | Strom-Bilanz (OGame) bleibt so – von Sandro bestätigt | – |

**ANNAHMEN zu A7:** Für Master-Bauten werden Punkte trotzdem gutgeschrieben (wie bei normalem Bau); der Raumflughafen bleibt auch im Master-Modus Voraussetzung für Startplätze; Master-Aufträge erstatten beim Abbrechen nichts (sie laufen ohnehin nicht); der Test-Fund im Master-Modus verschiebt den 24-Std.-Takt nicht und ist im Log als „Test“ markiert.

### A8. Sandros Antworten zu Kapitel 2 (2026-10-19, Version 0.8.0 – gilt vor A6/A7)

| # | Punkt | Umsetzung |
|---|-------|-----------|
| 84 | **Kunststoffwerk T2/T3 werden durch Spielerpunkte freigeschaltet**; Anzeige „Ab X Punkten“ | Schwellen ANNAHME: **T2 ab 500**, **T3 ab 5.000 Punkten** (`KUNSTSTOFFWERK_FREISCHALT_PUNKTE`); Flag `freigeschaltet.kunststoffwerk_t2/t3` wird beim Erreichen dauerhaft gesetzt |
| 85 | Geologie-Formel (×1,25 ab Stufe 3) **bleibt** | `geologie.fundBereich` |
| 86 | **Keine Stufenobergrenze** für Gebäude (Stufe 33+ möglich), außer ausdrücklich begrenzt: Startplätze 10 Stufen, Raumflughafen 1 | `GEBAEUDE_MAX_STUFE = null`, `maxStufe() = Infinity`; Zahlen mit Mrd./Bio./Brd./Trio., Zeiten mit Tagen/Jahren |
| 87 | **Startplatz-Bauzeiten ÷ ~10**, Z Stufe 10 höchstens ~1 Jahr; andere Gebäude unverändert | `STARTPLAETZE.BAUZEIT_TEILER = 11` (Z10 ≈ 342 Tage), `bau.startplatzBauzeitMs` |
| 88 | **Regel Flottenversand (Flotten-Kapitel, noch nicht gebaut):** Reicht die freie Startplatz-Kapazität nicht, erscheint die Info **„zu wenige Startplätze“** | nur Doku |

**Begründung der T2/T3-Schwellen (ANNAHME):** 1 Punkt = 1.000 verbaute Rohstoffe. 500 Punkte ≈ 500.000 verbaute Rohstoffe – Minen etwa Stufe 12–14,
zeitlich zwischen Startplatz D (400) und E (600); das T2-Werk kostet dann nur noch ≈ 0,5 % davon. 5.000 Punkte ≈ 5 Mio. – zwischen Startplatz I (4.000)
und J (6.000); erst dann trägt die Rohölwirtschaft die 1.000 Rohöl je T3-Einheit.

### A9. Kapitel 3 „Forschung“ (Freigabe 2026-10-19, Version 0.8.0)

| # | Punkt | Umsetzung |
|---|-------|-----------|
| 89 | Menüpunkt **Forschung** wird gefüllt (nur dieser Menüpunkt + nötige Logik) | `js/data/forschung.js`, `js/kern/forschung.js`, Seite „Forschung“ |
| 90 | **Genau 18 Forschungen**: Energie, Laser, Ionen, Plasma, Verbrennung, Impuls, Hyperraumantrieb, Hyperspace, Spionage, Computer, Astrophysik, Intergalaktisches Forschungsnetzwerk, Waffen, Schild, Panzerung, Roboterforschung, Komprimierung, Graviton | Tabelle C7 |
| 91 | Alle Forschungen in der **Forschungseinrichtung (Stufe ≥ 1)**; höhere Stufe verkürzt die Forschungszeit | Zeit = (M + Si) / (1000 · (1 + Stufe)) Std. |
| 92 | Kosten etwa wie **OGame-Retro** (auf Metall/Silizium/Rohöl übertragen); Kunststoff nur bei späten Forschungen; **keine Stufenobergrenze** | Werte C7 (ANNAHME) |
| 93 | Voraussetzungen grün/rot, blockieren den Start; **Komprimierung mit ODER-Voraussetzung** | `voraussetzungen()` |
| 94 | **Energie-Technologie wirkt jetzt** (Energiegebäude); **Roboterforschung wirkt jetzt auf Bauzeiten, NICHT auf Forschungszeit**; alle anderen Wirkungen nur berechnet/angezeigt (zentrale `bonus()`-Funktion) | `energieFaktor`, `roboterFaktor`, `bonus` |
| 95 | **Eine Forschung gleichzeitig**, unabhängig vom Bauauftrag; Einrichtung kann während einer Forschung nicht ausgebaut werden und umgekehrt | `pruefe()` beider Seiten |
| 96 | Echtzeit + offline; **Abbrechen erstattet voll** | `simuliereBis`, `abbrechen` |
| 97 | **Master**: sofort, kostenlos, Voraussetzungen ignoriert, ausgeblendete Forschungen sichtbar | `pruefe`, `sichtbar` |
| 98 | Punkte wie OGame (verbaute Rohstoffe / 1.000) | `bau.punkteFuer` |
| 99 | UI: Gruppen, eigenes SVG je Forschung, Stufe, Beschreibung, Kosten, Dauer, Wirkung jetzt/nächste, Voraussetzungen, Knopf mit Sperrgrund, ⓘ mit nächsten 5 Stufen; laufende Forschung in der Übersicht; Hinweis „Forschungseinrichtung bauen“ | `js/ui/app.js` |

**ANNAHMEN zu A9:** Sichtbarkeit (sichtbar, wenn keine Voraussetzungen oder mindestens eine Voraussetzungsgruppe erfüllt – oder schon erforscht/laufend);
alle Grundkosten/Faktoren/Wirkungswerte (außer Komprimierung +10 %); Graviton-Voraussetzung; Master braucht trotzdem die Forschungseinrichtung
und schreibt Punkte gut; Forschungsauftrag gilt global (wie OGame) und wird am Hauptplaneten geführt.

### A10. Kapitel 4 „Werft“ (Freigabe 2026-10-30, Version 0.9.0 · Schiffsliste nach Sandro 0.10.0)
- **Layout (Sandro, 0.11.0):** Werft im OGame-Retro-Stil – je Schiff eine volle Zeile, großes Bild links (200 px, Handy 120 px), Infos und Bau-Steuerung rechts; Gruppen als Boxen mit Liste.

- **FEST:** **25 Schiffe** (0.11.4: + Großer Frachter; vorher 24) (Sandros Schiffsliste v2 mit 23 Schiffen + der von Sandro ergänzte **Bodensammler**; das ersetzt die frühere
  FEST-Zahl 23, siehe OFFENE-PUNKTE 43), 5 Waffentypen, 2 Hüllentypen; Solarsatelliten werden in der Werft gebaut. Nur der Menüpunkt
  Werft wird gefüllt – Verteidigung, Flotte, Weltraum bleiben Platzhalter.
- **FEST (Sandro, 0.10.0):** Gruppen Kampfschiffe / Hilfsschiffe / Spezial; beide Sammler (Wracksammler = Orbit, Bodensammler = Boden) sind
  Hilfsschiffe; die **Orbitalverteidigungsplattform** fliegt nicht (stationär) und hat Waffenslots (2, ab Computer 10 → 3; Ionen/Plasma/
  Raketen/Laser) und Sondenabwehr (ab Spionage 12 + Computer 12, 5 %/Stufe, max. 90 %) – Bestückungs-Oberfläche ist Platzhalter;
  **Werft-Warteschlange unbegrenzt**; Werft-Ausbau und Schiffbau sperren sich gegenseitig.
- **FEST (Sandro):** nur **neutrale Platzhalterbilder** je Schiff; später bekommt Sandro je Schiff Bildvorschläge zur Auswahl.
- **FEST (Sandros Antworten zu Kapitel 3):** Roboterforschung wie umgesetzt; Energie-Technologie +5 % / Waffen +10 % je Stufe; Graviton braucht
  ET 12 + Plasma 8; Master braucht die Forschungseinrichtung und schreibt Punkte gut.
- **ANNAHME:** Werte des Bodensammlers, Tempo-Skala (Relativwert × 125), Bauzeitformel, Abbruch-Erstattung, Master braucht die Werft,
  Umbenennung alter Schiffs-IDs (siehe C6/C8, OFFENE-PUNKTE).

---

## B. Annahmen (ANNAHME – nicht von Sandro festgelegt)

### B1. Weltraum & Hauptplanet

| Annahme | Wert |
|---------|------|
| Verteilung Systeme | **60 Systeme je Sektor** |
| Systemnummern | **global 1–300** (Sektor 1 = 1–60, Sektor 2 = 61–120, … Sektor 5 = 241–300) |
| Koordinaten-Format | `Sektor:System:Planet`, z. B. `3:133:5` |
| Namen | Universum „Sternenreich“; Sektoren Alpha, Beta, Gamma, Delta, Epsilon; System-/Planetennamen aus Silben erzeugt (Planet = Systemname + römische Position) |
| Sterntyp, Planetentyp | **nur Optik** (Lava, Wüste, Gestein, Ozean, Gas, Eis), deterministisch aus der Nummer – keine Spielwirkung, keine Größe |
| Andere Planeten | alle 3.600 Planeten existieren, außer dem Hauptplaneten „unbewohnt“ |
| **Start-Koordinate** | **zufällig** und gleichverteilt über alle 300 Systeme und 12 Positionen (im Solo-Spiel ist jede Koordinate frei; „besetzt“-Prüfung für KI ab Kapitel 7 vorbereitet) |
| Name des Hauptplaneten | frei wählbar, sonst erzeugter Planetenname |

### B1a. Startplätze (Stand 0.5.0 – **ersetzt durch A7 und C4**)

| Annahme | Wert |
|---------|------|
| Beschriftung | **A–J** für die 10 Startplätze (Sandro schrieb „bis zu 10, beschriftet A bis Z“ – Widerspruch, siehe OFFENE-PUNKTE) |
| Start | mit **Startplatz A auf Stufe 1** freigeschaltet, B–J gesperrt (Stufe 0) |
| Datenmodell | `zustand.startplaetze = [{ buchstabe: "A", stufe: 1, freigeschaltet: true }, { buchstabe: "B", stufe: 0, freigeschaltet: false }, …]` (immer 10 Einträge), `zustand.punkte = 0` |
| Offene Konstanten | `KAPAZITAET_PRO_STUFE`, `KOSTEN_FORMEL`, `FREISCHALT_PUNKTE` sind `null` bis zum Startplätze-Kapitel |

### B2. Wirtschafts-Unterbau (Stand 0.5.0 – **ersetzt durch Abschnitt C**)

| Annahme | Wert |
|---------|------|
| Grundproduktion/Std. ohne Gebäude (für alle gleich, keine Boni) | Metall 120, Silizium 80, Rohöl 60, Strom 100; Kunststoff T1–T3 und Antimaterie 0 |
| Startbestand | Metall 500, Silizium 300, Rohöl 200, Strom 100, Kunststoff T1 50, Rest 0 |
| Grund-Lager | Metall/Silizium/Rohöl 10.000, Strom 5.000, K1 2.000, K2 1.000, K3 500, Antimaterie 100 |
| Strom | lagerbarer Rohstoff (nicht Leistungsbilanz) |
| Offline-Fortschritt | seit letztem Speichern, max. 24 Std., volle Rate |
| Autospeichern | alle 30 s, beim Verstecken/Verlassen des Tabs, bei „Spieler wechseln“ |

### B3. Gestaltung & Technik

| Annahme | Begründung |
|---------|------------|
| Menü unter 860 px Breite als ausklappbare Schublade (☰), darüber feste Leiste links | Handy-Bedienung |
| Platzhalter zeigen im Menü eine Marke „Kap. X“ | Orientierung |
| Navigation über Adress-Anker (`#weltraum/system/133`) | funktioniert offline über `file://`, Zurück-Taste des Browsers geht |
| Klassische `<script>`-Dateien mit Namensraum `SS` statt ES-Module | Chrome blockiert ES-Module über `file://` |
| Spielstand-Format **v5** (ab 0.7.0, siehe C6; v4 ab 0.6.0); früher **v3** (`heimat`, `freigeschaltet`, `startplaetze`, `punkte`; kein `startplatz` mehr), automatische Migration von v1/v2: Heimat behalten (falls gültig, sonst zufällig neu), alte Startplatz-Felder verwerfen | alte Spielstände bleiben ladbar |
| Übersicht behält zusätzlich den Knopf **„Zurücksetzen“** (nur aktiver Spieler, aus den Spielerprofil-Vorgaben A4/38); ab 0.6.0 wieder Knopf „Laden“ (letzten Speicherstand laden) | Profil-Funktion bleibt erreichbar |
| Ressourcenleiste zeigt Bestand + Netto-Rate „/h“ (ab 0.6.0); Strom als „Erzeugung / Bedarf“ | Kapitel 2 |
| Spielerprofile: **Name Pflicht**, keine doppelten Namen (Groß-/Kleinschreibung egal), höchstens **20** Spieler je Browser | übersichtliche Liste, eindeutige Anzeige |
| „Zurücksetzen“ behält **Name und Hauptplanet** des Spielers, setzt Rohstoffe/Fortschritt auf Start | Spieler bleibt erkennbar |
| Übernommener Altstand heißt bei Namensgleichheit „Name (alt)“; kaputte Stände werden als `…_defekt…` gesichert statt gelöscht | nichts geht verloren |
| Versionsnummer `SS.VERSION` = `data-version` in `index.html` = `?v=` an allen Dateien (Test prüft das) | Cache-Schutz nach Updates |
| Grafiken als SVG, per Skript erzeugt | klein, scharf auf allen Bildschirmen, reproduzierbar |

---

## C. Kapitel 2 „Anlagen“ – Formeln und Werte

Alle Zahlen stehen zentral in `js/data/konstanten.js` (`SS.BALANCE`) und `js/data/gebaeude.js`. Formeln sind OGame-ähnlich;
**konkrete Zahlen sind ANNAHME**, sofern nicht in A6 genannt.

### C1. Formeln

| Größe | Formel | Code |
|-------|--------|------|
| Kosten Stufe n | `floor(Grundkosten · Faktor^(n−1))` je Rohstoff | `bau.gebaeudeKosten` |
| Ertrag / Strombedarf / Stromerzeugung / Ölverbrauch bei Stufe n | `Basis · n · 1,1^n` (× Regler) | `produktion.wachstum` |
| Bauzeit | `(Metall + Silizium) / 2500` Std. × `BAUZEIT.FAKTOR` (1) × `bauzeitFaktorForschung()` (1, Haken für Robotik), mindestens 5 s | `bau.bauzeitMs` |
| Produktionsfaktor Strom | `f = min(1, Erzeugung / Bedarf)`; Bedarf = Σ Strombedarf der Verbraucher bei Regler-Stufe | `produktion.raten` |
| Gedrosselte Erträge | Minen, Bohrstation, Kunststoffwerke × f (Geologie-Funde hängen nicht am Strom, ANNAHME); Strombedarf bleibt voll (OGame) | 〃 |
| Ölverbrennung | Strom und Ölverbrauch × Anteil verfügbaren Rohöls (Fixpunkt-Iteration mit der Energiebilanz) | 〃 |
| Kunststoffwerk | Ausstoß = `Basis · n · 1,1^n · f · Regler`; Input = Ausstoß × Input je Einheit; reicht der Bestand nicht, teilen sich alle Werke den Rohstoff anteilig, Bestand nie negativ | 〃 |
| Bohrstation (FEST A7) | Förderung = `min(Basis · n · 1,1^n · f · Regler, Vorkommen / Δt)` – das Vorkommen sinkt um die Förderung, nie unter 0; auch im Ölzufluss der Werke berücksichtigt | `produktion.bohrGrenze` |
| Geologie-Fund (A7, Stufe ≥ 3 ANNAHME) | alle 24 Std. ein Fund, Größe gleichverteilt im Bereich der **aktuellen** Stufe, auf 1 Rohöl gerundet; Bereich Stufe 1 = 50.000–100.000, Stufe 2 = 80.000–125.000 (FEST), ab Stufe 3: `Bereich(2) · 1,25^(n−2)`, Grenzen auf 1.000 gerundet | `geologie.fundBereich` |
| Geologie-Takt (ANNAHME) | erster Fund 24 Std. nach Fertigstellung der Stufe 1; Ausbau setzt den Takt nicht zurück; offline werden **alle** fälligen Funde nachgeholt (auch über die 24-Std.-Produktionskappung hinaus); Zufall mit Startwert je Planet (gespeichert) | `geologie.faelligeFunde`, `simuliereBis` |
| Simulation | Schritte zu 60 s (`SIM_SCHRITT_MS`); Bauaufträge und Geologie-Funde teilen die Schritte und gelten genau zu ihrem Zeitpunkt | `produktion.simuliereBis` |
| Offline | Produktion max. 24 Std. angerechnet; Bauaufträge und Geologie-Funde werden **immer** verarbeitet | `offlineFortschritt` |
| Punkte | `Σ (Kosten je Rohstoff · Gewicht) / 1000`, bei Fertigstellung gutgeschrieben | `bau.punkteFuer` |
| Forschungszeit-Faktor | `1 / (1 + Stufe Forschungseinrichtung)` (Anzeige, Forschung folgt) | `bau.forschungszeitFaktor` |

### C2. Gebäude (Stufe 1, Faktor je Stufe, Wirkung)

| Gebäude | Kosten Stufe 1 (M/Si/Öl/K) | Faktor | Wirkung (Basis für `·n·1,1^n`) | Strombedarf |
|---------|------------------|--------|------------------|------|
| Metallmine | 60 / 15 | 1,5 | +30 Metall/h | 10 |
| Siliziummine | 48 / 24 | 1,5 | +20 Silizium/h | 10 |
| Bohrstation | 225 / 75 | 1,5 | +15 Rohöl/h | 20 |
| Solarfarm | 75 / 30 | 1,5 | +20 Strom | – |
| Ölverbrennungsstation | 900 / 360 / 180 | 1,8 | +40 Strom, −10 Rohöl/h | – |
| Kunststoffwerk T1 | 300 / 200 / 100 | 2,0 | +2 K1/h; je K1: 10 Rohöl | 10 |
| Kunststoffwerk T2 | 1.200 / 800 / 400 + 50 K1 | 2,0 | +0,5 K2/h; je K2: **40 Rohöl + 20 Metall** (FEST); ab 500 Punkten (A8) | 15 |
| Kunststoffwerk T3 | 5.000 / 4.000 / 2.000 + 25 K2 | 2,0 | +0,02 K3/h; je K3: **1000 Rohöl + 500 Silizium + 500 Metall** (FEST A7); ab 5.000 Punkten (A8) | 20 |
| Geologiestation | 400 / 300 / 100 | 1,75 | alle 24 Std. ein Fund (Größe siehe C1/C4a) | 10 |
| Raumflughafen | 1.000 / 600 / 300 | – | Höchststufe 1, schaltet Startplätze frei | – |
| Werft | 400 / 200 / 100 | 2,0 | – (Funktion später) | – |
| Verteidigungswerft | 300 / 300 / 100 | 2,0 | – (Funktion später) | – |
| Forschungseinrichtung | 200 / 400 / 200 | 2,0 | Forschungszeit × 1/(1+n) | – |
| Solarsatellit (Anzeige) | Bau später in der Werft | – | +30 Strom je Satellit | – |

Höchststufe: **keine** (FEST 0.8.0), außer Raumflughafen (1) und Startplätze (10). Beispiele Bauzeit Stufe 1: Metallmine 1 Min. 48 s, Solarfarm 2 Min. 31 s, Bohrstation 7 Min. 12 s.

### C3. Start und Wirtschaft

| Wert | ANNAHME |
|------|---------|
| Grundproduktion Hauptplanet | Metall 30, Silizium 15 pro Std. (ohne Strom) |
| Startbestand | Metall 500, Silizium 300, Rohöl 100, sonst 0 |
| Lager | unbegrenzt (keine Speichergebäude); **seit 0.35.1 je Planet** (`planet.rohstoffe`) |
| Strom | nicht lagerbar, reine Bilanz (alte gespeicherte Strommenge wird bei der Migration 0) |
| Punkte-Gewichte | Metall/Silizium/Rohöl 1, Kunststoff T1 2, T2 4, T3 8, Antimaterie 10 – 1 Punkt je 1.000 gewichtete Rohstoffe |
| Bauplatz | 1 Auftrag je Planet; Abbrechen erstattet **100 %** |
| Regler | 0–100 % in 10er-Schritten für alle Erzeuger und Solarsatelliten (Seite Ressourcen) |
| Rohölvorkommen | Hauptplanet 1.000.000 (FEST), andere Planeten 0 (FEST, später) |

### C4. Raumflughafen und Startplätze A–Z

Raumflughafen (1 Stufe) muss stehen; dann 26 Startplätze A–Z mit je 10 Stufen (FEST). Freischaltung: Vorgänger auf Stufe 10
(FEST) **und** Punkte-Schwelle (Werte ANNAHME). Start ohne Startplatz.

| Wert | ANNAHME |
|------|---------|
| Kapazität | je Buchstabe ein fester Zuwachs je Stufe (gleich für alle 10 Stufen); Zuwachs wächst je Buchstabe etwa ×2,03 (glatte Zahlen, 2 gültige Stellen), damit A10 = 100 und Summe A10…Z10 ≈ 10 Mrd. (9.990.785.850) |
| Kosten | `floor(400 M / 200 Si / 100 Öl · 1,5^Index · 1,35^(Stufe−1))` (A = Index 0) |
| Bauzeit | OGame-Formel wie Gebäude, **geteilt durch 11** (FEST 0.8.0: Faktor ≈ 10, Z10 ≤ 1 Jahr; 10 hätte 376 Tage ergeben → 11 gewählt, Z10 ≈ 342 Tage); Roboterforschung verkürzt zusätzlich (ANNAHME) |
| Punkte-Schwelle | etwa doppelte kumulierte Kosten der vorigen Buchstaben / 1.000, gerundet |
| Alte Spielstände | Startplätze über Stufe 10 werden auf 10 gekürzt |

| Platz | Kapazität je Stufe | Kapazität bei Stufe 10 | kumuliert (A bis hier, alle Stufe 10) | Kosten Stufe 1 (M / Si / Öl) | Kosten Stufe 10 (M / Si / Öl) | Bauzeit Stufe 10 (÷ 11) | Punkte-Schwelle |
|---|---:|---:|---:|---|---|---:|---:|
| A | 10 | 100 | 100 | 400 / 200 / 100 | 5.957 / 2.978 / 1.489 | 19 Min. | 0 |
| B | 20 | 200 | 300 | 600 / 300 / 150 | 8.936 / 4.468 / 2.234 | 29 Min. | 75 |
| C | 41 | 410 | 710 | 900 / 450 / 225 | 13.404 / 6.702 / 3.351 | 44 Min. | 200 |
| D | 84 | 840 | 1.550 | 1.350 / 675 / 337 | 20.106 / 10.053 / 5.026 | 1,1 Std. | 400 |
| E | 170 | 1.700 | 3.250 | 2.025 / 1.012 / 506 | 30.159 / 15.079 / 7.539 | 1,6 Std. | 600 |
| F | 350 | 3.500 | 6.750 | 3.037 / 1.518 / 759 | 45.239 / 22.619 / 11.309 | 2,5 Std. | 1.000 |
| G | 710 | 7.100 | 13.850 | 4.556 / 2.278 / 1.139 | 67.859 / 33.929 / 16.964 | 3,7 Std. | 1.500 |
| H | 1.400 | 14.000 | 27.850 | 6.834 / 3.417 / 1.708 | 101.789 / 50.894 / 25.447 | 5,6 Std. | 2.500 |
| I | 2.900 | 29.000 | 56.850 | 10.251 / 5.125 / 2.562 | 152.684 / 76.342 / 38.171 | 8,3 Std. | 4.000 |
| J | 5.900 | 59.000 | 115.850 | 15.377 / 7.688 / 3.844 | 229.026 / 114.513 / 57.256 | 12,5 Std. | 6.000 |
| K | 12.000 | 120.000 | 235.850 | 23.066 / 11.533 / 5.766 | 343.539 / 171.769 / 85.884 | 18,7 Std. | 10.000 |
| L | 25.000 | 250.000 | 485.850 | 34.599 / 17.299 / 8.649 | 515.309 / 257.654 / 128.827 | 28,1 Std. | 15.000 |
| M | 50.000 | 500.000 | 985.850 | 51.898 / 25.949 / 12.974 | 772.963 / 386.481 / 193.240 | 42,2 Std. | 20.000 |
| N | 100.000 | 1.000.000 | 1.985.850 | 77.847 / 38.923 / 19.461 | 1.159.445 / 579.722 / 289.861 | 3 Tage | 30.000 |
| O | 210.000 | 2.100.000 | 4.085.850 | 116.771 / 58.385 / 29.192 | 1.739.167 / 869.583 / 434.791 | 4 Tage | 40.000 |
| P | 420.000 | 4.200.000 | 8.285.850 | 175.157 / 87.578 / 43.789 | 2.608.751 / 1.304.375 / 652.187 | 6 Tage | 60.000 |
| Q | 850.000 | 8.500.000 | 16.785.850 | 262.736 / 131.368 / 65.684 | 3.913.127 / 1.956.563 / 978.281 | 9 Tage | 100.000 |
| R | 1.700.000 | 17.000.000 | 33.785.850 | 394.104 / 197.052 / 98.526 | 5.869.691 / 2.934.845 / 1.467.422 | 13 Tage | 150.000 |
| S | 3.500.000 | 35.000.000 | 68.785.850 | 591.156 / 295.578 / 147.789 | 8.804.537 / 4.402.268 / 2.201.134 | 20 Tage | 250.000 |
| T | 7.200.000 | 72.000.000 | 140.785.850 | 886.735 / 443.367 / 221.683 | 13.206.806 / 6.603.403 / 3.301.701 | 30 Tage | 300.000 |
| U | 15.000.000 | 150.000.000 | 290.785.850 | 1.330.102 / 665.051 / 332.525 | 19.810.210 / 9.905.105 / 4.952.552 | 45 Tage | 500.000 |
| V | 30.000.000 | 300.000.000 | 590.785.850 | 1.995.154 / 997.577 / 498.788 | 29.715.315 / 14.857.657 / 7.428.828 | 68 Tage | 750.000 |
| W | 60.000.000 | 600.000.000 | 1.190.785.850 | 2.992.731 / 1.496.365 / 748.182 | 44.572.973 / 22.286.486 / 11.143.243 | 101 Tage | 1.000.000 |
| X | 120.000.000 | 1.200.000.000 | 2.390.785.850 | 4.489.096 / 2.244.548 / 1.122.274 | 66.859.460 / 33.429.730 / 16.714.865 | 152 Tage | 1.500.000 |
| Y | 250.000.000 | 2.500.000.000 | 4.890.785.850 | 6.733.644 / 3.366.822 / 1.683.411 | 100.289.190 / 50.144.595 / 25.072.297 | 228 Tage | 2.500.000 |
| Z | 510.000.000 | 5.100.000.000 | 9.990.785.850 | 10.100.467 / 5.050.233 / 2.525.116 | 150.433.785 / 75.216.892 / 37.608.446 | 342 Tage | 4.000.000 |

### C4a. Geologie-Fundgrößen je Stufe

| Stufe | Fundgröße (Rohöl) |
|---|---|
| 1 | 50.000 – 100.000 (FEST) |
| 2 | 80.000 – 125.000 (FEST) |
| 3 | 100.000 – 156.000 (ANNAHME) |
| 4 | 125.000 – 195.000 |
| 5 | 156.000 – 244.000 |
| 10 | 477.000 – 745.000 |
| 30 | 41.359.000 – 64.623.000 |

### C4b. Master-Modus

`zustand.einstellungen.master` (je Profil). Bauzeit 0, Kosten 0 (nichts abgezogen), Sperren (Punkte, Vorgänger-Stufe,
Kunststoffwerk T2/T3) ignoriert; laufende Aufträge werden beim Einschalten sofort fertig. Geologie-Takt läuft normal; zusätzlich
„Fund sofort auslösen“. Punkte werden gutgeschrieben (ANNAHME).

### C5. Bauauftrag

`planet.bauauftrag = { art: "gebaeude" | "startplatz", id, buchstabe, name, stufe, kosten, start, ende }` – Kosten werden beim
Start abgezogen, Punkte bei Fertigstellung gutgeschrieben. Gründe für deaktivierte Knöpfe: „Höchststufe X erreicht.“,
„Zuerst den Raumflughafen errichten.“, „Gesperrt: A Stufe 10 nötig · X Punkte nötig.“, „Wird später mit Spielfortschritt freigeschaltet.“, „Es läuft bereits ein Bauauftrag.“, „Es fehlen: …“.

### C6. Spielstand v5/v6 und Migration (ab 0.7.0)

- `zustand.planeten = [{ id: "hp", istHauptplanet: true, rohoelVorkommen: 1000000, geologie: { naechsterFund, funde: [{ zeit, stufe, menge, test? }], zufall }, hangar: { schiffe: {} }, gebaeude, regler, solarsatelliten, bauauftrag, startplaetze: [{ buchstabe, stufe }] × 26 }]`
- `zustand.freigeschaltet.kunststoffwerk_t2/t3 = false`, `zustand.einstellungen.master = false`
- Migration v4 → v5 (jedes Profil einzeln beim Laden): Rohölvorkommen 1.000.000 am Hauptplaneten, alte `rohoelfelder` verworfen;
  vorhandene Geologiestation startet ihren 24-Std.-Takt ab dem letzten Tick; Startplätze auf 26 erweitert und auf Stufe 10 gekürzt;
  Master aus; bereits gebaute Kunststoffwerke T2/T3 produzieren weiter (nur weiterer Ausbau gesperrt).
- Migration v1/v2/v3 → v4 → v5: Rohstoffe und Heimat bleiben, neuer Hauptplanet ohne Gebäude, Strom = 0; Lagergrenzen entfallen.
- **Spielstand v6 (0.8.0):** neu `zustand.forschung = { energie: 0, … }` (alle 18 ids, ganze Zahlen ≥ 0) und `zustand.forschungsauftrag = null |
  { art: "forschung", id, name, stufe, kosten, start, ende, planet }`. Migration v5 → v6 je Profil: fehlende Forschungen = 0, ungültiger
  Auftrag verworfen, T2/T3-Flags nach Punkten gesetzt. `migriere` füllt immer (idempotent), unabhängig von der Versionsnummer.
- **Spielstand v8 (0.10.0):** Schiffsliste nach Sandro. Alte Schiffs-IDs werden 1:1 umbenannt, wo es eine klare Entsprechung gibt
  (kleiner_transporter→kleiner_frachter, grosser_transporter→mittlerer_frachter, kolonisationsschiff→kolonieschiff, recycler→wracksammler,
  orbitalplattform→orbitalverteidigungsplattform; kreuzer, zerstoerer, bomber, schlachtschiff, schlachtkreuzer, traeger, spionagesonde,
  treibstofftanker, solarsatellit bleiben). Alle anderen alten Schiffe (Jäger, Todesstern, Minenleger …) werden verworfen; laufende Aufträge
  verworfener Schiffe werden mit den Kosten der noch nicht gebauten Einheiten erstattet (ANNAHME).
- **Spielstand v7 (0.9.0):** je Planet neu `schiffe: { id: Anzahl }` und `werftauftraege: [{ id, menge, fertig, stueckMs, start, … }]` (ab 0.10.0 unbegrenzt);
  `statistik.schiffeGebaut`. Migration v6 → v7: altes globales `zustand.schiffe` wandert zum Hauptplaneten (Solarsatellit → `solarsatelliten`),
  ungültige Einträge/Aufträge werden verworfen.

## C7. Kapitel 3 „Forschung“ – Formeln und Werte (Werte ANNAHME, Regeln FEST siehe A9)

### C7.1 Formeln

- **Kosten** Stufe n = `floor(Grundkosten · Faktor^(n−1))` je Rohstoff (Metall, Silizium, Rohöl, Kunststoff T1–T3)
- **Forschungszeit** = `(Metall + Silizium) / (1000 · (1 + Stufe Forschungseinrichtung))` Std., mindestens 5 Sek.
  (`SS.BALANCE.FORSCHUNG.ZEIT_TEILER = 1000`); Roboterforschung wirkt **nicht** darauf
- **Gebäude-/Startplatz-Bauzeit** × `1 / (1 + 1,5 · Roboterforschung)` (Roboter Stufe 1 → ÷ 2,5)
- **Energie-Technologie:** Stromerzeugung von Solarfarm, Ölverbrennungsstation und Solarsatelliten × `(1 + 0,05 · Stufe)`;
  der Rohölverbrauch der Ölverbrennung bleibt gleich
- **Punkte** = verbaute Rohstoffe / 1.000 (wie Gebäude)
- **Voraussetzungen:** Liste von Gruppen – alle Gruppen (UND), innerhalb einer Gruppe reicht eine Alternative (ODER)
- **Sichtbarkeit (ANNAHME):** sichtbar, wenn Master · schon erforscht · läuft · keine Voraussetzungen · mindestens eine Gruppe erfüllt
- **`bonus(z, id)`** liefert den Wirkungswert der aktuellen Stufe (Prozent → 30 für +30 %, Anzahl, Bauzeit-Faktor, Freischaltung 0/1)
  – Andockpunkt für Werft, Flotte, Kampf, Spionage
- **Sperrgründe:** „Zuerst die Forschungseinrichtung bauen.“, „Voraussetzung fehlt: …“, „Es läuft bereits eine Forschung.“,
  „Die Forschungseinrichtung wird gerade ausgebaut.“, „Es fehlen: …“; in der Einrichtung-Kachel: „Während einer Forschung kann die
  Forschungseinrichtung nicht ausgebaut werden.“

### C7.2 Forschungen

| Forschung | Gruppe | Kosten Stufe 1 | Faktor | Voraussetzung | Wirkung je Stufe | wirkt |
|---|---|---|---|---|---|---|
| Energie-Technologie | Grundlagen | 800 Si · 400 Öl | 2 | – | +5 % Energieausbeute | **jetzt** |
| Roboterforschung | Grundlagen | 400 M · 120 Si · 200 Öl | 2,5 | – | Bauzeit ×0,4 (÷ 2,5) | **jetzt** |
| Computer-Technologie | Grundlagen | 400 Si · 600 Öl | 2 | – | 2 Flotten-Slots | später |
| Waffen-Technologie | Waffen & Verteidigung | 800 M · 200 Si | 2 | – | +10 % Angriff aller Schiffe/Verteidigungen | später |
| Schild-Technologie | Waffen & Verteidigung | 200 M · 600 Si | 2 | Energie-Technologie 3 | +10 % Schildstärke (Energiehülle) | später |
| Panzerung-Technologie | Waffen & Verteidigung | 1.000 M | 2 | – | +10 % Hüllenpunkte (Metallhülle) | später |
| Laser-Technologie | Waffen & Verteidigung | 200 M · 100 Si | 2 | Energie-Technologie 2 | +10 % Laserwaffen-Schaden | später |
| Ionen-Technologie | Waffen & Verteidigung | 1.000 M · 300 Si · 100 Öl | 2 | Laser-Technologie 5 + Energie-Technologie 4 | +10 % Ionenwaffen-Schaden | später |
| Plasma-Technologie | Waffen & Verteidigung | 2.000 M · 4.000 Si · 1.000 Öl | 2 | Ionen-Technologie 5 + Energie-Technologie 8 | +15 % Plasmawaffen-Schaden | später |
| Verbrennungstriebwerk | Antriebe | 400 M · 600 Öl | 2 | Energie-Technologie 1 | +10 % Geschwindigkeit (Verbrennungstriebwerk) | später |
| Impulstriebwerk | Antriebe | 2.000 M · 4.000 Si · 600 Öl | 2 | Energie-Technologie 2 + Verbrennungstriebwerk 5 | +20 % Geschwindigkeit (Impulstriebwerk) | später |
| Hyperraumantrieb | Antriebe | 10.000 M · 20.000 Si · 6.000 Öl · 200 K1 | 2 | Impulstriebwerk 5 + Hyperspace-Technologie 3 | +30 % Geschwindigkeit (Hyperraumantrieb) | später |
| Spionage-Technologie | Flotte & Spionage | 200 M · 1.000 Si · 200 Öl | 2 | – | 1 Spionage-Stufe | später |
| Astrophysik | Flotte & Spionage | 4.000 M · 8.000 Si · 4.000 Öl | 1,75 | Spionage-Technologie 4 + Impulstriebwerk 3 | 1 kolonisierbarer Planet | später |
| Komprimierungsforschung | Flotte & Spionage | 1.000 M · 2.000 Si · 1.000 Öl | 2 | Hyperspace-Technologie 2 ODER Computer-Technologie 4 | +10 % Transporter-Ladekapazität | später |
| Hyperspace-Technologie | Fortgeschritten | 4.000 Si · 2.000 Öl | 2 | Energie-Technologie 3 + Schild-Technologie 1 | +5 % Ladekapazität Transporter | später |
| Intergalaktisches Forschungsnetzwerk | Fortgeschritten | 240.000 M · 400.000 Si · 160.000 Öl · 500 K2 | 2 | Computer-Technologie 8 + Hyperspace-Technologie 8 | 1 verbundene Forschungseinrichtung | später |
| Graviton-Technologie | Fortgeschritten | 300.000 M · 300.000 Si · 150.000 Öl · 100 K3 | 3 | Energie-Technologie 12 + Plasma-Technologie 8 | Gravitonwaffen (später) freigeschaltet | später |

Netzwerk: die Stufen der n besten Forschungseinrichtungen weiterer Planeten zählen mit – solange es keine Kolonien gibt, wirkungslos.

## C8. Kapitel 4 „Werft“ – Formeln und Werte (Schiffsliste FEST nach Sandro v2 + Bodensammler, Einzelwerte teils ANNAHME, siehe A10)

- Bauzeit je Einheit = (Metall + Silizium) / (2.500 · (1 + Werftstufe)) Std. × Roboterfaktor, mindestens 1 Sek.; Gesamtzeit = Menge × Einheit.
- Werftaufträge je Planet **unbegrenzt** (max. 100.000 Stück je Auftrag), nacheinander; Einheiten werden laufend (auch offline) ausgeliefert.
- Abbrechen erstattet die nicht gebauten Einheiten voll. Werft-Ausbau gesperrt, solange Aufträge laufen (und umgekehrt).
- Kampfwerte: Grundwerte × Forschung (Waffen +10 %/Stufe + Typ-Forschung, Schild/Panzerung +10 %/Stufe); Hüllenpunkte = (M + Si)/10 × Hüllenfaktor
  (Leichtmetall 1, Verbund 1,25).
- Tempo = Sandros Relativwert × 125 (ANNAHME-Skala). Ladungsart: Wracksammler „orbit“, Bodensammler „boden“, Tanker „rohoel“.
- Träger: Hangar 50 Plätze für Drohnen. Orbitalverteidigungsplattform: stationär, Waffenslots/Sondenabwehr nur als Daten, Bestückung folgt.
- Bilder: neutrale Platzhalter-SVGs je Gruppe (`tools/erzeuge-grafiken.js`), echte Entwürfe erst nach Sandros Auswahl.
- Master-Modus: alle Aufträge sofort fertig, alle Schiffe sichtbar, Werft trotzdem nötig.
- Daten zentral in `js/data/schiffe.js`, Logik in `js/kern/werft.js`, Seite in `js/ui/seite-werft.js`.

| Gruppe | Schiff | Antrieb | Waffen | Hülle | Kosten M / Si / Öl (+ Kunststoff) | Angriff / Schild | Tempo | Ladung | Voraussetzung |
|---|---|---|---|---|---|---|---|---|---|
| Kampf | Kleine Drohne | verbrennung | laser | Leichtmetall | 2.500 / 500 / 0 | 40 / 5 | 17.500 | 50 | Werft 1, verbrennung 1, computer 1, **waffen 1** (0.33.0) |
| Kampf | Mittlere Drohne | verbrennung | laser 70 % / raketen 30 % | Leichtmetall | 5.000 / 1.000 / 200 | 80 / 15 | 16.250 | 80 | **Werft 3, verbrennung 4, computer 3, laser 4, waffen 2** (0.33.0) |
| Kampf | Schwere Drohne | impuls | laser 50 % / raketen 50 % | Leichtmetall | 9.000 / 2.000 / 500 | 150 / 30 | 13.750 | 120 | Werft 3, impuls 2, computer 3, panzerung 2, **waffen 3** (0.33.0) |
| Kampf | Korvette | impuls | ionen 60 % / laser 40 % | Leichtmetall | 10.000 / 5.000 / 1.000 | 180 / 50 | 15.000 | 300 | Werft 3, impuls 2, ionen 1 |
| Kampf | Fregatte | impuls | ionen 70 % / raketen 30 % | Leichtmetall | 16.000 / 8.000 / 2.000 | 280 / 80 | 13.125 | 500 | Werft 4, impuls 3, ionen 2, schild 2 |
| Kampf | Zerstörer | impuls | ionen 50 % / raketen 50 % | Leichtmetall | 22.000 / 10.000 / 3.000 | 400 / 120 | 12.500 | 800 | Werft 5, impuls 4, ionen 3, waffen 3 |
| Kampf | Kreuzer | hyperraumantrieb | ionen 60 % / plasma 40 % | Leichtmetall | 30.000 / 15.000 / 5.000 | 600 / 200 | 11.875 | 1.500 | Werft 6, hyperraumantrieb 2, ionen 4, plasma 1 |
| Kampf | Bomber | impuls | plasma 80 % / raketen 20 % | Verbund | 40.000 / 25.000 / 10.000 + K3 2.000 | 1.200 / 300 | 7.500 | 500 | Werft 7, impuls 6, plasma 5 |
| Kampf | Schlachtkreuzer | hyperraumantrieb | plasma 60 % / laser 40 % | Verbund | 45.000 / 40.000 / 12.000 + K1 300 | 900 / 400 | 12.500 | 750 | Werft 8, hyperraumantrieb 5, hyperspace 5, laser 10 |
| Kampf | Schlachtschiff | hyperraumantrieb | plasma 50 % / ionen 50 % | Verbund | 60.000 / 30.000 / 15.000 + K1 500 | 1.300 / 600 | 10.625 | 1.500 | Werft 9, hyperraumantrieb 6, plasma 6, panzerung 6 |
| Kampf | Träger | hyperraumantrieb | raketen 70 % / laser 30 % | Verbund | 40.000 / 80.000 / 20.000 + K2 1.000 | 500 / 1.000 | 8.750 | 20.000 | Werft 10, hyperraumantrieb 7, computer 8, astrophysik 4 |
| Kampf | Koloss | hyperraumantrieb | plasma 60 % / ionen 40 % | Verbund | 400.000 / 250.000 / 100.000 + K2 5.000 | 12.000 / 5.000 | 5.000 | 10.000 | Werft 11, hyperraumantrieb 8, plasma 9, panzerung 10 |
| Kampf | Titan | hyperraumantrieb | graviton 60 % / plasma 40 % | Verbund | 2.000.000 / 4.000.000 / 1.000.000 + K3 20.000 | 200.000 / 50.000 | 1.250 | 1.000.000 | Werft 12, hyperraumantrieb 10, graviton 1, netzwerk 1 |
| Hilf | Kleiner Frachter | verbrennung | – | Leichtmetall | 2.000 / 2.000 / 0 | 5 / 10 | 12.500 | 5.000 | Werft 2, verbrennung 2 |
| Hilf | Mittlerer Frachter | impuls | – | Leichtmetall | 8.000 / 8.000 / 1.000 | 5 / 25 | 9.375 | 50.000 | Werft 4, impuls 3, komprimierung 2 |
| Hilf | Großer Frachter (0.11.4, ANNAHME) | impuls | – | Leichtmetall | 25.000 / 20.000 / 4.000 | 5 / 50 | 7.500 | 250.000 | Werft 6, impuls 5, komprimierung 4 |
| Hilf | Massengutfrachter (0.11.4) | hyperraumantrieb | – | Verbund | 120.000 / 90.000 / 30.000 + K1 2.000 | 5 / 150 | 5.000 | 1.000.000 | Werft 8, hyperraumantrieb 4, komprimierung 7 |
| Hilf | Wracksammler | verbrennung | – | Leichtmetall | 10.000 / 6.000 / 2.000 | 1 / 10 | 6.250 | 100.000 (orbit) | Werft 4, verbrennung 6, schild 2 |
| Hilf | Bodensammler | impuls | – | Leichtmetall | 12.000 / 8.000 / 3.000 | 1 / 20 | 5.000 | 75.000 (boden) | Werft 5, impuls 3, schild 3, spionage 2 |
| Spezial | Solarsatellit (stationär) | – | – | Leichtmetall | 0 / 2.000 / 500 | 1 / 1 | – | 0 | Werft 1, energie 1 |
| Spezial | Spionagesonde | verbrennung | – | Leichtmetall | 0 / 1.000 / 0 | 0 / 0 | 125.000 | 5 | Werft 3, verbrennung 3, spionage 2 |
| Spezial | Kolonieschiff | impuls | – | Leichtmetall | 10.000 / 20.000 / 10.000 | 50 / 100 | 3.125 | 7.500 | Werft 4, impuls 3, astrophysik 1 |
| Spezial | Treibstofftanker | impuls | – | Leichtmetall | 6.000 / 4.000 / 2.000 | 1 / 20 | 10.000 | 30.000 (rohoel) | Werft 4, impuls 2, komprimierung 1 |
| Spezial | Orbitalverteidigungsplattform (stationär) | – | ionen 50 % / raketen 50 % | Verbund | 100.000 / 60.000 / 20.000 + K2 1.000 + K3 500 | 2.000 / 2.000 | – | 0 | Werft 8, schild 6, ionen 5, computer 6 |


## C9. Kapitel 5 „Verteidigung“ – Regeln und Werte (0.12.0; Regeln FEST nach Sandro t26s2/t26u, Zahlen ANNAHME)

### C9.1 Kampfablauf (FEST)
1. **Phase Orbit:** Angreiferflotte gegen die Schiffe auf den **Startplätzen** (starten automatisch) + Solarsatelliten + **Orbitalverteidigungsplattformen**.
2. **Phase Boden:** verbleibende Angreifer gegen die Bodenverteidigung (Geschütze + Planetenschild).
- **Hangar** (Schiffe über der Startplatz-Kapazität) ist geschützt. Verteilung: stärkste Kampfschiffe zuerst auf Startplätze, dann übrige Schiffe.
- **Nachrücken:** Wurden eigene Startplatz-Schiffe zerstört, rücken Hangar-Schiffe erst **nach** dem Kampf auf freie Startplätze (gilt für die nächste Welle – anderer Spieler oder anderer Planet desselben Spielers).
- Je Phase höchstens `KAMPF.RUNDEN_JE_PHASE` = 6 Runden (ANNAHME). Rechnung deterministisch mit Erwartungswerten (Feuer verteilt sich anteilig nach Stückzahl; ANNAHME).

### C9.2 Zwei-Hüllen-System (FEST)
- Jede Einheit hat **Metallhülle** und **Energiehülle** (Datenfeld `schild` = Energiehülle); beide werden **gleichzeitig** getroffen: Schaden je Waffe = Angriff × Anteil × Profil (vs Energie / vs Metall).
- Nach Zusammenbruch der Energiehülle: metallwirksame Waffen (Profil Metall ≥ 0,5) ×1,5 auf Metall, reine Energiewaffen ×0,5 (ANNAHME-Zahlen).
- Ziele **ohne** Energiehülle (nie vorhanden oder schon weg) zählen wie „Hülle gebrochen“: metallwirksame Waffen ×1,5, Laser/Ionen ×0,5 (**FEST** Sandro t27u, 0.12.1). Energiehülle regeneriert nicht zwischen Runden (ANNAHME).
- Gemischte Bewaffnung in festen Anteilen (z. B. Fregatte 50 % Magnetkanone / 50 % Laser). Forschungsbonus: Waffentechnik + anteilig Waffentyp-Forschung (Raketen/Gatling/Railgun nur Waffentechnik, ANNAHME).

| Anlage | Phase | Waffen | Hülle | Kosten | Angriff / Energiehülle | Max | Voraussetzungen |
|---|---|---|---|---|---|---|---|
| Salvenwerfer (id raketenbatterie) | boden | raketen 100 % | leichtmetall | metall 2.000 | 80 / 0 | – | VW 1 |
| Laser-Turm | boden | laser 100 % | leichtmetall | metall 1.500, silizium 500 | 100 / 25 | – | VW 2, energie 1, laser 3 |
| Puls-Laser | boden | laser 70 % / ionen 30 % | leichtmetall | metall 6.000, silizium 2.000 | 250 / 100 | – | VW 4, energie 3, laser 6 |
| Magnetkanone | boden | railgun 100 % | leichtmetall | metall 20.000, silizium 15.000, rohoel 2.000 | 1100 / 200 | – | VW 6, energie 6, waffen 3, schild 1 |
| Ionen-Geschütz | boden | ionen 100 % | leichtmetall | metall 5.000, silizium 3.000 | 150 / 500 | – | VW 4, ionen 4 |
| Plasma-Turm | boden | plasma 100 % | leichtmetall | metall 50.000, silizium 50.000, rohoel 30.000 | 3000 / 300 | – | VW 8, plasma 7 |
| Schildkuppel | boden | – | leichtmetall | metall 10.000, silizium 10.000 | 0 / 2000 | 1 | VW 1, schild 2 |
| Festungsschild | boden | – | leichtmetall | metall 50.000, silizium 50.000 | 0 / 10000 | 1 | VW 6, schild 6 |
| Orbitalverteidigungsplattform | orbit | ionen 50 % / railgun 50 % | verbund | metall 100.000, silizium 60.000, rohoel 20.000, kunststoff_t2 1.000, kunststoff_t3 500 | 2000 / 2000 | – | VW 8, schild 6, ionen 5, computer 6 |

| Waffe | vs Energie | vs Metall | Rolle |
|---|---|---|---|
| Raketen (raketen) | ×0.1 | ×1 | Ballistisch – hoch gegen Metall, kaum gegen Energie |
> **Ab 0.17.0 ersetzt:** Waffen/Faktoren/Werte siehe `docs/BALANCE-WAFFEN.md` (MG, Raketen, Laser, Ionen, Plasma, Railgun; Graviton → EMP am Titan). Die folgende Tabelle ist historisch.

| Maschinenkanone (gatling) | ×0.3 | ×0.7 | Gatling – Metall mittel, Energie schwach (frühe Einheiten) |
| Magnetkanone (railgun) | ×0.6 | ×1 | Railgun/Hybrid – Energie mittel, Metall stark |
| Laser (laser) | ×1 | ×0.25 | Stark gegen Energie, schwach gegen Metall |
| Ionen (ionen) | ×1.3 | ×0.3 | Impuls/Ionen – sehr stark gegen Energie, gering gegen Metall |
| Plasma (plasma) | ×1 | ×0.8 | Spät, ausgewogen – stark gegen Energie, mittel-stark gegen Metall |
| Graviton (graviton) | ×1.2 | ×1.2 | Endgame – stark gegen beide |

| Schiff | Waffen | Energiehülle |
|---|---|---|
| Kleine Drohne | gatling 70 % / raketen 30 % | 0 |
| Mittlere Drohne | gatling 50 % / raketen 50 % | 5 |
| Schwere Drohne | raketen 60 % / gatling 40 % | 10 |
| Korvette | laser 60 % / gatling 40 % | 40 |
| Fregatte | railgun 50 % / laser 50 % | 80 |
| Zerstörer | railgun 60 % / ionen 40 % | 120 |
| Kreuzer | ionen 50 % / railgun 50 % | 250 |
| Bomber | plasma 60 % / raketen 40 % | 300 |
| Schlachtkreuzer | laser 60 % / railgun 40 % | 500 |
| Schlachtschiff | plasma 50 % / railgun 50 % | 800 |
| Träger | raketen 60 % / laser 40 % | 1200 |
| Koloss | plasma 60 % / ionen 40 % | 6000 |
| Titan | graviton 60 % / plasma 40 % | 60000 |


### C9.3 Verteidigungsanlagen
- Gebaut in der **Verteidigungswerft** (Stufe ≥ 1, auch im Master-Modus), Warteschlange je Planet wie Werft, Bauzeit je Stück = (Metall + Silizium) / (2.500 · (1 + VW-Stufe)) Std. × Roboterfaktor, min. 1 Sek.; Ausbau der VW während Bau gesperrt.
- Orbitalverteidigungsplattform ist seit 0.12.0 **Verteidigung** (Phase Orbit, 6 Stufenbilder bleiben). Schiffsanzahl damit **24** (0.33.0: **23**, Aufklärer entfernt).
- Schildkuppel / Festungsschild: je höchstens 1, bilden einen gemeinsamen **Planetenschild**, der Bodenschaden zuerst abfängt; Aktivierung automatisch bei Angriff (**Solo-Regel, ANNAHME**: immer aktiv, keine Kosten/Abklingzeit).

### C9.4 Trümmer, Reparatur, Schrott
- **Orbit:** zerstörte Schiffe beider Seiten (+ nicht reparierte Orbitalplattformen) → Trümmerfeld 30 % von Metall+Silizium (ANNAHME); mit **Bergung** (Spec Salvage) 80 % → Wracksammler.
- **Boden:** zerstörte Verteidigung wird teils repariert: 50 % + 2 %/Stufe Panzerung, max. 80 % (ANNAHME). Rest → Schrott: 25 % + 2,5 %/Stufe Roboter, **max. 50 %**; mit Bergung 50 % … 75 % → Bodensammler.
- Bestand: `planet.truemmer.orbit/boden` (Metall/Silizium). Sammeln selbst folgt mit der Flotte (Kapitel 6).

### C9.5 Was live ist / Platzhalter
- Live: Bau, Warteschlange, Offline, Master, Kampfkern `SS.kern.kampf.simuliere/anwenden` (Unit-getestet), **Kampf-Simulator** auf der Seite (ändert den Spielstand nicht).
- **0.12.1 (Sandro t27u, FEST):** Planetenschild ohne Cooldown – nach jedem Angriff automatisch wieder aktiv, wird nie zerstört. Orbitalverteidigungsplattform nach Angriff immer 100 % wieder da (wie OGame-Mond); nur wenn ein Schiff aus `BALANCE.KAMPF.PLATTFORM_ZERSTOERER` (Titan) beim Angreifer überlebt, gelten Verluste normal (Reparatur-Quote, Rest → Orbit-Trümmer). Trümmer/Bergung/Werte: später (OFFENE-PUNKTE 54/56).
- Platzhalter: echte Angriffe (Flotten, KI – Kapitel 6+), Zufall, Beute, Trümmer einsammeln, Sondenabwehr/Waffenslots der Plattform.
- Spielstand **v9**: `planet.verteidigung`, `planet.verteidigungsauftraege`, `planet.truemmer`; Migration v8→v9 verschiebt Orbitalplattform-Schiffe in die Verteidigung, offene Werft-Aufträge dafür werden erstattet.

## C10. Kapitel 6 „Flotte“ (0.13.0; Regeln FEST nach Sandro pt29u, Zahlen ANNAHME)

- **Startbahnen** = Startplatz-Kapazität (Schiffe). Preset (Gesunder Mix [Standard], Starke Energiehülle, Starke Metallhülle, Maximale Feuerkraft) füllt sie automatisch; Rest steht im **Hangar** (geschützt). Solarsatelliten fliegen nicht und zählen nicht.
- Startbahn-Schiffe = Verteidigungsflotte. **0.13.1 (Sandro t30u, FEST):** Nur wenn **alle** Startplätze durch Flotten unterwegs belegt sind, gibt es keine Verteidigungsflotte (Phase 1 nur Orbitalverteidigungsplattform + Satelliten, Phase 2 Boden). Teilbelegung (z. B. 70/100) → die übrigen 30 Startbahn-Schiffe verteidigen. Gilt für echten Kampf und Simulator.
- **Senden:** höchstens „freie Startplätze“ Schiffe; Ziel = eigener Planet, Favorit oder Koordinaten g:s:p; Missionen Kolonisieren (Kolonieschiff nötig), Transportieren, Stationieren (nur anderer eigener Planet), Spionieren (Spionagesonde nötig), Angriff, Unterstützen. Nach dem Start wird die Rest-Startbahn nach Preset aufgefüllt.
- **Formeln (FEST 0.13.1, OGame; Tempo je Schiff unterschiedlich, langsamstes zählt; Universumstempo 1 = ANNAHME):** Entfernung anderes System 2700 + 95·ΔSystem, gleiches System 1000 + 5·ΔPosition, gleiche Koordinate 5 (eine Galaxie); Flugzeit s = 3500·√(10·Entf./Tempo) + 10 (Tempo = langsamstes Schiff); Rohöl = 1 + Σ(Verbrauch·Anzahl)·Entf./35000·4 je Strecke, Hin + Rück beim Start bezahlt. Konstanten `BALANCE.FLOTTE`.
- Ankunft: ohne Gegner keine Wirkung → Rückflug; Stationieren bleibt am Zielplanet. Meldungen bei Ankunft/Rückkehr.
- **0.13.1 (Sandro t30u, FEST):** Missionen OGame-artig – **Stationieren nur Hinflug** (Rohöl einfach), **Transport hin und zurück**. Transport-Ladung (Rohstoffe außer Strom, bis Ladekapazität) wird beim Start abgezogen, am Ziel **sofort entladen** (eigenes Ziel: ins Lager des Zielplaneten – seit 0.35.1 hat jeder Planet sein eigenes Lager), Flotte kehrt **automatisch** zurück. **Master:** Flugzeit 0, Ankunft und Rückkehr sofort, kein Rohöl.
- **Flottenfenster (0.13.1):** Tabs „Startplatz“ und „Hangar“ als große, zuklappbare Dropdowns; das Sendeformular steht direkt im Flottenfenster (`#flotte/senden` springt dorthin). Weitere UI-Details: später (Sandro).
- **Seitenleiste rechts** (Handy unten): alle Flüge mit Mission, Ziel, Restzeit, Fortschritt; live jede Sekunde.
- Spielstand v10: `planet.flotte.preset`, `z.flotten[]` {id, herkunft, ziel, mission, schiffe, abflug, ankunft, rueckkehr, phase}, `z.favoriten[]`.

## C11. Kapitel „Kampfsystem / Kampfbericht“ (0.14.0; Regeln FEST nach Sandro t31u, Zahlen ANNAHME)

### C11.1 Phasen (FEST)
- Jeder Angriff hat bis zu **zwei Phasen**. **Phase 1 Orbit**, **Phase 2 Boden** – Phase 2 nur, wenn der Angreifer Phase 1 mit **mindestens einem Schiff** übersteht.
- **Phase 1:** Angreifer gegen die **Verteidigungsflotte** (Schiffe auf freien Startplätzen/Startbahnen) **und** die **Orbitalverteidigung**. Die Orbitalverteidigung ist ein eigenes, im Orbit stationiertes Verteidigungssystem, unabhängig von den Startbahnen, mit eigenen Ausbaustufen (jede Stufe mehr/stärkere Waffensysteme; derzeit abgebildet über Anzahl der Orbitalverteidigungsplattformen + Stufenbilder – ANNAHME). Gleiche Waffentypen und Hüllenregeln wie Schiffe/Bodenverteidigung.
- Keine Verteidigungsflotte (alle Startplätze durch eigene Flotten unterwegs belegt, C10) → Phase 1 **nur** gegen die Orbitalverteidigung.
- **Phase 2:** verbliebene Angreifer gegen die **reine Bodenverteidigung** (alle gebauten Bodenanlagen). Schiffe des Verteidigers nehmen **nicht** teil.

### C11.2 Hüllen und Waffen (FEST, Zahlen ANNAHME → C9.2 / `js/data/schiffe.js`)
- Jede Einheit hat **Metallhülle + Energiehülle**, beide gleichzeitig beschädigbar, kein Zwang zuerst die Energiehülle zu brechen.
- Nach Zusammenbruch der Energiehülle: metallwirksame Waffen deutlicher Bonus auf Metall (`BONUS_NACH_ENERGIE`), reine/fast reine Energiewaffen weitgehend wirkungslos (`MALUS_NACH_ENERGIE`).
- Ballistisch/Raketen: hoch Metall, schwach/wirkungslos Energie · Railgun: mittel Energie, stark Metall · Laser: stark Energie, schwach Metall · Impuls/Ionen: besonders stark Energie, gering Metall · Plasma: stark Energie, mittel–stark Metall · Maschinenkanone: schwach Energie, mittel Metall. Nach Zusammenbruch verstärken sich Ballistik, Railgun, Plasma, Maschinenwaffen; Laser/Impuls/Ionen verlieren den Großteil.

### C11.3 Kampfbericht (FEST)
- **Ganz oben:** Sieger + kurze Zusammenfassung der Gesamtverluste beider Seiten.
- **Darunter Phase 1 und Phase 2 getrennt.** Ohne aufgeklappte Details **pro Runde je Schiffs-/Anlagetyp**: Startanzahl der Runde (normal) + Verluste dieser Runde farbig – **grün = eigener Verlust** (Spielersicht = Verteidiger), **rot = gegnerischer Verlust** (Angreifer). Die nächste Runde beginnt mit dem Rest; bis eine Seite keine Einheiten mehr hat oder die Phase endet.
- **Dropdown je Phase:** genaue Schadensverteilung (Energie/Metall je Seite, Planetenschild-Absorption), Hüllenstände je Gruppe nach jeder Runde, Waffeneinsatz (Schüsse + Schaden je Waffentyp).
- **Am Ende: Trümmerfelder** – Schiffe → Orbit (Wracksammler), Verteidigungsanlagen → Boden (später am Planeten einsammelbar / Bodensammler). Höhe nach Baukosten der zerstörten Einheiten (Quoten C9.4, ANNAHME).
- Technik: `SS.kern.kampf.simuliere` liefert je Runde `gruppen.{angreifer,verteidiger}[]` {id, name, start, verloren, rest, energie/metall (+Max, vorher), energieGebrochen}, `schaden.{angreifer,verteidiger}.{e,m}`, `waffen.{…}[]` {id, schuesse, e, m}; `phasen[i].stattgefunden`, `nurOrbital`. UI: `js/ui/kampfbericht.js`.

### C11.4 ANNAHME / später
- 6 Runden je Phase, Erwartungswerte statt Zufall, Feuer proportional zur Zielanzahl, kein Schnellfeuer (gestrichen), keine Beute; Trümmer-/Reparatur-/Schrottquoten (C9.4) und Def-Werte bleiben ANNAHME. Echte (KI-)Angriffe: später – der Bericht ist derzeit im Kampf-Simulator live.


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

## Expeditionen (0.15.0, Sandro pt36u – Regeln FEST, Zahlen ANNAHME)

- **FEST:** Freischaltung über Forschung Astrophysik (≥ 1). Parallele Expeditionen = ⌊√Astrophysik⌋.
- **FEST:** Maximale Haltezeit an Astrophysik gekoppelt – ANNAHME: 1 … min(Stufe, 24) Stunden.
- **FEST:** Längere Haltezeit erhöht nur die **Fundchance**, nicht die Fundgröße. ANNAHME: Chance = min(85 %, 45 % + 4 % × (h − 1)).
- **Ziel (ANNAHME):** Expeditionsraum = Position **13** jedes Systems (`S:SYS:13`; Planeten sind 1–12, OGame-Äquivalent Pos. 16). Flugzeit/Rohöl nach den normalen OGame-Formeln (Hin + Rück).
- Ablauf: Hinflug → Halten (`phase: "halten"`) → Ereignis am Ende der Haltezeit → Rückflug. Master-Modus: alles sofort.
- **Ereignisse:** Fund (Rohstoffe : Schiffe = 3 : 1) mit Fundchance; sonst Piraten : Verzögerung (Rückflug ×2) : nichts = 3 : 2 : 5.
- **Rohstoffe:** Metall, Silizium, Rohöl, Kunststoff **T1/T2** (FEST: kein T3). Strom/Antimaterie werden nicht gefunden (ANNAHME – OGame-Dunkle-Materie hier weggelassen).
- **Cap (FEST an eigene Punkte):** Obergrenze = max(10.000, Punkte × 100) Rohstoff-Einheiten; Fund = Cap × Zufall(10–100 %) × Rohstofffaktor (Si 0,5 · Öl 0,33 · K1 0,05 · K2 0,02), zusätzlich durch freien Laderaum begrenzt.
- **Schiffsfund (FEST):** Pool = alle fliegenden Schiffe mit erfüllten Bauvoraussetzungen (Werft des Planeten mit höchster Werft + Forschung) **plus** das günstigste noch nicht baubare („eins darüber“). Kostenwert der Funde ≤ 50 % des Caps, mindestens 1 Schiff. Default-Ausschluss: Kolonieschiff; stationäre Schiffe (Solarsatellit) nie. Sandros Ausschlussliste: offen.
- **Gegner (FEST): nur Piraten.** Kampf über den bestehenden Kampfkern (Expedition = Angreifer, Piraten = Korvetten/Fregatten/Zerstörer mit 20–60 % der Expeditions-Feuerkraft, ANNAHME). Kampfbericht wie gewohnt.
- **FEST: Kein Totalverlust-Event.** Selbst wenn die Piraten alles vernichten würden, entkommt 1 Schiff (stärkster Typ nach Anzahl).
- Code: `js/kern/expedition.js`, Konstanten `SS.BALANCE.EXPEDITION`, Tests `tests/expedition.test.js`.


## Kolonisieren & Expedition (0.18.0)
- Kolonisieren: Ziel Position 1–12, frei; Limit ⌈Astrophysik/2⌉ Kolonien. Bei Ankunft neuer Planet „Kolonie n“, Kolonieschiff verbraucht, übrige Schiffe stationiert, Ladung ins **eigene Lager der Kolonie** (0.35.1; vorher gemeinsames Lager). Keine Rückkehr.
- Planetenliste links (aktiver Planet), Schnellwahl eigener Planeten im Sendefenster.
- Expedition :13 im eigenen System: feste Distanz 1315 (≈60 min, Kleiner Frachter, ohne Antriebsforschung). Cap = Punkte×25 (mind. 10 000). Fundgröße ×(1+0,05·h) max ×2; Fundchance +2 %/h max 75 %; Piraten 35–90 % der Flottenstärke, Gewicht 4.
- Bomber: Kunststoff T2 3000. Startbestand Rohöl 600.

## KI (0.20.0)
Siehe CHANGELOG 0.20.0 und `js/kern/ki.js` (Konstanten `SS.kern.ki.K`).


## Galaxieansicht „Hybrid 1“ (0.31.0, Sandro pt112u)

- **Breakpoint:** `(min-width: 700px)` → Hybrid 1 (`js/ui/seite-weltraum.js` → `seiteH1`), sonst die klassische Tabelle.
  - Begründung: Galaxy Z Fold 6 aufgeklappt 707 × 823, Pixel 9 Pro Fold 791 × 820, Tablets ≥ 768, normale Handys ≤ 430 CSS-px.
  - In Node (Tests) gibt es kein `matchMedia`, dort gilt immer die klassische Ansicht; Tests können `h.breit` setzen.
- **Orbit:**
  - Koordinatenraum 700 × 470, Mitte (350, 235), Bahnen rx/ry = 129/84, 192/116, 255/147, 318/178.
  - Winkel je Position wie im Konzept (`A_POS`); Größen in Container-Einheiten (cqw).
  - Expedition (Pos. 13) als Mini-Galaxie bei (662, 34).
- **Planetenbilder:**
  - eigene Planeten: `p.bild`;
  - andere: deterministisch nach Planetentyp (Lava 5, Wüste 1/7, Gestein 10/9, Ozean 3/4, Gas 6/8, Eis 2), Auswahl über System × 7 + Position × 3;
  - freie Planeten in Graustufen.
- **Liste:**
  - Rohstoffe (Summe) und Einschätzung kommen aus dem neuesten Spionagebericht je Koordinate (Nachrichten, Kat. „spionage“, oder `z.letzterSpionagebericht`).
  - Ist eine Sonde unterwegs, steht dort „Sonde → Restzeit“.
- **Auswahl** je System im Speicher (`auswahl[sys]`), Umschalten ohne Neuaufbau (`WRU().waehle`). Ein Koordinaten-Link aus Nachrichten wählt die Position vor.
- **Fluglinien:** nur Flüge mit Start oder Ziel im System; Linien werden um die Planetenradien gekürzt. Phase „halten“ ohne Linie.

## Piraten-Startwache (0.31.0, Sandro pt112u/t113u)

- `SS.BALANCE.KI_STAERKE.START_WACHE = { pirat: 1, rivale: 1 }`: Mindestbestand der billigsten Verteidigung aus der KI-Verteidigungsliste (Salvenwerfer, id `raketenbatterie`), auch bei 0 Flottenkraft.
- Ziel: 2 Kl. Frachter allein verlieren; 1–3 der kleinsten Kampfschiffe gewinnen mit höchstens kleinen Verlusten.
- Kampfsimulation (deterministisch, Spieler ohne Forschung) gegen 1 Salvenwerfer:

  | Angreifer | Ergebnis | Verluste |
  |---|---|---|
  | 2 Kl. Frachter | Niederlage | −2 Kl. Frachter |
  | 1 Kl. Drohne (± 2 Frachter) | Sieg | keine |
  | 2–3 Kl. Drohnen | Sieg | keine |

- Migration `z.ki.v = 5` (`SS.kern.ki.startWache`).

## Handy (0.31.0, Sandro t114u–t116u)

- **Flottenleiste (< 860 px):**
  - eingeklappt (Standard) = Chip „🚀 n Flotten ▸“, sonst Liste mit ▾;
  - `localStorage["sternenspiel-flottenleiste-offen"]` = "1"/"0";
  - ohne Flüge ausgeblendet.
- **Nachricht offen:**
  - Kopf-Knöpfe ‹ n/m › ↩ 🗑;
  - Reihenfolge = Liste des aktuellen Tabs (neueste zuerst), ‹ = vorherige (neuere), › = nächste (ältere);
  - Tasten ← / →, Wischen ≥ 70 px waagrecht.
- **„Willkommen zurück“:**
  - Zeilen Gebäude / Forschung (Namen + höchste Stufe, max. 4 + „weitere“), Werft (Anzahl), Rohöl (Anzahl Funde), Angriffe (Kampfberichte seit dem letzten Tick, sonst „keine“);
  - der Dialog ist auf die Bildschirmhöhe begrenzt, der Text scrollt.

## Google-Sicherung (0.32.0, Sandro pt117u)

- **Startwahl:** Startbildschirm „Spielstand speichern“ mit `💾 Lokal spielen` / `G Mit Google anmelden`; dieselben Knöpfe in Übersicht → Details & Spielstand → „Google-Sicherung“; Chip im Menü-Fuß (Klick → Spielstand-Kasten).
- **Technik:** Google Identity Services (Token-Client, Skript wird erst beim Klick geladen) + Drive REST v3 per `fetch`, Bereich nur `drive.appdata` (+ `openid email profile` für die Kontoanzeige). Eine Datei `sternenspiel-save.json` im `appDataFolder` mit allen Spielern: `{ format: "sternenspiel-sync", v: 1, spielVersion, geaendert, geraet, profile: { id: { meta, ts, zustand } }, geloescht: { id: ts } }`.
- **Konfiguration:** `js/config.js` → `GOOGLE_CLIENT_ID` (leer = „noch nicht eingerichtet“), `SYNC_INTERVALL_MS` 45 000, `SYNC_DATEINAME`. Anleitung: `docs/GOOGLE-SYNC-EINRICHTUNG.md`.
- **Versionsstempel** je Spieler = `zeit.syncStand` (letzte Spieler-Aktion). Autospeichern, Tab verstecken, Bau fertig, Laden setzen ihn **nicht** → ein offener, untätiger Tab löst keinen Konflikt aus.
- **Abgleich** (`js/kern/sync.js`, Drei-Wege mit lokaler Basis = Stand beim letzten Abgleich, `localStorage["sternenspiel_sync_v1"]`):
  - nur Cloud geändert → herunterladen; nur lokal geändert → hochladen; beide → Konflikt-Dialog (Zeit + Punkte beider Seiten, „Dieses Gerät behalten“ / „Google-Stand laden“);
  - keine Cloud-Datei (erster Login / neues Konto) → alle lokalen Spieler hochladen, lokal wird nie gelöscht;
  - gelöschte Spieler → Grabstein `geloescht`, auf anderen Geräten nur gelöscht, wenn dort seit dem letzten Abgleich nicht weitergespielt;
  - lokal Überschriebenes/Gelöschtes bleibt als `<schlüssel>_vor_sync`.
- **Wann:** beim Verbinden, nach Spieler-Aktionen gesammelt (45 s), sofort bei `visibilitychange`/`pagehide`, beim `online`-Ereignis, Knopf „Jetzt abgleichen“.
- **Fehler:** offline → lokal speichern, `ausstehend`, später nachholen; 401/403 → „Anmeldung abgelaufen“, ein Klick verbindet neu; anderes Konto → eigene Cloud-Datei, Basis zurückgesetzt.
- **Abmelden:** Token widerrufen, Modus lokal, lokale Spielstände bleiben.


## Release 0.33.0 – frühe Schiffe, Waffenforschung, Siedler-Lager (Sandro pt123u)

- **Aufklärer entfernt** (Schiffsliste 24 → **23**, `SS.DATEN.SCHIFFE_ANZAHL_SOLL = 23`). Die Kleine Drohne ist das einzige kleine Kampfschiff; Spähen übernimmt die Spionagesonde.
  - **Migration (bei jedem Laden, idempotent):** Bestand auf Planeten, im Hangar, in Flotten im Flug und bei Testgegnern → Kleine Drohnen nach **Kostenwert**: `max(1, runden(n × 2.150 / 3.000))` je Ort (10 Aufklärer → 7, 3 → 2, 1 → 1). Offene Werftaufträge werden **voll erstattet** (nach Zeit schon fertige, noch nicht gutgeschriebene Stücke zählen als Bestand), spätere Aufträge rücken auf. Alte Kampfberichte behalten den Namen.
  - Implementierung: `SS.DATEN.entfernteSchiffe` / `ersetzeEntfernteSchiffe` (js/data/schiffe.js), `zustand.migriere`, `testphase.bereinige`. Spielstandversion bleibt 13 (ältere Clients laden neue Stände weiter).
- **Voraussetzungen:** Kl. Drohne Werft 1 · Verbrennung 1 · Computer 1 · **Waffen 1**; Mittlere Drohne **Werft 3 · Verbrennung 4 · Computer 3 · Laser 4 · Waffen 2**; Schwere Drohne Werft 3 · Impuls 2 · Computer 3 · Panzerung 2 · **Waffen 3**.
- **Waffen-Technologie:** keine Voraussetzung außer Forschungseinrichtung 1; Stufe 1 = 600 Metall + 200 Silizium (**800**, vorher 1.000), Faktor ×2 je Stufe (Stufe 2: 1.600, Stufe 3: 3.200).
- **Siedler-Lager:** `KI_LAGER` Siedler 1.000 + 150 × P^0,8 (vorher 1.500 + 220 × P^0,8); Piraten (3.000 + 450 × P^0,8) und Rivalen unverändert. ≈ 2.100 Beute (50 %) bei 46 Punkten. Migration `z.ki.v = 6`: Siedler-Lager über dem neuen Soll wird einmalig gekappt.
- Alpha (Testgegner): 4 Kl. Drohnen statt 3 Kl. Drohnen + 1 Aufklärer.

## Release 0.33.1 – Werft/Verteidigung: Klassen einklappbar, Filter (Sandro pt125u)

- Gruppen (Kampfschiffe, Hilfsschiffe, Spezial bzw. Bodengeschütze, Schutzschilde, Orbitalverteidigung) als `<details>` mit Kopf ▾/▸, Name und Anzahl; Zustand je Spieler in `einstellungen.werftGruppenZu` / `vertGruppenZu` (Standard: alle offen).
- Globale Checkbox „Nicht baubare ausblenden“ (`werftNurBaubar` / `vertNurBaubar`). Leere Klasse: Kopf „0 baubar“ plus Hinweis. Master blendet nichts aus.


## Release 0.33.2 – Maschinen-Nest entfernt, Salvenwerfer (Sandro pt133u/pt135u)

- **Maschinen-Nest entfernt** (Anlagenliste 10 → **9**, `SS.DATEN.VERTEIDIGUNG_ANZAHL_SOLL = 9`). Waffentyp `gatling` bleibt bei den Schiffen.
  - **Migration (bei jedem Laden, idempotent):** Bestand auf allen Planeten (inkl. Kolonien), bei Testgegnern und KI-NPCs sowie in gespeicherten Spionageberichten → **Salvenwerfer 1:1** (id `raketenbatterie`, auf vorhandenen Bestand dazuaddiert). Offene Verteidigungsaufträge werden **voll erstattet** (nach Zeit schon fertige, noch nicht gutgeschriebene Stücke zählen als Bestand), spätere Aufträge rücken auf. Alte Kampfberichte behalten den Namen. Spielstandversion bleibt 13.
  - Implementierung: `SS.DATEN.entfernteVerteidigung` / `ersetzeEntfernteVerteidigung` (js/data/verteidigung.js), `zustand.migriere`, `testphase.bereinige`.
- **Anzeigename:** Raketenbatterie → **Salvenwerfer** (id unverändert `raketenbatterie`). Beschreibung: „Feuert Salven kleiner Raketen – zerlegt Metallhüllen.“ Kein „OGame-Raketenwerfer“ mehr im Infotext. Bilder unverändert (neue folgen später).

## Release 0.34.0 – Gemeinsames Universum, eigener Startplanet, Google-Start (Sandro t146u, FEST)

- **Universum:** `SS.BALANCE.UNIVERSUM.SAAT` (fest) + `VERSION`. `SS.kern.ki.universum(w)` liefert alle NPC-Identitäten bis Welt-Tag `w`. Das Ergebnis ist rein und deterministisch; jede Identität hat `{ id "u1-N", name, art, sektor, system, planet, faktor, tag }`.
  - Tag 0: 5 Rivalen (1–2 im Umkreis von 6 Systemen um die Mitte, die übrigen in Sektor 1), 4 Siedler, 2 Piraten.
  - Ab Tag 1: 2–5 neue NPCs pro Tag, höchstens `NPC_MAX` (400).
  - Belegungsregeln wie bisher: ≤ 50 % je System (ohne Rivalen), keine Nachbarpositionen, die Mitte (System 50) bleibt frei.
  - Der Faktor kommt aus der Saat; ferne NPCs (Abstand zur Mitte > 5) sind gemischt schwächer.
- **Je Spieler:** `abgleichUniversum(z, tag)` gleicht `z.ki.npc` mit den Identitäten bis `weltTag = spieltag − start` ab.
  - Der Zustand je ID bleibt erhalten. Neue IDs kommen mit 40 % ihres Solls dazu.
  - NPCs auf eigenen Planeten oder Testgegnern werden verdrängt.
  - Die Stärke berechnen wie bisher `sollVon`, `militaerWert` und `lager` aus den Punkten und der Flottenkraft des Spielers.
- **Startplanet:** `zustand.heimKoordinate(schluessel)`, FNV-1a-Hash aus `(kontoId | "name:"+name) + "|" + profilId`.
  - Sektor 1, System `START_SYSTEM ± HEIM_STREU` (44–56) ohne 50, Planet 1–12.
  - Nie auf einer NPC-Position von Tag 0. Bei einer Kollision wird mit `#v` neu gehasht.
- **Migration** (`ki.universumPruefen`, idempotent, `z.ki.uv`): Heimat und Kolonien bleiben. Alte NPCs werden ersetzt. Flüge hin/halten zu weggefallenen KI-Koordinaten werden zurückgerufen (volles Rohöl, Rückflug = bisherige Flugzeit). Spionageberichte alter NPCs werden auf `veraltet` gesetzt.
- **Konto-Bindung:** `meta.konto = kontoId` („g:<sub>“, sonst „email:<adresse>“).
  - `sync.lokaleProfile(speicher, konto)` nimmt nur ungebundene und eigene Profile; nach einem erfolgreichen Abgleich werden die Profile gebunden (`profile.binde`).
  - Der Startbildschirm sperrt Profile anderer Konten (`profile.gehoertZu`).
- **Startbildschirm:** Ohne Spieler und ohne gespeichertes Google-Konto erscheint der Kasten `#sync-held` (Google groß, „oder lokal spielen“ klein). Nach der Anmeldung lädt das Spiel automatisch, wenn es genau einen eigenen Spieler gibt.
- **Name merken:** `profile.merkeName` / `gemerkterName` (Cookie `sternenspiel_name`, 1 Jahr, SameSite=Lax, plus `localStorage sternenspiel_name_v1`). Der Name wird vorausgefüllt, wenn es den Spieler auf dem Gerät noch nicht gibt.
- **Offen:** Mitspieler anzeigen – siehe `docs/MEHRSPIELER-OPTIONEN.md` (Entscheidung Sandro).



## Release 0.35.0 – Kapitel-Tutorial, Missionen, Avatare, Planetenbild (Sandro t157u–t161u, FEST)

- **Tutorial-Zustand** je Spieler: `z.tutorial = { k: { start, forschung, werft, universum: "offen" | "fertig" }, aktiv, schritt }`. „fertig“ nur über „Tutorial beim nächsten Spielstart nicht mehr anzeigen“. Offene Kapitel: „Aufbau“ und „Flotte & Universum“ automatisch beim Spielstart (Universum erst, wenn ein Raumschiff existiert und „Aufbau“ abgeschlossen oder in dieser Sitzung gezeigt wurde), „Forschung“/„Werft“ beim ersten Besuch der Seite je Sitzung.
- **Freischaltung:** Forschung ab Forschungseinrichtung ≥ 1 (irgendein Planet), Werft-Kapitel ab Werft ≥ 1 und einem fliegenden Schiff mit erfüllten Voraussetzungen (Solarsatellit zählt nicht), Universum ab einem Raumschiff (ohne Solarsatelliten) auf einem Planeten oder unterwegs. Master schaltet alles frei.
- **Menü-Sperre:** Forschung ausgegraut bis Forschungseinrichtung, Werft bis Werft (Klick zeigt Sandros Hinweistext). Während „Aufbau“ zusätzlich alle noch nicht erklärten Punkte. `localStorage["sternenspiel-tutorial-aus"] = "1"` schaltet Tutorial und Sperre ab (nur für alte Playtests).
- **Raumflughafen-Texte** stammen aus `BALANCE.STARTPLAETZE` (26 Plätze, 10 Stufen, Kapazität je Stufe 10/20/41/…, Kosten A1 800/400/200, ×1,35 je Stufe, Punkteschwellen 0/75/200/400 …), `gebaeude.raumflughafen.kosten` (1.000/600/300) und den Regeln aus C4, Punkt 80, C10 und „Hangar-Schutz + Spionage (0.14.3)“. Abweichung Spec ↔ Code: Punkt 3/25 der alten Liste nennt „Stufe 1–15“, A7/79 und der Code `STUFE_MAX = 10` → 10 gilt. `HANGAR_AKTIV: false` und der Kommentar „noch NICHT umgesetzt“ in konstanten.js sind veraltet – Kampf (kampf.verteilung) und Spionage nutzen den Hangar seit 0.13/0.14.3.
- **Missionen:** `z.missionen = { v: 1, status: { id: "abgeholt" | "uebersprungen" }, gemeldet: { id: zeit } }`, aktiv ist immer die erste Mission ohne Status; Abholen nur, wenn alle Ziele erfüllt sind. Einheiten-Belohnungen landen auf dem Hauptplaneten (ohne Punkte). Migration: fehlt `z.missionen`, werden erfüllte Missionen „uebersprungen“ (keine Belohnung).

| # | Mission | Ziele | Belohnung |
|---|---|---|---|
| m01 | Erste Schritte | Metallmine Stufe 2 · Siliziummine Stufe 2 | 60 Metall, 30 Silizium |
| m02 | Strom fürs Reich | Solarfarm Stufe 2 · Metallmine Stufe 3 | 80 Metall |
| m03 | Förderband | Metallmine Stufe 4 · Siliziummine Stufe 3 · Solarfarm Stufe 3 | 100 Metall, 50 Silizium |
| m04 | Schwarzes Gold | Bohrstation Stufe 2 · Solarfarm Stufe 4 | 80 Silizium, 30 Rohöl |
| m05 | Kunststoff | Kunststoffwerk T1 Stufe 1 · Bohrstation Stufe 3 | 150 Metall, 50 Rohöl |
| m06 | Wissen ist Macht | Siliziummine Stufe 4 · Forschungseinrichtung Stufe 1 · Forschung „Energie-Technologie“ starten | 250 Silizium, 100 Rohöl |
| m07 | Grundlagenforschung | Energie-Technologie Stufe 1 · Computer-Technologie Stufe 1 | 150 Silizium, 100 Rohöl |
| m08 | Antrieb und Waffen | Verbrennungstriebwerk Stufe 1 · Waffen-Technologie Stufe 1 | 200 Metall, 100 Rohöl |
| m09 | Die Werft | Werft Stufe 1 · Solarfarm Stufe 5 | 150 Metall, 80 Silizium |
| m10 | Erstes Schiff | Kleine Drohne bauen | 300 Metall, 1× Kleine Drohne |
| m11 | Erste Verteidigung | Verteidigungswerft Stufe 1 · 2× Salvenwerfer bauen | 200 Metall, 1× Salvenwerfer |
| m12 | Startbahn frei | Raumflughafen Stufe 1 · Startplatz A Stufe 1 | 200 Metall, 150 Silizium |
| m13 | Frachtraum | Werft Stufe 2 · Verbrennungstriebwerk Stufe 2 · Kleiner Frachter bauen | 600 Metall, 400 Silizium |
| m14 | Augen im All | Spionage-Technologie Stufe 2 · Verbrennungstriebwerk Stufe 3 · Werft Stufe 3 | 300 Silizium, 1× Spionagesonde |
| m15 | Erster Kontakt | Einen fremden Planeten ausspionieren | 200 Metall, 200 Silizium |
| m16 | Impulse | Energie-Technologie Stufe 2 · Verbrennungstriebwerk Stufe 5 · Impulstriebwerk Stufe 1 | 2.000 Metall, 2.000 Rohöl |
| m17 | Sterne deuten | Spionage-Technologie Stufe 4 · Impulstriebwerk Stufe 3 · Astrophysik Stufe 1 | 5.000 Silizium, 2.000 Rohöl |
| m18 | Ins Unbekannte | Eine Expedition starten | 1.000 Metall, 1.000 Silizium |
| m19 | Neue Heimat | Werft Stufe 4 · Kolonieschiff bauen · Eine Kolonie gründen (2 Planeten) | 3.000 Metall, 3.000 Silizium |

- **Avatar:** `z.avatar` ∈ m1…m4, w1…w4 (Standard m1, still nachgerüstet). **Planetenbild:** `planet.bild` 1–10. Beide im Anlege-Formular wählbar (`profile.erstelle({ avatar, bild })`) und per Stift in der Übersicht änderbar.


## Release 0.35.1 – eigenes Lager je Planet (Sandro t162u, Fehlerbehebung)

**Fehler (0.18.0–0.35.0):** Es gab nur EIN Rohstofflager je Spieler (`z.rohstoffe`, „Lager gemeinsam“). Produktion und Energiebilanz wurden zwar je Planet berechnet, aber alle Planeten buchten in dasselbe Lager, und alle Bau-/Forschungs-/Werftkosten kamen daraus. Eine Kolonie zeigte deshalb immer dieselben Rohstoffmengen wie der Hauptplanet.

**Regel (OGame):** Jeder Planet hat sein eigenes Lager (`planet.rohstoffe`: Metall, Silizium, Rohöl, Strom-Bilanz, Kunststoff T1–T3, Antimaterie), seine eigene Produktion aus den eigenen Gebäuden und seine eigene Energiebilanz.
- Kosten (Gebäude, Werft, Verteidigung, Forschung, Schild) kommen aus dem Lager des Planeten, auf dem sie gestartet werden; Abbruch/Erstattung geht dorthin zurück. Forschung: Forschungseinrichtung ≥ 1 auf dem Planeten, von dem aus sie gestartet wird; Forschungsstufen bleiben spielerweit.
- Rohstoffe wechseln den Planeten **nur per Transportflug**: Ladung und Treibstoff werden beim Start vom Startplaneten abgezogen, am eigenen Zielplaneten in dessen Lager entladen; Rückruf/Rückkehr (Bergung) → Lager des Startplaneten.
- Neue Kolonie: kleiner fester Start-Bestand `BALANCE.STARTBESTAND_KOLONIE` = 500 Metall, 300 Silizium, 100 Rohöl, sonst 0 (**ANNAHME** – die Spezifikation nennt keinen Wert; ein frisches Objekt, nie eine Kopie/Referenz des Hauptlagers) plus die Ladung des Kolonieschiffs. Hauptplanet: `STARTBESTAND` (500/300/600).
- Missionsbelohnung: Rohstoffe und Einheiten gehen auf den Planeten, für den sie abgeholt werden (Standard Hauptplanet).
- Lagergrenzen gibt es weiterhin nicht (keine Speichergebäude, FEST).
- Oberfläche: Ressourcenleiste, Rohstofftabelle, Kosten-Markierung, Bau-/Werft-/Forschungs-Knöpfe und das Flotten-Ladungsformular zeigen/prüfen das Lager des **gewählten** Planeten.

**Migration (Spielstand v13 → v14):** `z.rohstoffe` entfällt (bleibt nur als nicht gespeicherter Alias auf das Hauptplanet-Lager). Das bisherige gemeinsame Lager wird das Lager des **Hauptplaneten** (unverändert). Jede Kolonie ohne eigenes Lager – oder mit einem Lager, das gleich dem des Hauptplaneten oder dasselbe Objekt ist – bekommt das Start-Lager der Kolonie (konservativ, ohne Nachproduktion) und es erscheint eine Info-Nachricht. Idempotent; Drive-Sync und Profile speichern dasselbe JSON.

## Release 0.36.0 – KI-Stärke nach Startbahn-Kapazität, 6-Stunden-Sperre nach Spionage (Sandro pt167u, alle Punkte FEST)

**Problem (bis 0.35.1):** `flottenkraft(z)` summierte ALLE Kampfschiffe (alle Planeten + unterwegs). 5.000 Schlachtschiffe bei nur 50 Startplätzen machten die Piraten unschlagbar, obwohl man höchstens 50 Schiffe gleichzeitig losschicken kann.

**Startbahn-Kapazität (Definition im Code):** `SS.kern.bau.kapazitaet(planet)` = Σ über die Startplätze A–Z von `Stufe × KAPAZITAET_JE_STUFE[Buchstabe]` (A: 10 je Stufe, B: 20, C: 41 …; A10 = 100). Das ist die Anzahl Schiffe, die von diesem Planeten gleichzeitig starten. Alles darüber steht im Hangar (geschützt, kann nicht angreifen).

**Neue Regel:** wirksame Flottenkraft (`SS.kern.ki.flottenkraft`) = (gesamte Flottenkraft ÷ Anzahl Kampfschiffe) × min(Anzahl Kampfschiffe, größte Startbahn-Kapazität eines einzelnen eigenen Planeten).
- Gemischte Flotten zählen mit dem gewichteten Durchschnitt je Kampfschiff (4.000 Drohnen + 1.000 Schlachtschiffe bei 50 Plätzen = 50 × Ø-Wert).
- Ist die Kapazität größer als die Flotte, zählt die echte Flotte (keine Hochrechnung). Ohne Kampfschiffe oder ohne Startplätze = 0.
- Kapazität = der **eine** Planet mit der größten Kapazität (nicht die Summe über alle Planeten). Gesamtzahl und Durchschnitt zählen alle Planeten + Flüge.
- Die Prozentsätze bleiben: Piraten 25–40 %, Rivalen 75–95 %, Siedler-Verteidigung höchstens 15 % der wirksamen FK. `z.ki.fk` und die Regel „Flotte verloren → KI sofort runter“ nutzen dieselbe wirksame FK. `flottenkraftRoh(z)` liefert die alte Summe nur zur Diagnose.
- **Migration** (`z.ki.v` 6 → 7, einmalig beim ersten Tick): `kappeAufSoll` – Flotte/Verteidigung aller KI-Planeten werden auf das neue Soll gekappt, nie erhöht; Lager bleiben.
- **Balance-Check** (`node tests/balance-check-0360.js`): 5.000 Schlachtschiffe bei 50 Plätzen gegen Piraten f = 0,7: bis 0.35.1 Totalverlust (KI mit 10.815 Schiffen + 6.000 Verteidigung), jetzt Sieg mit 3 von 50 Schiffen Verlust (KI 245 Schiffe + 136 Verteidigung) – exakt wie 50 echte Schlachtschiffe.

**6-Stunden-Sperre nach Spionage:** Wird ein KI-Planet (Siedler/Pirat/Rivale) ausspioniert, ist er `BALANCE.SPIONAGE.SPERRE_STUNDEN` = 6 Stunden (Echtzeit) eingefroren (`n.ki.sperre = { seit, bis, punkte, verpasst }`).
- Kein Wachstum: der Wachstumsschritt von `simuliereTag` wird übersprungen (`verpasst` zählt mit). Nach Ablauf holt der nächste Tick (oder die nächste Spionage) die verpassten Schritte nach (höchstens 3).
- Der Spionage-Drift (`driftFaktor`, wechselt sonst täglich) und die berichtete Punktzahl bleiben wie im Spionage-Moment; ein zweiter Bericht innerhalb der Sperre zeigt dieselben Zahlen, die Sperre wird **nicht** verlängert (sonst könnte man den Planeten dauerhaft einfrieren). Der Angriff rechnet mit dem echten, eingefrorenen Bestand; bei genauer Sicht (Spionage ≥ Gegner) entspricht der Bericht exakt dem Gegner, bei Schätzung (±5 %) bleibt die Schätzung stabil.
- Schrumpfen gilt weiter (Verluste im Kampf, Piratenüberfälle auf Siedler, Kappung nach Flottenverlust).
- Berichte: nach 6 Stunden steht **„(veraltet)“** neben Titel/Zeit (Nachrichten, Liste, Flotte › Letzter Spionagebericht, Weltraum-Urteil). Solange der Bericht gilt, wird **keine** Restzeit angezeigt (Sandro, ausdrücklich).
- Die Sperre wird mit dem Spielstand gespeichert (`bereinigeKi`).

## Release 0.37.0 – Retro-Ansicht, Stufe 1 (Sandro pt169u, FEST)

**Einstellung „Grafik-Ansicht“ / „Retro-Ansicht“:** Standard = Grafik-Ansicht. Die Wahl wird je Gerät in `localStorage["sternenspiel-ansicht"]` (`"standard"` | `"retro"`) gespeichert – bewusst **nicht** im Spielstand, damit die Google-Sicherung unverändert bleibt (und z. B. Handy Retro, PC Grafik möglich ist). Code: `SS.ui.ansicht` in `js/ui/retro.js`.

**Umschalter in der Übersicht (beide Layouts):** Grafik-Übersicht: unten rechts über „Details & Spielstand“ (Desktop), eigene Zeile ganz oben (Handy ≤ 820 px). Retro-Übersicht: unter der Tabelle. Zusätzlich im Retro-Menü „Ansicht: Retro · zur Grafik-Ansicht“ und unter Einstellungen.

**Retro-Rahmen** (`body.retro-an`): Kopf mit Version, Planetenbild, Planetenwahl (Auswahlliste, ★ = Heimat) und Rohstoffleiste (live; Metall, Silizium, Rohöl, Strom verfügbar/Bedarf, Kunststoff T1–T3/Antimaterie sobald sichtbar; „MASTER an“, wenn der Testmodus läuft). Links Textmenü in drei Blöcken: Übersicht…Weltraum · Rangliste, Nachrichten (ungelesen), Missionen (grün = Belohnung bereit) · Einstellungen, Speichern, Spieler wechseln. Dunkelblauer Raumhintergrund (raum-1), blau-graue Tabellen mit dünnen Linien, Arial 11 px, grüne Aktions-Links. Eigenes Logo, keine fremden Namen/Grafiken. Handy: Kopf + Rohstoff-Raster, Menüblöcke als Zeilen.

**Retro-Übersicht:** Planet „Name“ (Spieler) · Serverzeit (live) · Ereignisse (Angriffe rot, Flottenbewegungen grün mit Live-Countdown) · Kolonien (aktiver Planet groß, andere Planeten anklickbar = wechseln, „Kolonie gründen“ bei freiem Platz) · Planetentyp · Rohölvorkommen/Förderung · Laufende Aufträge (live) · Nachrichten · Punkte (Platz) · Angriffsschild (Aktivieren). **Einstellungen** (`#uebersicht/einstellungen`): Ansicht, Avatar ändern, Planetenbild ändern, Master-Modus, Spielstand (Speichern, Laden, Spieler wechseln, Zurücksetzen, Neues Spiel), Google-Sicherung.

**Noch nicht umgestellte Seiten** (Stufe 1: alle außer Übersicht) zeigen in der Retro-Ansicht die normale Grafik-Seite **statt** des Retro-Rahmens (die Vollbild-Szenen von Gebäude/Weltraum passen nicht in den Rahmen). Zurück zur Retro-Übersicht über „Übersicht“ in der Symbolleiste. Reihenfolge der weiteren Stufen: Gebäude, Forschung, Werft, Verteidigung, Flotte, Weltraum/Galaxie, Nachrichten (inkl. „(veraltet)“), Missionen, Rangliste.

**Tutorial in Retro:** läuft weiter; Ziele werden im Retro-Menü (`#retro-menue a[data-seite]`) bzw. in der Retro-Rohstoffleiste (`#retro-res`) markiert, ausgegraute Menüpunkte sind auch im Retro-Menü gesperrt. Auf Grafik-Seiten gilt das bisherige Tutorial.

### Release 0.37.1 – Retro Stufe 2: Gebäude
- `#gebaeude/produktion` und `#gebaeude/anlagen` in der Retro-Ansicht: Reiter Produktion | Anlagen | Startplätze (Reiter mit `.gebaeude-tabs a[data-tab]` → Tutorial-Ziele unverändert), Bauauftrag mit Abbrechen + Warteschlange (Entfernen), bei Produktion Energiebilanz, Rohstoff-Tabelle, Produktion je Gebäude (Regler) und Solarsatelliten; danach alle Gebäude als Tabellenzeilen (Bild | Name, Stufe, Beschreibung, Kosten, Bauzeit, Wirkung, Bauen/Einreihen). Statt der Planetenkarte (Vollbild-Szene) eine Liste.
- `#gebaeude/anlagen/raumflughafen` (Startplätze A–Z) im Retro-Rahmen mit denselben Bausteinen.
- Umsetzung: dieselben Funktionen/HTML-Bausteine wie die Grafik-Seite (gleiche IDs, `data-aktion`, Live-Werte) in `.retro-skin` (Retro-Stil per CSS) – dadurch funktionieren Bauen, Einreihen, Abbrechen, Info-Fenster und Tutorial genau wie in der Grafik-Ansicht.

### Release 0.37.2 – Retro Stufen 3–5: Forschung, Werft, Verteidigung
- Forschung (Auftrag + Warteschlange, Forschungseinrichtung, Gruppen, Forschen/Einreihen/Abbrechen), Werft (Aufträge, Werft-Info, Filter, Schiffe mit Menge/max/Bauen, Abbrechen) und Verteidigung (Aufträge, Bauen, Abbrechen, Kampfsimulator) im Retro-Rahmen; Kacheln als Tabellenzeilen (Bild links). Gleiche Bausteine/IDs wie die Grafik-Seiten (Tutorial-Ziele `#forschung-box`, `#einrichtung-box`, `[data-gruppe]`, `.forschung-kachel`, `#werft-info` unverändert).
- Die drei Seiten kamen als eine Version (gleiche Technik, gemeinsam getestet), um Zeit für die weiteren Stufen zu sparen.

### Release 0.37.3 – Retro Stufen 6–10: Flotte, Weltraum/Galaxie, Nachrichten, Missionen, Rangliste – Retro-Ansicht vollständig
- Flotte (Testphase, Startplatz/Hangar, Senden-Formular mit Deeplinks, Flotten unterwegs – ersetzt in Retro die rechte Flottenleiste), Weltraum (immer die Systemtabelle mit Sektor/System-Navigation, Spionage/Angriff/Transport/Kolonisieren-Knöpfe; die Galaxie-Vollbildszene bleibt der Grafik-Ansicht vorbehalten), Nachrichten (Reiter, Posteingang, Bericht mit „(veraltet)“ nach 6 h), Missionen, Rangliste im Retro-Rahmen.
- Damit haben alle Menüseiten eine Retro-Fassung; die Rückfall-Regel „Grafik-Seite statt Retro-Rahmen“ greift nur noch für künftige neue Seiten.

### Release 0.38.0 – Seite „Rohstoffe“, neue Reihenfolge der Seiten, Retro-Reiterrahmen (Sandro pt170u)
- **Neuer Menüpunkt „Rohstoffe“** (`#rohstoffe`, nach „Gebäude“; Grafik-Hauptleiste und Retro-Menü; Alias `#ressourcen` → `#rohstoffe`). Inhalt für den **aktiven Planeten**: Kasten „Rohstoffe – Produktion auf <Planet>“ (`#rohstoff-tabelle`), „Energiebilanz“ (`#energie-box`), „Produktion je Gebäude“ mit den Prozent-Reglern (`#gebaeude-tabelle`, `select[data-regler]`, Reglerwerte je Planet). In der Retro-Ansicht dieselben Bausteine als Retro-Tabellen (`#retro-rohstoffe`). Menü-Icon `assets/menue/rohstoffe.webp`, Symbol in `symbole.js`.
- **Gebäude** (Grafik + Retro): Energiebilanz, Rohstoff-Tabelle und „Produktion je Gebäude“ sind von dort entfernt. Reihenfolge Grafik: Planetenkarte → Reiter Produktion/Anlagen → Gebäudeliste (jetzt standardmäßig offen) → (Reiter Anlagen: Kasten „Planet“) → **Bauauftrag/Warteschlange ganz unten**. Retro: Reiter → Liste → (Planet) → Bauauftrag. Startplätze: Info → Startplätze A–Z → Bauauftrag.
- **Retro-Fehler behoben:** auf `#gebaeude/anlagen/raumflughafen` fehlte der Reiterrahmen. Er kommt jetzt aus einer gemeinsamen Funktion (`retroGebaeudeTabs`) und sieht auf Produktion, Anlagen und Startplätze gleich aus (aktiver Reiter markiert).
- **Forschung:** Kästen „Forschung“ (`#forschung-box`) und „Forschungseinrichtung“ (`#einrichtung-box`) ganz unten, unter allen Gruppen. **Werft/Verteidigung:** Aufträge + Werft-/Verteidigungswerft-Status (`#werft-box`/`#werft-info`, `#def-box`/`#def-info`) unter den Listen (Verteidigung: danach Waffentabelle + Simulator).
- **Tutorial:** Schritttexte für Forschung/Werft nennen „ganz unten“; Seiten-Ziele werden mit `scrollIntoView` ins Bild geholt. Die Schritte selbst sind unverändert (Ziel-IDs gleich). Im Aufbau-Tutorial ist „Rohstoffe“ wie die übrigen noch nicht erklärten Menüpunkte bis zum Ende ausgegraut.

### Release 0.39.0 – stärkere Gegner, neue NPC-Gruppe „Söldner“ (Sandro pt172u: „Spiel zu leicht“)
- **Formel unverändert:** KI-Militär = Faktor × FK, FK = Ø-Wert je Kampfschiff × min(Anzahl, größte Startbahn-Kapazität); 6-h-Spionage-Sperre unverändert; Rivalen weiter 5, aktiv nach 14 Tagen (inaktiv ×0,5); keine NPC-Gruppe greift den Spieler an.
- **Faktor-Spannen (`BALANCE.KI_STAERKE`):** Piraten `PIRAT_FK` 0,25–0,4 → **0,4–0,6** · Rivalen `RIVALE_FK` 0,75–0,95 → **1,0–1,2** · **Söldner `SOELDNER_FK` 0,8–1,2** (am gleichen Platz der Spanne genau 2× Pirat; Untergrenze und Obergrenze je 2×). Position in der Spanne: Piraten (Faktor−0,35)/0,55, Rivalen/Söldner (Faktor−0,9)/0,2. Deckel Militär ≤ `MAX_PUNKTE_ANTEIL` (0,8) bzw. Söldner `SOELDNER_MAX_PUNKTE_ANTEIL` (1,3) × NPC-Punkte.
- **Söldner (`art: "soeldner"`, „Söldnerlager N“, Farbe Gold #ffd24a):** Mix 50 % Verteidigung (Salvenwerfer, Laser-Turm, Puls-Laser, Ionen-Geschütz, Schildkuppel) / 50 % Schiffe (Korvette, Fregatte, Zerstörer, Kreuzer; 5 % davon Mittl./Großer Frachter); Start-Wache 2 Salvenwerfer; Nachwuchs 20 %/Tag des Defizits (Piraten 35 %, Rivalen 25 %); Forschung immer +1 über dir; Lager (Beute-Basis) = 6.000 + 1.200 × P^0,8 (Piraten 3.000 + 450 …, Rivalen 6.000 + 800 …). Trümmer/Schrott wachsen mit der größeren Flotte.
- **Universum:** eigene Zufallsfolge und IDs `u1-s1 … u1-s8` – bisherige NPC-IDs/Orte bleiben unverändert (UV.VERSION 1). 3 Söldner am Welt-Tag 0, danach alle 12 Welt-Tage einer, höchstens 8; 4–25 Systeme von der Universums-Mitte, nie auf/neben einem NPC des fertigen Universums, höchstens eins je System; Faktor 0,9–1,1. `KI.soeldner(bisTag)`, `KI.soeldnerAlle()`.
- **Migration `z.ki.v` 7 → 8 (`hebeAufSoll`):** Söldner werden ergänzt; Piraten, Rivalen und Söldner werden einmalig auf das neue Soll **angehoben** (nie gesenkt, Siedler und Lager unverändert); idempotent.
- **Anzeige:** Weltraum (Galaxie-Szene: Ring + Legende gold; Systemtabelle/Retro: „Söldner · P“), Spionagebericht (Art als farbiges Etikett statt Roh-ID), Rangliste („Söldner“), Tutorial-Text „Galaxie“ nennt Rivalen und Söldner.
- **Balance-Prüfung:** `node tests/balance-check-0390.js` (Militär in % FK je Gruppe/Faktor + Testkampf für Beispielflotten).

### Release 0.40.0 – Werft-Hangars (Sandro t184u, t185u, t189u)
- **Hallen (`js/data/hangar.js`, `SS.DATEN.hangars`):** T1 Kleine Drohne, Kleiner Frachter, Mittlere Drohne, Schwere Drohne · T2 Korvette, Mittlerer Frachter, Fregatte, Zerstörer · T3 Kreuzer, Großer Frachter, Bomber, Schlachtkreuzer · T4 Schlachtschiff, Träger, Massengutfrachter · T5 Koloss, Titan · S Spionagesonde, Solarsatellit, Treibstofftanker, Wracksammler, Bodensammler, Kolonieschiff (= alle 23 Schiffe genau einmal). Je Halle Lage der Schiffe im Querbild (PC, links → rechts) und im Quadratbild (Handy, `quadrat.reihe` = Kartenreihenfolge) in Prozent: Mitte, Oberkante (Plakette), Standfläche (Lichtkegel), Klickfläche.
- **Bilder:** `assets/hangar/hangar-<t1…t5|ts>.webp` (1280×720) und `…-quadrat.webp` (1024×1024), WebP q86. Auswahl per `<picture>`/`media="(max-width: 1023px)"`.
- **Darstellung (`seite-werft.js` `hangarBox`, CSS `.wh-*`):** PC ab 1024 px = Konzept C (Glaskarten absolut unten im Bild, Mitte möglichst unter dem Schiff, `kartenMitten` verhindert Überlappung; Spezialhalle: Kartenleiste über dem Hallenboden). Bis 1023 px = Konzept 1 (Karten als Raster unter dem Bild: r2/r3/r3x2). Ein einziger Satz Zahlenfelder/Knöpfe (`input[data-menge]`, `data-aktion="schiff-bauen|schiff-max"`), daher unverändert dieselbe Baulogik (`werftKnoepfe`, `schiffBauen`, `schiffMax`).
- **Bedienung:** `data-aktion="hangar-fokus"` (Schiff/Name) → Zahlenfeld fokussiert + markiert; `hangar-tier` (Reiter) → `einstellungen.werftHangar`; `werft-ansicht` (Hangar | Liste) → `einstellungen.werftAnsicht`. Kostenvorschau = Kosten × Menge (`hangarKosten`).
- **Retro:** `WU().seite({ liste: true })` – Retro zeigt weiterhin die Kachel-Liste (keine Hangars).
