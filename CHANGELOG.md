# Changelog – Sternenspiel

## [0.43.0] – 2026-12-20

### Neu & Verbessert
- **Neue Desktop-Planetenkarte Produktion (v5):** Neue Basiskarte mit natürlichen Schotterstraßen und alle 8 Produktionsgebäude in 5 Ausbauzuständen (Leer, Baustelle, Klein, Mittel, Groß) – nahtlos ohne Pad-Overlays.
- **Neue Desktop-Planetenkarte Anlagen (v3):** Forschungseinrichtung, Geologiestation, Werft, Verteidigungswerft und Raumflughafen mit 5 Ausbauzuständen; neuer Raumflughafen (Klein → Fels-Hangar B2 → Tiefstart-Anlage B3), der mit den Startplatz-Stufen wächst.
- **Zuordnung:** 0 = Leer, im Bau = Baustelle, Stufe 1–3 = Klein, 4–7 = Mittel, ab 8 = Groß (Produktion & Anlagen einheitlich).

## [0.42.1] – 2026-12-19

### Neu & Verbessert
- **Maßgeschneiderte Schutzplanen für jede Einheit (34/34):** Jedes der 23 Schiffe (Werft T1–T5, S) und jede der 11 Verteidigungsanlagen (D1, D2, S) besitzt nun eine eigene, exakt auf seine Silhouette zugeschnittene Schutzplane (`assets/hangar/planen/<id>.webp`) mit pixelgenauen `plane`-Koordinaten statt einer generischen Zelt-Plane.
- **Gebäude (Desktop):** Umschalter `Produktion | Anlagen` sauber als feste Kopfleiste (`position: static`) ganz oben im Planetenkarten-Rahmen platziert statt am unteren Rand überlappend.
- **Gebäude (Handy · Produktion):** `Ölverbrennungsanlage` (oben rechts neben der Bohrstation) und `Kunststoffwerk T1` (unten 2. von links) haben die Plätze getauscht – alle drei Kunststoffwerke (T1, T2, T3) stehen nun geschlossen unten in einer Reihe, inkl. synchronisierter Badges und Glaskarten.
- **Weltraum (Handy):** Nachbarsystem-Vorschläge (`#wr-fenster`) am Handy entfernt; dafür die Sektor-/System-Steuerleiste darüber im modernen dunklen Glas-Design mit harmonischen Feldern gestaltet.

## [0.42.0] – 2026-12-19

### Neu & Verbessert (kombiniertes Desktop- + Mobile-Update)
- **Neue Hangar- & Stellungs-Bilder (WebP):** Aktualisierte PC-Bilder für Hangar T3, Hangar T5, Verteidigung D1 und D2 inkl. neuer Koordinaten; transparentes Schutzplanen-Overlay (`schiff-plane.webp`); zwei neue nahtlose Quadrat-Bilder für die mobile Gebäudeansicht (Produktion & Anlagen).
- **Werft & Verteidigung – gesperrte Reiter & Schutzplanen:** Reiter ohne baubare Einheiten sind abgedunkelt mit `🔒` gesperrt (Fallback auf ersten offenen Reiter; im Master-Modus bleibt alles frei). Gesperrte Schiffe und Verteidigungsanlagen werden auf PC und Handy individuell mit einer auf ihre `hit`-Box skalierten Schutzplane verdeckt; ihre Glaskarte zeigt nur Name, `ⓘ` und die fehlenden Voraussetzungen (ohne Preise/Buttons).
- **Gebäude (PC & Handy):** Auf dem Handy (bis 1023 px) neue Kombi-Ansicht (B+A) mit Reitern `Produktion (8)` und `Anlagen (5)`, nahtlosem Quadrat-Bild, Stufen-Badges und 2-spaltigen Glaskarten (doppelte lange Liste entfällt). Auf dem PC (ab 1024 px) sitzt die Planetenkarte nun in einem sauberen Rahmen mit `max-width`.
- **Schlanke Listen & Auftragsboxen:** Listenansichten von Gebäude, Forschung, Werft und Verteidigung auf das Wesentliche verschlankt (Details im `ⓘ`); EMP-Werfer trägt nun ein eigenes `EMP`-Badge. Auftragsboxen zeigen im Leerlauf nur den kurzen Statustext und erst bei laufendem Auftrag die freien Warteschlangenplätze. Alle spielersichtbaren OGame-Verweise und internen Versionshinweise entfernt.
- **Seitenkopf-`ⓘ` & aufgeräumte Überschriften:** Neues `ⓘ` direkt neben der Hauptüberschrift bei Gebäude, Forschung, Werft, Verteidigung und Flotte; doppelte Überschriften bereinigt (`Hangar T1`–`T5`, `Spezial-Hangar`, `Leichte/Schwere/Spezialverteidigung`, `Aktuelle Verteidigungsaufträge`, Raumflughafen `Übersicht` + `Startplätze A–Z`, Rangliste, Startplatz/Hangar). Übersicht (`Details & Spielstand`) und Missionen (`Tutorial`, `Alle Missionen`) am Handy eingeklappt.
- **Flotte senden (PC & Handy Konzept A):** Am PC 2-Spalten-Kommandozentrale mit Kategorie-Filtern (`Alle`, `Kampf`, `Frachter`, `Spezial`); am Handy 3-teiliges Akkordeon mit inhaltsgroßen Blöcken und fixer Startleiste. Vergangene Expeditionen & Berichte eingeklappt unter `Vergangene Flüge & Berichte`.
- **Weltraum am Handy:** Kompakte Sektor- und System-Navigation (`◀`/`▶`, Heimat, Flotten-Chip) direkt im Kopf der Sonnensystem-Ansicht.
- **Tutorial & Kampf-Simulator:** Neuer Tutorial-Schritt `Hilfe & Details (i)` im Kapitel Aufbau; Hinweise zu Forschung/Werft auf das Seitenkopf-`ⓘ` aktualisiert. Kampf-Simulator über `SS.BALANCE.PREMIUM_SIMULATOR: false` aus der UI ausgeblendet (Code für Premium vollständig erhalten).

## [0.41.1] – 2026-12-19 – Hotfix: ältere Spielstände nie als „beschädigt“ ablehnen

- Laden (lokal und aus der Google-Sicherung) ergänzt fehlende Kernfelder jetzt **vor** der Gültigkeitsprüfung (`zustand.repariere`): Spielstand-Version, `zeit.letzterTick` (aus letztem Speichern/Abgleich), Lager des Hauptplaneten, Planeten-Unterobjekte. Abgelehnt wird nur noch, was gar kein Spielstand ist.
- Migration ergänzt auf jedem Planeten alle Verteidigungs-Keys (inkl. `antimateriekanone`, `empwerfer`) mit 0 sowie Aufträge-Liste; ungültige `vertHangar`/`vertAnsicht` werden auf Standard zurückgesetzt.
- Google-Sicherung: heruntergeladene Stände werden vor dem lokalen Schreiben repariert und migriert.
- Schlägt der Hauptstand trotzdem fehl, wird automatisch die Sicherung vor dem letzten Abgleich (`…_vor_sync`) geladen statt den Spieler zu verlieren.
- Test: tests/release-0411.test.js.

## [0.41.0] – 2026-12-19 – Verteidigungs-Stellungen (PC + Handy), Antimaterie-Kanone & EMP-Werfer

- **Zwei neue Verteidigungsanlagen (gesamt 11 Anlagen, 10 Boden + Orbitalverteidigungsplattform):**
  - **Antimaterie-Kanone** (`antimateriekanone`, D2): schwerstes Bodengeschütz (180.000 Metall, 150.000 Silizium, 90.000 Rohöl, 1.500 Kunststoff T3; Verbundpanzer, 14.000 Angriff, 6.000 Energiehülle, Verteidigungswerft 10 + Plasma 9 / Waffen 8 / Energie 10). Zielt im Kampf gezielt auf die größten lebenden gegnerischen Schiffe zuerst (Titan → Koloss → Schlachtschiff …) und durchschlägt wie die Railgun die Energiehülle direkt auf die Metallhülle. Verwendet Kunststoff T3 statt Antimaterie, bis Antimaterie produziert werden kann.
  - **EMP-Werfer** (`empwerfer`, D2): schwere Spezialanlage (60.000 Metall, 80.000 Silizium, 25.000 Rohöl, 1.500 Kunststoff T2; Verbundpanzer, 0 Angriff, 3.000 Energiehülle, Verteidigungswerft 8 + Ionen 8 / Energie 8). Feuert einmalig pro Gefecht zu Beginn von **Runde 2** der Bodenphase (sofern mind. 1 EMP-Werfer Runde 1 überlebt) und setzt für Runde 2 die Energiehülle von bis zu 15 gegnerischen Schiffen je lebendem EMP-Werfer mit Grund-Energiehülle ≤ 5.000 (bis Träger/Schlachtschiff, nicht Koloss/Titan; größte zuerst) auf 0. Zu Beginn von **Runde 3** laden sich die Schilde der betroffenen überlebenden Schiffe normal wieder auf. Im Kampfbericht getrennt vom Titan-EMP protokolliert.
  - Neue 400×400-Einzelbilder (`assets/verteidigung/antimateriekanone.png`, `assets/verteidigung/empwerfer.png`).
- **Verteidigungs-Hangar / Stellungen (PC + Handy, analog Werft 0.40.0):**
  - Drei Reiter **D1** (Leichte Verteidigung), **D2** (Schwere Verteidigung) und **S** (Spezial) mit freigegebenen WebP-Bildern (PC 1280×720, Handy 1024×1024). Gewählter Reiter wird im Spielstand gemerkt.
  - **PC (ab 1024 px, Konzept C):** Querbild mit Anzahl-Plaketten, Glaskarten unten im Bild (Name, Info, Zahlenfeld, „max“, „Bauen“, Kostenvorschau × Menge, Bauzeit), Lichtkegel beim Antippen/Hovern.
  - **Handy/Tablet (bis 1023 px, Konzept 1):** Quadratisches Bild mit Plaketten, Karten darunter in gleicher Anordnung (2×2 bei D1/D2, 3 Spalten bei S).
  - Bei Schildkuppel und Festungsschild (`max: 1`) wird nach dem Bau „✔ Bereits gebaut (max. 1)“ angezeigt.
  - Umschalter **Stellung | Liste**; Verteidigungs-Aufträge, Status, Waffen-Tabelle und Kampf-Simulator bleiben darunter erhalten. Die Retro-Ansicht bleibt bei der bisherigen Liste.
- Tests: `tests/release-0410.test.js`, Playtest `tests/playtest-verteidigung-0410.js` (1366×768, 390×844).

## [0.40.0] – 2026-12-16 – Werft-Hangars (PC + Handy)

- Werft zeigt die Schiffe jetzt in sechs Hangar-Hallen mit Reitern **T1 · T2 · T3 · T4 · T5 · S** (freigegebene Bilder, als WebP: 84–165 KB je Bild statt 1–1,5 MB PNG).
- **PC (ab 1024 px, Konzept C):** Querbild 16:9; über jedem Schiff die vorhandene Anzahl (plus „+N“ im Bau); Glaskarten unten im Bild mit Name, Zahlenfeld, „max“, „Bauen“, Kostenvorschau (× Menge) und Bauzeit je Stück; Lichtkegel unter dem gewählten Schiff. In der Spezialhalle (6 Schiffe) liegen die Karten als Leiste über dem Hallenboden.
- **Handy/Tablet (bis 1023 px, Konzept 1):** quadratisches Bild, Anzahl über/auf jedem Schiff, Karten darunter in derselben Anordnung wie im Bild (2×2, 3 nebeneinander bei T4, 2 bei T5, 3×2 bei S).
- Schiff anklicken/antippen setzt den Cursor ins Zahlenfeld der Karte (Handy: Feld wird in den sichtbaren Bereich gescrollt).
- Echte Spieldaten und Baulogik: Bestand, Kosten, Bauzeit (Werftstufe, Roboter), Voraussetzungen (🔒 „fehlt: …“, Bauen gesperrt), Rohstoff-Prüfung mit Grund, Master „Sofort“, Werft-Aufträge und Werft-Status unverändert darunter. Gewählter Reiter wird im Spielstand gemerkt.
- Umschalter **Hangar | Liste**: „Liste“ zeigt die bisherigen Kacheln mit allen Werten und dem Filter. Die Retro-Ansicht bleibt bei der Liste.
- Verteidigung unverändert (Konzeptbilder noch nicht freigegeben).
- Tests: tests/release-0400.test.js, Playtest tests/playtest-hangar-0400.js (1366×768, 1920×1080, 390×844).

## [0.39.0] – 2026-12-13 – Stärkere Gegner + Söldner

- Piraten stärker (0,4–0,6 × Flottenkraft statt 0,25–0,4), Rivalen stärker (1,0–1,2 statt 0,75–0,95). Formel, 6-h-Spionage-Sperre, 5 Rivalen/14 Tage unverändert.
- Neue NPC-Gruppe **Söldner** (0,8–1,2 × FK, ≥ 2× Pirat): 3 am Start, danach alle 12 Welt-Tage einer (max. 8), starke Verteidigung + Flotte, mehr Beute. Eigene Farbe/Beschriftung in Weltraum (Grafik + Retro), Spionagebericht, Rangliste, Tutorial. Greifen den Spieler nicht an.
- Migration z.ki.v 8: bestehende Piraten/Rivalen werden angehoben, Söldner kommen in alte Spielstände.
- Tests: tests/release-0390.test.js, tests/balance-check-0390.js, tests/playtest-0390.js (Screenshots playtest/soeldner-*-v0390.png).

## [0.38.0] – 2026-12-12 – Seite „Rohstoffe“, neue Reihenfolge, Retro-Reiterrahmen

- Fix (Retro): Reiterrahmen Produktion | Anlagen | Startplätze bleibt jetzt auch auf Startplätze erhalten.
- Neue Menüseite „Rohstoffe“ (Grafik + Retro): Rohstoff-Tabelle des aktiven Planeten, Energiebilanz und „Produktion je Gebäude“ mit Reglern – von der Gebäude-Seite entfernt.
- Gebäude: Karte → Reiter → Gebäudeliste → Bauauftrag/Warteschlange ganz unten. Forschung, Werft, Verteidigung: Status-/Auftragskästen ganz unten.
- Tutorial-Texte angepasst. Tests: tests/release-0380.test.js, Playtest tests/playtest-0380.js (Screenshots playtest/v0380-*.png).

## [0.37.3] – 2026-12-12 – Retro-Ansicht vollständig: Flotte, Weltraum, Nachrichten, Missionen, Rangliste

- Flotte (Senden, Startplatz, Flotten unterwegs), Weltraum als Systemtabelle (Spionage, Angriff, Transport, Kolonisieren), Nachrichten inkl. „(veraltet)“, Missionen und Rangliste in der Retro-Ansicht. Alle Seiten sind jetzt in Retro verfügbar.
- Screenshots playtest/retro-{flotte,weltraum,nachrichten,nachrichten-bericht,missionen,rangliste}-*-v0373.png.

## [0.37.2] – 2026-12-12 – Retro-Ansicht Stufen 3–5: Forschung, Werft, Verteidigung

- Forschung, Werft und Verteidigung in der Retro-Ansicht (Tabellenzeilen mit Bild, Aufträge mit Abbrechen, Warteschlange, Mengen-Eingabe, Filter). Alle Funktionen wie in der Grafik-Ansicht. Screenshots playtest/retro-{forschung,werft,verteidigung}-*-v0372.png.

## [0.37.1] – 2026-12-12 – Retro-Ansicht Stufe 2: Gebäude

- Gebäude in der Retro-Ansicht: Reiter Produktion | Anlagen | Startplätze, Bauauftrag mit Abbrechen und Warteschlange, Energie-/Rohstoff-/Produktionstabellen mit Reglern, Solarsatelliten, alle Gebäude als Liste (Bild, Stufe, Kosten, Bauzeit, Bauen/Einreihen). Startplätze A–Z ebenfalls im Retro-Rahmen.
- Tutorial-Ziele (Reiter, Menü) funktionieren in Retro. Playtest tests/playtest-retro-seiten.js, Screenshots playtest/retro-gebaeude-*-v0371.png.

## [0.37.0] – 2026-12-12 – Retro-Ansicht, Stufe 1 (Sandro pt169u)

- **Neue Einstellung „Grafik-Ansicht“ / „Retro-Ansicht“** (Standard: Grafik). Gespeichert je Gerät (bleibt nach Neuladen, Google-Sicherung unberührt).
- **Umschalter in der Übersicht – in beiden Layouts:** Grafik: unten rechts über „Details & Spielstand“ (Handy: eigene Zeile oben); Retro: unter der Tabelle.
- **Retro-Rahmen:** Kopf mit Planetenbild, Planetenwahl und Rohstoffleiste (live), Textmenü links in drei Blöcken, dunkelblauer Raum, blau-graue Tabellen, kleine Arial, grüne Aktions-Links – Desktop und Handy.
- **Retro-Übersicht:** Serverzeit, Ereignisse mit Countdown, Kolonien (anklickbar), Planetentyp, Rohöl, laufende Aufträge, Nachrichten, Punkte/Platz, Angriffsschild. **Einstellungen:** Ansicht, Avatar, Planetenbild, Master-Modus, Spielstand, Google-Sicherung.
- Noch nicht umgestellte Seiten zeigen in der Retro-Ansicht die normale Grafik-Seite. Tutorial markiert seine Ziele auch im Retro-Menü.
- Tests: tests/release-0370.test.js, Playtest tests/playtest-retro-0370.js, Screenshots playtest/retro-*-v0370.png.

## [0.36.0] – 2026-12-12 – KI-Stärke nach Startbahn-Kapazität, 6-Stunden-Sperre nach Spionage (Sandro pt167u)

- **KI-Stärke:** Die Flottenkraft, nach der Piraten/Rivalen/Siedler sich richten, zählt nur noch so viele Kampfschiffe, wie gleichzeitig starten können: Ø-Wert je Kampfschiff × min(Anzahl Kampfschiffe, größte Startbahn-Kapazität eines Planeten). Gemischte Flotten = gewichteter Durchschnitt; ist die Kapazität größer als die Flotte, zählt die echte Flotte. Prozentsätze (Pirat 25–40 %, Rivale 75–95 %, Siedler-Verteidigung 15 %) unverändert. 5.000 Schlachtschiffe bei 50 Startplätzen gelten wie 50.
- **Migration:** KI-Planeten werden einmalig auf das neue Soll gekappt (nie erhöht, `z.ki.v` 7).
- **Spionage-Sperre:** Ein ausspionierter KI-Planet ist 6 Stunden eingefroren: kein Wachstum (wird danach nachgeholt), Drift und Punkte des Berichts bleiben wie im Spionage-Moment, ein zweiter Bericht in der Sperre zeigt dieselben Zahlen (Sperre wird nicht verlängert). Schrumpfen (Kampfverluste, Kappung nach Flottenverlust) gilt weiter.
- **„(veraltet)“:** Spionageberichte älter als 6 Stunden werden so gekennzeichnet (Nachrichten, Liste, Flotte, Weltraum-Urteil). Keine Restzeit-Anzeige, solange der Bericht gilt.
- Tests: tests/release-0360.test.js (+ Balance-Check `node tests/balance-check-0360.js`, Playtest tests/playtest-spionage-0360.js, Screenshots playtest/spionage-*-v0360.png).

## [0.35.1] – 2026-12-12 – Eigenes Lager je Planet (Fehlerbehebung, Sandro t162u)

- **Fehler:** Die Kolonie zeigte dieselben Rohstoffmengen wie der Hauptplanet. Ursache: Es gab nur ein gemeinsames Spieler-Lager (`z.rohstoffe`), in das alle Planeten produzierten und aus dem alles bezahlt wurde.
- **Jetzt wie in OGame:** jeder Planet hat sein eigenes Lager (`planet.rohstoffe`), seine eigene Produktion aus den eigenen Gebäuden und seine eigene Energiebilanz. Kosten für Gebäude, Werft, Verteidigung und Forschung kommen vom Lager des Planeten, auf dem gebaut/geforscht wird; Rohstoffe wechseln den Planeten nur per Transportflug (Ladung/Treibstoff vom Startplaneten, entladen im Lager des Zielplaneten).
- **Neue Kolonie** startet mit einem kleinen eigenen Start-Lager (500 Metall, 300 Silizium, 100 Rohöl – ANNAHME, die Spezifikation nennt keinen Wert) plus Ladung des Kolonieschiffs.
- **Migration (v14):** Das bisherige gemeinsame Lager wird das Lager des Hauptplaneten (unverändert). Kolonien bekommen ein eigenes Start-Lager (keine Nachproduktion, konservativ); identische/geteilte Lager werden getrennt. Info-Nachricht „Jeder Planet hat jetzt sein eigenes Lager“. Idempotent.
- Ressourcenleiste, Rohstofftabelle, Kostenmarkierung, Bau-/Werft-/Verteidigungs-/Forschungsknöpfe, Flotten-Ladung, Missionsbelohnung (aktiver Planet), Tutorial und Drive-Sync nutzen das Lager des gewählten Planeten.
- Forschung braucht die Forschungseinrichtung auf dem Planeten, von dem sie gestartet wird; Forschungsstufen bleiben spielerweit.
- Tests: tests/release-0351.test.js; ältere Migrationstests nutzen `altformat()` (tests/lade-spiel.js).

## [0.35.0] – 2026-12-07 – Kapitel-Tutorial, Missionen, Avatare, Planetenbild (Sandro t157u–t161u)

- **Kapitel-Tutorial** (js/kern/tutorial.js, js/ui/tutorial.js), freigeschaltet durch Fortschritt (t159u):
  - „Aufbau“ (7 Schritte): startet automatisch beim Spielstart – Übersicht, Rohstoffe, Gebäude › Produktion, Gebäude › Anlagen, Forschung und Werft nur als ausgegrauter Hinweis, Abschluss Missionen. Noch nicht erklärte Menüpunkte sind ausgegraut und nicht anklickbar; der nächste Punkt leuchtet (Klick = weiter).
  - „Forschung“ (4): ab Forschungseinrichtung Stufe 1, beim ersten Besuch der Seite.
  - „Werft & Raumflughafen“ (10): ab Werft + erstem baubaren Schiff, beim ersten Besuch der Werft; erklärt Raumflughafen, Startplätze A–Z, Kapazität, Hangar und Hangar-Schutz mit den echten Werten.
  - „Flotte & Universum“ (6): öffnet sich automatisch, sobald das erste Raumschiff existiert.
  - Jeder Schritt einzeln überspringbar, ✕ schließt das Kapitel für diese Sitzung. Am Ende: „Beim nächsten Spielstart nochmal anzeigen“ / „Tutorial beim nächsten Spielstart nicht mehr anzeigen“ (t158u). Zustand je Spieler im Spielstand (`z.tutorial.k`), wandert mit der Google-Sicherung.
  - Forschung und Werft sind im Menü ausgegraut (mit Hinweis), bis Forschungseinrichtung bzw. Werft steht.
  - Bestehende Spieler: alle Kapitel gelten als nicht abgeschlossen → sie sehen das Tutorial beim nächsten Start (t158u ersetzt das einmalige Angebot).
- **Missionen** (neuer Menüpunkt „Missionen“, js/data/missionen.js, js/kern/missionen.js, js/ui/seite-missionen.js): 19 Missionen in einer Kette nach den echten Abhängigkeiten, mehrere Ziele je Mission, Fortschritt je Ziel, Abholen-Knopf, Abschluss-Dialog, Nachricht + Hinweis + Badge „!“, wenn eine Belohnung bereitliegt. Belohnungen bescheiden (≈ 3–25 % der Zielkosten; früh 1–2 kleine Pakete; nur drei Einheiten: Kleine Drohne, Salvenwerfer, Spionagesonde). Das Tutorial lebt ebenfalls unter „Missionen“ (Kapitel einzeln abspielbar).
  - **Bestehende Spielstände:** Missionen, deren Ziele beim ersten Laden schon erfüllt sind, werden als „Bereits erfüllt“ ohne Belohnung abgehakt (kein Rohstoff-Schwall); die erste offene ist aktiv.
- **Planetenbild-Stift** in der Übersicht: Auswahl aus den 10 Planetenbildern, gespeichert als `planet.bild` (je Planet, auch Kolonien), überall verwendet.
- **Avatare** (t160u): 8 Porträts (assets/avatare/, 256 px + 128 px webp) – M1 Kommandant, M2 Pilot, M3 Ingenieur, M4 Admiral, W1 Wissenschaftlerin, W2 Pilotin, W3 Kolonistin, W4 Admiralin. Rundes Porträt im Kommandant-Panel der Übersicht mit eigenem Stift; beliebig oft änderbar (`z.avatar`). Spielstände ohne Avatar bekommen still M1.
- **Anlege-Formular** (t161u): Begrüßungstext, Avatar-Raster (8, M1 vorgewählt), Feld „Name deines Avatars (Spielername)“, Planeten-Raster (10, Planet 01 vorgewählt), optionaler Planetenname. Ein Tipp auf „Spieler erschaffen“ reicht weiterhin.
- Tests: tests/release-0350.test.js; Playtest tests/playtest-tutorial-0350.js (Screenshots playtest/*-v0350.png).

## [0.34.0] – 2026-12-07 – Gemeinsames Universum, eigener Startplanet, Google-Start (Sandro t146u)

- **Gemeinsames Universum:** feste, versionierte Saat `SS.BALANCE.UNIVERSUM = { SAAT, VERSION: 1, ID_PRAEFIX: "u1-" }`.
  - Alle Spieler sehen dieselben NPCs (Siedler, Piraten, Rivalen) mit gleicher ID, gleichem Namen, gleicher Art, Koordinate und gleichem relativen Faktor.
  - Pro aktivem Spieltag kommen 2–5 neue NPCs deterministisch aus derselben Saat dazu (Welt-Tag = Spieltage seit Start). Zwei Spieler am selben Welt-Tag haben also dieselbe NPC-Liste.
  - Die **Stärke bleibt individuell:** Punkte, Militär und Lager richten sich weiter nach den Punkten und der Flottenkraft des jeweiligen Spielers.
  - Jeder Spieler hat seinen eigenen Zustand der NPCs (Schiffe, Verteidigung, Lager, Trümmer).
  - NPCs liegen rund um die Universums-Mitte (System 50, bleibt frei). Rivalen: 1–2 nahe der Mitte, die übrigen in Sektor 1.
- **Eigener Startplanet je Spieler:** neue Spieler starten nicht mehr alle in System 50.
  - Sektor 1, System 44–56 (nicht 50). Die Position ist deterministisch aus einem Hash von Google-Konto-ID (sonst Spielername) und Profil-ID.
  - Der Startplanet liegt nie auf einem NPC-Platz. Eigene Planeten (Heimat und Kolonien) und Testgegner verdrängen NPCs auf derselben Koordinate.
- **Migration alter Stände** (einmalig, idempotent über `z.ki.uv`):
  - Heimat und Kolonien bleiben, wo sie sind.
  - Die alten, zufälligen KI-Planeten (`ki-N`) werden durch das gemeinsame Universum ersetzt, und zwar bis zum bisherigen Welt-Tag. Neue NPCs starten bei 40 % ihres Solls.
  - Flüge (hin/halten) zu einem weggefallenen KI-Ziel werden zurückgerufen: das **volle Rohöl kommt zurück**, Schiffe und Ladung kehren heim.
  - Spionageberichte alter NPCs bleiben in den Nachrichten, werden aber mit „[veraltet]“ markiert und nicht mehr im Weltraum angezeigt.
  - Eine Nachricht „Gemeinsames Universum“ fasst die Umstellung zusammen. Die Migration läuft vor den Ankünften (`produktion.tick`).
- **Startbildschirm:**
  - Ohne Spieler und ohne Google-Verknüpfung erscheint groß „Einmal mit Google anmelden“. Danach wird der Spielstand automatisch über Google Drive geladen: gibt es genau einen eigenen Spieler, geht es direkt ins Spiel.
  - „oder lokal spielen“ bleibt als kleine Alternative.
- **Spielername gemerkt:** Der Name wird im Cookie `sternenspiel_name` (1 Jahr) und in localStorage gespeichert und beim nächsten Start vorausgefüllt.
- **Spielstände an das Google-Konto gebunden:**
  - Jedes Profil trägt `meta.konto`, die Google-Konto-ID (`sub`).
  - Der Abgleich nimmt nur ungebundene und eigene Profile. Fremde Profile landen nie in einem anderen Drive.
  - Auf einem Gerät, das mit einem anderen Konto angemeldet ist, sind fremde Spieler 🔒 gesperrt und erst mit deren Anmeldung spielbar.
  - Das ist eine Bedien-Sperre, keine Verschlüsselung: die Daten liegen weiter im localStorage des Geräts.
- **Mehrspieler-Anzeige („Sandra sieht Sandro“): nur untersucht, nichts gebaut.** Die Optionen stehen in `docs/MEHRSPIELER-OPTIONEN.md`.
- Tests: neues `tests/release-0340.test.js`, angepasst `ki.test.js`, `ki-start.test.js`, `rangliste-start.test.js` und `kolonie.test.js`. Neuer Browser-Playtest `tests/playtest-universum-0340.js` (32 Prüfungen, nachgebautes Google).
- Version 0.34.0, Cache-Schutz `?v=0.34.0`.

## [0.33.3] – 2026-12-06 – Finale Bilder der Bodenverteidigung (Sandro pt141u)

- **8 neue Anlagenbilder** (`assets/verteidigung/<id>.png`, 400×400 wie die Schiffsbilder): Salvenwerfer (Nacht, Salve aus den Rohren), Laser-Turm B, Puls-Laser A, Railgun-Turm A, Ionen-Geschütz (blaue Lanze), Plasma-Turm (grün-violette Bahn), **Schildkuppel** (kleine blaue Kuppel über einer kompakten Kolonie, viel Landschaft drumherum) und **Festungsschild** (große Nacht-Kuppel mit Einschlägen über einer Kolonie – ersetzt das frühere 8C).
- Die Seite Verteidigung zeigt die Bilder groß (200×200) wie die Schiffe in der Werft; Info-Fenster nutzt dasselbe Bild. Orbitalverteidigungsplattform unverändert (6 Stufenbilder).
- Technik: `SS.DATEN.verteidigungPngFreigegeben` (wie bei den Schiffen), die alten SVGs bleiben als Fallback. Neuer Test `tests/release-0333.test.js` (Pfad, Existenz, 400×400, Orbitalplattform unverändert, Version) und Screenshot-Skript `tests/screenshot-verteidigung.js`.
- Version 0.33.3, Cache-Schutz `?v=0.33.3`.

## [0.33.2] – 2026-12-05 – Maschinen-Nest entfernt, Raketenbatterie heißt Salvenwerfer (Sandro pt133u/pt135u)

- **Maschinen-Nest entfernt** (Verteidigungsliste 10 → **9** Anlagen, `SS.DATEN.VERTEIDIGUNG_ANZAHL_SOLL = 9`). Der Waffentyp Maschinengewehr (`gatling`) bleibt bei den Schiffen.
  - Alte Spielstände: Maschinen-Nester auf jedem Planeten (auch Kolonien) werden **1:1 zu Salvenwerfern** (id `raketenbatterie`, auf vorhandenen Bestand dazuaddiert). Dasselbe gilt für KI-/NPC-Planeten, Testgegner und gespeicherte Spionageberichte.
  - Offene Verteidigungsaufträge für Maschinen-Nester werden **voll erstattet**. Nach Zeit schon fertige, noch nicht gutgeschriebene Stücke zählen als Bestand, spätere Aufträge rücken auf. Die Umwandlung läuft beim Laden und ist wiederholbar ohne Wirkung. Alte Kampfberichte behalten den Namen „Maschinen-Nest“.
- **Raketenbatterie heißt Salvenwerfer** (interne id bleibt `raketenbatterie`, Spielstände brauchen keine Umbenennung). Beschreibung: „Feuert Salven kleiner Raketen – zerlegt Metallhüllen.“ Der Hinweis „OGame-Raketenwerfer“ entfällt. Die Bilder bleiben vorerst unverändert.
- KI-Erzeugung setzt keine Maschinen-Nester mehr an (Siedler-Liste: Salvenwerfer, Laser-Turm, Puls-Laser, Schildkuppel). Testgegner Beta startet mit 2 Salvenwerfern statt 2 Nestern.
- Neues Test-Set `tests/release-0332.test.js`.

## [0.33.1] – 2026-12-04 – Werft-Klassen einklappbar, nicht baubare ausblenden (Sandro pt125u)

- **Klassen einklappbar:** Kampfschiffe, Hilfsschiffe und Spezial (und auf der Verteidigungsseite Bodengeschütze, Schutzschilde, Orbitalverteidigung) haben eine Kopfzeile mit ▾/▸, Name und Anzahl. Antippen klappt die Gruppe zu oder auf. Der Zustand liegt je Spieler im Spielstand (`einstellungen.werftGruppenZu` / `vertGruppenZu`) und bleibt über das Laden erhalten.
- **Filter „Nicht baubare ausblenden“:** eine globale Checkbox oben auf der Werft (und gleich auf der Verteidigung). Schiffe bzw. Anlagen, deren Voraussetzungen fehlen, werden ausgeblendet. Eine Klasse ohne Treffer bleibt als Kopf mit „0 baubar“ und einem kurzen Hinweis sichtbar. Im Master-Modus gilt alles als baubar. Die Einstellung wird ebenfalls im Spielstand gemerkt (`werftNurBaubar` / `vertNurBaubar`).

## [0.33.0] – 2026-12-04 – Aufklärer entfernt, Waffenforschung in den ersten Kampfschiffen, Siedler-Lager −⅓ (Sandro pt120u/pt123u)

- **Aufklärer entfernt** – die Kleine Drohne ist das einzige kleine Kampfschiff (23 statt 24 Schiffe).
  - Alte Spielstände: Aufklärer auf Planeten, im Hangar, in Flotten im Flug und bei Testgegnern werden **Kleine Drohnen** nach Kostenwert (n × 2.150 / 3.000, gerundet, mindestens 1; 10 → 7, 3 → 2, 1 → 1).
  - Offene Werftaufträge für Aufklärer werden voll erstattet. Die Umwandlung läuft beim Laden und ist wiederholbar ohne Wirkung.
- **Voraussetzungen der ersten Kampfschiffe** (Waffenforschung als Logik: Schiffe brauchen ihre Waffen):
  - Kleine Drohne: Werft 1, Verbrennung 1, Computer 1, **Waffen-Technologie 1** (neu).
  - Mittlere Drohne: **Werft 3, Verbrennung 4, Computer 3, Laser 4, Waffen-Technologie 2** (vorher Werft 2, Verbrennung 3, Computer 2, Laser 2) – größerer Abstand zur Kleinen Drohne.
  - Schwere Drohne: Werft 3, Impuls 2, Computer 3, Panzerung 2, **Waffen-Technologie 3** (neu).
- **Waffen-Technologie:** ab Forschungseinrichtung 1 ohne weitere Voraussetzungen; Stufe 1 kostet **600 Metall + 200 Silizium = 800** (vorher 1.000), Faktor ×2 je Stufe bleibt.
- **Siedler-Lager** −⅓: 1.000 + 150 × Punkte^0,8 (vorher 1.500 + 220 × P^0,8). Piraten und Rivalen unverändert (Piraten bleiben ≈ 3× reicher bei gleichen Punkten). Beute bei 46 Punkten ≈ 2.100. Bestehende Siedler mit mehr Lager werden einmalig gekappt (`z.ki.v = 6`).
- Piraten-Startwache unverändert: 1 Kl. Drohne schlägt 1 Raketenbatterie ohne Verlust, 2 Kl. Frachter verlieren.
- Testgegner Alpha: 4 Kl. Drohnen statt 3 + 1 Aufklärer. Neues Test-Set `tests/release-0330.test.js`.

## [0.32.1] – 2026-12-04 – Google-Sicherung eingerichtet (Client-ID)

- **OAuth-Client-ID** in `js/config.js` eingetragen (Projekt `sternenspiel`, Zustimmungsbildschirm im Testmodus, Testnutzer `orsaria.sandro@gmail.com`, Bereich `drive.appdata`, JavaScript-Quellen `https://unexist2010.github.io` und `http://localhost:8080`).
- Der Knopf „Mit Google anmelden“ ist jetzt aktiv (nicht mehr „noch nicht eingerichtet“). Ein Klick öffnet die Google-Anmeldung.
- Eintrag nur für eingetragene Testnutzer; Anleitung bleibt `docs/GOOGLE-SYNC-EINRICHTUNG.md`.

## [0.32.0] – 2026-12-04 – Google-Sicherung: lokal oder mit Google spielen (Sandro pt117u)

- **Startwahl** auf dem Startbildschirm: „💾 Lokal spielen“ (wie bisher, nur dieser Browser) oder „G Mit Google anmelden“ (Sicherung im Google Drive, Handy und PC spielen denselben Stand).
  - Ohne Client-ID (aktueller Stand) ist der Google-Knopf ausgegraut: „noch nicht eingerichtet“ – alles andere läuft unverändert lokal.
  - Dieselben Knöpfe + Status in Übersicht → Details & Spielstand → „Google-Sicherung“ (Jetzt abgleichen, Konto wechseln, Abmelden); Status-Chip im Menü.
- **Technik:** Google Identity Services + Google Drive App-Ordner (`drive.appdata`, nur eine versteckte Datei `sternenspiel-save.json`; keine anderen Drive-Dateien sichtbar). Kein Server.
  - „Google Play“ (Play Games Services) gibt es für Web-Spiele praktisch nicht – daher die normale Google-Anmeldung.
- **Abgleich:** beim Verbinden neuerer Stand laden, nach Aktionen gesammelt alle 45 s und sofort beim Verlassen des Tabs hochladen; erster Login lädt vorhandene lokale Spieler hoch.
  - **Offline:** lokal weiterspeichern, Chip „Offline“, später automatisch nachholen. **Anmeldung abgelaufen:** ein Klick verbindet neu.
  - **Konflikt** (auf zwei Geräten gespielt): Dialog mit Zeit und Punkten beider Stände – „Dieses Gerät behalten“ / „Google-Stand laden“. Überschriebenes bleibt als Sicherung im Browser.
  - Untätige offene Tabs (nur Autospeichern) zählen nicht als „weitergespielt“ (neues Feld `zeit.syncStand`).
- **Einrichtung:** `js/config.js` → `GOOGLE_CLIENT_ID`; Schritt-für-Schritt-Anleitung `docs/GOOGLE-SYNC-EINRICHTUNG.md`.
- Tests: `tests/google-sync.test.js` (nachgebaute Drive-API: Cloud neuer, lokal neuer, erster Login, Konflikt, offline, abgelaufen, Löschen, untätiger Tab); Playtest `tests/playtest-sync-0320.js` (49 Prüfungen, Screenshots `playtest/sync0320-*-v0320.png`).

## [0.31.0] – 2026-12-04 – Galaxieansicht „Hybrid 1“, Piraten-Startwache, Handy-Verbesserungen (Sandro pt112u, t113u–t116u)

- **Galaxieansicht „Hybrid 1“** (Weltraum) für breite Bildschirme ab **700 CSS-px** (PC, Galaxy Z Fold 6 aufgeklappt = 707 px, Pixel Fold 791 px, Tablets):
  - Orbit links: Sonne in der Farbe des Sterns (gelb, rot, blau, weiß, orange), 12 Positionen auf 4 Bahnen mit Planetenbildern.
    - Besitzer-Ring: Du türkis, Siedler grün, Pirat orange-rot, Rivale violett, frei grau.
    - Dazu Nummer, Name, ★ Heimatplanet, Trümmer-Ring + TF-Badge, Schild-Symbol.
  - Fluglinien mit Pfeil und Countdown-Chip: Sonde cyan gestrichelt, Angriff rot, Rückkehr grün gepunktet, andere Flüge grau.
    - Ziel-Badge zählt eigene Flotten im Anflug.
    - Flüge von/zu anderen Systemen kommen vom Rand.
  - Zielliste rechts: Pos., Planet (Bild + Name), Art, Punkte, letzte Rohstoffe und Einschätzung aus dem neuesten Spionagebericht, TF, Aktionen.
    - Aktionen: Spionage schickt sofort 1 Sonde, Angriff, Transport, Kolonisieren, Stationieren.
    - Filter: Alle / Eigene / NPC / Frei / Trümmer.
    - Chip „Flotten x/y“.
  - Auswahl: Klick auf eine Zeile markiert den Planeten und umgekehrt, kein Popup.
  - Expeditionsraum: kleine, unbeschriftete Galaxie oben rechts im Orbit-Hintergrund. Ein Klick markiert Zeile 13.
  - Navigation: ‹ › für das Nachbarsystem, Fenster mit 5 Systemen, Sektor/System-Wahl, ⌂ Heimat, Planetenleiste und Rohstoffe wie in der Übersicht.
  - Layout nach Breite: ab 1100 px nebeneinander, 700–1099 px untereinander (Orbit oben, Liste darunter), ab 1680×940 vergrößert.
  - Schmale Handys (< 700 px) behalten die klassische Tabelle. Ein Wechsel (Fold auf-/zuklappen) baut die Seite sofort neu.
  - Neue Bilder: `assets/weltraum/` (5 Sonnen, Trümmer-Ring, Mini-Galaxie).
- **Piraten-Startwache** (Sandro pt112u/t113u): Piraten und Rivalen haben von Anfang an mindestens 1 Raketenbatterie (die billigste Verteidigung).
  - 2 Kl. Frachter allein verlieren.
  - Mit 1 Kl. Drohne gewinnt man ohne Verlust.
  - Mit Aufklärern: 1–2 verlieren, 3 gewinnen (−1 Aufklärer).
  - Siedler bleiben früh ohne Verteidigung, also das bessere erste Ziel.
  - Migration `z.ki.v = 5` setzt die Wache in alten Spielständen.
- **Flottenleiste auf dem Handy** (< 860 px, Sandro t114u):
  - standardmäßig eingeklappt als kleiner Chip „🚀 n Flotten ▸“, ▾ klappt wieder ein;
  - der Zustand wird gemerkt (`localStorage`);
  - ohne Flüge ist die Leiste ganz ausgeblendet;
  - am PC bleibt die Seitenleiste wie bisher.
- **Nachrichten** (Sandro t115u):
  - Im Titel der offenen Nachricht ersetzen Symbol-Knöpfe ↩ (Zurück zur Liste) und 🗑 (Löschen) mit Tooltip/aria-label die Text-Knöpfe.
  - ‹ › blättern zur vorherigen/nächsten Nachricht im aktuellen Tab, mit Anzeige „n/m“. Am Anfang/Ende sind sie deaktiviert.
  - Auch mit den Tasten ← / → und durch Wischen auf dem Handy.
- **„Willkommen zurück“ kurz** (Sandro t116u):
  - nur noch je eine Zeile Gebäude, Forschung, Werft (Anzahl), Rohölfunde und Angriffe („keine“ bzw. Anzahl der Kampfberichte);
  - Details stehen in den Nachrichten.
  - Dialoge sind nie höher als der Bildschirm: Der Text scrollt, OK bleibt immer sichtbar.
- Tests:
  - `npm test` 184/184;
  - Playtests: Weltraum (+ Fold 707×823, Hybrid-1-Prüfungen), Nachrichten (Blättern/Tasten/Wischen) und neu `tests/playtest-handy-0310.js` (Flottenleiste, Willkommen-Dialog).

## [0.30.0] – 2026-12-04 – Spionage nach Differenz, KI-Stärke nach Flottenkraft, Beute-Deckel, Flotten-Plätze (Sandro pt111u)

- **Spionage nach Differenz** (ersetzt die Stufen 2/4/6 aus 0.29.1): Sicht hängt von d = Spionage des Gegners − deine Spionage-Technologie ab.
  - d ≤ −2: alles (Rohstoffe, Flotte, Verteidigung, Forschung, Ausbau, Bodenbewegungen), genau;
  - d = −1 … 0: Rohstoffe, Flotte, Verteidigung genau (+ Bodenbewegungen);
  - d = +1: dasselbe, aber geschätzt (±5 %);
  - d = +2: Rohstoffe + Flotte; d = +3: nur Rohstoffe; d ≥ +4: nichts.
  - Siedler (keine Spionageforschung), Testgegner und Master: immer alles.
  - Verborgenes: „nicht aufgeklärt – Spionage des Gegners zu hoch“. Der Bericht zeigt „Spionage du X / Gegner Y (±d)“; Infoboxen von Spionage-Technologie und Sonde erklären die Regel.
- **KI-Forschung:** KI-Planeten haben jetzt Kampf- und Spionageforschung, abgeleitet aus deiner (nur Techniken, die du selbst hast):
  - Siedler: Kampf 0 bis −3 (je nach Stärke), keine Spionage;
  - Piraten: 0 / −1 / −2 je nach Stärke;
  - Rivalen: gleich, starke +1.
  - Die KI kämpft mit dieser Forschung.
- **KI-Stärke nach deiner Flottenkraft** (nicht Punkte, nicht Verteidigung):
  - Flottenkraft = Rohstoffwert aller Kampfschiffe (Planeten + unterwegs) × Forschungsfaktor.
  - Siedler: Verteidigung ≤ 5 % ihrer Punkte und ≤ 15 % deiner Flottenkraft, nur zivile Schiffe, bis 30 Punkte gar nichts.
  - Piraten: 25–40 % deiner Flottenkraft (85 % Schiffe).
  - Rivalen: 75–95 % (inaktiv die Hälfte).
  - Verlierst du Flotte, zieht die KI sofort mit.
- **Beute-Deckel:** KI-Lager = Basis + Faktor × KI-Punkte^0,8.
  - Siedler 1.500 + 220·P^0,8, Piraten 3.000 + 450·P^0,8, Rivalen 6.000 + 800·P^0,8.
  - Erster Angriff mit 2 Kl. Frachtern + 1 Kl. Drohne auf einen Siedler unter dir ≈ 4.800 Beute (gleichauf ≈ 6.800).
- **Flotten-Plätze:** gleichzeitige Flotten = 1 + Computer-Technologie (OGame), Sonden und Expeditionen zählen mit, Master unbegrenzt.
  - Anzeige „Flotten x/y“ in der Weltraum-Navigation, auf der Flottenseite und in der rechten Leiste.
  - Meldung bei vollen Plätzen: „Alle Flotten-Plätze belegt (x/y) – Computer-Technologie erhöht die Zahl.“
- **Angriffs-Einschätzung:** rechnet mit der KI-Forschung (bekannt bei d ≤ −2, sonst vorsichtig = deine Kampf-Forschung) und nennt verborgene Teile.
- **Migration** `z.ki.v = 4`: Beim ersten Tick nach dem Laden werden KI-Militär und zu volle KI-Lager auf das neue Soll gekappt.
- **Tests:**
  - 182/182; neu: `tests/balance-0300.test.js` (Flottenkraft, Flotten- vs. Gebäude-Spieler, Siedler-Grenzen, Beute-Deckel, KI-Forschung, Flotten-Plätze, KI zieht nach) und Differenz-Test in `tests/spionage-einschaetzung.test.js`.
  - Playtests: Weltraum 64/64 (neu: Chip, Platz-Sperre), Nachrichten 44/44, Testphase 46/46, Kapitel 6 64/64, Kolonie 38/38, Übersicht 98/98, Gebäude 104/104.
  - Screenshots `playtest/*-v0300.png`.

## [0.29.1] – 2026-12-03 – Spionage nach Stufe, Rohstoffe + Angriffs-Einschätzung, KI-Balance, Tab Flottenrückkehr (Sandro pt109u)

- **Spionagesonden:** Infobox der Sonde und Beschreibung/Infobox der Spionage-Technologie sagen jetzt klar: mehrere Sonden bringen **keine** Zusatzinfos, mehr Details nur über eine höhere Spionage-Stufe. Der Code hält sich daran (vorher spielten weder Sondenzahl noch Stufe eine Rolle):
  - immer: Rohstoffe + Trümmerfeld (+ KI-Art/Punkte);
  - ab Spionage-Technologie 2: Flotte (Startplätze) + Verteidigung;
  - ab 4: Bodenbewegungen (Hangar);
  - ab 6: genaue Zahlen statt ±5 %-Schätzung.
  - Master sieht alles.
- **Spio-Knopf in der Weltraum-Ansicht** schickt 1 Sonde und bleibt auf der Seite (kein Sprung mehr ins Flottenfenster). Kleiner Toast und Sonden-Symbol mit Restzeit an der Zielzeile, bis die Sonde zurück ist. Ohne Sonde nur ein Hinweis-Toast.
- **Spionagebericht zeigt immer die Rohstoffe** (Metall, Silizium, Rohöl, Kunststoff falls vorhanden) – in Nachrichten, Flottenseite und Toast.
- **Angriffs-Einschätzung je Bericht:**
  - Grundlage: eigene Flotte auf den freien Startplätzen gegen die aufgeklärte Flotte + Verteidigung, mit Kampfsimulation.
  - Urteil „Lohnt sich / Riskant / Zu stark“ (bzw. „Keine Kampfflotte startklar“), dazu erwartete Beute, Verluste und Trümmerfeld.
  - „unsicher“, wenn Flotte/Verteidigung nicht aufgeklärt sind.
- **KI-Balance:**
  - Flotte + Verteidigung sind nur noch ein Anteil der KI-Punkte (Rest = Gebäude/Forschung): bis ≈ 500 Punkte praktisch nichts, linear bis 3000 Punkte auf Siedler 6 % / Piraten 15 %.
  - Siedler: 75 % Verteidigung, kaum Kampfschiffe → leichtere Ziele mit viel Beute. Piraten: 85 % Flotte, wenig Verteidigung.
  - Bestehende Spielstände: beim ersten Laden wird zu starkes KI-Militär sofort gekappt (`z.ki.v = 3`).
  - KI-Planeten ohne Militär werden nicht mehr als „vernichtet“ angezeigt.
- **Nachrichten:** neuer Tab **„↩ Flottenrückkehr“** (Kategorie `rueckkehr`) neben Kampf- und Spionageberichten; alte Rückkehr-Meldungen werden beim Laden einsortiert. Spionage-Zeilen zeigen das Urteil.
- **Tests:**
  - 176/176, neu `tests/spionage-einschaetzung.test.js` (Sicht nach Stufe, Sondenzahl egal, Einschätzung, KI-Balance, Migration, Rückkehr-Tab, Sonden-Symbol).
  - Playtests: Weltraum 58/58 (angepasst: bleibt im Weltraum, Sonden-Symbol), Nachrichten 44/44 (7 Tabs), Testphase 46/46, Kapitel 6 64/64, Kolonie 38/38, Übersicht 98/98, Gebäude 104/104.
  - Screenshots `playtest/*-v0291.png`.

## [0.29.0] – 2026-12-01 – Übersicht als Planeten-Szene (Konzept A2, Sandro pt105u–pt107u)

- **Übersicht = Vollbild-Szene** wie Konzept A2 (Kopf und Seitenmenü aus, Hauptleiste unten bleibt): großes Planetenbild in der Mitte vor einem Raumhintergrund, darunter Name, Planettyp, Sektor/System/Position.
  - **Planetenleiste oben:** Kachel je Planet mit Bild, Name, Koordinaten, ★ = Heimatplanet, laufendem Auftrag (Symbol Bau/Forschung/Werft/Verteidigung + Restzeit + Fortschrittsbalken, weitere Aufträge als kleine Symbole). Aktiver Planet türkis, angegriffener Planet rot mit „!“. Wechsel per Klick, Pfeile ‹ › oder Tasten **Q / E** (rundum, auf allen Seiten, nicht in Eingabefeldern). Ab 8 Planeten scrollt die Leiste (7 sichtbar), der aktive Planet wird hineingescrollt. Gestrichelte Kachel „+ Kolonie gründen (n frei)“, solange das Astrophysik-Limit Platz hat.
  - **Links:** Kommandant (Spielerpunkte, Rang x / y), Laufende Aufträge des Planeten mit Restzeit + Balken und „danach …“ aus der Warteschlange, die letzten 4 Nachrichten. **Rechts:** Rohstoff-Kästchen wie auf der Gebäude-Seite, Flottenbewegungen mit Restzeit.
  - **Angriffswarnung** unter der Leiste (rotes Banner mit Countdown, „Schild“ bzw. „Hinwechseln“). Haken `z.eingehendeAngriffe` (`SS.kern.zustand.eingehendeAngriffe`) – bisher füllt ihn nur der Test, spätere KI-Angriffe tragen sich dort ein.
  - Die bisherigen Kästen (Planet, Kommandant, Aufträge, Rohöl, Angriffsschild, Spielstand) bleiben unter der Szene („Details & Spielstand ▾“).
  - **Handy:** Szene fließt untereinander (Leiste wischbar mit kleineren Kacheln, Rohstoffe als Reihe, Planet, Aufträge, Flotten, Kommandant, Nachrichten). Große Bildschirme (≥ 1680 × 940): Bedienelemente 1,3× größer.
- **10 Planetenbilder + 4 Raumhintergründe** (`assets/planeten/bild/` 1024 px + 128-px-Thumbs, `assets/hintergrund/raum/` 1280×720 + HD 2560×1440 über die HD-Logik aus 0.28.1). Planetenliste im Menü und Schild-Kasten zeigen ebenfalls das eigene Bild.
  - **Zuteilung:** bei der ersten Besiedelung zufällig aus den noch unbenutzten Bildern (erst wenn alle 10 vergeben sind, aus allen 10); Hintergrund unabhängig zufällig. **Auch der Heimatplanet** bekommt ein zufälliges Bild. Gespeichert als `planet.bild` (1–10) und `planet.hintergrund` (1–4).
- **Spielstand v13:** bestehende Planeten bekommen beim ersten Laden ein zufälliges Bild + Hintergrund (unbenutzte zuerst); `z.eingehendeAngriffe` neu.
- Tests 169/169 (neu `tests/planetenbilder.test.js`), neuer Playtest `tests/playtest-uebersicht.js` (1280×720, 1920×1080 HD, Handy 412×915) 98/98; Playtests Gebäude 104/104, Kolonie, Testphase 46/46, Nachrichten 38/38, Kapitel 6 64/64, Kapitel 1 Profile 67/67 (die letzten drei an die Vollbild-Übersicht bzw. `#gebaeude` angepasst). Screenshots `playtest/uebersicht-*-v0290.png`.

## [0.28.1] – 2026-12-01 – Gebäude: HD-Bilder für große Bildschirme (Sandro pt103u)

- **HD-Versionen (2×, Szene 2560×1440)** aller Szenenbilder in `assets/szene/hd/`: 2 Hintergründe, 13 Pad-Overlays, 52 Gebäude-Ausschnitte (67 WebP, ≈2,2 MB; Standard-Satz unverändert ≈1,1 MB).
  - Echte höher aufgelöste Quellen gibt es nicht (Hintergründe nativ 1280×720, Gebäude-Gens nur ≈1,2–1,7× der Szene) → hochskaliert mit Real-ESRGAN x2plus, kantenabhängig gemischt mit Lanczos (Bodenkorn bleibt erhalten, kein Überschärfen); Alpha weich per Lanczos, Farbe gegen den HD-Hintergrund entmischt (saubere Kanten). Erzeugt mit `/workspace/sternenspiel-konzept/hd/hd_export.py` (nicht im Repo).
  - **Automatische Wahl:** HD wenn Fensterbreite ≥ 900 px und Breite × devicePixelRatio > 1280 × 1,15 (z. B. 2560×1440, Retina/DPR 2). Handys und normale Desktop-Fenster (z. B. 1366 × DPR 1) laden weiter die Standard-Bilder. Beim Ändern der Fenstergröße wird bei Bedarf umgeschaltet. Override zum Testen: `SS.ui.planetenkarte.hd = true/false`.
- **Raumflughafen:** nur noch die Buchstaben A–C an den Buchten; das Kürzel „C+n“ entfällt – weitere Startplätze über die sichtbaren Buchten hinaus bekommen keine Beschriftung in der Szene.
- Neuer Test `tests/screenshot-hd.js` (2560×1440 DPR 1 und 1280×720 DPR 2, HD vs. Standard inkl. 1:1-Ausschnitten). Tests 164/164, Playtest Gebäude 104/104 (neu: Standard-Bilder auf Desktop 1366 und Handy), Screenshots `-v0281` und `playtest/hd-*.png`.

## [0.28.0] – 2026-12-01 – Gebäude: fertige Szenen aus dem Konzept sketch-v2 (Sandro pt102u)

- **Produktion und Anlagen 1:1 aus dem freigegebenen Konzept `sketch-v2`** (Produktion + Anlagen inkl. Hangar-Raumflughafen mit Schlachtschiff):
  - Je Tab ein Hintergrund **ohne Pads** (Boden, Wege, Himmel): Produktion = ruhige Wüste mit Planet, Anlagen = Frostplateau im Sonnenuntergang mit Gasriese und Mond.
  - Je Platz ein eigenes **Pad-Overlay mit „+“** – nur auf leeren Plätzen (gesperrt: Pad + Schloss). Steht ein Gebäude, verdeckt sein Ausschnitt den Platz, kein Pad mehr sichtbar.
  - Je Gebäude 4 fertig eingebettete Ausschnitte (Wuchsstufe Stufe 1–4 · 5–9 · 10–14 · 15+) mit Boden, Schatten und Licht aus dem Konzept; Lage aus `bauplaetze.json` → neu `js/data/szene.js`.
  - Neue Bauplatz-Anordnung wie im Konzept (Produktion: hinten Bohrstation, Kunststoffwerk T1–T3, rechts Ölverbrennung, vorne Metallmine, Solarfarm, Siliziummine; Anlagen: Werft, Verteidigungswerft, Forschungseinrichtung, Geologiestation, Raumflughafen rechts).
  - **Raumflughafen als Hangar-Komplex:** Stufe 1 kleiner Hangar mit Aufklärer · 5 + Hangar mit Großem Frachter · 10 + zweiter Großer Frachter · 15+ Riesenhangar mit Schlachtschiff, 4. Box als Gerüst. Buchstaben A/B/C an den Buchten zeigen die **gebauten Startplätze** (mehr als Buchten: „C+n“); nächster Startplatz an der nächsten freien Bucht als „+“ (baubar) oder Schloss.
- Keine Filter, kein Hover-Aufhellen und kein Auswahl-Leuchten auf den Ausschnitten. Overlays (Planet-Box, Rohstoffe, Tabs PRODUKTION | ANLAGEN, Menüleiste mit „Gebäude“), Schilder, Hammer-Badges und Popup unverändert.
- Assets: `assets/szene/` (66 WebP mit Alpha + 2 Hintergründe, ≈1,1 MB) ersetzt `assets/karte/`. Erzeugt mit `/workspace/sternenspiel-konzept/sketch-v2/export_spiel.py` (nicht im Repo).
- Logik und Spielstände unverändert. Tests 164/164 (Planetenkarte-Test angepasst), Playtest Gebäude 102/102 inkl. neuer Szenen-Prüfung Früh/Mittel/Voll in beiden Tabs (Master), Screenshots `-v028`.

## [0.27.0] – 2026-11-30 – Gebäude: Vollbild-Szene wie im Konzept (Sandro t87u, t88u)

- **Gebäude-Seite als 16:9-Vollbild-Szene** wie `produktion-final-fruehphase.jpg` / `produktion-final-v3-fruehphase.jpg`: keine Planeten-Leiste links, keine Flotten-Leiste rechts, keine Rohstoffleiste oben – die Karte füllt den ganzen Inhaltsbereich.
  - Overlays: oben links Box mit Planetname + Koordinaten (aufklappbar: Planetenwechsel, Flotten, Übersicht); oben rechts Spalte mit Metall, Silizium, Rohöl, Strom x/y, Kunststoff (T2/T3 klein daneben, Antimaterie wenn freigeschaltet), live aktualisiert.
  - Inhalte unter der Karte (Bauauftrag, Energiebilanz, Listen) bleiben unterhalb erreichbar.
- **Neuer Produktion-Hintergrund** aus dem Konzept: Wüste mit großem Planeten, Bach, Wasserfall, Felsen und Rover (Mondsichel ersetzt).
- **Gebäude stehen direkt auf dem Boden – kein Pad mehr unter gebauten Gebäuden** (t88u); „+“-Pads nur auf leeren Plätzen. Einbettung: weicher Kontaktschatten passend zur Lichtrichtung, Farb-/Helligkeitsangleichung je Szene (Wüste warm/dunkel, Anlagen im Abendlicht), Staub-/Erdrand am Fuß, Größe nach Perspektive (hinten kleiner). Leere Pads perspektivisch und leicht in den Boden eingelassen.
- Gebäude bei niedriger Stufe klein; Stufe nur dezent unter dem Namen bzw. im Popup. Namen leerer Plätze erscheinen erst beim Überfahren.
- Zusätzliche dekorative Bauplatz-Pads wie im Konzept (ohne Funktion).
- Popup im Konzeptstil rechts (ohne Auswahl-Leuchten); Handy: Szene quer scrollbar (Höhe max. 560 px), Popup unter der Karte, Overlays überlappen nicht.
- Raumflughafen: Starttürme in einer Reihe von hinten links nach vorne rechts.
- Logik und Spielstände unverändert. Tests 164/164, Playtest Gebäude 86/86, Screenshots `-v027`.

## [0.26.0] – 2026-11-30 – Gebäude: Konzept-Optik mit vorgerenderten Sprites (Sandro pt86u)

- **Planetenkarte mit Bitmap-Grafik statt gezeichnetem SVG** – Stil, Blickwinkel und Farben wie die Konzeptbilder `produktion-final-v3*` / `anlagen-final-v3*`:
  - Je Tab ein Hintergrundbild ohne Gebäude: Produktion = Wüste bei Nacht mit Mondsichel, Anlagen = Frostplateau im Sonnenuntergang mit Gasriese, Mond und Schiffen.
  - Je Gebäude 4 vorgerenderte Wuchsstufen (WebP mit Transparenz; Stufe 1–4 · 5–9 · 10–14 · 15+), die sichtbar größer und ausgebauter werden: Metallmine, Siliziummine, Bohrstation, Solarfarm, Ölverbrennung, Kunststoffwerk T1/T2/T3, Forschungseinrichtung, Werft, Verteidigungswerft, Geologiestation.
  - Raumflughafen: Startfeld, je gebautem Startplatz ein Startturm mit Rakete (A–C, ab 4 „C+n“), daneben ein leerer Turm für den nächsten Platz („+“ oder Schloss).
  - Bauplatz-Pads: leer mit „+“, belegt; gesperrte Plätze mit Schloss.
  - Plätze nach den Konzeptbildern angeordnet; Bühne jetzt 16:9 (1280×720) wie das Konzept.
- **Schilder, Badges, Tabs, Menüleiste wie im Konzept:** Produktion mit freistehender Schrift, Anlagen mit dunkler Pille; grüner Doppelpfeil; Hammer-Kreis mit Zeit-Pille; Sub-Tabs PRODUKTION | ANLAGEN mit türkisem Aktiv-Rahmen; Planet-Box oben links auf der Karte; Popup im Konzeptstil (Ausbauen gefüllt, Einreihen umrandet); untere Menüleiste mit grauen 3D-Symbolen (Bitmap, SVG-Linien als Ersatz). Leere Plätze zeigen nur den Namen (ohne „nicht gebaut“). Weiterhin **kein Leuchten/Rahmen** am gewählten Gebäude.
- Logik aus 0.25.0 unverändert (Popup, Ausbauen/Einreihen, Warteschlange, Routing, Spielstände). Die bisherige SVG-Zeichnung bleibt als Ersatz, falls die Bilder nicht laden (`SS.ui.planetenkarte.nurSvg`).
- Neue Dateien: `assets/karte/` (55 WebP, ≈1,2 MB) und `assets/menue/` (9 WebP, ≈40 KB). Rohbilder und Freistell-Skript: `/workspace/sternenspiel-sprites/` (nicht im Repo).
- Tests: Planetenkarte-Test um Sprites/Ersatz-SVG erweitert (164/164); Playtest Gebäude 86/86 (Desktop + Handy), Screenshots mit `SHOT_SUFFIX=-v026`.

## [0.25.0] – 2026-11-30 – Gebäude: isometrische Planetenkarte (Sandro pt85u, Konzept STE-1)

- **Hauptmenü als Symbolleiste unten** (wie in den Konzeptbildern): Übersicht · **Gebäude** · Forschung · Werft · Verteidigung · Flotte · Weltraum · Rangliste · Nachrichten – jeder Punkt mit eigenem Linien-Symbol, Ungelesen-Badge an Nachrichten. Die linke Leiste zeigt nur noch Planet, Planetenliste und Speichern/Spieler wechseln/Neues Spiel.
- **„Ressourcen“ + „Anlagen“ → „Gebäude“** mit Sub-Tabs **Produktion | Anlagen** (unten mittig auf der Karte). Alte Adressen werden umgeleitet: `#ressourcen` → `#gebaeude/produktion`, `#anlagen` → `#gebaeude/anlagen`, `#anlagen/raumflughafen` → `#gebaeude/anlagen/raumflughafen`; alle internen Links angepasst.
  - Produktion: Metallmine, Siliziummine, Bohrstation, Solarfarm, Ölverbrennungsstation, Kunststoffwerk T1/T2/T3.
  - Anlagen: Forschungseinrichtung, Werft, Verteidigungswerft, Raumflughafen, Geologiestation. Solarsatelliten bleiben in der Werft.
- **Isometrische Planetenkarte** je Tab (`js/ui/planetenkarte.js`, reines SVG, keine Bilddateien, kein 3D): breite, flache Ebene; Produktion = Wüstenplanet bei Nacht mit großem Planeten am Horizont, Anlagen = Frost-Hochebene im Sonnenuntergang mit Gasriese, Mond und Schiffen. Quadratische Bauplätze (leer = „+“, gesperrt = Schloss), Straßen mit Lichtern.
  - Gebäude-Sprites wachsen sichtbar in 4 Stufen (1–4, 5–9, 10–14, ab 15: größer + mehr Teile), Plätze stehen leicht schräg.
  - Schild mit Name + Stufe; **grüner Doppelpfeil**, wenn die nächste (geplante) Stufe mit den aktuellen Rohstoffen bezahlbar ist (live).
  - **Hammer-Badge** mit Restzeit (hh:mm:ss) am Gebäude im Bau; wartende Einträge mit kleinerem Hammer und geschätzter Restzeit („≈“, ohne Wartezeit auf Rohstoffe).
  - **Raumflughafen** als großes Startfeld mit SpaceX-artigen Starttürmen + Raketen: je gebautem Startplatz ein Turm (max. 3 sichtbar, A–C, bei mehr „C+n“), daneben ein weiterer Turm für den nächsten Buchstaben („+“ wenn baubar, sonst Schloss).
  - Keine Verteidigungsgeschütze und keine Schilde auf der Karte.
- **Info-Popup** per Klick auf Gebäude/Schild/Platz: Stufe, Effekt, Zusatzinfos (Ertrag jetzt, Vorkommen, Fund-Countdown, Links zu Forschung/Werft/Verteidigung), nächste Stufe mit Wirkung, Kosten (fehlende rot), Bauzeit, **Ausbauen** (nur wenn sofort startbar) und **Einreihen** (auch ohne Rohstoffe), Warteschlange mit Entfernen. Raumflughafen-Popup mit Startplatz-Liste (Bauen/Ausbauen) und „Startplätze verwalten“. Geologiestation: „Fund-Log anzeigen“, im Master „Fund sofort auslösen“. Die Karte verschiebt sich leicht zur Seite; **keine Hervorhebung** des gewählten Gebäudes. Schließen mit ×, Klick ins Leere oder Esc. Handy: Popup unter der Karte, Karte horizontal scrollbar.
- **Nichts entfällt:** unter der Karte stehen weiter Bauauftrag + Warteschlange, Energiebilanz, Rohstofftabelle, „Produktion je Gebäude“ mit Reglern (Produktion) bzw. Planet-Box (Anlagen) und zuklappbar die bisherige **Gebäudeliste mit allen Details** (inkl. Fund-Log, Solarsatelliten-Kachel). Startplatz-Seite A–Z unverändert.
- Spiellogik unverändert (Warteschlange 10, Einreihen ohne Rohstoffe, Kosten/Bauzeiten aus `gebaeude.js`, Tempo 5×, Punkte); Spielstände kompatibel (keine Migration).
- Tests: `tests/planetenkarte.test.js` (2), Menü-Test angepasst – 163/163. Neuer Browser-Playtest `tests/playtest-gebaeude.js` (Desktop + Handy, 84/84). Die alten Playtests Kapitel 2/2b/3/4/5 rufen noch die früheren Seiten `#anlagen`/`#ressourcen` als Kachelansicht auf und sind dafür veraltet.

## [0.24.1] – 2026-11-01 – Universums-Tempo 5× (Sandro pt74u)

- `SS.BALANCE.WIRTSCHAFT` = { PRODUKTION_FAKTOR: 5, BAU_TEMPO: 5, FORSCHUNG_TEMPO: 5 } (vorher 2/2/2): Produktion ×5, Bau-/Werft-/Verteidigungs- und Forschungszeiten ÷5. Strom/Ölverbrennung unverändert.
- Beispiele: Metallmine 10 = 3.891/h, Bauzeit Metallmine 10 → 13,8 min.
- Gilt sofort für bestehende Spielstände. Test `wirtschaft.test.js` erwartet nun 5/5/5.

## [0.24.0] – 2026-11-01 – Universums-Tempo 2× (Sandro pt72u)

- **Bisher = OGame-Standard-Uni (Eco 1×):** Minen 30/20 (Rohöl 15) · n · 1,1^n pro Std., Bauzeit (M+Si)/2500 h – identisch mit OGame Classic.
- **Neu `SS.BALANCE.WIRTSCHAFT`** = { PRODUKTION_FAKTOR: 2, BAU_TEMPO: 2, FORSCHUNG_TEMPO: 2 } – wie ein schnelleres OGame-Uni (Eco 2×, Bau/Forschung 2×):
  - Produktion ×2: Minen (Metall, Silizium, Bohrstation), Kunststoffwerke, Grundproduktion (Hauptplanet 60/30). Strom und Ölverbrennung unverändert (Energie wie OGame nicht vom Eco-Speed betroffen); Rohölvorkommen-Grenze bleibt.
  - Bauzeiten ÷2: Gebäude, Startplätze, Werft, Verteidigung. Forschungszeiten ÷2.
  - Beispiele: Metallmine 10 = 1.556/h (vorher 778), Bauzeit Metallmine 10 → 34,6 min (vorher 69,2 min).
- Gilt sofort auch für bestehende Spielstände (keine Migration nötig; laufende Aufträge behalten ihre Endzeit).
- Tests: Formel-Tests rechnen über `ladeSpiel()` weiter mit 1× (Test-Hook `SS_WIRTSCHAFT_TEST`), neu `tests/wirtschaft.test.js` (3) prüft die Live-Werte – 161/161.

## [0.23.1] – 2026-11-01 – Punkte: 1 Punkt = 1.000 Rohstoffe (Sandro t68u)

- **Punkteformel vereinheitlicht:** 1 Punkt je 1.000 verbrauchte Rohstoffe, **ungewichtet** – Metall, Silizium, Rohöl, Kunststoff T1–T3 und Antimaterie zählen 1:1 (vorher Kunststoff ×2/×4/×8, Antimaterie ×10). Strom zählt nicht.
- Gilt überall: Spielerpunkte (Freischaltungen, KI-Stärke, Expeditions-Cap, Anzeigen) und Rangliste (Gebäude/Forschung/Flotte/Verteidigung).
- **Spielstand v12:** bestehende Saves – Punkte einmalig aus dem Bestand neu berechnet (Gebäude-/Startplatzstufen × Kosten, Forschung × Kosten, Schiffe/Satelliten/Verteidigung × Kosten); erreichte Freischaltungen bleiben.
- Tests: `tests/punkte.test.js` (2), angepasste Migrations-/Versionstests – 158/158.

## [0.23.0] – 2026-11-01 – Nachrichten (Sandro pt67u)

- **Neuer Menüpunkt „Nachrichten“** (10. Punkt) mit rotem **Ungelesen-Badge** in der Navigation.
- **Kategorien (Tabs):** Alle · ⚔ Kampfberichte · 🔍 Spionageberichte · ✦ Expeditionen · ➤ Flottenmeldungen · ✉ Spielernachrichten – je Tab Ungelesen-Zähler.
- **Liste + Detail:** ungelesen fett/hinterlegt, Öffnen markiert als gelesen. Kampfbericht-Detail = bisheriger Bericht (2 Phasen, Runden, Trümmer, Details) + Ergebnis; Spionage-Detail = Schiffe/Verteidigung/Trümmer/Hinweis (KI: Art, Punkte, TF-Alter).
- **Löschen:** einzeln (✕), markierte (Checkboxen), „Gelesene löschen“, „Alle löschen“ (mit Rückfrage) – je aktuellem Tab; „Alle als gelesen“.
- **Koordinaten anklickbar:** `[S:SYS:P]` → `#weltraum/system/<sys>/planet/<pos>`; Weltraum hebt die Zielzeile hervor (`.wr-markiert`). Auch Koordinaten im Fließtext werden verlinkt.
- **Hooks:** Kampf (Angriff + Piraten bei Expedition) → Kampfbericht; Spionage → Spionagebericht; Expeditions-Ergebnis → Expedition; alle übrigen Flottenmeldungen (Ankunft, Rückkehr, Stationieren, Kolonie, Bergung, Rückruf-Folgen, Zerstörung) → Flottenmeldungen.
- **Spielernachrichten:** Solo-Platzhalter (Begrüßung vom „Flottenkommando“); Datenmodell mit `von`-Feld für spätere echte Spieler.
- **Spielstand:** `z.nachrichten` + `z.nachrichtenZaehler`; Limits je Kategorie (Kampf/Spionage 50, Flotte 150, Expedition/Spieler 100, gesamt 300). **Migration:** alte Kampfberichte, letzter Spionagebericht und letzte Expeditionen werden als gelesene Nachrichten übernommen.
- Flotte-Seite: zeigt nur noch den jeweils letzten Spionage-/Kampfbericht + Link zu Nachrichten (die Liste „Ältere Kampfberichte“ ist in die Nachrichten gewandert).
- Tests: `tests/nachrichten.test.js` (5), Browser `tests/playtest-nachrichten.js` (38/38, Desktop + Handy).

## [0.22.1] – 2026-10-31 – Schnellfeuer gestrichen, Aufklärer billiger (Sandro pt66u)

- **Schnellfeuer komplett entfernt:** War nie in der Kampfberechnung aktiv (nur Daten + Anzeige im Werft-ⓘ). Jetzt auch Daten (`schnellfeuer`-Matrix in `schiffe.js`), `Werft.schnellfeuer()`, Werft-Info-Anzeige, CSS, Kampf-Flag `live.schnellfeuer` und Doku-Hinweise entfernt.
- **Aufklärer** (günstigstes Kampfschiff): Kosten 1.500 Metall / **150 Silizium** / 500 Rohöl (vorher 1.500 / 1.500 / 500) – Silizium ist im Early Game knapp.

## [0.22.0] – 2026-10-31 – Warteschlangen für Gebäude & Forschung, Startplätze ×2 (Sandro pt65u)

- **Bau-Warteschlange:** pro Planet **10 Warteplätze** zusätzlich zum laufenden Auftrag (`p.bauschlange`). Einreihen geht auch **ohne genug Rohstoffe**; der erste Eintrag startet automatisch (FIFO), sobald nichts läuft und die Rohstoffe reichen (Rohstoffe werden erst beim Start abgezogen). Beim Einreihen geprüft: Höchststufe (inkl. bereits eingereihter Stufen), Sperren, Raumflughafen, Startplatz-Freischaltung (Vorgänger auch über die Schlange), Schlange voll.
- **Forschungs-Warteschlange:** **5 Warteplätze** (`z.forschungsschlange`), gleiche Regeln; Voraussetzungen zählen bereits eingereihte Forschungen mit.
- UI: Box „Bauauftrag“/„Forschung“ zeigt die Warteschlange (Name → Stufe, Kosten, ✕ zum Entfernen – noch nichts bezahlt, also keine Erstattung nötig) und dezent „⏳ Wartet auf Rohstoffe – …“. Knöpfe heißen „Einreihen → Stufe n“, sobald etwas läuft/wartet.
- **Startplätze ×2 teurer:** Grundkosten 800 Metall / 400 Silizium / 200 Rohöl (vorher 400/200/100), alle Stufen/Buchstaben entsprechend. `BAUZEIT_TEILER` 11 → 22, damit die **Bauzeiten unverändert** bleiben (FEST 0.8.0: Z10 ≤ 1 Jahr).
- Migration: alte Spielstände bekommen leere Warteschlangen. Version nur noch in `SS.VERSION` (+ Cache-`?v=` in index.html) – Footer wird daraus gesetzt.
- Tests: `tests/warteschlange.test.js`; Playtests an das neue Einreihen-Verhalten angepasst.

## [0.21.2] – 2026-10-31 – Dezente Missions-Symbole (Sandro pt63u)

- Weltraum-Ansicht: Text-Knöpfe → gedämpfte Linien-Symbole (SVG, `js/ui/symbole.js`), Tooltip mit Text beim Überfahren (`data-tip`, auch `aria-label`).
- Flottenmenü: Symbol-Leiste neben dem Missions-Dropdown (Klick wählt Mission, aktive hervorgehoben); Symbol auch in der Flugliste.
- Symbole: Fahne=Kolonisieren, Kiste=Transport, Pfeil-ab=Stationieren, Auge=Spionage, Schwert=Angriff, Sechseck+Pfeil=Wracksammlung, Pfeil-hoch=Bodensammlung, Kompass=Expedition, Schild=Unterstützen.

## [0.21.1] – 2026-10-31 – Start-Siedler/Piraten, Rivalen über Sektor 1 (Sandro pt62u)

- **Start belebt:** Beim ersten KI-Tick entstehen sofort **4 Siedler** und **2 Piraten** rund um das Heimatsystem (`K.START_SIEDLER`, `K.START_PIRATEN`).
- **Rivalen:** bleiben bei **5** (keine neuen). Verteilt über den **ganzen Heimatsektor (Sektor 1, Systeme 1–60)**; davon nur **1–2 nah** (≤ 6 Systeme vom Heimatsystem), der Rest weiter weg im Sektor.
- Pro Spieltag kommen weiterhin nur Siedler/Piraten langsam dazu (2–5/Tag).
- **Migration:** Bestehende Spielstände – Rivalen werden einmalig umverteilt (gleiche IDs/Stärke), fehlende Start-Siedler/Piraten ergänzt.
- Tests: `tests/ki-start.test.js`; Cache-Schutz `?v=0.21.1`.

## [0.21.0] – 2026-10-31 – Start 1:50, KI rund um den Spieler, Rangliste (Sandro pt61u)

- **Neuer Start:** Neue Spieler starten immer auf **Sektor 1, System 50**, Planet zufällig 1–12 (`BALANCE.WELTRAUM.START_SYSTEM`). Bestehende Spielstände behalten ihre Koordinaten – für 1:50 „Neues Spiel“/neuen Spieler anlegen.
- **KI-Verteilung:** Siedler/Piraten/Rivalen siedeln nicht mehr zufällig im Universum, sondern rund um das Heimatsystem (auf- und abwärts, über Sektorgrenzen). Abstand = 1 + ⌊r²·Streu⌋, Streu = 2 + Anzahl KI/6 → nahe Systeme füllen sich zuerst, die Welt wächst langsam nach außen. Rivalen: Streu 12. Heimatsystem bleibt KI-frei.
- **Stärke nach Abstand:** bis 5 Systeme normale Verteilung (wächst mit dem Spieler); weiter weg −2 %/System (min. 45 %), 30 % der fernen KI bleiben ungedämpft (durchmischt).
- **Rangliste** (neuer Menüpunkt): Gesamt, Gebäude, Forschung, Flotte, Verteidigung – Spieler, KI und Alpha/Beta. Klick auf Name/Koordinate → Weltraum-Ansicht des Sonnensystems. Spielerpunkte aus dem aktuellen Bestand (wie OGame); KI: Flotte/Verteidigung aus Bestand, Rest 65/35 Gebäude/Forschung (ANNAHME).
- Tests: `tests/rangliste-start.test.js`.

## [0.20.2] – 2026-10-31 – Hotfix Versionsanzeige (Sandro pt59u)
- Startbildschirm (Spielerauswahl) zeigte fest „0.11.4“. `#version-anzeige` wird jetzt beim Start aus `SS.VERSION` gesetzt; HTML-Default auf aktuelle Version. Test in `tests/profile.test.js` erweitert. Cache-Schutz `?v=0.20.2`.

## [0.20.1] – 2026-10-31 – KI nur an aktiven Spieltagen + „Neues Spiel“ (Sandro pt57u)
- **FEST (pt57u): Die KI-Welt lebt nur an Tagen, an denen du aktiv spielst.** Pro Kalendertag mit geöffnetem/geladenem Spiel wird genau **ein** Welt-Tag simuliert (neue Planeten 2–5, Wachstum, Piraten-Überfälle, TF-Alter, Rivalen-Countdown). Spielst du einen Tag nicht, steht alles still – beim nächsten Laden wird **nichts** nachgezogen (vorher bis zu 120 Tage).
- KI-Tagesangaben (Rivale 14 Tage inaktiv, TF 7 Tage) zählen jetzt in **Spieltagen** (`z.ki.spieltag`). Alte 0.20.0-Stände werden stetig übernommen.
- Unverändert: Offline-Produktion der Minen, Flotten-Ankünfte, Bau-/Forschungszeiten laufen weiter wie bisher.
- **Neues Spiel (alles löschen):** Knopf „Neues Spiel“ unten im Menü und in der Übersicht (Box Spielstand). Löscht nach Rückfrage alle `sternenspiel*`-Daten im Browser (alle Spieler, Master, KI-Welt) und lädt neu → Startbildschirm, komplett von vorn. „Zurücksetzen“ (nur aktueller Spieler, Name+Koordinaten bleiben) gibt es weiterhin.

## [0.20.0] – 2026-10-31 – KI-Grundlage: Siedler, Piraten, Rivalen (Sandro t53–t55u)
- Neues Modul `js/kern/ki.js`; KI-Planeten in `z.ki.npc` (Alpha/Beta bleiben in `z.gegner`). Spionage, Angriff, Beute, Bergung funktionieren gegen KI-Planeten wie gegen Testgegner.
- **Siedler:** viel Verteidigung, Schiffe überwiegend zivil (Frachter), viele Rohstoffe (lukrativ), wachsen langsam nach (15 % des Defizits/Tag).
- **Piraten:** wenige Planeten (~10 % der Siedler), Kampfschiffe; „überfallen“ Siedler (35 %/Tag) → nur wachsendes Orbit-Trümmerfeld am Siedler sichtbar, kein Kampfbericht, kein Flug.
- **Rivalen:** 5 im Universum (je Sektor einer), 14 Tage inaktiv (halbe Stärke, kein Wachstum), dann aktiv. Keine Angriffe auf den Spieler.
- **Stärke folgt Spielerpunkten:** max. +10 %; ≈10 % stärker, ≈15 % gleich/leicht schwächer, Rest 35–90 %. Neue Planeten starten bei 40 % ihres Solls (leichtes Early Game).
- **Wachstum:** 2–5 neue Planeten/Tag (≤5), ≤50 % KI-Belegung je System, keine direkten Nachbarpositionen; 70 % im Heimatsektor; nie in Systemen mit eigenen Planeten/Testgegnern (ANNAHME). Tage werden beim Laden nachgezogen (max. 120).
- **TF-Alter:** Trümmerfelder an KI-Planeten verschwinden nach 7 Tagen (Tooltip „Tag x/7“ im Weltraum).
- **Spionage-Drift:** Berichte über KI-Planeten weichen täglich deterministisch um bis zu ±5 % ab; Bericht zeigt Art + Punkte.
- **Weltraum:** Spalte Spieler zeigt Art (Siedler/Pirat/Rivale, ggf. „inaktiv“) + Punkte.
- Kein Diplo/Allianzen, keine KI-Expedition, kein KI-Koloniekrieg. Spielstand-Version unverändert (11), `z.ki` wird bei Bedarf angelegt.
- Tests: `tests/ki.test.js`; 135/135 grün, alle Playtests grün.

## [0.19.0] – 2026-10-31 – Beute, Rückruf, Angriffsschild, Bergung (Sandro t52u)
- **Beute** nach gewonnenem Angriff, begrenzt durch den Laderaum der Angreiferflotte (Sammler zählen nicht, mitgeführte Ladung wird abgezogen). Verteilung Metall:Silizium:Rohöl 3:2:1; Kunststoff nur, wenn das Ziel welchen hat: Budget 5 % des Laderaums, T1:T2:T3 = 6:3:1. Max. 50 % des Zielbestands. Kein Strom, keine Antimaterie. Neues Modul `js/kern/bergung.js`, Konstanten `BEUTE`. Beute-Zeile im Kampfbericht. Testgegner haben jetzt Rohstoffe.
- **Rückruf** fliegender Flotten (Hinflug/Halten) ohne Zusatzkosten: sofortige Umkehr, Rückflug = bereits geflogene Zeit, Rohöl-Erstattung = Anteil der ungeflogenen Hinstrecke (beim Halten 0). Knopf „↩ Rückruf“ in der Flottenliste.
- **Angriffsschild** (Bonusgegenstand, vorläufig): je eigenem Planeten in der Übersicht aktivierbar, 24 Std. aktiv, 1.000 Rohöl, danach 24 Std. Abklingzeit (Master: gratis, ohne Abklingzeit). Schild-Symbol in Übersicht, Planetenliste und Weltraum. Eigener Angriff vom Planeten beendet den Schild. Hook `angriffBlockiert()` für künftige KI-Angriffe.
- **Bergung:** Mission „Wracksammlung“ (id `sammeln`, nur Wracksammler, eigene Koordinaten oder fremdes Trümmerfeld) und neue Mission „Bodensammlung“ (nur Bodensammler, nur eigene Koordinaten, Boden-Schrott). Ziel = Startplanet erlaubt. Zwei Symbole auf der Flottenseite und in der Weltraum-Ansicht (Spalte TF) bei Trümmern/Boden-Schrott, Klick öffnet das Sendefenster mit Mission, Koordinaten und passenden Sammlern.
- Tests: `tests/beute-rueckruf.test.js`; 130/130 grün, alle Playtests grün.

## [0.18.1] – 2026-10-31 – Hotfix Kolonie-Startplätze
- **Fix:** Neue Kolonie startet mit Raumflughafen 1 und Startplatz A Stufe 1 – vorher Kapazität 0 („Nur 0 Startplätze frei“), stationierte Flotte konnte nicht starten. Test ergänzt.

## [0.18.0] – 2026-10-31 – Kolonisieren wie OGame + Balance (Sandro t49u)
- **Kolonisieren:** Bei Ankunft entsteht ein neuer Planet (Position 1–12, frei), das Kolonieschiff wird verbraucht, restliche Schiffe bleiben dort stationiert, Ladung wird entladen (gemeinsames Lager). Limit Astrophysik: ⌈Stufe/2⌉ Kolonien. Neue Kolonie = gleiche Gebäudeliste (startet leer, mit Grundproduktion). Speichern/Laden ok.
- **Planetenliste links** (klickbar, Wechsel des aktiven Planeten für Übersicht/Anlagen/Flotte); **Schnellwahl eigener Planeten** im Sendefenster (→ Stationieren).
- **Expedition:** Anflug auf :13 im eigenen System von jeder Position gleich weit (≈60 min mit Kleinem Frachter ohne Antriebsforschung, Forschung verkürzt); andere Systeme wie bisher. Cap Punkte×25 (mind. 10 000) statt ×100. Haltezeit: Fundgröße +5 %/h (max ×2), Fundchance gedrosselt (+2 %/h, max 75 %). Piraten stärker (35–90 % der Flotte, häufiger).
- **Bomber:** Kunststoff T2 (3000) statt T3. **Startbestand Rohöl** 600 statt 100.
- Tests: 125 Unit-Tests + neuer Playtest `tests/playtest-kolonie.js` (Desktop + Handy).

## [0.17.0] – 2026-10-31 – Waffen neu: MG/Raketen/Laser/Ionen/Plasma/Railgun + EMP am Titan (Sandro t47u)

- **Papier-Balance zuerst:** `tools/balance-sim.js` (gleiche Regeln wie `kampf.js`), viele Probeläufe, Ergebnis in `docs/BALANCE-WAFFEN.md` (Faktoren, Hüllenziele, Bewaffnung, Matrizen, Beispielkämpfe Early/Mid/Late).
- **6 Waffentypen:** Maschinengewehr (E 0,3 / M 0,9), Raketen (0,2/1,1), Laser (1,0/0,45), Ionen (1,5/0,25), Plasma (1,0/1,0), **Railgun** (ignoriert Energiehülle, Metall 1,0, immer ×1,5). Graviton entfernt; Maschinenkanone → Maschinengewehr, Magnetkanone → Railgun (Verteidigung „Railgun-Turm“, id bleibt `magnetkanone`).
- **Metallhülle 0 = tot**, auch mit Rest-Energiehülle (explizit dokumentiert + getestet). Kein Schnellfeuer.
- **EMP nur am Titan:** Forschung „EMP-Technologie“ ersetzt Graviton (gleiche Kosten/Voraussetzungen, Spielstand-Migration). Je Stufe L: vor jeder Phase Energiehülle von bis zu 25·L Einheiten mit Energiehülle ≤ 1.000·L auf 0; Planetenschilde immun; Hinweis im Kampfbericht.
- **Neue Werte:** alle 14 Kampfschiffe + 8 Verteidigungsanlagen (Angriff, Energiehülle ≈ 15–30 % der Metallhülle ab Korvette, frühe Schiffe Metallfokus), Info-Texte angepasst.
- Tests: 121 grün (neu: Railgun-Durchschlag, Metall-tot, EMP-Stufen); Playtests 3/4/5 angepasst und grün.

## [0.16.2] – 2026-10-31 – Spionagesonde OGame-schnell (Sandro t44u)

- **Spionagesonde:** Grundtempo 125.000 → **100.000.000** (OGame-Niveau) – Spionageflüge dauern nur noch Sekunden.
- Bewusst unverändert: Kleiner Frachter bleibt früh schnell (bestätigt), Titan/große Schiffe langsam, aber nicht RIP-extrem.

## [0.16.1] – 2026-10-31 – Weltraum: nur Nummern, Testgegner im Heimatsystem (Sandro t41u)

- **Keine Eigennamen** mehr: Sektoren heißen „Sektor 1“ … „Sektor 5“, Sonnensysteme „System N“, Planeten „Planet P“; Navigation nur per Nummer (Auswahl, Fenster, Übersicht, Systemkopf). Universum heißt schlicht „Universum“.
- Datenmodell unverändert: 5 Sektoren à 60 Sonnensysteme (300), 12 Positionen.
- **Testphase laden:** Testgegner **Alpha → Position 5**, **Beta → Position 9**, Testkolonie → Position 3, alle im **Heimatsystem**. Kollidiert eine Position mit der Heimat, wird die nächste freie Position (1–12) genommen (`SS.kern.testphase.TEST_POSITIONEN`).
- Tests: neuer Test (Namen + Alpha/Beta für alle 12 Heimatpositionen), 120 grün; Playtests angepasst (Weltraum nicht mehr Platzhalter, Fußzeile).

## [0.16.0] – 2026-10-31 – Weltraum-Ansicht: Sektor → Sonnensystem → Planet (Sandro pt40u)

- Menü „Weltraum“ aktiv (kein Platzhalter mehr). Begriffe in der UI: **Sektor**, **Sonnensystem**, **Planet** (kein „Galaxie“).
- Navigation: Sektor-Auswahl, Sonnensystem-Nummer mit ◀/▶, „⌂ Heimat“, Fenster mit **5 Sonnensystemen** des Sektors (Anzahl besetzter Planeten als Zähler). Deeplinks `#weltraum/system/N`, `#weltraum/sektor/S`.
- Systemansicht OGame-artig: Positionen 1–12 (Planet/frei, Koordinaten, Spieler) + Zeile 13 „Expeditionsraum“.
- Knöpfe: Gegner → **Spionage**, **Angriff**, **Transport**; eigene Planeten → **Transport**, **Stationieren**; leere Position → **Kolonisieren**; Zeile 13 → **Expedition**.
- Flotten-Deeplink `#flotte/senden/<mission>/<S:SYS:P>`: Mission + Koordinaten vorausgefüllt, Sendefenster wird angesprungen.
- **Spionage** schickt wie OGame sofort **1 Spionagesonde** (danach Flottenfenster mit vorausgefüllter Mission); ohne Sonde: Flottenfenster + Hinweis.
- Neu: `js/ui/seite-weltraum.js`, `tests/weltraum-ansicht.test.js` (119 Tests grün), Browser-Playtest `tests/playtest-weltraum.js` (Desktop + Handy, 38/38 OK, Alpha/Beta Spionage + Angriff).

## [0.15.1] – 2026-10-31 – Expeditionen: Playtest-Fixes (Sandro pt38u)

- Piraten „1 Schiff entkommt“: jetzt klar **Niederlage – Flotte vernichtet, 1 X entkommen (N von M Schiffen verloren)**; Kampfbericht-Kopf passend („Niederlage – Expeditionsflotte vernichtet, 1 X entkommt“ + Hinweis), Expeditions-Sieger-Texte aus Spielersicht.
- Verzögerung: Normalmodus Rückflug weiterhin ×2 (Text nennt Faktor); Master-Modus ehrlich: „würde 2× so lang dauern (Master-Modus: entfällt, sofort zurück)“ – keine Flugzeit-Lüge.
- Kampfberichte: neue Liste `z.kampfberichte` (neueste 10, inkl. Piraten + Testphase); Flottenseite: „Ältere Kampfberichte“ aufklappbar.
- Laderaum: gekappter Fund → „X Metall gefunden, Y aufgenommen – Laderaum voll“; Sendefenster-Hinweis „Laderaum begrenzt Rohstofffunde“.
- Position 13: Mission „Expedition“ füllt Koordinaten mit Expeditionsraum (System des Planeten, `:13`) vor; Knopf „Expeditionsraum“.
- Zähler: „Expeditionen unterwegs x / n“, im Master Zusatz „sofort abgeschlossen – Ergebnis unter Letzte Expeditionen“.
- Tests: 3 neue in `expedition.test.js` (116 grün).

## [0.15.0] – 2026-10-31 – Expeditionen (Sandro pt36u)

- Neue Mission „Expedition“: Ziel Expeditionsraum `S:SYS:13`, Haltezeit 1…Astrophysik-Stufe h (Auswahl im Sendefenster mit Fundchance), parallel ⌊√Astrophysik⌋.
- Ereignisse am Ende der Haltezeit: Rohstoffe (Metall/Si/Öl/Kunststoff T1+T2, Cap an Punkte + Laderaum), Schiffe (Pool baubar + 1, ohne Kolonieschiff), Piraten (echter Kampf, nie Totalverlust), Verzögerung, nichts.
- Flottenliste: Phase „hält“; Box „Letzte Expeditionen“; Kampfbericht bei Piraten.
- Spielstand: `z.letzteExpeditionen`, Flug-Phase `halten` (abwärtskompatibel, Version bleibt v11).
- Tests: `expedition.test.js`. Offene Punkte: Ausschlussliste Schiffsfunde u. a. (docs/OFFENE-PUNKTE.md).

## [0.14.3] – 2026-10-31 – Hangar-Schutz + Spionage-Bodenbewegungen (Sandro t34u)

- FEST: Verteidiger-Zivilschiffe werden bei verlorenem Orbit nur vernichtet, wenn sie zur Kampf-Flotte gehören (Startplätze); Zivil im Hangar bleibt immer erhalten. Solarsatelliten (Orbit) fallen mit dem Orbit.
- Spionagebericht zeigt nur Schiffe auf den Startplätzen (gleiche Preset-/Kapazitätslogik wie im Kampf), Verteidigung, Trümmer. Hangar-Typen/-Zahlen werden nie angezeigt; stattdessen Hinweis „Bodenbewegungen erkennbar – möglicherweise weitere Schiffe im Hangar.“ bzw. „Keine Bodenbewegungen erkennbar.“
- Testgegner: optionale `startplaetze` (Standard weiterhin 300 Plätze → Hangar leer).
- Tests: `hangar-spionage.test.js`.

## [0.14.2] – 2026-10-31 – Zivilschiffe + Trümmer bergen (Sandro t33u)

- Kampfkern: Zivilschiffe (`gruppe !== "kampf"`) kämpfen nicht und sind keine Ziele; bei Totalverlust des Angreifers vernichtet; Verteidiger-Zivil fällt mit dem Orbit (ANNAHME). Bericht `zivil`.
- Auto-Bergung: Angriff mit Wracksammlern + Sieg → Orbit-Trümmer nach Phase 2 eingesammelt (`geborgen`, Kampfbericht „Orbit geborgen“). Boden-Schrott bleibt beim Besitzer.
- Neue Mission „Trümmer bergen“ (`sammeln`, braucht Wracksammler, Kapazität 100.000 je Schiff). Ladung wird bei Rückkehr gutgeschrieben.
- Test-Seed: 4 Wracksammler am Heimatplaneten.
- Tests: `zivil-bergung.test.js` (kompletter Testablauf + Totalverlust + Verteidiger-Zivil); Playtest-Testphase erweitert.

## [0.14.1] – 2026-10-31 – Testphase: Gegner + echte Spionage/Angriffe (Sandro t32u)

- Minimales Gegnermodell `z.gegner` (Spielstand v11 mit Migration), `letzterKampfbericht`, `letzterSpionagebericht`.
- `SS.kern.testphase.legeTestphaseAn(z, jetzt)`: Master an, starker Heimatplanet (Flotte + Verteidigung), Testkolonie, 2 Gegner (Alpha/Beta, je ≤5 Einheiten), Favoriten, 100 Mio. Ressourcen. Überschreibt bestehende Daten.
- Spionage + Angriff auf Gegner: echter Kampf (Phase 1 Orbit, Phase 2 Boden), Bericht gespeichert, Verluste beidseitig, Trümmerfeld, Überlebende fliegen heim.
- UI: Knopf „Testphase laden“, Optgroup „Gegner“ im Zielmenü, Box „Letzter Kampfbericht“ (kampfbericht.js) + Spionagebericht.
- Tests: `testphase.test.js`, Playtest `playtest-testphase.js` (Screenshots `playtest/testphase-*.png`).

## [0.14.0] – 2026-10-31 – Kapitel Kampfsystem / Kampfbericht (Sandro t31u)

- Spezifikation C11: Phasen (Orbit → Boden nur bei ≥1 überlebendem Angreifer), Orbitalverteidigung als eigenes System, Zwei-Hüllen + Waffentypen als FEST; Zahlen bleiben ANNAHME.
- Kampfkern: Rundenprotokoll je Einheitentyp – Startanzahl, Verluste, Rest, Hüllenstände (Energie/Metall), zugefügter Schaden je Seite, Waffeneinsatz je Waffentyp; Phase 2 als „findet nicht statt“ markiert, wenn kein Angreifer übrig ist. Bisherige Summenfelder bleiben (rückwärtskompatibel).
- Neuer Kampfbericht (`js/ui/kampfbericht.js`) im Kampf-Simulator: Sieger + Gesamtverluste ganz oben, Phase 1/2 mit Rundentabellen (Verluste grün = eigene/Verteidiger, rot = Angreifer), Details-Dropdown je Phase (Schaden, Hüllen, Waffen), Trümmerfelder am Ende (Orbit/Wracksammler, Boden/Bodensammler).
- Offene Punkte 67–73 (Schnellfeuer, Zufall, Beute, Salvage, Def-Werte, Orbital-Zerstörung, Universumsgeschwindigkeit/KI-Angriffe): später.
- Tests: neue Unit-Tests `kampfbericht.test.js`, Playtest Kapitel 5 prüft den Bericht (Screenshots `playtest/kapitel-kampfsystem-*.png`).

## [0.13.1] – 2026-10-31 – Flotte: Antworten t30u (Offene Punkte 58–66)

- Verteidigung: Keine Verteidigungsflotte nur noch, wenn **alle** Startplätze durch Flotten unterwegs belegt sind; sonst verteidigen die freien Startbahn-Schiffe (Kampfkern + Simulator).
- OGame-Flugformeln + unterschiedliche Schiffstempi als FEST dokumentiert.
- Master: Flugzeit sofort (Ankunft/Rückkehr sofort).
- Missionen: Stationieren nur hin, Transport hin und zurück; Transport-Ladung im Sendeformular, am Ziel sofort entladen, automatische Rückkehr.
- Flottenfenster: Tabs Startplatz/Hangar als große zuklappbare Dropdowns, Senden integriert (keine separate Seite mehr).
- Presets: unverändert, Offener Punkt 58 „später“.
- Tests: Unit + Playtest Kapitel 6 angepasst/erweitert.

## [0.13.0] – 2026-10-31 – Kapitel 6: Flotte
- **Menüpunkt Flotte** jetzt echt. **Flottenfenster:** Startbahnen (Kapazität = Startplatz-Kapazität in Schiffen) und Hangar; Preset-Dropdown *Gesunder Mix / Starke Energiehülle / Starke Metallhülle / Maximale Feuerkraft* füllt die Startbahnen automatisch (Standard: Gesunder Mix). Die Startbahn-Schiffe sind die Verteidigungsflotte.
- **Sendefenster** („Flotte senden“): freie Schiffswahl bis zu den freien Startplätzen (max/Alle/Keine), Ziel per Dropdown (eigene Planeten + Favoriten) oder Koordinaten, Favorit speichern, 6 Missionen (Kolonisieren, Transportieren, Stationieren, Spionieren, Angriff, Unterstützen), Vorschau Entfernung/Tempo/Flugzeit/Ankunft/Rohöl, Knopf **Lossenden**.
- Nach dem Start zeigt das Flottenfenster belegte/freie Startplätze; die Rest-Startbahn wird nach Preset neu gefüllt.
- **Solange eine eigene Flotte unterwegs ist:** keine Orbit-Verteidigungsflotte – Phase 1 nur Orbitalverteidigungsplattform (+ Solarsatelliten), Phase 2 Bodenverteidigung (Kampfkern + Simulator).
- **Rechte Seitenleiste** (immer sichtbar; Handy: unten): Flotten im Flug mit Mission, Ziel, Restzeit (live, h:mm:ss) und Fortschritt %.
- Flugzeit/Entfernung/Verbrauch nach OGame-Formeln (ANNAHME), Rückkehr der Schiffe, Meldung bei Ankunft/Rückkehr.
- Infofenster: passt es weder unter noch über den Knopf, erscheint es seitlich daneben.
- Spielstand **v10** (planet.flotte.preset, z.flotten, z.favoriten). Tests `tests/flotte.test.js`, Playtest `tests/playtest-kapitel6.js` (Screenshots `playtest/kapitel6-*.png`).

## [0.12.1] – 2026-10-31 – Antworten t27u (Offene Punkte 51–57)
- Kampf: Bonus ×1,5 / Malus ×0,5 gilt auch für Ziele **ohne** Energiehülle (wie „Hülle gebrochen“). 6 Runden/Phase bestätigt.
- Planetenschild (Schildkuppel/Festungsschild): kein Cooldown, nach jedem Angriff automatisch wieder aktiv (nie zerstört).
- Orbitalverteidigungsplattform: nach Angriff immer 100 % wieder da (wie OGame-Mond), außer ein Titan überlebt beim Angreifer → dann normale Verluste/Trümmer.
- Trümmer/Bergung/Werte (54/56) und Verteidigungs-Bilder (57) als „später“ markiert; Platzhalter bleiben.
- Neuer Test; Version 0.12.1.

## [0.12.0] – 2026-10-31 – Kapitel 5: Verteidigung
- **Menüpunkt Verteidigung** jetzt echt (Retro-Layout wie Werft): Verteidigungswerft-Info, Aufträge, Anlagen in Gruppen Geschütze/Schilde/Orbit, Waffen-&-Hüllen-Tabelle, Kampf-Simulator.
- **10 Anlagen:** Maschinen-Nest, Raketenbatterie, Laser-Turm, Puls-Laser, Magnetkanone, Ionen-Geschütz, Plasma-Turm, Schildkuppel, Festungsschild, Orbitalverteidigungsplattform (aus der Werft umgezogen, 6 Stufenbilder bleiben) → **24 Schiffe**.
- **Zwei-Hüllen-System** (Metall + Energie gleichzeitig) und **7 Waffentypen** (neu: Maschinenkanone/Gatling, Magnetkanone/Railgun) mit Profilen; Schiffe neu bewaffnet (Drohnen nur Metall + Gatling/Raketen, späte Schiffe starke Energiehüllen).
- **Kampfkern** `SS.kern.kampf`: Phase Orbit → Phase Boden, Hangar geschützt, Nachrücken nach dem Kampf, Planetenschild, Reparatur/Schrott/Trümmer (Zahlen ANNAHME). Echte Angriffe folgen mit Kapitel 6.
- Spielstand **v9** mit Migration (Orbitalplattform-Bestand → Verteidigung, offene Werft-Aufträge erstattet).
- Tests: `tests/verteidigung.test.js`, Playtest `tests/playtest-kapitel5.js` (Screenshots `playtest/kapitel5-*.png`).

## [0.11.4] – 2026-10-31 – Frachter-Leiter (25 Schiffe)
- **Neu: Großer Frachter** (`grosser_frachter`, Hilfsschiff, Transporter) – 250.000 Ladung, Bild = Vorschlag H (PNG 400×400).
- **Massengutfrachter** (`massengutfrachter`, ID unverändert): Ladung 250.000 → **1.000.000**, Kosten/Werft/Forschung angehoben (Endgame), Bild = Vorschlag G (PNG).
- Frachter-Leiter: Klein 5.000 · Mittel 50.000 · Groß 250.000 · Massengut 1.000.000. Kosten/Tempo/Verbrauch des Großen Frachters = ANNAHME.
- Feste Schiffsanzahl jetzt **25** (bewusst, Sandro). Alte Saves: keine Migration nötig (neue ID startet mit 0, Massengut-Bestand bleibt).
- Vorgemerkt: Orbitalverteidigungsplattform wandert künftig in die Verteidigung (Kapitel 5).
- Playtest Kapitel 4: Screenshots `playtest/kapitel4g-*.png`.

## [0.11.1] – 2026-10-31 – Erste echte Schiffsbilder
- 17 von Sandro freigegebene Schiffsbilder als PNG (400×400) eingebaut; übrige Schiffe weiter SVG-Platzhalter (`SS.DATEN.schiffPngFreigegeben`).
- `tools/erzeuge-grafiken.js` überschreibt freigegebene PNG-Schiffe nicht.
- Neue Bildvorschläge C/D für Bomber, Titan, Kleiner Frachter, Massengutfrachter, Bodensammler, Solarsatellit, Orbitalverteidigungsplattform (noch nicht eingebaut).
- Playtest Kapitel 4: Screenshots `playtest/kapitel4d-*.png`.

## [0.11.0] – 2026-10-31 – Werft im OGame-Retro-Layout

- Werft-Seite neu im Stil des klassischen OGame: **ein Schiff je Zeile** über die volle Breite, **großes Schiffsbild links** (200 px Desktop, 120 px Handy), rechts Name/Info, Anzahl, Beschreibung, Voraussetzungen, Werte und Bau-Steuerung; Gruppen-Boxen innen als Liste (Zebra-Zeilen) statt Kachel-Raster
- Sandro bestätigt: 24 Schiffe fest, Bodensammler-Werte, alte Schiffe ohne Entsprechung verwerfen (Fragen 43–45 erledigt)
- Bildvorschläge (2 je Schiff) erzeugt, noch nicht eingebaut – liegen unter `/workspace/sternenspiel-bildvorschlaege/`
- Playtest Kapitel 4 → Screenshots `kapitel4c-*.png`

## [0.10.0] – 2026-10-30 – Kapitel 4: Schiffsliste nach Sandro

- Werft neu nach Sandros Schiffsliste v2: **24 Schiffe** (23 aus v2 + **Bodensammler**, von Sandro ergänzt – ersetzt die frühere FEST-Zahl 23)
  in den Gruppen **Kampfschiffe** (14), **Hilfsschiffe** (5, inkl. Wracksammler/Orbit und Bodensammler/Boden), **Spezial** (5)
- Neu u. a.: Aufklärer, Kleine/Mittlere/Schwere Drohne, Korvette, Fregatte, Koloss, Titan, Massengutfrachter; Träger mit Hangar (50 Drohnen)
- **Orbitalverteidigungsplattform** (vorher Orbitalplattform): stationär, Waffenslots + Sondenabwehr als Daten, Bestückung folgt (Platzhalter)
- Solarsatellit braucht jetzt Energie-Technologie 1; Verbund-Hüllenfaktor 1,25
- **Werft-Warteschlange unbegrenzt** (vorher 5); Sperre Werft-Ausbau ↔ Schiffbau bleibt
- Nur **neutrale Platzhalterbilder** je Schiff; Bildvorschläge für Sandro folgen
- Spielstand **v8** mit Migration: alte IDs 1:1 umbenannt, wo eindeutig, sonst verworfen (Aufträge erstattet)
- Tests: `tests/werft.test.js` erweitert, `tests/playtest-kapitel4.js` → Screenshots `kapitel4b-*.png`

## [0.9.0] – 2026-10-30 – Kapitel 4: Werft

- Menüpunkt **Werft** gefüllt: **23 Schiffe** in 3 Gruppen (zivil, Kampf, Spezial), je eigenes SVG (`assets/schiffe/`), Anzahl, Kosten, Bauzeit,
  Antrieb, Waffentyp(en) farbig, Hülle, Voraussetzungen grün/rot, Menge + „Max“, Knopf mit Sperrgrund, ⓘ-Info mit Kampfwerten und Schnellfeuer
- **5 Waffentypen** (Laser, Ionen, Plasma, Raketen, Graviton), **2 Hüllentypen** (Leichtmetall, Verbund) – Anzahlen FEST, Werte ANNAHME
- **Solarsatelliten** werden jetzt in der Werft gebaut
- Werftaufträge: bis 5 je Planet, nacheinander, Echtzeit + offline, Abbrechen erstattet Rest; Werft während des Baus nicht ausbaubar (ANNAHME)
- Übersicht zeigt den laufenden Werftauftrag; Master-Modus stellt Aufträge sofort fertig
- Spielstand **v7** mit Migration; Fragen 34/35/36/38 geschlossen (von Sandro bestätigt)
- Tests: `tests/werft.test.js`, `tests/playtest-kapitel4.js`

## [0.8.0] – 2026-10-19 – Kapitel 2: Antworten umgesetzt · Kapitel 3: Forschung

### Kapitel 2 – Sandros Antworten
- Kunststoffwerk T2/T3 werden über Spielerpunkte freigeschaltet: **T2 ab 500**, **T3 ab 5.000 Punkten** (ANNAHME), Anzeige „Ab X Punkten.“;
  einmal erreicht bleibt das Werk frei (Flag im Spielstand)
- **Keine Stufenobergrenze** mehr für Gebäude (Raumflughafen bleibt 1, Startplätze 10); Zahlen mit Mrd./Bio./Brd./Trio., Zeiten mit Tagen/Jahren
- **Startplatz-Bauzeiten ÷ 11** (Z Stufe 10 ≈ 342 Tage statt ≈ 10 Jahre); andere Gebäude unverändert
- Regel „zu wenige Startplätze“ für den späteren Flottenversand dokumentiert
- Spielstand **v6** (Migration je Profil: T2/T3-Flags nach Punkten)

### Kapitel 3 – Forschung
- Menüpunkt **Forschung** gefüllt: genau **18 Forschungen** in 5 Gruppen, je eigenes SVG (`assets/forschung/`), Stufe, Beschreibung,
  Voraussetzungen grün/rot (Komprimierung mit ODER), Kosten, Dauer, Wirkung jetzt/nächste Stufe, Knopf mit Sperrgrund, ⓘ-Info mit den nächsten 5 Stufen
- Alle Forschungen in der **Forschungseinrichtung** (Stufe ≥ 1); Zeit = (M + Si) / (1000 · (1 + Stufe)) Std.; **eine Forschung gleichzeitig**,
  unabhängig vom Bauauftrag; Einrichtung während einer Forschung nicht ausbaubar (und umgekehrt); Echtzeit + offline; Abbrechen erstattet voll
- **Energie-Technologie** wirkt jetzt: +5 % Stromerzeugung je Stufe (Solarfarm, Ölverbrennung, Satelliten; ANNAHME)
- **Roboterforschung** wirkt jetzt: Gebäude- und Startplatz-Bauzeit ÷ (1 + 1,5 · Stufe) (ANNAHME), **nicht** auf Forschung
- Übrige Wirkungen berechnet und angezeigt (zentrale `SS.kern.forschung.bonus()`), angewendet in späteren Kapiteln
- Sichtbarkeit: ausgeblendet, bis mindestens eine Voraussetzung erfüllt ist (ANNAHME); Master zeigt alle, forscht sofort und kostenlos
- Übersicht: Kasten „Forschung“ mit Fortschritt/Abbrechen bzw. Hinweis „Forschungseinrichtung bauen“; Ressourcen: Energie-Technik-Zeile
- Spielstand v6: `forschung` (18 Stufen) + `forschungsauftrag`
- Tests: `tests/forschung.test.js` (12), `tests/antworten.test.js` (4) → 69 Node-Tests; `tests/playtest-kapitel3.js` (78 Prüfungen Desktop + Handy)

## [0.7.0] – 2026-10-19 – Kapitel 2: Master-Modus, Infofenster, Geologie, Startplätze A–Z

Sandro hat Kapitel 2 gesehen („sehr gut“) und Nachbesserungen vor Kapitel 3 vorgegeben.

### Neu
- **MASTER-Knopf** (Testmodus) im Kopfbereich, je Profil gespeichert: keine Bauzeiten (auch laufende Aufträge sofort fertig),
  keine Kosten, Punkte-/Freischalt-Sperren ignoriert; gelber Hinweis „MASTER aktiv“ mit „Ausschalten“
- **Info-Fenster ⓘ** an allen Gebäuden und Startplätzen (Desktop Hover, Handy Antippen, Schließen ×, Esc): ausführliche
  Beschreibung + Tabelle aktuelle und nächste 5 Stufen mit Ertrag/Wirkung, Differenz, Strom, Kosten, Bauzeit; bleibt im Bildschirm
- **Rohölvorkommen** je Planet (Hauptplanet 1.000.000): Bohrstation fördert `min(Rate, Vorkommen)`, auch offline
- **Geologiestation** findet alle 24 Std. (Echtzeit, offline nachgeholt) ein Feld: Stufe 1 = 50.000–100.000, Stufe 2 = 80.000–125.000,
  ab Stufe 3 ×1,25 je Stufe (ANNAHME); Fund-Log mit Datum/Stufe/Menge + Countdown; Master: „Fund sofort auslösen“
- **Übersicht**: Punkte groß, Kasten „Rohölvorkommen“ (Vorkommen, Förderung/h, Reichweite, nächster Fund)
- **Startplätze A–Z** (26 × 10 Stufen): nächster Buchstabe nach Vorgänger Stufe 10 + Punkte-Schwelle; A10 = 100 Schiffe,
  Summe bis Z10 ≈ 10 Mrd.; Raumflughafen-Unterseite neu (26 kompakte Karten, Sperrgrund, Gesamtkapazität)
- Hangar-Regel für das Flotten-Kapitel dokumentiert und im Modell vorbereitet (`planet.hangar`, nicht aktiv)

### Geändert
- Kunststoff T2 = 40 Rohöl + 20 Metall, T3 = **1000 Rohöl + 500 Silizium + 500 Metall** je Einheit
- Kunststoffwerk T2/T3 gesperrt („Wird später mit Spielfortschritt freigeschaltet.“), Master ignoriert die Sperre
- Rohölfelder/h und „Rohöl unbegrenzt am Hauptplaneten“ entfernt
- **Spielstand v5** mit automatischer Migration je Profil (Vorkommen, Geologie-Takt, 26 Startplätze, Startplätze > 10 → 10, Master aus)
- Version 0.7.0 mit `?v=0.7.0` an allen Dateien

### Tests
- Node: 53 Tests (neu `tests/nachbesserung.test.js`); Browser: `tests/playtest-kapitel2b.js` (94 Prüfungen Desktop + Handy)


## [0.6.0] – 2026-10-19 – Kapitel 2: Anlagen

Sandro hat Kapitel 1 abgenommen und Kapitel 2 „Anlagen“ freigegeben.

### Neu
- **Anlagen** als OGame-ähnliche Kacheln in 4 Gruppen (Ressourcenabbau, Energie, Kunststoffproduktion, Weitere Anlagen):
  Metallmine, Siliziummine, Bohrstation, Solarfarm, Ölverbrennungsstation, Solarsatelliten (nur Anzeige), Kunststoffwerk T1–T3,
  Geologiestation, Raumflughafen, Werft, Verteidigungswerft, Forschungseinrichtung – je eigenes SVG (`assets/gebaeude/`),
  Stufe, Beschreibung, Kosten/Bauzeit der nächsten Stufe, Wirkung jetzt/nächste Stufe, Knopf „Bauen/Ausbauen“ (deaktiviert mit Grund)
- **Bauauftrag**: 1 Bauplatz je Planet, Echtzeit + Offline (stückweise simuliert, Aufträge enden genau pünktlich),
  Fortschrittsbalken, Abbrechen mit voller Erstattung (ANNAHME)
- **Energie**: Strom als Bilanz mit Produktionsfaktor (OGame-Stil); Regler 0–100 % je Gebäude (Seite Ressourcen)
- **Kunststoff-Kette** T1 (Rohöl), T2 (Rohöl + Metall), T3 (2000 Rohöl + 2000 Silizium + 750 Metall je Einheit) mit Drosselung,
  Bestände nie negativ
- **Raumflughafen** mit Unterseite `#anlagen/raumflughafen`: Startplätze A–J, Stufe 1–15, Punkte-Freischaltung, Gesamtkapazität
- **Punkte** (1 je 1.000 verbaute, gewichtete Rohstoffe), Geologiestation (Rohölfelder/h), Datenmodell `planeten[]` mit
  `istHauptplanet`, `rohoelfelder`, `bauauftrag`, `startplaetze`
- Neue Kernmodule `js/kern/bau.js`; `js/kern/produktion.js` neu (Raten, Energie, Simulation)

### Zurück (aus 0.4.0, erweitert)
- **Ressourcen-Seite**: Rohstofftabelle (Bestand, Produktion, Verbrauch, Netto je Std.), Energiebilanz, Produktion je Gebäude
- **Übersicht**: Hauptplanet mit Koordinaten, Sektor, System, Position; Kommandant (Punkte), Bauauftrag, Spielstand-Knöpfe
  inkl. „Laden“
- **Ressourcenleiste** mit Rate „/h“; Kunststoff T1–T3 sichtbar (Antimaterie weiter ausgeblendet); Strom als „Erzeugung / Bedarf“

### Geändert / Entfernt
- Lagergrenzen entfernt (keine Speichergebäude); vorläufige Grundproduktion ersetzt durch kleine Grundproduktion am
  Hauptplaneten (Metall 30, Silizium 15/h); Startbestand Metall 500, Silizium 300, Rohöl 100
- Spielstand **v4** mit Migration von v1–v3 (alte Startplatz-/Gebäude-/Lager-Felder verworfen, Strom = 0)
- Version **0.6.0** (Cache-Schutz `?v=0.6.0`)
- Tests: neue Node-Tests `tests/anlagen.test.js` (44 Node-Tests gesamt); Playtest `tests/playtest-kapitel2.js` ersetzt
  `playtest-kapitel1-struktur.js`; Umgebungsvariable für die Browserwahl heißt jetzt `PLAYTEST_BROWSER`
- Screenshots `playtest/kapitel2-*.png`

## [0.5.0] – 2026-10-19 – Kapitel 1: reine Seitenstruktur

Sandros Klarstellung: Kapitel 1 ist **nur Seitenstruktur + Layout**; jeder Menüpunkt bzw. jede Mechanik bekommt ein eigenes Kapitel.

### Geändert
- Alle Menüseiten außer Übersicht zeigen nur noch **Seitentitel + neutralen Platzhalter** („Wird in einem eigenen Kapitel ausgearbeitet.“)
- **Übersicht** reduziert auf Hauptplanetname + Koordinaten und Knöpfe Speichern / Spieler wechseln / Zurücksetzen
- **Ressourcenleiste** als Platzhalter: nur Metall, Silizium, Rohöl, Strom (nur Bestand, keine Rate); Kunststoff T1–T3 und
  Antimaterie per Flag `freigeschaltet.<id>` ausgeblendet (bleiben im Datenmodell; alte Spielstände bekommen die Flags per Migration)
- Version **0.5.0** (Cache-Schutz `?v=0.5.0`, `data-version`, `SS.VERSION`)
- Doku: SPEZIFIKATION (A5), KAPITELPLAN (Kapitel 1 + Sammlung späterer Kapitel, Reihenfolge offen), README, OFFENE-PUNKTE, NOTES
- Tests: Node-Tests angepasst (Menü ohne Kapitelnummern, Ressourcen-Flags); Playtest `tests/playtest-kapitel1-struktur.js`
  (ersetzt `playtest-kapitel1-layout.js`, mit `LIVE_URL`-Modus); Screenshots `playtest/kapitel1-final-*.png`

### Entfernt (aus der Oberfläche; Code liegt in der Git-Historie)
- Rohstofftabelle (Ressourcen), Weltraum-Navigation/Sektor-/Systemansicht (Weltraum), Startplätze-Abschnitt (Flotte),
  Kapitelnummern-Hinweise („Kap. X“, „Kommt in Kapitel X“), Knopf „Laden“ in der Übersicht, zugehöriges CSS
- Alte Screenshots `playtest/kapitel1-layout-*.png`

### Unverändert
- Spielerprofile, automatischer Start, Speichern/Autospeichern/Offline-Fortschritt, Start-Fix, Versionsprüfung
- Weltraum-Hierarchie 1/5/300/12 und Startplatz-Regeln im Datenmodell/den Konstanten (nicht sichtbar)

## [0.4.0] – 2026-10-19 – Kapitel 1: Start-Fix + Spielerprofile

### Behoben
- **„Klick auf Start geht nicht“ (Live-Seite):** Ursache war ein **gemischter Browser-Zwischenspeicher** nach dem Update
  (GitHub Pages liefert mit `max-age=600`): neue `index.html` + altes `js/ui/app.js` (oder umgekehrt) → `app.js` brach beim
  Start mit „Cannot read properties of null (reading 'addEventListener')“ ab, kein Knopf bekam seine Funktion; der
  Formular-Knopf lud die Seite nur stumm neu („/?“).
- Alle Skript-/CSS-Verweise mit **Cache-Schutz `?v=<Version>`**; `<html data-version>` wird mit `SS.VERSION` verglichen –
  bei Abweichung oder fehlendem Modul **einmal automatisch neu laden** (mit `?neu=<Zeit>`), sonst sichtbare Meldung mit „Neu laden“
- Knöpfe werden „sicher“ verbunden (fehlende Elemente brechen den Start nicht mehr ab), Fehlerfang um Start/Laden/Speichern,
  Formular mit `onsubmit="return false"`, Notfall-Meldung direkt im HTML, falls `app.js` nicht startet
- Kaputte/fremde Spielstände blockieren nie: werden als `…_defekt…` gesichert, Meldung in der Oberfläche, Neuanlage geht weiter

### Neu
- **Spielerprofile:** Startbildschirm = Spielerauswahl (Name, Planet, Koordinaten, zuletzt gespielt, „Spielen“, „Löschen“ mit
  Bestätigung) + „Neuen Spieler erschaffen“ (Name, optional Planetenname, automatischer Start)
- Jeder Spieler hat einen eigenen Spielstand (`sternenspiel_spielstand_p_<id>`) mit eigenem Offline-Fortschritt;
  Spielerliste in `sternenspiel_profile_v1`
- Im Spiel: „Spieler wechseln“ (speichert vorher) im Menü und in der Übersicht; „Zurücksetzen“ betrifft nur den aktiven Spieler
- Alter Einzel-Spielstand (v1/v2/v3) wird beim ersten Start automatisch zum ersten Profil (Original bleibt als
  `sternenspiel_spielstand_v1_uebernommen` gesichert)
- Tests: 29 Node-Tests (9 neu für Profile/Migration/Cache-Schutz), neuer Browser-Playtest `tests/playtest-kapitel1-profile.js`
  (file://, lokaler Server für Cache-Mix, `LIVE_URL=` für die Live-Seite; Chromium + Firefox)

### Entfernt
- „Weiterspielen“/„Hauptmenü“ (ersetzt durch Spielerauswahl / „Spieler wechseln“)

## [0.3.0] – 2026-10-19 – Kapitel 1: Startplatz-Korrektur (automatischer Start, Startplätze als Flotten-Kapazität)

### Geändert
- **Spielstart automatisch** auf einem Hauptplaneten (zufällige Koordinate Sektor:System:Planet) – keine Planeten-/Startplatz-Auswahl
  mehr; Spieler- und Planetenname optional direkt auf dem Startbildschirm
- **Produktion = Grundrate** für alle (Startplatz-Boni-Formel komplett entfernt); Ressourcen-Tabelle ohne Bonus-Spalte
- Übersicht zeigt nur noch Hauptplanet + Koordinaten (keine Startplatz/Stufe/Schwerpunkt-Anzeige)
- `js/data/startplaetze.js` neu: Startplätze = Start-/Abschussplattformen für Flotten (Regeltexte, Buchstaben A–J, Anfangszustand)
- Konstanten: `STARTPLATZ` (Boni) entfernt, `STARTPLAETZE` (max. 10, Stufe 1–15, Kapazität/Kosten/Punkte = offen) neu
- Spielstand **v3**: `startplaetze` (10 Einträge, A Stufe 1 frei – ANNAHME), `punkte`; Migration v1/v2 → v3 behält die Heimat und verwirft das alte `startplatz`-Feld
- Seite „Flotte“: Info-Abschnitt „Startplätze (kommt in Kapitel 6)“ mit Regeln und Vorschau A–J
- Ressourcenleiste auf dem Desktop wieder einreihig (CSS-Spezifität der Handy-Regel überschrieb die Desktop-Regel)
- Doku (SPEZIFIKATION A3/B1/B1a, KAPITELPLAN, OFFENE-PUNKTE, README, NOTES) angepasst
- Tests: 20 Node-Tests, Playtest mit 168 Prüfungen; neue Screenshots

### Entfernt
- Startplatz-Wahl-Bildschirm A–Z, Startplatz-Boni, Zuordnung Startplatz → Heimatplanet

## [0.2.0] – 2026-10-18 – Kapitel 1: Layout-Grundgerüst (überarbeitet nach Sandros Präzisierung)

### Neu
- Retro-Layout: Kopf mit Logo + Ressourcenleiste, linkes Menü, mittleres Inhaltsfeld; Handy mit ausklappbarem Menü (☰)
- Menü in fester Reihenfolge: Übersicht, Ressourcen, Anlagen, Forschung, Werft, Verteidigung, Flotte, Weltraum
- Weltraum-Hierarchie (1 Universum, 5 Sektoren, 300 Systeme, 12 Planeten je System = 3.600 Planeten), navigierbar
  über Sektor-Karten, System-Raster und Systemansicht (◀ ▶, Direktsprung); Heimatplanet verortet und hervorgehoben
- Übersicht (Heimatplanet, Koordinaten Sektor:System:Planet, Startplatz/Stufe), Ressourcen-Seite (Tabelle)
- Platzhalter-Seiten: Anlagen (Kap. 2), Forschung (Kap. 3), Werft (Kap. 4), Verteidigung (Kap. 5), Flotte (Kap. 6)
- Eigene SVG-Grafiken unter `assets/` (Logo, Emblem, Favicon, Sternenhimmel, 6 Planeten, 5 Sterne, 8 Rohstoff-Icons),
  erzeugt mit `tools/erzeuge-grafiken.js`
- Spielstand v2: `heimat` und `freigeschaltet.antimaterie` (Antimaterie versteckt bis zur Freischaltung); Migration von v1
- Optionaler Name für den Heimatplaneten
- Tests: 19 Node-Tests, Browser-Playtest `tests/playtest-kapitel1-layout.js` (alle 8 Seiten, Handy + Desktop)

### Geändert
- Kapitelplan: Kapitel 1 = Layout-Grundgerüst; Kapitel 2 = Ressourcen & Anlagen, 3 Forschung, 4 Werft,
  5 Verteidigung & Kampf, 6 Flotte & Weltraum-Missionen, 7 KI & Feinschliff
- Produktion/Speichern/Offline-Fortschritt bleiben als Unterbau; „Demnächst“-Kasten durch Platzhalter-Seiten ersetzt

### Entfernt
- Alte Screenshots `playtest/kapitel1-*.png` und `tests/playtest-kapitel1.js` (ersetzt durch `kapitel1-layout-*`)

## [0.1.0] – 2026-10-18 – Kapitel 1 (erste Fassung)

### Neu
- Projektstruktur (HTML/CSS/JS, ohne Build, offline per Doppelklick), Doku (`README.md`, `docs/`), lokales git
- Startbildschirm mit „Neues Spiel“ / „Weiterspielen“
- Startplatz-Wahl A–Z (Stufe 1–15, Schwerpunkt-Rohstoff, Boni-Vorschau, Sortierung nach Stufe)
- Ressourcenleiste und Produktionstabelle für Metall, Silizium, Rohöl, Strom, Kunststoff T1–T3, Antimaterie
- Echtzeit-Produktion (Ticks), Lagergrenzen, Offline-Fortschritt (max. 24 Std.) mit Übersicht
- Speichern (manuell/automatisch), Laden, Zurücksetzen; Spielstand-Prüfung und Migration
- Zentrale Balance-Konstanten (`js/data/konstanten.js`), Andockpunkte für Kapitel 2–7
- Tests: 13 Node-Tests (`node --test tests/`), Browser-Playtest mit Screenshots Handy/Desktop
