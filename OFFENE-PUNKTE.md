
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

## 0.15.1 – Expeditions-Playtest-Fixes (pt38u)
- **Erledigt:** Rettungs-Text/Bericht stimmig, Master-Verzögerung ehrlich, Kampfberichte-Liste (10), Laderaum-Kappung im Text, Expeditionsraum-Vorausfüllung + Knopf, Zähler-Label.
- **Erledigt (0.16.0):** Position 13 wird in der Weltraum-Ansicht als „Expeditionsraum“ mit Knopf „Expedition“ angezeigt.
- **Unverändert:** Ausschlussliste Schiffsfunde nur Kolonieschiff + stationär (bis Sandro liefert); keine Balance-Änderung.

## 0.16.0 – Weltraum-Ansicht (pt40u)
- **Erledigt:** Menü Weltraum, Systemansicht 1–12 + 13, Knöpfe Spionage (Auto-Sonde)/Angriff/Transport/Stationieren/Kolonisieren/Expedition, Flotten-Deeplink, Alpha/Beta klickbar.
- **Klärung nötig (Sandro):** „4–5 Sonnensysteme pro Sektor“ vs. bestehendes FEST-Datenmodell (5 Sektoren, 300 Sonnensysteme gesamt = 60 je Sektor). ANNAHME: Datenmodell bleibt (keine Spielstand-Migration nötig), die Ansicht zeigt je Sektor ein Fenster von **5 Sonnensystemen** um das gewählte; „ca. 300 Sonnensysteme“ = Universum gesamt. Falls gemeint ist: 300 Systeme *je Sektor* oder wirklich nur 4–5 Systeme je Sektor → Konstanten `SS.BALANCE.WELTRAUM` anpassen (betrifft Koordinaten bestehender Spielstände).
- **ANNAHME:** Spionage schickt genau 1 Sonde (OGame-Standard) und öffnet danach das Flottenfenster; Anzahl später einstellbar?
- **ANNAHME:** Spionage/Angriff nur bei fremden Planeten (Testgegner); eigene Planeten haben Transport + Stationieren. Transport auch zu Gegnern möglich.
- **Erledigt (0.18.0):** Kolonisieren wie OGame (neuer Planet, Planetenliste, Astrophysik-Limit, Schnellwahl).
- **Offen:** Trümmerfeld-Anzeige je Position; Spieler-/Allianz-Infos.

## 0.16.2 – Tempo-Leitlinie (Sandro t44u, FEST)
- **Kleiner Frachter** bewusst early-schnell (ähnlich kleinen Kampfschiffen) – bestätigt, keine Änderung.
- **Spionagesonde** OGame-schnell (Tempo 100.000.000, Flüge in Sekunden).
- **Große Schiffe** (Koloss, Titan) langsam, aber nicht RIP-extrem – Titan ohne Auftrag nicht ändern.

## 0.17.0 – Waffen neu + EMP (t47u)
- **ANNAHME:** EMP-Zahlen 25 Einheiten und Energiehülle ≤ 1.000 je Stufe; Graviton-Forschung wird zu EMP-Technologie (gleiche Kosten, Stufen migriert).
- **ANNAHME:** Titan ist von kostengleicher Flotte in einem Kampf nicht zu besiegen (Hülle aus Kostenformel) – ok oder Titan-Hülle senken?
- **Offen:** Ionengeschütz bleibt schwach (Spezialist gegen Energiehüllen); Schlachtkreuzer Glaskanone mit mehr Angriff als Schlachtschiff; Zerstörer ≈ Kreuzer im Angriff.
- **ANNAHME:** Verteidigungs-id `magnetkanone` bleibt (Anzeige „Railgun-Turm“) für Spielstand-Kompatibilität.

## 0.19.0 – Beute, Rückruf, Schild, Bergung (t52u)
- [x] Beute 3:2:1 + Kunststoff 6:3:1 (5 % Budget), Laderaum-Grenze.
- [x] Rückruf mit anteiliger Rohöl-Erstattung.
- [x] Bodensammlung / Wracksammlung + Symbole Flotte/Weltraum.
- [ ] Angriffsschild: Regeln sind ANNAHMEN (24 h, 1.000 Rohöl, 24 h Abklingzeit, Abwehr ohne Kampf, eigener Angriff beendet Schild). Bestätigen: Bezugsquelle des Bonusgegenstands (Shop/Belohnung/Inventar statt frei), Dauer/Kosten, Spionage trotz Schild?
- [ ] Schild wird erst wirksam, wenn es KI-Angreifer gibt (Hook `SS.kern.bergung.angriffBlockiert`).
- [ ] Gegner-Rohstoffe sind statisch (Seed); keine Produktion bis zur KI.
- [ ] Antimaterie bewusst ausgelassen.

## 0.20.0 KI – offen
- Balance KI (Nachwuchsraten, Überfall-Chance, Faktor-Verteilung) nach Spieltest feinjustieren.
- KI-Angriffe auf den Spieler (aktuell AUS), Rivalen-Verhalten „aktiv“ ausbauen.

## 0.22.0 Warteschlangen (ANNAHMEN)
- Strikt FIFO: wartet Eintrag 1 auf Rohstoffe, warten auch alle dahinter (kein Überspringen, wie OGame).
- Eintrag, der unmöglich geworden ist (Höchststufe), wird beim Start still verworfen; gesperrte Einträge warten (manuell ✕ entfernen).
- Kein Umsortieren per Drag & Drop; nur Entfernen.
- Forschungseinrichtung in der Bau-Schlange wartet, solange eine Forschung läuft (und umgekehrt).

## 0.23.0 – Nachrichten (pt67u)
- **Erledigt:** Nachrichten-Seite mit Kategorien, Badge, gelesen/ungelesen, Löschen (einzeln/bulk), Koordinaten-Links → Weltraum, Migration alter Berichte.
- **Platzhalter:** Spielernachrichten (nur Begrüßung vom Flottenkommando) – kein Schreiben/Antworten, keine echten Mitspieler.
- **Offen:** KI greift den Spieler nie an → keine „Verteidigungs“-Kampfberichte; Spionage durch Gegner gibt es nicht. Kein Favorisieren/Archivieren von Nachrichten (OGame-Feature). Limits je Kategorie sind ANNAHME.
- **Offen:** Toast-Meldungen bleiben zusätzlich bestehen (bewusst).

## 0.25.0 – Gebäude-Planetenkarte (pt85u)
- **Erledigt:** Hauptleiste unten mit Symbolen, „Gebäude“ mit Sub-Tabs Produktion | Anlagen, isometrische SVG-Karte (2 Hintergründe), wachsende Sprites, Pfeil/Hammer, Raumflughafen mit Starttürmen, Info-Popup mit Ausbauen/Einreihen/Warteschlange, Umleitung alter Adressen.
- **ANNAHME:** Wuchsstufen 1–4 / 5–9 / 10–14 / 15+; Hammer an wartenden Gebäuden zeigt eine Schätzung (Summe der Bauzeiten, ohne Wartezeit auf Rohstoffe).
- **ANNAHME:** Am Raumflughafen sind höchstens 3 gebaute Türme sichtbar (A–C; weitere ohne Beschriftung, seit 0.28.1 kein „C+n“) plus 1 Turm für den nächsten Buchstaben.
- **Offen:** Popup kann auf dem Desktop Nachbargebäude verdecken (dann × oder Klick ins Leere). Kein Zoom/Pan per Ziehen; auf dem Handy horizontales Scrollen. Mehr Landschaftsdetails/Animationen (Rauch, Schiffe) später möglich.
- **Offen:** Ältere Browser-Playtests Kapitel 2/2b/3/4/5 nutzen noch die alten Kachelseiten (`#anlagen`, `#ressourcen`) und müssen an die neue Seite angepasst werden; Ersatz: `tests/playtest-gebaeude.js`.

## 0.26.0 – Konzept-Optik (pt86u)
- **Erledigt:** Bitmap-Hintergründe + Sprites (4 Wuchsstufen) im Konzeptstil, Raumflughafen mit Türmen/Raketen, Konzept-Schilder/Tabs/Menüleiste.
- **Abweichungen vom Konzept:** Karte steht im Inhaltsbereich zwischen linker Planetenleiste und rechter Flottenleiste (Konzept: Vollbild); Rohstoffe oben in der bestehenden Leiste statt Kästen rechts oben; Produktion-Hintergrund mit Mondsichel statt großem Planeten (wie v3-Vollbild); Gebäude-Sprites sind eigene Neuzeichnungen im Stil, nicht 1:1 die Konzeptgebäude; Schilder zeigen zusätzlich die Stufe.
- **Offen:** Popup kann auf dem Desktop Nachbargebäude verdecken; evtl. eigene Sprites für mehr als 4 Wuchsstufen; Animationen (Rauch, Lichter) fehlen.

- 0.27.0: Gebäude-Seite als Vollbild-Szene; dekorative Pads ohne Funktion; Master-Schalter auf der Gebäude-Seite nicht sichtbar (Kopfzeile ausgeblendet) – auf anderen Seiten erreichbar. Anlagen-Hintergrund unverändert aus 0.26.0.
- 0.28.0: Szenen aus sketch-v2 eingebaut. Offen: Popup (rechts) verdeckt auf dem Desktop Siliziummine/Ölverbrennung bzw. Raumflughafen – erst schließen; Hangar-Zahl folgt der Raumflughafen-Stufe, nicht der Zahl der Startplätze (weitere Startplätze ohne Beschriftung); HD-Bilder seit 0.28.1 nur hochskaliert (keine echten 2×-Quellen); Deko-Pads entfallen (Konzept hat keine).

## 0.29.0 – Übersicht als Planeten-Szene (pt105u–pt107u)
- **Erledigt:** Konzept A2 (Planetenleiste mit Aufträgen, Q/E/‹ ›, Angriffsbanner, Kolonie-Kachel, Handy-Ansicht), 10 Planetenbilder + 4 Hintergründe, zufällige Zuteilung inkl. Heimatplanet, Migration v13.
- **Offen:** Angriffswarnung hat noch keine echte Quelle – KI greift den Spieler nicht an; `z.eingehendeAngriffe` ist der Haken dafür.
- **Offen:** Rang ohne Verlauf (kein ▲/▼ wie im Konzept, keine Rang-Historie gespeichert).
- **Offen:** Planetenbilder nur 1024 px (bei großem Planeten + DPR 2 leicht hochskaliert); ein 2048er-Satz liegt im Konzeptordner, ist wegen der Repo-Größe (≈ 12 MB) nicht eingebaut.
- **Offen:** Master-Schalter, Schnellspeichern und „Spieler wechseln“ aus der Kopfzeile sind auf der Übersicht nicht sichtbar (Vollbild) – Speichern/Spieler wechseln unter „Details & Spielstand“, Master auf anderen Seiten.
- **Offen:** Planetennamen der Kolonien können noch nicht umbenannt werden; Bild/Hintergrund nicht wählbar (bewusst zufällig).


## 0.29.1 – Spionage, Angriffs-Einschätzung, KI-Balance, Tab Flottenrückkehr (pt109u)
- **Erledigt:** Sonden-Anzahl bringt nichts (Infobox Sonde + Spionage-Technologie), Sicht nur über die Stufe; Rohstoffe immer im Bericht; Angriffs-Einschätzung; Spio-Knopf bleibt im Weltraum mit Sonden-Symbol; KI-Militär nach Punkten (Siedler Verteidigung, Piraten Flotte, früh nichts) + Migration; Tab „Flottenrückkehr“.
- **ANNAHME:** Stufen-Schwellen (2 Flotte+Verteidigung, 4 Bodenbewegungen, 6 genau) – Sandro: passt das, oder z. B. Verteidigung erst ab 3?
- **ANNAHME:** KI-Militäranteil Siedler 6 % / Piraten 15 % der Punkte ab 3000 Punkten (linear ab 40). „Lohnt sich“ = Verluste ≤ 50 % der Beute.
- **Offen:** Einschätzung ignoriert die Forschung des Gegners (KI hat keine) und den Hangar (nur Hinweis); Rückflug-Rohöl nicht in die Rechnung einbezogen.
- **Offen:** KI-Lager (Beute) ist bei Siedlern sehr groß (60 % des Punktewerts) – bewusst lukrativ, ggf. später senken.
- **Offen:** Spionage-Technologie gegen die Spionage-Stufe des Ziels (OGame-Vergleich) gibt es noch nicht – KI hat keine Spionage-Abwehr; `sondenabwehr` der Orbitalplattform ist weiter nicht aktiv.
- **Erledigt (t110u):** Galaxie-Ansicht-Konzepte A/B/C als Skizzen in `/workspace/sternenspiel-konzept/galaxie/mockups/`.

## 0.30.0 – Spionage nach Differenz, KI nach Flottenkraft, Beute, Flotten-Plätze (pt111u)
- **Erledigt:** Spionage-Differenz-Regel (Siedler immer alles), KI-Forschung relativ zum Spieler (auch im Kampf), KI-Stärke nach Flottenkraft (Siedler ≤ 5 % Verteidigung und nur zivil, Piraten schwächer, Rivalen ≈ gleich), Beute-Deckel, Flotten-Plätze 1 + Computer-Technologie mit Chip, Einschätzung angepasst, Migration v4.
- **ANNAHME (Feedback nötig):** Lager-Formel (Siedler 1.500 + 220·P^0,8 usw.), Piraten 25–40 % / Rivalen 75–95 % der Flottenkraft, Siedler-Verteidigung ≤ 15 % der Flottenkraft.
- **Offen:** Piraten haben ganz früh (Spieler-Flotte = 1 Drohne) gar kein Militär, weil sie schwächer als der Spieler sein sollen. Ihre Beute liegt dann bei ≈ 8–10k, also über der 5k-Marke. Lösung wäre z. B. ein Piraten-Lager mit Rampe oder eine Piraten-Wache ab der 2. Drohne.
- **Offen:** Die Flottenkraft zählt alle Kampfschiffe, auch die im Hangar und unterwegs, nicht nur die, die auf die Startplätze passen. So kann man die KI nicht durch Parken im Hangar schwächen.
- **Offen:** Spionage-Differenzen +2 … +4 kommen bei der KI praktisch nicht vor (ihre Spionage ist aus deiner abgeleitet, max. +1). Sie sind für spätere echte Spieler gedacht.
- **Offen:** Rückflug-Rohöl fehlt weiter in der Einschätzung. `sondenabwehr` der Orbitalplattform ist weiter inaktiv.
- **Hinweis:** Der Galaxie-Mix aus Konzept A (Planetenansicht) und C (Liste) läuft in der separaten Galaxie-Aufgabe.
