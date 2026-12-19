/*
 * Sternenspiel – Verteidigungsanlagen (Kapitel 5 „Verteidigung“, 0.12.0). ALLE Verteidigungswerte zentral hier.
 *
 * FEST (Sandro 2026-10-31): Rollen/Namen – Salvenwerfer (id raketenbatterie), Laser-Turm, Puls-Laser, Railgun-Turm (id magnetkanone), Ionen-Geschütz,
 *   Plasma-Turm, Schildkuppel, Festungsschild; Bau über die Verteidigungswerft;
 *   Orbitalverteidigungsplattform ist KEIN Schiff mehr, sondern Verteidigung (Phase Orbit), 6 Stufenbilder bleiben.
 *   0.33.2 (Sandro pt133u/pt135u): Maschinen-Nest entfernt (9 Anlagen); Anzeigename Raketenbatterie → Salvenwerfer (id bleibt raketenbatterie). Waffentyp gatling bleibt bei Schiffen.
 *   0.33.3 (Sandro pt141u): finale Bilder der 8 Bodenanlagen (assets/verteidigung/<id>.png, 400×400); Schildkuppel = kleine Kolonie-Kuppel, Festungsschild = große Kuppel.
 *   Zwei Hüllen je Anlage: Metallhülle + Energiehülle.
 * ANNAHME (Sandro prüft – OFFENE-PUNKTE Frage 21): alle Kosten, Angriffswerte, Energiehüllen, Waffenanteile, Voraussetzungen,
 *   Höchstanzahl der Schilde (je 1) und die Wirkung der Schilde als gemeinsamer Planetenschild.
 *
 * Felder:
 *  phase        boden | orbit   – in welcher Kampfphase die Anlage kämpft
 *  kosten       je Einheit
 *  waffen       { waffentyp: Anteil } (Summe 1, leer = unbewaffnet)
 *  angriff      Grundangriff je Einheit
 *  energie      Energiehülle je Einheit (Grund, + Schildtechnik)
 *  Metallhülle  = (Metall + Silizium) / 10 × Hüllenfaktor (berechnet, + Panzerung)
 *  huelle       leichtmetall | verbund (Faktor wie bei Schiffen)
 *  schutzschild true → kein Ziel, sondern gemeinsamer Planetenschild: fängt Boden-Schaden ab, bis er zusammenbricht
 *  max          Höchstanzahl je Planet (Schilde: 1)
 *  vor          { verteidigungswerft: Stufe, forschung: [{ id, stufe }] }
 */
(function (g) {
  "use strict";
  var SS = (g.SS = g.SS || {});
  SS.DATEN = SS.DATEN || {};
  SS.DATEN.VERTEIDIGUNG_ANZAHL_SOLL = 11; // 10 Boden (0.41.0: + Antimaterie-Kanone, EMP-Werfer) + Orbitalverteidigungsplattform

  SS.DATEN.verteidigungGruppen = Object.freeze([
    { id: "geschuetz", name: "Bodengeschütze" },
    { id: "schild", name: "Schutzschilde" },
    { id: "orbit", name: "Orbitalverteidigung" }
  ].map(Object.freeze));

  var V = function (id, st) { return { id: id, stufe: st }; };
  var L = [
    { id: "raketenbatterie", name: "Salvenwerfer", gruppe: "geschuetz", phase: "boden", kosten: { metall: 2000 },
      huelle: "leichtmetall", waffen: { raketen: 1 }, angriff: 40, energie: 0,
      vor: { verteidigungswerft: 1, forschung: [] },
      beschreibung: "Feuert Salven kleiner Raketen – zerlegt Metallhüllen.",
      info: "Günstigste Anlage. Gegen Energiehüllen fast wirkungslos, nach deren Zusammenbruch sehr stark." },
    { id: "laserturm", name: "Laser-Turm", gruppe: "geschuetz", phase: "boden", kosten: { metall: 1500, silizium: 500 },
      huelle: "leichtmetall", waffen: { laser: 1 }, angriff: 130, energie: 50,
      vor: { verteidigungswerft: 2, forschung: [V("energie", 1), V("laser", 3)] },
      beschreibung: "Leichter Laser – knackt Energiehüllen.",
      info: "Leichter Laser gegen leichte Energiehüllen. Gegen reine Metallschiffe (Drohnen) nahezu wirkungslos." },
    { id: "pulslaser", name: "Puls-Laser", gruppe: "geschuetz", phase: "boden", kosten: { metall: 6000, silizium: 2000 },
      huelle: "leichtmetall", waffen: { laser: 0.7, ionen: 0.3 }, angriff: 550, energie: 200,
      vor: { verteidigungswerft: 4, forschung: [V("energie", 3), V("laser", 6)] },
      beschreibung: "Schwerer Laser mit Impulsanteil.",
      info: "Schwerer Impulslaser. Stark gegen Energiehüllen mittlerer Schiffe." },
    { id: "magnetkanone", name: "Railgun-Turm", gruppe: "geschuetz", phase: "boden", kosten: { metall: 20000, silizium: 15000, rohoel: 2000 },
      huelle: "leichtmetall", waffen: { railgun: 1 }, angriff: 500, energie: 800,
      vor: { verteidigungswerft: 6, forschung: [V("energie", 6), V("waffen", 3), V("schild", 1)] },
      beschreibung: "Railgun – ignoriert die Energiehülle, stark gegen Metall.",
      info: "Schweres kinetisches Geschütz. Einzelschuss geht durch die Energiehülle direkt auf die Metallhülle." },
    { id: "ionengeschuetz", name: "Ionen-Geschütz", gruppe: "geschuetz", phase: "boden", kosten: { metall: 5000, silizium: 3000 },
      huelle: "leichtmetall", waffen: { ionen: 1 }, angriff: 650, energie: 500,
      vor: { verteidigungswerft: 4, forschung: [V("ionen", 4)] },
      beschreibung: "Zerlegt Energiehüllen, starke eigene Energiehülle.",
      info: "Starkes Ionengeschütz. Konter gegen Schildflotten – gegen reine Metallhüllen schwach." },
    { id: "plasmaturm", name: "Plasma-Turm", gruppe: "geschuetz", phase: "boden", kosten: { metall: 50000, silizium: 50000, rohoel: 30000 },
      huelle: "leichtmetall", waffen: { plasma: 1 }, angriff: 2200, energie: 2500,
      vor: { verteidigungswerft: 8, forschung: [V("plasma", 7)] },
      beschreibung: "Stärkste Bodenwaffe – ausgewogen gegen beide Hüllen.",
      info: "Schweres Plasmageschütz – ausgewogene Zerstörungskraft gegen Energie- und Metallhüllen." },
    { id: "antimateriekanone", name: "Antimaterie-Kanone", gruppe: "geschuetz", phase: "boden",
      kosten: { metall: 180000, silizium: 150000, rohoel: 90000, kunststoff_t3: 1500 },
      huelle: "verbund", waffen: { plasma: 1 }, angriff: 14000, energie: 6000,
      ignoriertEnergie: true, zielPrioritaet: "groesste",
      vor: { verteidigungswerft: 10, forschung: [V("plasma", 9), V("waffen", 8), V("energie", 10)] },
      beschreibung: "Schwerstes Bodengeschütz – zielt auf Großkampfschiffe und durchschlägt Energiehüllen.",
      info: "Zielt immer zuerst auf die größten lebenden gegnerischen Schiffe (Titan → Koloss → Schlachtschiff …) und ignoriert wie die Railgun die Energiehülle direkt auf die Metallhülle. Verwendet derzeit Kunststoff T3 statt Antimaterie, bis Antimaterie im Spiel produziert werden kann." },
    { id: "empwerfer", name: "EMP-Werfer", gruppe: "geschuetz", phase: "boden",
      kosten: { metall: 60000, silizium: 80000, rohoel: 25000, kunststoff_t2: 1500 },
      huelle: "verbund", waffen: {}, angriff: 0, energie: 3000, empWerfer: true,
      vor: { verteidigungswerft: 8, forschung: [V("ionen", 8), V("energie", 8)] },
      beschreibung: "Legt in Runde 2 die Energiehüllen gegnerischer Schiffe bis 5.000 Schild lahm.",
      info: "Kein regulärer Angriff. Überlebt mindestens ein EMP-Werfer Runde 1 der Bodenphase, feuert er zu Beginn von Runde 2 einmalig pro Gefecht: je lebendem EMP-Werfer wird die Energiehülle von bis zu 15 gegnerischen Schiffen (Grund-Energiehülle ≤ 5.000, größte zuerst – bis Träger/Schlachtschiff, nicht Koloss/Titan) für Runde 2 auf 0 gesetzt. Zu Beginn von Runde 3 laden sich die Schilde der betroffenen überlebenden Schiffe normal wieder auf." },
    { id: "schildkuppel", name: "Schildkuppel", gruppe: "schild", phase: "boden", kosten: { metall: 10000, silizium: 10000 },
      huelle: "leichtmetall", waffen: {}, angriff: 0, energie: 2000, schutzschild: true, max: 1,
      vor: { verteidigungswerft: 1, forschung: [V("schild", 2)] },
      beschreibung: "Kleiner Planetenschild – höchstens 1.",
      info: "Kein Ziel: fängt als gemeinsamer Planetenschild Schaden an der Bodenverteidigung ab, bis er zusammenbricht. Aktiviert sich bei Angriff automatisch (Solo-Regel, ANNAHME)." },
    { id: "festungsschild", name: "Festungsschild", gruppe: "schild", phase: "boden", kosten: { metall: 50000, silizium: 50000 },
      huelle: "leichtmetall", waffen: {}, angriff: 0, energie: 10000, schutzschild: true, max: 1,
      vor: { verteidigungswerft: 6, forschung: [V("schild", 6)] },
      beschreibung: "Großer Planetenschild – höchstens 1.",
      info: "Wie die Schildkuppel, fünffache Stärke. Beide Schilde addieren sich." },
    { id: "orbitalverteidigungsplattform", name: "Orbitalverteidigungsplattform", gruppe: "orbit", phase: "orbit",
      kosten: { metall: 100000, silizium: 60000, rohoel: 20000, kunststoff_t2: 1000, kunststoff_t3: 500 },
      huelle: "verbund", waffen: { ionen: 0.5, railgun: 0.5 }, angriff: 2000, energie: 5000,
      waffenslots: { anzahl: 2, mehrAb: { forschung: "computer", stufe: 10, anzahl: 3 }, erlaubt: ["ionen", "plasma", "raketen", "laser", "railgun", "gatling"] },
      sondenabwehr: { forschung: [V("spionage", 12), V("computer", 12)], chanceJeStufe: 0.05, max: 0.9 },
      vor: { verteidigungswerft: 8, forschung: [V("schild", 6), V("ionen", 5), V("computer", 6)] },
      beschreibung: "Kämpft in Phase 1 im Orbit zusammen mit der Flotte.",
      info: "Seit 0.12.0 Verteidigung statt Schiff (zählt nicht mehr zu den Schiffen). Begrenzte Waffenslots: 2, ab Computer 10 drei Freie Bestückung folgt später; jetzt fest 50 % Ionen / 50 % Railgun (ANNAHME)." }
  ];
  var PNG_FREIGEGEBEN = { raketenbatterie: 1, laserturm: 1, pulslaser: 1, magnetkanone: 1, ionengeschuetz: 1, plasmaturm: 1, antimateriekanone: 1, empwerfer: 1, schildkuppel: 1, festungsschild: 1 };
  SS.DATEN.verteidigungPngFreigegeben = Object.freeze(Object.keys(PNG_FREIGEGEBEN));
  L.forEach(function (d) {
    // 0.33.3 (Sandro pt141u): die 8 Bodenanlagen haben fertige PNG-Bilder (400×400 wie die Schiffe); Orbitalplattform bleibt bei den Stufenbildern (schiffe.js).
    d.bild = d.id === "orbitalverteidigungsplattform" ? "assets/schiffe/orbitalverteidigungsplattform.svg" : "assets/verteidigung/" + d.id + (PNG_FREIGEGEBEN[d.id] ? ".png" : ".svg");
    Object.freeze(d.kosten); Object.freeze(d.waffen); Object.freeze(d.vor.forschung); Object.freeze(d.vor); Object.freeze(d);
  });
  SS.DATEN.verteidigung = Object.freeze(L);
  SS.DATEN.verteidigungIds = Object.freeze(L.map(function (d) { return d.id; }));
  SS.DATEN.verteidigungNachId = function (id) { for (var i = 0; i < L.length; i++) if (L[i].id === id) return L[i]; return null; };
  // 0.33.2 (Sandro pt133u/pt135u): Maschinen-Nest entfernt. Alte Bestände (Planet, KI/NPC, Spionageberichte) werden 1:1 zu Salvenwerfern (id raketenbatterie, dazuaddiert). Offene Bauaufträge werden voll erstattet.
  SS.DATEN.entfernteVerteidigung = Object.freeze({ maschinennest: Object.freeze({ zu: "raketenbatterie", name: "Maschinen-Nest" }) });
  /** Wandelt entfernte Verteidigungs-IDs in einer Zuordnung { id: Anzahl } um (verändert das Objekt; idempotent, 1:1 dazuaddiert). → Anzahl der umgewandelten alten Anlagen */
  SS.DATEN.ersetzeEntfernteVerteidigung = function (o) {
    var weg = 0;
    if (!o || typeof o !== "object") return 0;
    Object.keys(SS.DATEN.entfernteVerteidigung).forEach(function (id) {
      var n = Math.floor(Number(o[id]) || 0), e = SS.DATEN.entfernteVerteidigung[id];
      if (id in o) delete o[id];
      if (n <= 0) return;
      weg += n; o[e.zu] = (Math.floor(Number(o[e.zu]) || 0)) + n;
    });
    return weg;
  };
  SS.DATEN.verteidigungName = function (id) {
    var d = SS.DATEN.verteidigungNachId(id);
    if (d) return d.name;
    var e = SS.DATEN.entfernteVerteidigung && SS.DATEN.entfernteVerteidigung[id];
    return e ? e.name : id;
  };
  /** Bild je Anzahl (Orbitalplattform: 6 Stufenbilder aus schiffe.js). */
  SS.DATEN.verteidigungBild = function (d, anzahl) { return SS.DATEN.schiffBild ? SS.DATEN.schiffBild(d, anzahl) : d.bild; };
})(typeof globalThis !== "undefined" ? globalThis : this);
