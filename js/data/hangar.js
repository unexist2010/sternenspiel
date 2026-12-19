/*
 * Sternenspiel – Werft-Hangars (0.40.0, Sandro t184u/t185u/t189u). Reine Daten, DOM-frei.
 *
 * Sechs Hallen (T1–T5, S = Spezial) mit freigegebenen Bildern:
 *   quer    = PC-Bild 1280×720 (assets/hangar/hangar-<tier>.webp)          → Konzept C (Glaskarten unten im Bild)
 *   quadrat = Handy-Bild 1024×1024 (assets/hangar/hangar-<tier>-quadrat.webp) → Konzept 1 (Karten unter dem Bild, gleiche Anordnung)
 * Lage je Schiff in Prozent der Bildbreite/-höhe:
 *   cx = Mitte · oben = Oberkante (Anzahl-Plakette sitzt darüber; schild = abweichende Plakettenhöhe) · boden = Standfläche (Lichtkegel)
 *   hit = Klickfläche [x, y, breite, höhe] · clip = optionaler clip-path der Klickfläche
 * quer: Reihenfolge = von links nach rechts im Bild. quadrat.reihe = Reihenfolge der Karten (zeilenweise wie im Bild).
 * raster (Handy): r2 = 2 Spalten (2×2 / 2 Schiffe), r3 = 3 nebeneinander, r3x2 = 3 Spalten × 2 Zeilen.
 */
(function (g) {
  "use strict";
  var SS = (g.SS = g.SS || {});
  SS.DATEN = SS.DATEN || {};

  function f(o) { Object.keys(o).forEach(function (k) { if (o[k] && typeof o[k] === "object") f(o[k]); }); return Object.freeze(o); }

  SS.DATEN.hangars = f([
    { id: "t1", tab: "T1", name: "Hangar T1", raster: "r2",
      quer: [
        { id: "kleine_drohne",    cx: 13.5, oben: 57, boden: 80, hit: [7, 56, 13, 25] },
        { id: "kleiner_frachter", cx: 33,   oben: 53, boden: 80, hit: [25, 52, 16, 28] },
        { id: "mittlere_drohne",  cx: 56,   oben: 57, boden: 80, hit: [46, 56, 20, 25] },
        { id: "schwere_drohne",   cx: 80.5, oben: 49, boden: 83, hit: [67, 48, 27, 35] }],
      quadrat: { reihe: ["kleiner_frachter", "mittlere_drohne", "kleine_drohne", "schwere_drohne"], lage: {
        kleiner_frachter: { cx: 32, oben: 36, boden: 50, hit: [19, 35, 27, 17] },
        mittlere_drohne:  { cx: 64, oben: 36, boden: 51, hit: [52, 35, 26, 18] },
        kleine_drohne:    { cx: 26, oben: 55, schild: 62, boden: 80, hit: [8, 53, 32, 30] },
        schwere_drohne:   { cx: 71, oben: 56, schild: 63, boden: 83, hit: [50, 54, 40, 32] } } } },
    { id: "t2", tab: "T2", name: "Hangar T2", raster: "r2",
      quer: [
        { id: "korvette",           cx: 15.5, oben: 49, boden: 71, hit: [4, 48, 23, 24] },
        { id: "mittlerer_frachter", cx: 37.5, oben: 49, boden: 70, hit: [28, 48, 19, 23] },
        { id: "fregatte",           cx: 60.5, oben: 47, boden: 74, hit: [51, 46, 19, 29] },
        { id: "zerstoerer",         cx: 83,   oben: 45, boden: 77, hit: [70, 44, 28, 34] }],
      quadrat: { reihe: ["mittlerer_frachter", "fregatte", "korvette", "zerstoerer"], lage: {
        mittlerer_frachter: { cx: 33, oben: 37, boden: 50, hit: [19, 36, 28, 16] },
        fregatte:           { cx: 67, oben: 35.5, boden: 50, hit: [54, 35, 27, 16] },
        korvette:           { cx: 22, oben: 54, schild: 60, boden: 80, hit: [1, 53, 46, 37] },
        zerstoerer:         { cx: 78, oben: 52, schild: 60, boden: 78, hit: [53, 51.5, 47, 47.5] } } } },
    { id: "t3", tab: "T3", name: "Hangar T3", raster: "r2",
      quer: [
        { id: "kreuzer",          cx: 16.5, oben: 42, boden: 83, hit: [6, 41, 21, 43] },
        { id: "grosser_frachter", cx: 37.5, oben: 53, boden: 80, hit: [30, 52, 15, 29] },
        { id: "bomber",           cx: 59,   oben: 51, boden: 82, hit: [49, 50, 20, 33] },
        { id: "schlachtkreuzer",  cx: 83.5, oben: 46, boden: 86, hit: [70, 45, 27, 42] }],
      quadrat: { reihe: ["grosser_frachter", "bomber", "kreuzer", "schlachtkreuzer"], lage: {
        grosser_frachter: { cx: 33, oben: 38, boden: 50, hit: [19, 37, 27, 13] },
        bomber:           { cx: 65, oben: 37, boden: 49, hit: [52, 36, 27, 15] },
        kreuzer:          { cx: 20, oben: 46, schild: 63, boden: 86, hit: [0, 50, 46, 40], clip: "polygon(41% 0, 100% 0, 100% 100%, 0 100%, 0 22%, 41% 22%)" },
        schlachtkreuzer:  { cx: 74, oben: 53, schild: 61, boden: 90, hit: [52, 51, 48, 49] } } } },
    { id: "t4", tab: "T4", name: "Hangar T4", raster: "r3",
      quer: [
        { id: "schlachtschiff",    cx: 19,   oben: 46, boden: 74, hit: [4, 45, 30, 30] },
        { id: "traeger",           cx: 47,   oben: 51, boden: 74, hit: [34, 50, 27, 25] },
        { id: "massengutfrachter", cx: 78.5, oben: 47, boden: 71, hit: [63, 46, 31, 26] }],
      quadrat: { reihe: ["traeger", "schlachtschiff", "massengutfrachter"], lage: {
        traeger:           { cx: 17, oben: 43, boden: 57, hit: [0, 41, 38, 22] },
        schlachtschiff:    { cx: 50, oben: 41, boden: 58, hit: [38, 40, 25, 23] },
        massengutfrachter: { cx: 82, oben: 39, boden: 55, hit: [63, 38, 37, 22] } } } },
    { id: "t5", tab: "T5", name: "Hangar T5", raster: "r2",
      quer: [
        { id: "koloss", cx: 24, oben: 44, boden: 77, hit: [6, 43, 37, 35] },
        { id: "titan",  cx: 73, oben: 28, boden: 79, hit: [52, 27, 43, 53] }],
      quadrat: { reihe: ["koloss", "titan"], lage: {
        koloss: { cx: 23, oben: 36, boden: 66, hit: [0, 35, 49, 35] },
        titan:  { cx: 75, oben: 26, boden: 72, hit: [49, 25, 51, 50] } } } },
    { id: "ts", tab: "S", name: "Hangar S · Spezial", raster: "r3x2", hell: true,
      quer: [
        { id: "spionagesonde",    cx: 6.5,  oben: 59, boden: 71, hit: [2.5, 58, 8, 14] },
        { id: "solarsatellit",    cx: 17.5, oben: 55, boden: 72, hit: [9, 54, 17, 18] },
        { id: "treibstofftanker", cx: 34,   oben: 51, boden: 72, hit: [25.5, 50, 17, 22] },
        { id: "wracksammler",     cx: 50,   oben: 50, boden: 75, hit: [43, 49, 14, 26] },
        { id: "bodensammler",     cx: 67,   oben: 45, boden: 75, hit: [59, 44, 16, 31] },
        { id: "kolonieschiff",    cx: 87.5, oben: 50, boden: 74, hit: [76.5, 49, 22, 25] }],
      quadrat: { reihe: ["spionagesonde", "solarsatellit", "treibstofftanker", "wracksammler", "bodensammler", "kolonieschiff"], lage: {
        spionagesonde:    { cx: 26, oben: 45.5, boden: 53, hit: [16, 44, 19, 10.5] },
        solarsatellit:    { cx: 50, oben: 42, boden: 54, hit: [36.5, 41, 26, 13.5] },
        treibstofftanker: { cx: 76, oben: 42, boden: 57, hit: [66, 41, 30, 17] },
        wracksammler:     { cx: 19, oben: 56, schild: 64, boden: 81, hit: [3, 55.5, 32, 28] },
        bodensammler:     { cx: 49, oben: 55, schild: 62, boden: 82, hit: [35.5, 55, 27.5, 29] },
        kolonieschiff:    { cx: 82, oben: 59, schild: 65, boden: 80, hit: [65.5, 58.5, 34.5, 24] } } } }
  ]);
  /** Trennstellen (weiches Trennzeichen) für lange Namen auf schmalen Karten (Handy 3 Spalten, PC Spezialhalle). */
  SS.DATEN.hangarTrennung = f({
    kleine_drohne: "Kleine Drohne", schwere_drohne: "Schwere Drohne", mittlere_drohne: "Mittlere Drohne",
    schlachtschiff: "Schlacht\u00adschiff", schlachtkreuzer: "Schlacht\u00adkreuzer", massengutfrachter: "Massengut\u00adfrachter",
    treibstofftanker: "Treibstoff\u00adtanker", spionagesonde: "Spionage\u00adsonde", wracksammler: "Wrack\u00adsammler",
    bodensammler: "Boden\u00adsammler", kolonieschiff: "Kolonie\u00adschiff", solarsatellit: "Solar\u00adsatellit", traeger: "Träger",
    raketenbatterie: "Salven\u00adwerfer", ionengeschuetz: "Ionen-\u00adGeschütz", antimateriekanone: "Antimaterie-\u00adKanone",
    schildkuppel: "Schild\u00adkuppel", festungsschild: "Festungs\u00adschild", orbitalverteidigungsplattform: "Orbital\u00adplattform"
  });
  SS.DATEN.hangarNachId = function (id) { return SS.DATEN.hangars.filter(function (x) { return x.id === id; })[0] || null; };
  /** Hangar, in dem ein Schiff steht (oder null). */
  SS.DATEN.hangarFuerSchiff = function (schiffId) {
    return SS.DATEN.hangars.filter(function (x) { return x.quer.some(function (s) { return s.id === schiffId; }); })[0] || null;
  };
  SS.DATEN.hangarBild = function (h, quadrat) { return "assets/hangar/hangar-" + h.id + (quadrat ? "-quadrat" : "") + ".webp"; };

  // 0.41.0 (Sandro t193u): Verteidigungs-Stellungen (D1, D2, S) – PC 1280×720 (Konzept C), Handy 1024×1024 (Konzept 1).
  SS.DATEN.verteidigungHangars = f([
    { id: "d1", tab: "D1", name: "Leichte Verteidigung", raster: "r2",
      quer: [
        { id: "ionengeschuetz",  cx: 21, oben: 51, boden: 89, hit: [2, 53, 39, 36] },
        { id: "raketenbatterie", cx: 26, oben: 13, boden: 41, hit: [12, 16, 27, 25] },
        { id: "laserturm",       cx: 71, oben: 16, boden: 41, hit: [58, 19, 27, 22] },
        { id: "pulslaser",       cx: 75, oben: 51, boden: 89, hit: [56, 53, 41, 36] }],
      quadrat: { reihe: ["raketenbatterie", "laserturm", "ionengeschuetz", "pulslaser"], lage: {
        raketenbatterie: { cx: 24, oben: 16, boden: 39, hit: [5, 19, 36, 20] },
        laserturm:       { cx: 76, oben: 18, boden: 39, hit: [58, 21, 36, 18] },
        ionengeschuetz:  { cx: 22, oben: 52, boden: 83, hit: [1, 55, 44, 28] },
        pulslaser:       { cx: 76, oben: 52, boden: 83, hit: [55, 55, 44, 28] } } } },
    { id: "d2", tab: "D2", name: "Schwere Verteidigung", raster: "r2",
      quer: [
        { id: "plasmaturm",        cx: 22, oben: 48, boden: 89, hit: [1, 52, 41, 37] },
        { id: "magnetkanone",      cx: 31, oben: 10, boden: 37, hit: [18, 12, 29, 25] },
        { id: "antimateriekanone", cx: 67, oben: 7,  boden: 36, hit: [55, 9, 23, 27] },
        { id: "empwerfer",         cx: 75, oben: 36, boden: 89, hit: [55, 39, 43, 50] }],
      quadrat: { reihe: ["magnetkanone", "antimateriekanone", "plasmaturm", "empwerfer"], lage: {
        magnetkanone:      { cx: 30, oben: 15, boden: 38, hit: [10, 18, 38, 20] },
        antimateriekanone: { cx: 73, oben: 11, boden: 38, hit: [55, 14, 33, 24] },
        plasmaturm:        { cx: 21, oben: 53, boden: 86, hit: [1, 56, 43, 30] },
        empwerfer:         { cx: 74, oben: 44, boden: 87, hit: [49, 47, 50, 40] } } } },
    { id: "s", tab: "S", name: "Spezial", raster: "r3",
      quer: [
        { id: "schildkuppel",                  cx: 25, oben: 43, boden: 70, hit: [15, 46, 21, 24] },
        { id: "orbitalverteidigungsplattform", cx: 49, oben: 13, boden: 35, hit: [37, 16, 25, 19] },
        { id: "festungsschild",                cx: 70, oben: 32, boden: 72, hit: [51, 36, 39, 36] }],
      quadrat: { reihe: ["schildkuppel", "orbitalverteidigungsplattform", "festungsschild"], lage: {
        schildkuppel:                  { cx: 23, oben: 46, boden: 68, hit: [10, 49, 25, 19] },
        orbitalverteidigungsplattform: { cx: 50, oben: 21, boden: 40, hit: [34, 24, 33, 16] },
        festungsschild:                { cx: 74, oben: 38, boden: 70, hit: [52, 41, 45, 29] } } } }
  ]);
  SS.DATEN.verteidigungHangarNachId = function (id) { return SS.DATEN.verteidigungHangars.filter(function (x) { return x.id === id; })[0] || null; };
  SS.DATEN.verteidigungHangarBild = function (h, quadrat) { return "assets/hangar/verteidigung-" + h.id + (quadrat ? "-quadrat" : "") + ".webp"; };
})(typeof globalThis !== "undefined" ? globalThis : this);
