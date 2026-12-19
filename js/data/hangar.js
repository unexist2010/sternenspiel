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
        { id: "kleine_drohne",    cx: 13.5, oben: 57, boden: 80, hit: [7, 56, 13, 25], plane: [6.6, 56.4, 14.0, 21.2] },
        { id: "kleiner_frachter", cx: 33,   oben: 53, boden: 80, hit: [25, 52, 16, 28], plane: [24.7, 50.7, 17.0, 30.5] },
        { id: "mittlere_drohne",  cx: 56,   oben: 57, boden: 80, hit: [46, 56, 20, 25], plane: [46.0, 56.1, 21.2, 24.5] },
        { id: "schwere_drohne",   cx: 80.5, oben: 49, boden: 83, hit: [67, 48, 27, 35], plane: [66.5, 48.7, 28.4, 32.7] }],
      quadrat: { reihe: ["kleiner_frachter", "mittlere_drohne", "kleine_drohne", "schwere_drohne"], lage: {
        kleiner_frachter: { cx: 32, oben: 36, boden: 50, hit: [19, 35, 27, 17] },
        mittlere_drohne:  { cx: 64, oben: 36, boden: 51, hit: [52, 35, 26, 18] },
        kleine_drohne:    { cx: 26, oben: 55, schild: 62, boden: 80, hit: [8, 53, 32, 30] },
        schwere_drohne:   { cx: 71, oben: 56, schild: 63, boden: 83, hit: [50, 54, 40, 32] } } } },
    { id: "t2", tab: "T2", name: "Hangar T2", raster: "r2",
      quer: [
        { id: "korvette",           cx: 15.5, oben: 49, boden: 71, hit: [4, 48, 23, 24], plane: [3.6, 46.7, 25.4, 26.1] },
        { id: "mittlerer_frachter", cx: 37.5, oben: 49, boden: 70, hit: [28, 48, 19, 23], plane: [28.0, 48.4, 19.9, 21.9] },
        { id: "fregatte",           cx: 60.5, oben: 47, boden: 74, hit: [51, 46, 19, 29], plane: [50.5, 45.9, 19.6, 27.7] },
        { id: "zerstoerer",         cx: 83,   oben: 45, boden: 77, hit: [70, 44, 28, 34], plane: [67.9, 43.7, 30.9, 33.1] }],
      quadrat: { reihe: ["mittlerer_frachter", "fregatte", "korvette", "zerstoerer"], lage: {
        mittlerer_frachter: { cx: 33, oben: 37, boden: 50, hit: [19, 36, 28, 16] },
        fregatte:           { cx: 67, oben: 35.5, boden: 50, hit: [54, 35, 27, 16] },
        korvette:           { cx: 22, oben: 54, schild: 60, boden: 80, hit: [1, 53, 46, 37] },
        zerstoerer:         { cx: 78, oben: 52, schild: 60, boden: 78, hit: [53, 51.5, 47, 47.5] } } } },
    { id: "t3", tab: "T3", name: "Hangar T3", raster: "r2",
      quer: [
        { id: "kreuzer",          cx: 18, oben: 35, boden: 74, hit: [7, 37, 21, 37], plane: [7.5, 34.1, 22.4, 41.2] },
        { id: "grosser_frachter", cx: 38, oben: 45, boden: 72, hit: [30, 47, 16, 26], plane: [30.8, 46.8, 15.3, 26.6] },
        { id: "bomber",           cx: 59, oben: 43, boden: 73, hit: [49, 45, 18, 29], plane: [49.4, 45.2, 19.0, 28.7] },
        { id: "schlachtkreuzer",  cx: 81, oben: 39, boden: 75, hit: [68, 41, 26, 35], plane: [66.7, 39.0, 28.4, 37.1] }],
      quadrat: { reihe: ["grosser_frachter", "bomber", "kreuzer", "schlachtkreuzer"], lage: {
        grosser_frachter: { cx: 33, oben: 38, boden: 50, hit: [19, 37, 27, 13] },
        bomber:           { cx: 65, oben: 37, boden: 49, hit: [52, 36, 27, 15] },
        kreuzer:          { cx: 20, oben: 46, schild: 63, boden: 86, hit: [0, 50, 46, 40], clip: "polygon(41% 0, 100% 0, 100% 100%, 0 100%, 0 22%, 41% 22%)" },
        schlachtkreuzer:  { cx: 74, oben: 53, schild: 61, boden: 90, hit: [52, 51, 48, 49] } } } },
    { id: "t4", tab: "T4", name: "Hangar T4", raster: "r3",
      quer: [
        { id: "schlachtschiff",    cx: 19,   oben: 46, boden: 74, hit: [4, 45, 30, 30], plane: [3.1, 43.9, 33.6, 30.2] },
        { id: "traeger",           cx: 47,   oben: 51, boden: 74, hit: [34, 50, 27, 25], plane: [32.5, 49.5, 31.1, 22.9] },
        { id: "massengutfrachter", cx: 78.5, oben: 47, boden: 71, hit: [63, 46, 31, 26], plane: [62.1, 44.1, 34.0, 30.3] }],
      quadrat: { reihe: ["traeger", "schlachtschiff", "massengutfrachter"], lage: {
        traeger:           { cx: 17, oben: 43, boden: 57, hit: [0, 41, 38, 22] },
        schlachtschiff:    { cx: 50, oben: 41, boden: 58, hit: [38, 40, 25, 23] },
        massengutfrachter: { cx: 82, oben: 39, boden: 55, hit: [63, 38, 37, 22] } } } },
    { id: "t5", tab: "T5", name: "Hangar T5", raster: "r2",
      quer: [
        { id: "koloss", cx: 24, oben: 26, boden: 70, hit: [5, 28, 38, 43], plane: [3.6, 20.5, 42.6, 50.9] },
        { id: "titan",  cx: 73, oben: 12, boden: 70, hit: [51, 14, 44, 57], plane: [50.8, 9.0, 46.3, 62.9] }],
      quadrat: { reihe: ["koloss", "titan"], lage: {
        koloss: { cx: 23, oben: 36, boden: 66, hit: [0, 35, 49, 35] },
        titan:  { cx: 75, oben: 26, boden: 72, hit: [49, 25, 51, 50] } } } },
    { id: "ts", tab: "S", name: "Spezial-Hangar", raster: "r3x2", hell: true,
      quer: [
        { id: "spionagesonde",    cx: 6.5,  oben: 59, boden: 71, hit: [2.5, 58, 8, 14], plane: [3.5, 57.0, 5.8, 14.9] },
        { id: "solarsatellit",    cx: 17.5, oben: 55, boden: 72, hit: [9, 54, 17, 18], plane: [8.2, 54.4, 19.1, 16.4] },
        { id: "treibstofftanker", cx: 34,   oben: 51, boden: 72, hit: [25.5, 50, 17, 22], plane: [25.5, 49.0, 18.2, 23.2] },
        { id: "wracksammler",     cx: 50,   oben: 50, boden: 75, hit: [43, 49, 14, 26], plane: [42.9, 49.0, 14.3, 25.7] },
        { id: "bodensammler",     cx: 67,   oben: 45, boden: 75, hit: [59, 44, 16, 31], plane: [58.5, 43.7, 17.0, 31.9] },
        { id: "kolonieschiff",    cx: 87.5, oben: 50, boden: 74, hit: [76.5, 49, 22, 25], plane: [76.1, 48.8, 23.5, 24.3] }],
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
        { id: "ionengeschuetz",  cx: 25, oben: 43, boden: 73, hit: [9, 45, 34, 29], plane: [8.7, 37.4, 35.9, 42.9] },
        { id: "raketenbatterie", cx: 29, oben: 13, boden: 33, hit: [17, 15, 23, 19], plane: [16.6, 12.4, 25.3, 23.0] },
        { id: "laserturm",       cx: 69, oben: 14, boden: 33, hit: [57, 16, 24, 18], plane: [55.3, 10.1, 28.2, 27.2] },
        { id: "pulslaser",       cx: 72, oben: 43, boden: 74, hit: [55, 45, 36, 30], plane: [54.4, 40.4, 37.6, 38.1] }],
      quadrat: { reihe: ["raketenbatterie", "laserturm", "ionengeschuetz", "pulslaser"], lage: {
        raketenbatterie: { cx: 24, oben: 16, boden: 39, hit: [5, 19, 36, 20] },
        laserturm:       { cx: 76, oben: 18, boden: 39, hit: [58, 21, 36, 18] },
        ionengeschuetz:  { cx: 22, oben: 52, boden: 83, hit: [1, 55, 44, 28] },
        pulslaser:       { cx: 76, oben: 52, boden: 83, hit: [55, 55, 44, 28] } } } },
    { id: "d2", tab: "D2", name: "Schwere Verteidigung", raster: "r2",
      quer: [
        { id: "plasmaturm",        cx: 25, oben: 45, boden: 78, hit: [7, 47, 36, 32], plane: [5.7, 43.3, 39.4, 39.4] },
        { id: "magnetkanone",      cx: 33, oben: 11, boden: 33, hit: [21, 13, 25, 21], plane: [20.1, 12.0, 27.4, 23.4] },
        { id: "antimateriekanone", cx: 65, oben: 8,  boden: 33, hit: [53, 10, 21, 24], plane: [52.9, 8.3, 21.4, 28.9] },
        { id: "empwerfer",         cx: 72, oben: 34, boden: 78, hit: [54, 36, 38, 43], plane: [50.8, 27.7, 44.8, 56.8] }],
      quadrat: { reihe: ["magnetkanone", "antimateriekanone", "plasmaturm", "empwerfer"], lage: {
        magnetkanone:      { cx: 30, oben: 15, boden: 38, hit: [10, 18, 38, 20] },
        antimateriekanone: { cx: 73, oben: 11, boden: 38, hit: [55, 14, 33, 24] },
        plasmaturm:        { cx: 21, oben: 53, boden: 86, hit: [1, 56, 43, 30] },
        empwerfer:         { cx: 74, oben: 44, boden: 87, hit: [49, 47, 50, 40] } } } },
    { id: "s", tab: "S", name: "Spezialverteidigung", raster: "r3",
      quer: [
        { id: "schildkuppel",                  cx: 25, oben: 43, boden: 70, hit: [15, 46, 21, 24], plane: [15.3, 45.5, 21.0, 24.5] },
        { id: "orbitalverteidigungsplattform", cx: 49, oben: 13, boden: 35, hit: [37, 16, 25, 19], plane: [37.8, 16.5, 23.9, 20.3] },
        { id: "festungsschild",                cx: 70, oben: 32, boden: 72, hit: [51, 36, 39, 36], plane: [47.6, 34.6, 47.0, 39.3] }],
      quadrat: { reihe: ["schildkuppel", "orbitalverteidigungsplattform", "festungsschild"], lage: {
        schildkuppel:                  { cx: 23, oben: 46, boden: 68, hit: [10, 49, 25, 19] },
        orbitalverteidigungsplattform: { cx: 50, oben: 21, boden: 40, hit: [34, 24, 33, 16] },
        festungsschild:                { cx: 74, oben: 38, boden: 70, hit: [52, 41, 45, 29] } } } }
  ]);
  SS.DATEN.verteidigungHangarNachId = function (id) { return SS.DATEN.verteidigungHangars.filter(function (x) { return x.id === id; })[0] || null; };
  SS.DATEN.verteidigungHangarBild = function (h, quadrat) { return "assets/hangar/verteidigung-" + h.id + (quadrat ? "-quadrat" : "") + ".webp"; };
  SS.DATEN.schiffPlaneBild = "assets/hangar/schiff-plane.webp";
  SS.DATEN.planeBild = function (id) { return "assets/hangar/planen/" + id + ".webp"; };

  // 0.42.0 (Sandro t200u): Nahtlose Mobile-Gebäude-Bilder (1024×1024) + Badge-/Klick-Koordinaten (Kombi B+A).
  SS.DATEN.gebaeudeMobil = f({
    produktion: {
      id: "produktion", name: "Produktion", bild: "assets/hangar/gebaeude-produktion-quadrat.webp",
      reihe: ["metallmine", "siliziummine", "bohrstation", "oelverbrennung", "solarfarm", "kunststoffwerk_t1", "kunststoffwerk_t2", "kunststoffwerk_t3"],
      lage: {
        metallmine:        { cx: 15, oben: 22, hit: [1, 24, 28, 20] },
        siliziummine:      { cx: 41, oben: 23, hit: [30, 25, 22, 18] },
        bohrstation:       { cx: 64, oben: 22, hit: [53, 24, 21, 20] },
        oelverbrennung:    { cx: 87, oben: 25, hit: [75, 27, 24, 19] },
        solarfarm:         { cx: 13, oben: 53, hit: [1, 55, 25, 19] },
        kunststoffwerk_t1: { cx: 38, oben: 50, hit: [27, 52, 22, 23] },
        kunststoffwerk_t2: { cx: 62, oben: 51, hit: [50, 53, 24, 22] },
        kunststoffwerk_t3: { cx: 87, oben: 54, hit: [75, 56, 24, 21] }
      }
    },
    anlagen: {
      id: "anlagen", name: "Anlagen", bild: "assets/hangar/gebaeude-anlagen-quadrat.webp",
      reihe: ["forschungseinrichtung", "geologiestation", "werft", "verteidigungswerft", "raumflughafen"],
      lage: {
        forschungseinrichtung: { cx: 27, oben: 15, hit: [10, 17, 36, 19] },
        geologiestation:       { cx: 72, oben: 10, hit: [60, 12, 25, 19] },
        werft:                 { cx: 22, oben: 45, hit: [2, 47, 34, 27] },
        verteidigungswerft:    { cx: 50, oben: 57, hit: [37, 59, 29, 21] },
        raumflughafen:         { cx: 82, oben: 45, hit: [67, 47, 32, 33] }
      }
    }
  });
})(typeof globalThis !== "undefined" ? globalThis : this);
