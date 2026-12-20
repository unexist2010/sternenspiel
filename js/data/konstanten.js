/*
 * Sternenspiel – zentrale Spielbalance-Konstanten.
 * ALLE Zahlen in dieser Datei sind ANNAHMEN (nicht von Sandro festgelegt),
 * siehe docs/SPEZIFIKATION.md und docs/OFFENE-PUNKTE.md.
 * Spätere Kapitel ergänzen hier ihre Konstanten (Gebäude, Schiffe, Kampf …).
 */
(function (g) {
  "use strict";
  var SS = (g.SS = g.SS || {});

  function tiefFrieren(o) {
    Object.getOwnPropertyNames(o).forEach(function (k) {
      if (o[k] && typeof o[k] === "object") tiefFrieren(o[k]);
    });
    return Object.freeze(o);
  }

  // Programmversion: muss mit <html data-version> und den ?v=-Parametern in index.html übereinstimmen (Cache-Schutz).
  SS.VERSION = "0.43.0";

  SS.BALANCE = tiefFrieren({
    // Version des Spielstand-Formats (für Migrationen in späteren Kapiteln)
    SPIELSTAND_VERSION: 14,  // v2: Heimatplanet · v3: automatischer Start · v4: Kapitel 2 – Planeten mit Gebäuden, Bauauftrag, Startplätzen · v5: Rohölvorkommen/Geologie, Startplätze A–Z, Master-Modus · v6: Forschung (Stufen + Forschungsauftrag), T2/T3-Freischaltung über Punkte · v7: Werft – Schiffsbestand je Planet + Werft-Warteschlange · v8: Schiffsliste nach Sandro (24 Schiffe, Umbenennung; 0.11.4: 25), Warteschlange unbegrenzt · v9: Verteidigung (planet.verteidigung + verteidigungsauftraege, Orbitalplattform Schiff→Verteidigung, planet.truemmer) · v10: Flotte (planet.flotte.preset, z.flotten im Flug, z.favoriten) · v11: z.gegner (Testphase), Kampf-/Spionageberichte · v12: Punkte ungewichtet (1 P = 1000 Rohstoffe), einmalig aus Bestand neu berechnet · v13 (0.29.0): planet.bild (1–10) + planet.hintergrund (1–4), zufällig zugeteilt · v14 (0.35.1): eigenes Lager je Planet (planet.rohstoffe), z.rohstoffe entfällt
    PLANETENBILDER: 10,         // 0.29.0 (Sandro pt106u): höchstens 10 Planetenbilder, zufällig je Planet
    RAUMHINTERGRUENDE: 4,       // 0.29.0: Raumhintergründe der Übersicht
    SPEICHER_SCHLUESSEL: "sternenspiel_spielstand_v1",          // alter Einzel-Spielstand (bis 0.3) – wird als erstes Profil übernommen
    PROFIL_INDEX_SCHLUESSEL: "sternenspiel_profile_v1",         // Liste der Spielerprofile
    PROFIL_SPIELSTAND_PRAEFIX: "sternenspiel_spielstand_p_",    // + Profil-ID = eigener Spielstand je Spieler
    MAX_PROFILE: 20,                                            // ANNAHME
    PREMIUM_SIMULATOR: false,                                   // 0.42.1: Kampf-Simulator aus UI ausgeblendet (Code für Premium erhalten)

    // Zeit
    TICK_MS: 1000,              // ANNAHME: 1 Tick pro Sekunde (Anzeige); Produktion rechnet mit echter Zeitdifferenz
    AUTOSPEICHERN_MS: 30000,    // ANNAHME: Autospeichern alle 30 s
    OFFLINE_MAX_STUNDEN: 24,    // ANNAHME: Offline-Fortschritt wird auf 24 h gekappt

    // Weltraum-Hierarchie (FEST: 1 Universum, 5 Sektoren, 300 Sonnensysteme, 12 Planeten je System)
    // ANNAHME: gleichmäßige Verteilung 60 Systeme je Sektor, Systemnummern global 1–300.
    // Planetengrößen und Feldlimits werden bewusst NICHT abgebildet (FEST).
    WELTRAUM: {
      SEKTOREN: 5,
      SYSTEME_GESAMT: 300,
      START_SYSTEM: 50, // 0.21.0: Mitte des gemeinsamen Universums (0.34.0: Heimatplaneten verteilt um START_SYSTEM ± HEIM_STREU)
      HEIM_STREU: 6,     // 0.34.0 (Sandro t146u): neue Heimatplaneten deterministisch in System 44–56 (Hash aus Konto/Name + Profil-ID)
      PLANETEN_PRO_SYSTEM: 12
    },
    // 0.34.0 (Sandro t146u FEST): gemeinsames Universum – feste, versionierte Saat. Alle Spieler sehen dieselben NPC-Identitäten
    // (ID, Name, Art, Koordinate, relativer Faktor); neue NPCs kommen pro Spieltag deterministisch aus derselben Saat dazu.
    // Die Stärke bleibt individuell (Punkte + Flottenkraft des jeweiligen Spielers). VERSION erhöhen = neues Universum (Migration).
    UNIVERSUM: { SAAT: 0x53544e31, VERSION: 1, ID_PRAEFIX: "u1-" },

    // ---------- Kapitel 2: Anlagen ----------
    // Formeln OGame-angelehnt (siehe docs/SPEZIFIKATION.md, Abschnitt C). Einzelwerte je Gebäude in js/data/gebaeude.js.
    GEBAEUDE_MAX_STUFE: null,        // FEST (0.8.0): KEINE Obergrenze nach oben (außer Gebäude mit eigener maxStufe, z. B. Raumflughafen 1)
    // ANNAHME (0.8.0): Kunststoffwerk T2/T3 werden durch Spielerpunkte freigeschaltet (FEST: über Punkte; Schwellen ANNAHME).
    // T2 ab 500 Punkten ≈ 500.000 verbaute Rohstoffe (Minen um Stufe 12–14, liegt zwischen Startplatz D 400 und E 600);
    // T3 ab 5.000 Punkten ≈ 5 Mio. verbaute Rohstoffe (zwischen Startplatz I 4.000 und J 6.000) – T3 braucht 1.000 Rohöl je Einheit.
    KUNSTSTOFFWERK_FREISCHALT_PUNKTE: { kunststoffwerk_t2: 500, kunststoffwerk_t3: 5000 },
    // 0.24.0 (Sandro pt72u): Universums-Tempo wie schnellere OGame-Unis. PRODUKTION = Eco-Speed (Minen-, Werks- und
    // 0.24.1 (Sandro pt74u): auf 5/5/5 angehoben.
    // Grundproduktion ×Faktor; Strom/Ölverbrennung unverändert). BAU/FORSCHUNG = Tempo-Teiler auf Bauzeiten
    // (Gebäude, Startplätze, Werft, Verteidigung) bzw. Forschungszeiten. 1 = OGame-Standard-Uni (bis 0.24.0).
    // Test-Hook: globalThis.SS_WIRTSCHAFT_TEST (nur Node-Tests, damit Formel-Tests auf 1× rechnen können).
    WIRTSCHAFT: g.SS_WIRTSCHAFT_TEST || { PRODUKTION_FAKTOR: 5, BAU_TEMPO: 5, FORSCHUNG_TEMPO: 5 },
    WACHSTUM_BASIS: 1.1,             // OGame: Produktion/Verbrauch = basis · Stufe · 1,1^Stufe
    BAUZEIT: {
      TEILER: 2500,                  // OGame: Stunden = (Metall + Kristall) / 2500 → hier (Metall + Silizium) / 2500 (ANNAHME)
      FAKTOR: 1,                     // allgemeiner Faktor; Roboterforschung (Kapitel 3) wirkt zusätzlich über bau.bauzeitFaktorForschung
      MIN_SEKUNDEN: 5                // ANNAHME: Mindestbauzeit
    },
    // ---------- Kapitel 3: Forschung (Werte je Forschung in js/data/forschung.js) ----------
    // OGame-artig: Forschungszeit = (Metall + Silizium) / (1000 · (1 + Stufe Forschungseinrichtung)) Std. · FAKTOR (ANNAHME)
    WARTESCHLANGE: { GEBAEUDE: 10, FORSCHUNG: 5 }, // 0.22.0 (Sandro pt65u): Warteplätze zusätzlich zum laufenden Auftrag
    FORSCHUNG: {
      ZEIT_TEILER: 1000,
      FAKTOR: 1,
      MIN_SEKUNDEN: 5,
      EINRICHTUNG_MIN_STUFE: 1         // FEST: Forschungseinrichtung Stufe ≥ 1 nötig
    },
    SIM_SCHRITT_MS: 60000,           // Abschnittslänge der Produktionsrechnung (offline/online), ANNAHME

    // ANNAHME: kleine Grundproduktion am Hauptplaneten (OGame: Metall 30, Kristall 15 pro Std.), unabhängig von Strom
    GRUNDPRODUKTION_HAUPTPLANET: { metall: 30, silizium: 15 },

    // ANNAHME: Startbestand – reicht für die ersten Minen und eine Solarfarm
    STARTBESTAND: {
      metall: 500,
      silizium: 300,
      rohoel: 600,      // 0.18.0 (t49u): 100 → 600, damit die ersten Flüge/Ölverbrennung nicht sofort blockieren
      strom: 0,                      // Strom ist Bilanz (Erzeugung − Bedarf), kein Lager (ANNAHME)
      kunststoff_t1: 0,
      kunststoff_t2: 0,
      kunststoff_t3: 0,
      antimaterie: 0
    },
    // 0.35.1 (Sandro t162u): jeder Planet hat ein EIGENES Lager. Hauptplanet = STARTBESTAND; neue Kolonie = dieser kleine feste Startbestand.
    // ANNAHME (Spezifikation schweigt): reicht für erste Minen/Solarfarm, kein Ölvorrat außer einer kleinen Treibstoffreserve.
    STARTBESTAND_KOLONIE: { metall: 500, silizium: 300, rohoel: 100, strom: 0, kunststoff_t1: 0, kunststoff_t2: 0, kunststoff_t3: 0, antimaterie: 0 },
    // Lagergrenzen: KEINE Speichergebäude (FEST) → Lager unbegrenzt (ANNAHME)

    // FEST (Sandro t68u, 0.24.0): 1 Punkt je 1000 verbrauchte Rohstoffe, UNGEWICHTET – jede Kosten-Ressource zählt 1:1
    // (Metall, Silizium, Rohöl, Kunststoff T1–T3, Antimaterie). Strom zählt nicht (keine Baukosten-Ressource).
    PUNKTE: {
      JE_ROHSTOFFE: 1000,
      GEWICHT: { metall: 1, silizium: 1, rohoel: 1, kunststoff_t1: 1, kunststoff_t2: 1, kunststoff_t3: 1, antimaterie: 1 }
    },

    // 0.30.0 (Sandro pt111u, FEST): Spionage zählt die DIFFERENZ d = Spionage des Gegners − eigene Spionage-Technologie.
    // Die Anzahl Sonden bringt nichts extra. Siedler (keine Spionageforschung) und Master: immer volle, genaue Sicht.
    // d ≤ ALLES_BIS (−2): alles genau inkl. Forschung/Ausbau + Bodenbewegungen · d ≤ GENAU_BIS (0): Rohstoffe, Flotte, Verteidigung genau
    // d = +1: dasselbe, aber geschätzt (±Drift) · d = +2 (≤ FLOTTE_BIS): Rohstoffe + Flotte (geschätzt) · d = +3 (≤ ROHSTOFFE_BIS): nur Rohstoffe
    // d ≥ +4: nichts. Zahlen ANNAHME (iterativ mit Sandro).
    SPIONAGE: { SPERRE_STUNDEN: 6, // 0.36.0 (pt167u): nach Spionage ist der KI-Planet 6 h eingefroren; danach gilt der Bericht als „veraltet“
      ALLES_BIS: -2, GENAU_BIS: 0, VERTEIDIGUNG_BIS: 1, FLOTTE_BIS: 2, ROHSTOFFE_BIS: 3,
      // Angriffs-Einschätzung im Bericht: „lohnt sich“, wenn Sieg und Verluste ≤ LOHNT_VERLUST_QUOTE × erwartete Beute
      LOHNT_VERLUST_QUOTE: 0.5 },
    // 0.30.0 (Sandro pt111u): KI-Stärke richtet sich nach der FLOTTENKRAFT des Spielers (nicht Punkte, nicht Verteidigung).
    // Flottenkraft FK = Σ Kampfschiffe (alle Planeten + unterwegs) × Rohstoffwert (Metall+Silizium+Rohöl) × Forschungsfaktor
    //   Forschungsfaktor = √(Angriffs-Faktor × Hüllen-Faktor) aus Waffen-/Schild-/Panzerungs-/Waffentyp-Forschung.
    // Siedler: Verteidigung ≤ SIEDLER_DEF_ANTEIL der eigenen Punkte UND ≤ SIEDLER_DEF_FK × FK, Schiffe nur zivil; unter START_PUNKTE gar nichts
    //          (Rampe bis RAMPE_PUNKTE). Piraten: Militär = PIRAT_FK × FK (je nach Stärke-Faktor), Rivalen: RIVALE_FK × FK.
    // Piraten/Rivalen höchstens MAX_PUNKTE_ANTEIL ihrer Punkte als Militär.
    KI_STAERKE: { START_PUNKTE: 30, RAMPE_PUNKTE: 300, SIEDLER_DEF_ANTEIL: 0.05, SIEDLER_DEF_FK: 0.15, SIEDLER_ZIVIL_ANTEIL: 0.01,
      // 0.39.0 (Sandro pt172u, „Spiel zu leicht“): Piraten 0,25–0,4 → 0,4–0,6 · Rivalen 0,75–0,95 → 1,0–1,2 · NEU Söldner 0,8–1,2 (≥ 2× Pirat bei gleichem Stärke-Faktor).
      PIRAT_FK: [0.4, 0.6], RIVALE_FK: [1.0, 1.2], SOELDNER_FK: [0.8, 1.2], MAX_PUNKTE_ANTEIL: 0.8, SOELDNER_MAX_PUNKTE_ANTEIL: 1.3,
      // 0.31.0 (Sandro pt112u): Start-Wache – Piraten/Rivalen haben von Anfang an mind. so viele der billigsten Verteidigungsanlage
      // ihrer Liste (Salvenwerfer, id raketenbatterie). 2 Kl. Frachter allein verlieren, ab 1 Kl. Drohne gewinnt man → kein frühes Piraten-Farmen.
      START_WACHE: { pirat: 1, rivale: 1, soeldner: 2 },
      // Forschung der KI relativ zur Spieler-Stufe (Kampf-Forschung + Spionage), nach Stärke-Faktor f:
      // f ≥ 1,0 → +1 · f ≥ 0,9 → ±0 · f ≥ 0,6 → −1 · sonst −2. Siedler zusätzlich −1 und Spionage immer 0;
      // Rivalen: f ≥ 1,0 → +1, sonst ±0 (gleich stark). Nie unter 0.
      FORSCHUNG_STUFEN: [[1.0, 1], [0.9, 0], [0.6, -1], [0, -2]], SIEDLER_FORSCHUNG: -1 },
    // 0.30.0 (Sandro pt111u): KI-Lager (= Beute-Basis, plünderbar sind 50 %) = MIN + JE_PUNKT × KI-Punkte^EXPONENT (wächst langsamer als die Punkte).
    // 0.33.0: Siedler 1.000 + 150 × P^0,8 (≈ 4.200 Lager / 2.100 Beute bei 46 P); Piraten ≈ 3×, Rivalen ≈ 5,5× der Siedler bei gleichen Punkten. ANNAHME (iterativ).
    KI_LAGER: { JE_PUNKT: { siedler: 150, pirat: 450, rivale: 800, soeldner: 1200 }, MIN: { siedler: 1000, pirat: 3000, rivale: 6000, soeldner: 6000 }, EXPONENT: 0.8 }, // 0.39.0: Söldner: 2,7× (Punkte) der Piraten-Beute, Sockel wie Rivalen (kein Früh-Jackpot) // 0.33.0 (pt123u): Siedler −⅓ (vorher 1500 + 220 × P^0,8)
    // 0.30.0 (Sandro pt111u): gleichzeitige Flotten = BASIS + Stufe Computer-Technologie (OGame). Sonden + Expeditionen zählen mit.
    FLOTTEN_SLOTS: { BASIS: 1 },

    // Solarsatelliten (Bau später in der Werft) – hier nur Energie je Satellit (ANNAHME, OGame ≈ 20–50 je nach Temperatur)
    SOLARSATELLIT_ENERGIE: 30,

    // ---------- Werft (Kapitel 4, alles ANNAHME) ----------
    // Bauzeit je Einheit = (Metall + Silizium) / (BAUZEIT.TEILER · (1 + Werftstufe)) Std. × Roboter-Faktor (OGame-Werft)
    WERFT: {
      MIN_SEKUNDEN: 1,       // Mindestbauzeit je Einheit (OGame: 1 s)
      MAX_MENGE: 100000      // Einheiten je Auftrag
    },

    // ---------- Verteidigung (Kapitel 5, ANNAHME) – Bauzeit wie Werft, nur mit Verteidigungswerft-Stufe ----------
    VERTEIDIGUNG: { MIN_SEKUNDEN: 1, MAX_MENGE: 100000 },

    // ---------- Kampf (Kapitel 5): Zwei Hüllen + zwei Phasen (Regeln FEST Sandro, Zahlen ANNAHME) ----------
    // Kapitel 6 – Flotte. ANNAHME: Entfernung/Flugzeit/Verbrauch nach OGame-Formeln (Systemnummern global 1–300).
    FLOTTE: {
      STANDARD_PRESET: "gesunder_mix",
      DIST_SYSTEM_BASIS: 2700, DIST_JE_SYSTEM: 95,     // anderes System
      DIST_PLANET_BASIS: 1000, DIST_JE_PLANET: 5,      // gleiches System
      DIST_GLEICH: 5,
      DIST_EXPEDITION_EIGEN: 1315, // 0.18.0 (Sandro t49u): Anflug Expeditionsraum (:13) im EIGENEN System – positionsunabhängig; ≈ 60 min mit Kleinem Frachter (Tempo 12.500) ohne Antriebsforschung
      ZEIT_FAKTOR: 3500,          // Sekunden = 3500 · √(10 · Entfernung / Tempo) + 10
      UNIVERSUM_TEMPO: 1,
      VERBRAUCH_FAKTOR: 4         // Rohöl = 1 + Σ Verbrauch · Entfernung / 35000 · 4 (je Strecke; Hin + Rück beim Start bezahlt)
    },
    BEUTE: {                      // 0.20.0 (Sandro t52u): Beute nach Sieg – Verhältnis FEST, Zahlen ANNAHME
      VERHAELTNIS: { metall: 3, silizium: 2, rohoel: 1 },
      KUNSTSTOFF_ANTEIL: 0.05,    // höchstens 5 % des Laderaums Kunststoff („wenig“)
      KUNSTSTOFF: { kunststoff_t1: 6, kunststoff_t2: 3, kunststoff_t3: 1 },
      PLUENDER_ANTEIL: 0.5        // OGame: 50 % des Ziel-Bestands plünderbar
    },
    SCHILD: { DAUER_H: 24, ABKLING_H: 24, KOSTEN_ROHOEL: 1000 }, // 0.20.0 Angriffsschild (Bonusgegenstand) – ANNAHME
    EXPEDITION: {                 // 0.15.0 – Regeln FEST (Sandro), Zahlen ANNAHME
      POSITION: 13,               // Expeditionsraum = Position 13 jedes Systems (Planeten 1–12; OGame: Pos. 16)
      MAX_HALTEN_STUNDEN: 24,     // Haltezeit 1 … min(Astrophysik-Stufe, 24) Stunden
      FUND_BASIS: 0.45, FUND_JE_STUNDE: 0.02, FUND_MAX: 0.75, // Fundchance nach Haltezeit (0.18.0: gedrosselt 0,04→0,02, max 0,85→0,75)
      GROESSE_JE_STUNDE: 0.05, GROESSE_MAX: 2, // 0.18.0 (t49u): Haltezeit erhöht auch die Fundgröße: ×(1 + 0,05·(h−1)), max ×2
      ANTEIL_ROHSTOFFE: 3, ANTEIL_SCHIFFE: 1,                 // Fund → Rohstoffe : Schiffe
      GEWICHT_PIRATEN: 4, GEWICHT_VERZOEGERUNG: 2, GEWICHT_NICHTS: 5, // Kein Fund → Piraten / Verzögerung / nichts
      VERZOEGERUNG_FAKTOR: 2,     // Rückflug ×2
      CAP_MIN: 10000, CAP_JE_PUNKT: 25, // 0.18.0 (t49u): Fund-Obergrenze = max(10.000, Punkte × 25) (vorher ×100 – zu hoch)
      GROESSE_MIN: 0.1,           // Fund = Cap × Zufall(0,1…1), zusätzlich Laderaum
      SCHIFF_CAP_ANTEIL: 0.5,     // Schiffsfund: Kostenwert ≤ 50 % des Caps
      ROHSTOFFE: [{ id: "metall", gewicht: 50, faktor: 1 }, { id: "silizium", gewicht: 30, faktor: 0.5 }, { id: "rohoel", gewicht: 12, faktor: 0.33 },
        { id: "kunststoff_t1", gewicht: 6, faktor: 0.05 }, { id: "kunststoff_t2", gewicht: 2, faktor: 0.02 }], // kein T3, kein Strom/Antimaterie
      PIRATEN_MIN: 0.35, PIRATEN_MAX: 0.9, // 0.18.0: härter (vorher 0,2–0,6) // Piratenstärke = Anteil der Expeditions-Feuerkraft
      AUSSCHLUSS: ["kolonieschiff"] // Default; Sandros Ausschlussliste folgt (OFFENE-PUNKTE)
    },
    KAMPF: {
      RUNDEN_JE_PHASE: 6,          // ANNAHME (OGame: 6 Runden)
      BONUS_SCHWELLE: 0.5,         // Waffe gilt als „metallwirksam“, wenn profil.metall ≥ 0,5
      BONUS_NACH_ENERGIE: 1.5,     // ×1,5 auf die Metallhülle, sobald die Energiehülle des Ziels zusammengebrochen ist
      MALUS_NACH_ENERGIE: 0.5,     // reine Energiewaffen (metall < Schwelle) danach nur noch ×0,5 (≈ wirkungslos)
      BONUS_OHNE_ENERGIEHUELLE: true, // FEST (Sandro t27u, 0.12.1): Ziele ohne Energiehülle zählen wie „Hülle schon gebrochen“ → Bonus/Malus gilt
      ENERGIE_REGENERATION: false, // Energiehülle lädt sich innerhalb eines Kampfes nicht wieder auf
      TRUEMMER_ORBIT: 0.3,         // Anteil Metall+Silizium zerstörter Schiffe/Orbitalplattformen als Trümmerfeld (OGame 30 %)
      TRUEMMER_ORBIT_BERGUNG: 0.8, // Spezialisierung „Bergung“ (Spec Salvage, Sandro): 80 % Orbit
      REPARATUR_GRUND: 0.5,        // Anteil zerstörter Verteidigung, der repariert wird …
      REPARATUR_JE_STUFE: 0.02,    // … + 2 % je Stufe Panzerungstechnik
      REPARATUR_MAX: 0.8,
      SCHROTT_GRUND: 0.25,         // Rest = Schrott am Boden: Wert-Anteil der Kosten …
      SCHROTT_JE_STUFE: 0.025,     // … + 2,5 % je Stufe Robotertechnik
      SCHROTT_MAX: 0.5,            // FEST (Sandro): max. 50 %
      SCHROTT_BERGUNG_GRUND: 0.5,  // Bergung: 50–75 % Boden (Sandro)
      SCHROTT_BERGUNG_MAX: 0.75,
      PLANETENSCHILD_COOLDOWN: false, // FEST (Sandro t27u): Schildkuppel/Festungsschild kein Cooldown, nach jedem Angriff automatisch wieder aktiv
      EMP_GRENZE_JE_STUFE: 1000,   // 0.17.0 (Sandro t47u): EMP trifft nur Einheiten mit Energiehülle ≤ 1.000 × EMP-Stufe (ANNAHME)
      EMP_ZIELE_JE_STUFE: 25,      // … bis 25 Einheiten je Titan und EMP-Stufe (ANNAHME)
      EMP_WERFER_RUNDE: 2,         // 0.41.0 (Sandro t193u): EMP-Werfer feuert einmalig zu Beginn von Runde 2 (Bodenphase)
      EMP_WERFER_ZIELE: 15,        // … bis 15 gegnerische Schiffe je lebendem EMP-Werfer
      EMP_WERFER_GRENZE: 5000,     // … nur Schiffstypen mit Grund-Energiehülle ≤ 5.000 (bis Träger/Schlachtschiff, nicht Koloss/Titan)
      PLATTFORM_ZERSTOERER: ["titan"] // FEST (Sandro t27u): Orbitalplattformen kommen nach Angriff zu 100 % wieder (wie OGame-Mond), außer ein überlebendes sehr großes Schiff (Liste, ANNAHME: nur Titan) war dabei
    },

    // ---------- Geologie & Rohölvorkommen (FEST, Nachbesserung 0.7.0) ----------
    // Jeder Planet hat ein bekanntes Rohölvorkommen; die Bohrstation fördert daraus (Förderung = min(Rate, Vorkommen)).
    // Die Geologiestation entdeckt alle 24 h (Echtzeit, offline nachgeholt) ein neues Feld, Größe zufällig im Bereich der Stufe.
    GEOLOGIE: {
      START_VORKOMMEN_HAUPTPLANET: 1000000,   // FEST
      START_VORKOMMEN_ANDERE: 0,              // FEST (andere Planeten später: Geologiestation notwendig)
      FUND_INTERVALL_STUNDEN: 24,             // FEST
      FUND_BEREICH_FEST: [[50000, 100000], [80000, 125000]], // FEST: Stufe 1 und 2 (Minimum, Maximum)
      FUND_WACHSTUM_AB_STUFE_3: 1.25,         // ANNAHME: ab Stufe 3 Minimum und Maximum je Stufe ×1,25
      FUND_RUNDUNG: 1000,                     // ANNAHME: Bereichsgrenzen auf volle 1.000 gerundet
      LOG_MAX: 100                            // ANNAHME: höchstens 100 Einträge im Fund-Log je Planet
    },

    // ---------- Startplätze (FEST, Nachbesserung 0.7.0 – ersetzt A–J / Stufe 1–15) ----------
    // FEST: Startplätze A–Z (26), je 10 Ausbaustufen; Buchstabe X erst baubar, wenn der vorige Buchstabe Stufe 10 hat
    //       UND der Spieler die Mindest-Punktzahl des Buchstabens erreicht; Kapazität = Anzahl gleichzeitig startender Schiffe
    //       (Größe egal); Ziel A10 ≈ 100 Schiffe, alles bis Z10 ≈ 10 Milliarden.
    // ANNAHME: Kapazität je Stufe geometrisch (×≈2,03 je Buchstabe, auf 2 Stellen gerundet), Kosten, Punkteschwellen.
    STARTPLAETZE: {
      BUCHSTABEN: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
      MAX_ANZAHL: 26,
      STUFE_MAX: 10,
      VORGAENGER_STUFE: 10,                   // FEST: vorheriger Buchstabe muss Stufe 10 haben
      // Schiffe je Ausbaustufe (je Buchstabe gleich für alle 10 Stufen) → Kapazität Buchstabe = Stufe · Wert
      KAPAZITAET_JE_STUFE: [10, 20, 41, 84, 170, 350, 710, 1400, 2900, 5900, 12000, 25000, 50000, 100000, 210000, 420000,
        850000, 1700000, 3500000, 7200000, 15000000, 30000000, 60000000, 120000000, 250000000, 510000000],
      KOSTEN: { metall: 800, silizium: 400, rohoel: 200 }, // Stufe 1 von Startplatz A (0.22.0, Sandro pt65u: Kosten ×2, vorher 400/200/100)
      KOSTEN_FAKTOR_STUFE: 1.35,              // je Stufe innerhalb eines Buchstabens
      KOSTEN_FAKTOR_BUCHSTABE: 1.5,           // je weiterem Buchstaben
      // FEST (0.8.0): Startplatz-Bauzeiten deutlich verkürzt, Z Stufe 10 höchstens ~1 Jahr. Faktor 10 ergäbe 376 Tage → 11 gewählt
      // (Z10 ≈ 342 Tage ohne Roboterforschung). Bauzeit = OGame-Bauzeit / 11 (× Roboter-Faktor).
      // 0.22.0: Kosten ×2 → Teiler 11 → 22, damit die Bauzeiten (FEST 0.8.0) unverändert bleiben.
      BAUZEIT_TEILER: 22,
      FREISCHALT_PUNKTE: [0, 75, 200, 400, 600, 1000, 1500, 2500, 4000, 6000, 10000, 15000, 20000, 30000, 40000, 60000,
        100000, 150000, 250000, 300000, 500000, 750000, 1000000, 1500000, 2500000, 4000000],
      // Regel für das Flotten-Kapitel (FEST, noch NICHT umgesetzt): Schiffe, die nicht auf die Startplätze passen, stehen
      // automatisch im Hangar (Lager) – dort bei Angriffen sicher, keine Wahl. Beim Versand sind alle Schiffe sichtbar;
      // gleichzeitig unterwegs dürfen höchstens „Kapazität“ Schiffe sein; Kapazität wird erst nach Landung/Zerstörung frei.
      HANGAR_AKTIV: false
    }
  });
})(typeof globalThis !== "undefined" ? globalThis : this);
