/*
 * Sternenspiel – Hauptmenü (0.25.0: Symbolleiste unten).
 * FEST (Sandro): diese Punkte (0.21.0: + Rangliste als 9.) in genau dieser Reihenfolge:
 *   Übersicht, Ressourcen, Anlagen, Forschung, Werft, Verteidigung, Flotte, Weltraum.
 * 0.25.0 (Sandro pt85u): Ressourcen + Anlagen → ein Punkt „Gebäude“ (Sub-Tabs Produktion | Anlagen, Planetenkarte);
 *   das Hauptmenü ist jetzt eine Symbolleiste unten (wie in den Konzeptbildern).
 * Inhalt haben: Übersicht, Ressourcen (Kapitel 1/2), Anlagen (Kapitel 2) und Forschung (Kapitel 3). Alle anderen Seiten zeigen nur
 * Titel + neutralen Platzhalter.
 * Jeder Menüpunkt bzw. einzelne Mechaniken bekommen später eigene Kapitel (docs/KAPITELPLAN.md).
 */
(function (g) {
  "use strict";
  var SS = (g.SS = g.SS || {});
  SS.DATEN = SS.DATEN || {};

  SS.DATEN.PLATZHALTER_TEXT = "Wird in einem eigenen Kapitel ausgearbeitet.";

  SS.DATEN.menue = Object.freeze([
    Object.freeze({ id: "uebersicht",   name: "Übersicht",    platzhalter: false }),
    Object.freeze({ id: "gebaeude",     name: "Gebäude",      platzhalter: false }), // 0.25.0 (Sandro pt85u): Ressourcen + Anlagen zusammengelegt
    Object.freeze({ id: "rohstoffe",    name: "Rohstoffe",    platzhalter: false }), // 0.38.0 (Sandro pt170u): Energiebilanz, Rohstoff-Tabelle, Produktion je Gebäude (Regler)
    Object.freeze({ id: "forschung",    name: "Forschung",    platzhalter: false }),
    Object.freeze({ id: "werft",        name: "Werft",        platzhalter: false }),
    Object.freeze({ id: "verteidigung", name: "Verteidigung", platzhalter: false }),
    Object.freeze({ id: "flotte",       name: "Flotte",       platzhalter: false }),
    Object.freeze({ id: "weltraum",     name: "Weltraum",     platzhalter: false }),
    Object.freeze({ id: "rangliste",    name: "Rangliste",    platzhalter: false }), // 0.21.0 (Sandro pt61u)
    Object.freeze({ id: "nachrichten",  name: "Nachrichten",  platzhalter: false }), // 0.23.0 (Sandro pt67u)
    Object.freeze({ id: "missionen",    name: "Missionen",    platzhalter: false })  // 0.35.0 (Sandro t157u): Missionen als Aufbau-Tutorial
  ]);

  /** 0.25.0: alte Menüpunkte → neue Adresse (alte Links/Lesezeichen bleiben gültig). */
  SS.DATEN.menueAlias = Object.freeze({ ressourcen: "rohstoffe", anlagen: "gebaeude/anlagen" });

  SS.DATEN.menuePunkt = function (id) {
    for (var i = 0; i < SS.DATEN.menue.length; i++) if (SS.DATEN.menue[i].id === id) return SS.DATEN.menue[i];
    return null;
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
