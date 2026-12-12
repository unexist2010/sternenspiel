/*
 * Sternenspiel – Missionen als Aufbau-Tutorial (0.35.0, Sandro t157u; Grundlage docs/pve-missionen.md, Abschnitt A).
 * Eine Kette: immer genau EINE Mission ist aktiv (die erste nicht abgeholte). Eine Mission kann mehrere Ziele haben (alle nötig).
 * Reihenfolge streng nach den echten Abhängigkeiten aus js/data (Gebäude, Forschung.vor, Schiffe/Verteidigung.vor):
 *   Minen → Strom → Rohöl/Kunststoff → Forschungseinrichtung + erste Forschungen → Werft + erstes Schiff → Verteidigung
 *   → Raumflughafen/Frachter → Spionage → Impuls/Astrophysik → Expedition → Kolonie.
 * Ziel-Typen: gebaeude {id, stufe} (höchste Stufe auf irgendeinem eigenen Planeten) · forschung {id, stufe} ·
 *   forschungStart {id} (erforscht ODER gerade in Arbeit) · schiff {id, anzahl} (Planeten + unterwegs) · verteidigung {id, anzahl} ·
 *   startplatz {buchstabe, stufe} · spionage (ein Spionagebericht liegt vor) · expedition (eine Expedition gestartet) · planeten {anzahl}.
 * Belohnung (Sandro t158u: bescheiden): früh nur 1–2 kleine Rohstoffpakete (≈ 10–25 % der Zielkosten ab der vorigen Mission,
 * Test release-0350: ≤ 35 %); ab Werft vereinzelt EINE Einheit: m10 Kleine Drohne, m11 Salvenwerfer, m14 Spionagesonde.
 * belohnung: { <rohstoff>: menge, schiffe: { id: n }, verteidigung: { id: n } } – Belohnung (Rohstoffe + Einheiten) landet auf dem Planeten, für den sie abgeholt wird (0.35.1: eigenes Lager je Planet; Standard Hauptplanet).
 * KEIN Kriegsbanner / Premium (Sandro t157u).
 */
(function (g) {
  "use strict";
  var SS = (g.SS = g.SS || {});
  SS.DATEN = SS.DATEN || {};
  var G = function (id, stufe) { return { typ: "gebaeude", id: id, stufe: stufe }; };
  var F = function (id, stufe) { return { typ: "forschung", id: id, stufe: stufe }; };
  var L = [
    { id: "m01", titel: "Erste Schritte", text: "Jedes Reich beginnt mit Metall und Silizium. Baue deine ersten Minen aus.",
      ziele: [G("metallmine", 2), G("siliziummine", 2)], belohnung: { metall: 60, silizium: 30 } },
    { id: "m02", titel: "Strom fürs Reich", text: "Minen brauchen Strom. Eine Solarfarm liefert ihn ohne laufende Kosten.",
      ziele: [G("solarfarm", 2), G("metallmine", 3)], belohnung: { metall: 80 } },
    { id: "m03", titel: "Förderband", text: "Mehr Minen, mehr Strom – halte beides im Gleichgewicht.",
      ziele: [G("metallmine", 4), G("siliziummine", 3), G("solarfarm", 3)], belohnung: { metall: 100, silizium: 50 } },
    { id: "m04", titel: "Schwarzes Gold", text: "Rohöl treibt Schiffe und Kunststoffwerke an. Die Bohrstation fördert es aus dem Vorkommen deines Planeten.",
      ziele: [G("bohrstation", 2), G("solarfarm", 4)], belohnung: { silizium: 80, rohoel: 30 } },
    { id: "m05", titel: "Kunststoff", text: "Das Kunststoffwerk T1 macht aus Rohöl Kunststoff – gebraucht für spätere Schiffe und Forschungen.",
      ziele: [G("kunststoffwerk_t1", 1), G("bohrstation", 3)], belohnung: { metall: 150, rohoel: 50 } },
    { id: "m06", titel: "Wissen ist Macht", text: "Baue die Forschungseinrichtung und starte deine erste Forschung.",
      ziele: [G("siliziummine", 4), G("forschungseinrichtung", 1), { typ: "forschungStart", id: "energie" }], belohnung: { silizium: 250, rohoel: 100 } },
    { id: "m07", titel: "Grundlagenforschung", text: "Energie- und Computer-Technologie sind die Basis fast aller weiteren Technologien.",
      ziele: [F("energie", 1), F("computer", 1)], belohnung: { silizium: 150, rohoel: 100 } },
    { id: "m08", titel: "Antrieb und Waffen", text: "Für das erste Kampfschiff brauchst du ein Triebwerk und Waffen-Technologie.",
      ziele: [F("verbrennung", 1), F("waffen", 1)], belohnung: { metall: 200, rohoel: 100 } },
    { id: "m09", titel: "Die Werft", text: "In der Werft entstehen deine Schiffe. Mehr Strom hilft beim weiteren Ausbau.",
      ziele: [G("werft", 1), G("solarfarm", 5)], belohnung: { metall: 150, silizium: 80 } },
    { id: "m10", titel: "Erstes Schiff", text: "Baue in der Werft eine Kleine Drohne – dein erstes Kampfschiff.",
      ziele: [{ typ: "schiff", id: "kleine_drohne", anzahl: 1 }], belohnung: { metall: 300, schiffe: { kleine_drohne: 1 } } },
    { id: "m11", titel: "Erste Verteidigung", text: "Salvenwerfer schützen deinen Planeten. Sie entstehen in der Verteidigungswerft.",
      ziele: [G("verteidigungswerft", 1), { typ: "verteidigung", id: "raketenbatterie", anzahl: 2 }], belohnung: { metall: 200, verteidigung: { raketenbatterie: 1 } } },
    { id: "m12", titel: "Startbahn frei", text: "Ohne Raumflughafen und Startplatz hebt kein Schiff ab.",
      ziele: [G("raumflughafen", 1), { typ: "startplatz", buchstabe: "A", stufe: 1 }], belohnung: { metall: 200, silizium: 150 } },
    { id: "m13", titel: "Frachtraum", text: "Der Kleine Frachter transportiert Rohstoffe und birgt Trümmer.",
      ziele: [G("werft", 2), F("verbrennung", 2), { typ: "schiff", id: "kleiner_frachter", anzahl: 1 }], belohnung: { metall: 600, silizium: 400 } },
    { id: "m14", titel: "Augen im All", text: "Spionage-Technologie und eine größere Werft – die Grundlage für Spionagesonden.",
      ziele: [F("spionage", 2), F("verbrennung", 3), G("werft", 3)], belohnung: { silizium: 300, schiffe: { spionagesonde: 1 } } },
    { id: "m15", titel: "Erster Kontakt", text: "Schicke deine Spionagesonde los und spioniere einen fremden Planeten aus (Weltraum → 👁).",
      ziele: [{ typ: "spionage" }], belohnung: { metall: 200, silizium: 200 } },
    { id: "m16", titel: "Impulse", text: "Das Impulstriebwerk bringt größere Schiffe weiter hinaus.",
      ziele: [F("energie", 2), F("verbrennung", 5), F("impuls", 1)], belohnung: { metall: 2000, rohoel: 2000 } },
    { id: "m17", titel: "Sterne deuten", text: "Astrophysik erlaubt Expeditionen und neue Kolonien.",
      ziele: [F("spionage", 4), F("impuls", 3), F("astrophysik", 1)], belohnung: { silizium: 5000, rohoel: 2000 } },
    { id: "m18", titel: "Ins Unbekannte", text: "Schicke eine Flotte auf Expedition – in den Expeditionsraum (Position 13) eines Systems.",
      ziele: [{ typ: "expedition" }], belohnung: { metall: 1000, silizium: 1000 } },
    { id: "m19", titel: "Neue Heimat", text: "Baue ein Kolonieschiff und besiedle einen zweiten Planeten.",
      ziele: [G("werft", 4), { typ: "schiff", id: "kolonieschiff", anzahl: 1 }, { typ: "planeten", anzahl: 2 }], belohnung: { metall: 3000, silizium: 3000 } }
  ];
  L.forEach(function (m) { m.ziele.forEach(Object.freeze); Object.freeze(m.ziele); ["schiffe", "verteidigung"].forEach(function (k) { if (m.belohnung[k]) Object.freeze(m.belohnung[k]); }); Object.freeze(m.belohnung); Object.freeze(m); });
  SS.DATEN.missionen = Object.freeze(L);
  SS.DATEN.missionNachId = function (id) { for (var i = 0; i < L.length; i++) if (L[i].id === id) return L[i]; return null; };
})(typeof globalThis !== "undefined" ? globalThis : this);
