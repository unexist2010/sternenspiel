/*
 * Sternenspiel – Planetenbilder und Raumhintergründe (0.29.0, Sandro pt106u/pt107u).
 * 10 Planetenbilder (assets/planeten/bild/planet-NN.webp 1024×1024 transparent, klein/ 128×128 für die Planetenleiste)
 * und 4 Raumhintergründe (assets/hintergrund/raum/raum-N.webp 1280×720, hd/ 2560×1440).
 * Zuteilung (SS.kern.zustand.bildZuteilen): bei der ersten Besiedelung (auch Heimatplanet) zufällig aus den noch
 * unbenutzten Bildern, danach aus allen 10; Hintergrund unabhängig zufällig. Gespeichert als planet.bild / planet.hintergrund.
 */
(function (g) {
  "use strict";
  var SS = (g.SS = g.SS || {});
  SS.DATEN = SS.DATEN || {};
  var BILDER = [
    { nr: 1, id: "wueste", name: "Wüstenplanet" }, { nr: 2, id: "eis", name: "Eisplanet" }, { nr: 3, id: "ozean", name: "Ozeanwelt" },
    { nr: 4, id: "dschungel", name: "Dschungelplanet" }, { nr: 5, id: "lava", name: "Lavaplanet" }, { nr: 6, id: "gasriese", name: "Gasriese" },
    { nr: 7, id: "giftig", name: "Giftwelt" }, { nr: 8, id: "ringplanet", name: "Ringplanet" }, { nr: 9, id: "kristall", name: "Kristallwelt" },
    { nr: 10, id: "fels", name: "Felswelt" }
  ];
  var HINTERGRUENDE = [{ nr: 1, name: "Violett-Nebel" }, { nr: 2, name: "Türkis-Nebel" }, { nr: 3, name: "Sternenfeld" }, { nr: 4, name: "Glut-Nebel" }];
  function zwei(n) { return (n < 10 ? "0" : "") + n; }
  SS.DATEN.planetenbilder = Object.freeze(BILDER.map(Object.freeze));
  SS.DATEN.raumhintergruende = Object.freeze(HINTERGRUENDE.map(Object.freeze));
  SS.DATEN.planetBildNachNr = function (nr) { return BILDER[(Number(nr) || 1) - 1] || BILDER[0]; };
  /** Pfad zum Planetenbild (klein = 128er Thumb für die Planetenleiste). */
  SS.DATEN.planetBildPfad = function (nr, klein) { nr = BILDER[(Number(nr) || 1) - 1] ? Number(nr) : 1; return "assets/planeten/bild/" + (klein ? "klein/" : "") + "planet-" + zwei(nr) + ".webp"; };
  /** Pfad zum Raumhintergrund (hd = 2560×1440 für große Bildschirme). */
  SS.DATEN.hintergrundPfad = function (nr, hd) { nr = HINTERGRUENDE[(Number(nr) || 1) - 1] ? Number(nr) : 1; return "assets/hintergrund/raum/" + (hd ? "hd/" : "") + "raum-" + nr + ".webp"; };
})(typeof globalThis !== "undefined" ? globalThis : this);
