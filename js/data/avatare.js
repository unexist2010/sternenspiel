/*
 * Sternenspiel – Spieler-Avatare (0.35.0, Sandro t160u). 8 Porträts, 4 männlich / 4 weiblich, 256 px + 128 px (klein/).
 * Gespeichert je Spieler als z.avatar (id). Ohne Avatar (alte Spielstände, neue Spieler) → still "m1" (Kommandant).
 * KEINE Auswahl beim Anlegen – geändert wird über den Stift am Porträt in der Übersicht.
 */
(function (g) {
  "use strict";
  var SS = (g.SS = g.SS || {});
  SS.DATEN = SS.DATEN || {};
  var L = [
    { id: "m1", name: "Kommandant" }, { id: "m2", name: "Pilot" }, { id: "m3", name: "Ingenieur" }, { id: "m4", name: "Admiral" },
    { id: "w1", name: "Wissenschaftlerin" }, { id: "w2", name: "Pilotin" }, { id: "w3", name: "Kolonistin" }, { id: "w4", name: "Admiralin" }
  ];
  SS.DATEN.avatare = Object.freeze(L.map(Object.freeze));
  SS.DATEN.AVATAR_STANDARD = "m1";
  SS.DATEN.avatarNachId = function (id) { for (var i = 0; i < L.length; i++) if (L[i].id === id) return SS.DATEN.avatare[i]; return null; };
  SS.DATEN.avatarPfad = function (id, klein) { var a = SS.DATEN.avatarNachId(id) || SS.DATEN.avatare[0]; return "assets/avatare/" + (klein ? "klein/" : "") + a.id + ".webp"; };
})(typeof globalThis !== "undefined" ? globalThis : this);
