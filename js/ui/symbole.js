/* Sternenspiel – dezente Missions-Symbole (0.21.2, Sandro pt63u). Inline-SVG, Farbe über currentColor. DOM-frei. */
(function (g) {
  "use strict";
  var SS = (g.SS = g.SS || {}); SS.ui = SS.ui || {};
  var P = {
    kolonisieren: '<path d="M6 21V4"/><path d="M6 4h11l-2.5 3.5L17 11H6"/><path d="M3 21h8"/>',                         // Fahne
    transportieren: '<path d="M3 7l9-4 9 4-9 4z"/><path d="M3 7v10l9 4 9-4V7"/><path d="M12 11v10"/>',                 // Kiste
    stationieren: '<path d="M12 3v12"/><path d="M8 11l4 4 4-4"/><path d="M4 20h16"/>',                                  // Landen/Ablegen
    spionieren: '<path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12z"/><circle cx="12" cy="12" r="2.6"/>',         // Auge
    angriff: '<path d="M14.5 3H21v6.5L10 20.5 3.5 14z"/><path d="M6 18l-3 3"/><path d="M8.5 12.5l3 3"/>',                // Schwert
    sammeln: '<path d="M12 4l7 4v8l-7 4-7-4V8z"/><path d="M9 11l3 3 3-3"/>',                                              // Wrack einsammeln
    bodensammlung: '<path d="M4 20h16"/><path d="M8 20l2-8h4l2 8"/><path d="M12 12V4"/><path d="M9 7l3-3 3 3"/>',        // Bodenschrott hoch
    expedition: '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',                                    // Kompass
    unterstuetzen: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>'                                              // Schild
  };
  var T = { kolonisieren: "Kolonisieren", transportieren: "Transport", stationieren: "Stationieren", spionieren: "Spionage", angriff: "Angriff",
    sammeln: "Wracksammlung", bodensammlung: "Bodensammlung", expedition: "Expedition", unterstuetzen: "Unterstützen" };
  function svg(id) {
    return '<svg class="sym" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + (P[id] || '<circle cx="12" cy="12" r="4"/>') + '</svg>';
  }
  // 0.25.0: Symbole der Hauptleiste unten (Stil der Konzeptbilder, Linien-Symbole)
  var M = {
    uebersicht: '<path d="M12 2.5l8.5 4.7v9.6L12 21.5l-8.5-4.7V7.2z"/><path d="M3.5 7.2L12 12l8.5-4.8"/><path d="M12 12v9.5"/>',
    gebaeude: '<path d="M2.5 21h19"/><path d="M4 21V11l4.5 2.6V9l4.5 2.6V4.5h3.5V21"/><path d="M16.5 9H20v12"/><path d="M7 17h2M11.5 17h2"/>',
    rohstoffe: '<ellipse cx="12" cy="6" rx="7" ry="2.6"/><path d="M5 6v6c0 1.4 3.1 2.6 7 2.6s7-1.2 7-2.6V6"/><path d="M5 12v6c0 1.4 3.1 2.6 7 2.6s7-1.2 7-2.6v-6"/>',
    forschung: '<path d="M9 3h6"/><path d="M10 3v6.2L4.6 18.6A1.6 1.6 0 0 0 6 21h12a1.6 1.6 0 0 0 1.4-2.4L14 9.2V3"/><path d="M7.2 15h9.6"/>',
    werft: '<path d="M6 21V4"/><path d="M3 4h17"/><path d="M6 8.5L10.5 4"/><path d="M17 4v5"/><path d="M15 9h4l-.8 3h-2.4z"/><path d="M2.5 21h8"/>',
    verteidigung: '<path d="M12 2.8l8 3v6c0 5-3.5 8.2-8 9.4-4.5-1.2-8-4.4-8-9.4v-6z"/><path d="M12 7v10"/>',
    flotte: '<path d="M12 2.5c3 2.8 4.2 6.8 4.2 10.6L12 16.4l-4.2-3.3C7.8 9.3 9 5.3 12 2.5z"/><path d="M7.8 12.5L4.8 15.5v3l3-1.8"/><path d="M16.2 12.5l3 3v3l-3-1.8"/><path d="M10.3 18.8L12 21.5l1.7-2.7"/><circle cx="12" cy="9" r="1.4"/>',
    weltraum: '<circle cx="12" cy="12" r="5.6"/><ellipse cx="12" cy="12" rx="10.6" ry="3.4" transform="rotate(-22 12 12)"/>',
    rangliste: '<path d="M3 21v-6h6v6"/><path d="M9 21V9.5h6V21"/><path d="M15 21v-8.5h6V21"/><path d="M12 2.8l.9 1.9 2 .3-1.5 1.4.4 2L12 7.5l-1.8.9.4-2-1.5-1.4 2-.3z"/>',
    nachrichten: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3.5 6.5L12 13l8.5-6.5"/>',
    missionen: '<path d="M5 21V4"/><path d="M5 4h11l-2.5 4L16 12H5"/><path d="M15.5 16.5l1.8 1.8 3.2-3.6"/>' // 0.35.0
  };
  function menue(id) {
    return '<svg class="hl-sym" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + (M[id] || '<circle cx="12" cy="12" r="5"/>') + '</svg>';
  }
  SS.ui.symbole = { svg: svg, menue: menue, text: function (id) { return T[id] || id; }, IDS: Object.keys(P) };
})(typeof window !== "undefined" ? window : globalThis);
