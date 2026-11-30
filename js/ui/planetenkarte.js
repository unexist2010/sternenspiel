/*
 * Sternenspiel – Isometrische Planetenkarte (0.25.0, Sandro pt85u, Konzept STE-1).
 * 0.26.0: Standard sind vorgerenderte Bitmap-Sprites (szeneBild, assets/karte/*.webp); die SVG-Zeichnung (szeneSvg) ist nur noch Ersatz.
 * Ursprünglich reine SVG-Zeichnung (kein 3D): Himmel/Landschaft je Tab, quadratische Bauplätze, Gebäude-Sprites
 * aus einfachen isometrischen Körpern (Quader, Zylinder, Kuppel, Gittertürme, Raketen …), die mit der Stufe wachsen.
 * DOM-frei: liefert nur Strings + Positionen; Schilder/Badges/Popup baut js/ui/app.js als HTML darüber.
 *
 * Tabs (FEST Sandro t82u/t83u):
 *   Produktion: Metallmine, Siliziummine, Bohrstation, Solarfarm, Ölverbrennungsstation, Kunststoffwerk T1–T3
 *   Anlagen:    Forschungseinrichtung, Werft, Verteidigungswerft, Raumflughafen, Geologiestation
 * KEINE Verteidigungsgeschütze und keine Schilde auf der Karte (Sandro t81u). Keine Auswahl-Hervorhebung (t85u).
 */
(function (g) {
  "use strict";
  var SS = (g.SS = g.SS || {}); SS.ui = SS.ui || {};

  var BREITE = 1200, HOEHE = 620, T = 0.5; // T = Neigung der Ebene (flach: 0,5)

  // ---------- Layout: feste Bauplätze je Tab (Bildschirmkoordinaten der Szene 1200×620) ----------
  var LAYOUT_SVG = {
    produktion: [
      { id: "siliziummine",      cx: 335,  cy: 282, s: 72, rot: 31 },
      { id: "bohrstation",       cx: 600,  cy: 268, s: 74, rot: 28 },
      { id: "kunststoffwerk_t1", cx: 855,  cy: 280, s: 70, rot: 33 },
      { id: "kunststoffwerk_t2", cx: 1085, cy: 330, s: 68, rot: 29 },
      { id: "metallmine",        cx: 160,  cy: 448, s: 76, rot: 30 },
      { id: "solarfarm",         cx: 445,  cy: 478, s: 76, rot: 27 },
      { id: "oelverbrennung",    cx: 735,  cy: 480, s: 74, rot: 32 },
      { id: "kunststoffwerk_t3", cx: 1010, cy: 498, s: 70, rot: 29 }
    ],
    anlagen: [
      { id: "werft",                 cx: 385, cy: 282, s: 86, rot: 27 },
      { id: "verteidigungswerft",    cx: 648, cy: 252, s: 72, rot: 31 },
      { id: "forschungseinrichtung", cx: 168, cy: 440, s: 76, rot: 30 },
      { id: "geologiestation",       cx: 468, cy: 484, s: 70, rot: 33 },
      { id: "raumflughafen",         cx: 935, cy: 418, su: 190, sv: 108, rot: 17, gross: true }
    ]
  };
  var STRASSEN = {
    produktion: [["metallmine", "siliziummine"], ["siliziummine", "bohrstation"], ["bohrstation", "kunststoffwerk_t1"], ["kunststoffwerk_t1", "kunststoffwerk_t2"],
      ["metallmine", "solarfarm"], ["solarfarm", "oelverbrennung"], ["oelverbrennung", "kunststoffwerk_t3"], ["bohrstation", "oelverbrennung"], ["kunststoffwerk_t2", "kunststoffwerk_t3"]],
    anlagen: [["forschungseinrichtung", "werft"], ["werft", "verteidigungswerft"], ["forschungseinrichtung", "geologiestation"], ["geologiestation", "raumflughafen"], ["verteidigungswerft", "raumflughafen"]]
  };

  // ---------- Hilfen ----------
  function r1(n) { return Math.round(n * 10) / 10; }
  function hexRgb(h) { h = h.replace("#", ""); return [parseInt(h.substr(0, 2), 16), parseInt(h.substr(2, 2), 16), parseInt(h.substr(4, 2), 16)]; }
  /** f > 0 aufhellen, f < 0 abdunkeln */
  function ton(h, f) {
    var c = hexRgb(h).map(function (v) { return Math.max(0, Math.min(255, Math.round(f >= 0 ? v + (255 - v) * f : v * (1 + f)))); });
    return "rgb(" + c.join(",") + ")";
  }
  function zufall(seed) { var s = (seed >>> 0) || 1; return function () { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }
  function pts(a) { return a.map(function (p) { return r1(p[0]) + "," + r1(p[1]); }).join(" "); }
  function linie(a, b) { return "M" + r1(a[0]) + "," + r1(a[1]) + "L" + r1(b[0]) + "," + r1(b[1]); }

  function projektor(cx, cy, winkel) {
    var a = winkel * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a);
    var P = function (u, v, h) { return [cx + u * ca - v * sa, cy + (u * sa + v * ca) * T - (h || 0)]; };
    P.tiefe = function (u, v) { return u * sa + v * ca; };
    P.ca = ca; P.sa = sa; P.cx = cx; P.cy = cy;
    return P;
  }

  /** Sammelt Zeichenteile und sortiert sie nach Tiefe (hinten zuerst). */
  function zeichner(P) {
    var teile = [];
    function add(t, s) { teile.push({ t: t, s: s }); }
    var Z = {
      P: P,
      roh: add,
      quader: function (u, v, w, d, h, farbe, z0, opt) {
        z0 = z0 || 0; opt = opt || {};
        var hw = w / 2, hd = d / 2, s = "";
        var e = [[u - hw, v - hd], [u + hw, v - hd], [u + hw, v + hd], [u - hw, v + hd]];
        var nor = [[0, -1], [1, 0], [0, 1], [-1, 0]];
        for (var i = 0; i < 4; i++) {
          var ny = nor[i][0] * P.sa + nor[i][1] * P.ca, nx = nor[i][0] * P.ca - nor[i][1] * P.sa;
          if (ny <= 0.001) continue;
          var A = e[i], B = e[(i + 1) % 4];
          s += "<polygon points=\"" + pts([P(A[0], A[1], z0), P(B[0], B[1], z0), P(B[0], B[1], z0 + h), P(A[0], A[1], z0 + h)]) + "\" fill=\"" + ton(farbe, nx < 0 ? -0.12 : -0.42) + "\"/>";
          if (opt.lichter && h >= 8) {
            var n = Math.max(2, Math.round(Math.hypot(B[0] - A[0], B[1] - A[1]) / 9));
            for (var k = 1; k < n; k++) {
              if ((k * 7 + i * 3) % 4 === 0) continue;
              var f = k / n, q = P(A[0] + (B[0] - A[0]) * f, A[1] + (B[1] - A[1]) * f, z0 + h * 0.55);
              s += "<rect x=\"" + r1(q[0] - 1.3) + "\" y=\"" + r1(q[1] - 1.6) + "\" width=\"2.6\" height=\"3.2\" fill=\"" + opt.lichter + "\" class=\"kp-licht\"/>";
            }
          }
        }
        s += "<polygon points=\"" + pts(e.map(function (x) { return P(x[0], x[1], z0 + h); })) + "\" fill=\"" + ton(farbe, 0.14) + "\"" + (opt.rand ? " stroke=\"" + opt.rand + "\" stroke-width=\"1\"" : "") + "/>";
        add(P.tiefe(u, v) + (opt.tiefe || 0), s);
      },
      zylinder: function (u, v, r, h, farbe, z0, opt) {
        z0 = z0 || 0; opt = opt || {};
        var b = P(u, v, z0), o = P(u, v, z0 + h), ry = r * T;
        var koerper = "M" + r1(b[0] - r) + "," + r1(o[1]) + "L" + r1(b[0] - r) + "," + r1(b[1]) + "A" + r + "," + r1(ry) + " 0 0 0 " + r1(b[0] + r) + "," + r1(b[1]) + "L" + r1(b[0] + r) + "," + r1(o[1]) + "Z";
        var s = "<path d=\"" + koerper + "\" fill=\"" + ton(farbe, -0.2) + "\"" + (opt.glas ? " fill-opacity=\".75\"" : "") + "/><path d=\"" + koerper + "\" fill=\"url(#kp-glanz)\"/>";
        if (opt.ring) s += "<path d=\"M" + r1(b[0] - r) + "," + r1(o[1] + h * 0.22) + "A" + r + "," + r1(ry) + " 0 0 0 " + r1(b[0] + r) + "," + r1(o[1] + h * 0.22) + "\" fill=\"none\" stroke=\"" + opt.ring + "\" stroke-width=\"2.2\" class=\"kp-glimm\"/>";
        s += "<ellipse cx=\"" + r1(o[0]) + "\" cy=\"" + r1(o[1]) + "\" rx=\"" + r + "\" ry=\"" + r1(ry) + "\" fill=\"" + (opt.glut || ton(farbe, 0.18)) + "\"" + (opt.glut ? " class=\"kp-glimm\"" : "") + "/>";
        add(P.tiefe(u, v) + (opt.tiefe || 0), s);
      },
      schornstein: function (u, v, r, h, farbe, glut) {
        Z.zylinder(u, v, r, h, farbe, 0, { glut: glut || "#ff9d3c" });
        var o = P(u, v, h), s = "";
        for (var i = 0; i < 3; i++) s += "<circle cx=\"" + r1(o[0] + i * 4 - 2) + "\" cy=\"" + r1(o[1] - 9 - i * 9) + "\" r=\"" + (r + 1 + i * 2.2) + "\" fill=\"#c9c2bb\" opacity=\"" + (0.2 - i * 0.05) + "\"/>";
        add(P.tiefe(u, v) + 0.1, s);
      },
      gitter: function (x0, y0, bu, bo, hh, farbe, sw) {
        var seg = Math.max(2, Math.round(hh / Math.max(6, bu * 0.95))), d = "";
        var L = function (t) { var w = bu + (bo - bu) * t; return [x0 - w / 2, y0 - hh * t]; }, R = function (t) { var w = bu + (bo - bu) * t; return [x0 + w / 2, y0 - hh * t]; };
        d += linie(L(0), L(1)) + linie(R(0), R(1));
        for (var k = 0; k < seg; k++) { var a = k / seg, b = (k + 1) / seg; d += linie(L(a), R(b)) + linie(R(a), L(b)) + linie(L(b), R(b)); }
        return "<path d=\"" + d + "\" stroke=\"" + farbe + "\" stroke-width=\"" + (sw || 1.4) + "\" fill=\"none\" stroke-linecap=\"round\"/>";
      },
      /** Gitterturm (Bohrturm spitz zulaufend oder Startturm gerade). */
      turm: function (u, v, breite, hoehe, farbe, opt) {
        opt = opt || {};
        var b = P(u, v, 0), oben = opt.spitz ? breite * 0.25 : breite, s = "";
        s += Z.gitter(b[0] + breite * 0.35, b[1] - breite * 0.18, breite, oben, hoehe, ton(farbe, -0.35), 1.2);
        s += Z.gitter(b[0], b[1], breite, oben, hoehe, farbe, 1.5);
        if (opt.arme) { var y = b[1] - hoehe * 0.72; s += "<path d=\"M" + r1(b[0] - breite / 2) + "," + r1(y) + "h" + r1(-opt.arme) + "M" + r1(b[0] - breite / 2) + "," + r1(y - hoehe * 0.18) + "h" + r1(-opt.arme * 0.8) + "\" stroke=\"" + farbe + "\" stroke-width=\"2.4\"/>"; }
        if (opt.licht) s += "<circle cx=\"" + r1(b[0]) + "\" cy=\"" + r1(b[1] - hoehe - 2) + "\" r=\"2.2\" fill=\"" + opt.licht + "\" class=\"kp-licht\"/>";
        add(P.tiefe(u, v) + (opt.tiefe || 0), "<g>" + s + "</g>");
      },
      rakete: function (u, v, hoehe, r, opt) {
        opt = opt || {};
        var b = P(u, v, 0), y0 = b[1] - 4, oben = y0 - hoehe * 0.8, spitze = y0 - hoehe, x = b[0];
        var s = "<path d=\"M" + r1(x - r) + "," + r1(y0) + "L" + r1(x - r) + "," + r1(oben) + "Q" + r1(x - r) + "," + r1(oben - hoehe * 0.13) + " " + r1(x) + "," + r1(spitze) +
          "Q" + r1(x + r) + "," + r1(oben - hoehe * 0.13) + " " + r1(x + r) + "," + r1(oben) + "L" + r1(x + r) + "," + r1(y0) + "Z\" fill=\"url(#kp-rakete)\"/>";
        s += "<path d=\"M" + r1(x - r) + "," + r1(y0) + "l" + r1(-r * 0.9) + ",4l0," + r1(-hoehe * 0.16) + "l" + r1(r * 0.9) + "," + r1(-hoehe * 0.1) + "Z M" + r1(x + r) + "," + r1(y0) + "l" + r1(r * 0.9) + ",4l0," + r1(-hoehe * 0.16) + "l" + r1(-r * 0.9) + "," + r1(-hoehe * 0.1) + "Z\" fill=\"#5a2c14\"/>";
        s += "<path d=\"M" + r1(x - r) + "," + r1(oben + hoehe * 0.12) + "h" + r1(2 * r) + "M" + r1(x - r) + "," + r1(y0 - hoehe * 0.22) + "h" + r1(2 * r) + "\" stroke=\"#3a1c0c\" stroke-width=\"1.2\" opacity=\".7\"/>";
        if (opt.licht !== false) s += "<circle cx=\"" + r1(x) + "\" cy=\"" + r1(y0 + 1) + "\" r=\"" + r1(r * 0.8) + "\" fill=\"#ffcf7a\" opacity=\".55\" class=\"kp-licht\"/>";
        add(P.tiefe(u, v) + (opt.tiefe || 0), s);
      },
      kristall: function (u, v, hoehe, breite, farbe) {
        var b = P(u, v, 0), x = b[0], y = b[1];
        var s = "<polygon points=\"" + pts([[x - breite / 2, y], [x - breite * 0.2, y - hoehe * 0.78], [x, y - hoehe], [x, y + 1]]) + "\" fill=\"" + ton(farbe, 0.35) + "\"/>" +
          "<polygon points=\"" + pts([[x, y + 1], [x, y - hoehe], [x + breite * 0.22, y - hoehe * 0.74], [x + breite / 2, y]]) + "\" fill=\"" + ton(farbe, -0.25) + "\"/>";
        add(P.tiefe(u, v), "<g class=\"kp-kristall\">" + s + "</g>");
      },
      paneel: function (u, v, w, d, neigung, z0) {
        var hw = w / 2, hd = d / 2, ob = z0 + neigung, ec = [P(u - hw, v - hd, ob), P(u + hw, v - hd, ob), P(u + hw, v + hd, z0), P(u - hw, v + hd, z0)];
        var s = "<path d=\"" + linie(P(u - hw * 0.7, v + hd, 0), P(u - hw * 0.7, v + hd, z0)) + linie(P(u + hw * 0.7, v + hd, 0), P(u + hw * 0.7, v + hd, z0)) + "\" stroke=\"#555c66\" stroke-width=\"1.5\"/>";
        s += "<polygon points=\"" + pts(ec) + "\" fill=\"#1b3b86\" stroke=\"#6fa0ff\" stroke-width=\".8\"/>";
        var d2 = "";
        for (var i = 1; i < 4; i++) { var f = i / 4; d2 += linie([ec[0][0] + (ec[1][0] - ec[0][0]) * f, ec[0][1] + (ec[1][1] - ec[0][1]) * f], [ec[3][0] + (ec[2][0] - ec[3][0]) * f, ec[3][1] + (ec[2][1] - ec[3][1]) * f]); }
        d2 += linie([(ec[0][0] + ec[3][0]) / 2, (ec[0][1] + ec[3][1]) / 2], [(ec[1][0] + ec[2][0]) / 2, (ec[1][1] + ec[2][1]) / 2]);
        s += "<path d=\"" + d2 + "\" stroke=\"#4d7fd8\" stroke-width=\".7\" opacity=\".8\"/>";
        s += "<polygon points=\"" + pts([ec[0], ec[1], [(ec[1][0] + ec[2][0]) / 2, (ec[1][1] + ec[2][1]) / 2], [(ec[0][0] + ec[3][0]) / 2, (ec[0][1] + ec[3][1]) / 2]]) + "\" fill=\"#9cc4ff\" opacity=\".14\"/>";
        add(P.tiefe(u, v), s);
      },
      kuppel: function (u, v, r, z0) {
        var b = P(u, v, z0), ry = r * T, x = b[0], y = b[1], hoch = r * 0.95;
        var s = "<path d=\"M" + r1(x - r) + "," + r1(y) + "A" + r + "," + r1(hoch) + " 0 0 1 " + r1(x + r) + "," + r1(y) + "A" + r + "," + r1(ry) + " 0 0 1 " + r1(x - r) + "," + r1(y) + "Z\" fill=\"url(#kp-glas)\" stroke=\"#9fe8ff\" stroke-width=\"1\" stroke-opacity=\".7\"/>";
        var d = "";
        [0.35, 0.7].forEach(function (k) { d += "M" + r1(x - r * k) + "," + r1(y + ry * Math.sqrt(1 - k * k)) + "A" + r1(r * k) + "," + r1(hoch) + " 0 0 1 " + r1(x + r * k) + "," + r1(y + ry * Math.sqrt(1 - k * k)); });
        d += "M" + r1(x) + "," + r1(y + ry) + "L" + r1(x) + "," + r1(y - hoch);
        [0.4, 0.75].forEach(function (k) { var hy = y - hoch * k, rx = r * Math.sqrt(1 - k * k); d += "M" + r1(x - rx) + "," + r1(hy) + "A" + r1(rx) + "," + r1(ry * Math.sqrt(1 - k * k)) + " 0 0 0 " + r1(x + rx) + "," + r1(hy); });
        s += "<path d=\"" + d + "\" stroke=\"#bff3ff\" stroke-width=\".7\" fill=\"none\" opacity=\".55\"/>";
        s += "<path d=\"M" + r1(x) + "," + r1(y) + "L" + r1(x) + "," + r1(y - hoch * 0.8) + "\" stroke=\"#6ff3ff\" stroke-width=\"3\" class=\"kp-glimm\"/><circle cx=\"" + r1(x) + "\" cy=\"" + r1(y - hoch * 0.8) + "\" r=\"3.5\" fill=\"#bfffff\" class=\"kp-glimm\"/>";
        add(P.tiefe(u, v) + 0.5, s);
      },
      kran: function (u, v, hoehe, ausleger, farbe) {
        var b = P(u, v, 0), x = b[0], y = b[1], top = y - hoehe, s = "";
        s += Z.gitter(x, y, 6, 6, hoehe, farbe, 1.3);
        s += "<path d=\"M" + r1(x - 10) + "," + r1(top) + "L" + r1(x + ausleger) + "," + r1(top) + "M" + r1(x) + "," + r1(top - 8) + "L" + r1(x + ausleger) + "," + r1(top) + "M" + r1(x) + "," + r1(top - 8) + "L" + r1(x - 10) + "," + r1(top) +
          "\" stroke=\"" + farbe + "\" stroke-width=\"2\" fill=\"none\"/>";
        s += "<path d=\"M" + r1(x + ausleger * 0.7) + "," + r1(top) + "v" + r1(hoehe * 0.45) + "\" stroke=\"#222\" stroke-width=\".8\"/><rect x=\"" + r1(x - 14) + "\" y=\"" + r1(top - 1) + "\" width=\"6\" height=\"5\" fill=\"" + ton(farbe, -0.4) + "\"/>";
        s += "<circle cx=\"" + r1(x + ausleger) + "\" cy=\"" + r1(top) + "\" r=\"1.8\" fill=\"#ff5a3c\" class=\"kp-licht\"/>";
        add(P.tiefe(u, v), "<g>" + s + "</g>");
      },
      schale: function (u, v, mast, r) {
        var b = P(u, v, 0), x = b[0], y = b[1], top = y - mast;
        var s = "<path d=\"M" + r1(x) + "," + r1(y) + "V" + r1(top) + "\" stroke=\"#8a929c\" stroke-width=\"2\"/>" +
          "<ellipse cx=\"" + r1(x) + "\" cy=\"" + r1(top - 2) + "\" rx=\"" + r + "\" ry=\"" + r1(r * 0.45) + "\" transform=\"rotate(-28 " + r1(x) + " " + r1(top - 2) + ")\" fill=\"#d5dde6\" stroke=\"#8a929c\"/>" +
          "<path d=\"M" + r1(x) + "," + r1(top - 2) + "l" + r1(r * 0.5) + "," + r1(-r * 0.6) + "\" stroke=\"#8a929c\" stroke-width=\"1.2\"/>";
        add(P.tiefe(u, v), s);
      },
      halde: function (u, v, r, h, farbe) {
        var b = P(u, v, 0), x = b[0], y = b[1];
        add(P.tiefe(u, v), "<path d=\"M" + r1(x - r) + "," + r1(y) + "Q" + r1(x - r * 0.2) + "," + r1(y - h * 1.9) + " " + r1(x + r) + "," + r1(y) + "Q" + r1(x) + "," + r1(y + r * T * 0.7) + " " + r1(x - r) + "," + r1(y) + "Z\" fill=\"" + farbe + "\"/>" +
          "<path d=\"M" + r1(x - r * 0.3) + "," + r1(y - h * 0.8) + "Q" + r1(x) + "," + r1(y - h * 1.1) + " " + r1(x + r * 0.4) + "," + r1(y - h * 0.5) + "\" stroke=\"" + ton(farbe, 0.25) + "\" stroke-width=\"2\" fill=\"none\"/>");
      },
      rohr: function (a, b, farbe, dicke) {
        var A = P(a[0], a[1], a[2]), B = P(b[0], b[1], b[2]);
        add(Math.max(P.tiefe(a[0], a[1]), P.tiefe(b[0], b[1])) + 0.2, "<path d=\"" + linie(A, B) + "\" stroke=\"" + farbe + "\" stroke-width=\"" + (dicke || 3) + "\" stroke-linecap=\"round\"/><path d=\"" + linie(A, B) + "\" stroke=\"#fff\" stroke-opacity=\".18\" stroke-width=\"1\"/>");
      },
      svg: function () { return teile.slice().sort(function (a, b) { return a.t - b.t; }).map(function (x) { return x.s; }).join(""); }
    };
    return Z;
  }

  // ---------- Gebäude-Sprites (lokale Koordinaten um die Platzmitte; t = Wuchsstufe 1–4) ----------
  function anzahl(t, liste) { return liste[Math.max(0, Math.min(liste.length - 1, t - 1))]; }
  var SPRITES = {
    metallmine: { hoehe: 74, zeichne: function (Z, t) {
      Z.quader(-12, 10, 46, 30, 20, "#5d6472", 0, { lichter: "#ffb85a" });
      Z.quader(-12, 10, 28, 16, 7, "#4b515d", 20);
      Z.turm(24, -16, 11, 40 + t * 5, "#8a94a2", { licht: "#ff5a3c" });
      Z.rohr([4, 4, 14], [22, -14, 34 + t * 4], "#3c424c", 4);
      if (t >= 2) Z.quader(-36, -18, 24, 22, 14, "#68707e", 0, { lichter: "#ffb85a" });
      if (t >= 3) { Z.halde(30, 24, 15, 13, "#7a6450"); Z.zylinder(-38, 24, 8, 18, "#7b8390"); }
      if (t >= 4) { Z.quader(6, -36, 28, 16, 24, "#555c6a", 0, { lichter: "#ffb85a" }); Z.schornstein(-16, -36, 4, 34, "#6a707c", "#ff9d3c"); }
    } },
    siliziummine: { hoehe: 56, zeichne: function (Z, t) {
      Z.quader(0, 0, 64, 56, 3, "#2c3843", 0, { tiefe: -50 });
      var pos = [[-12, -4, 34], [6, -14, 28], [14, 6, 30], [-4, 14, 22], [-24, 10, 18], [24, -14, 20], [-22, -20, 16], [26, 18, 16]];
      var n = anzahl(t, [3, 5, 6, 8]), k = 0.8 + t * 0.08;
      for (var i = 0; i < n; i++) Z.kristall(pos[i][0], pos[i][1], pos[i][2] * k, 9 + pos[i][2] * 0.25, "#3fd6ff");
      if (t >= 2) Z.quader(-28, 24, 16, 12, 9, "#46525e", 0, { lichter: "#7fe8ff" });
      if (t >= 3) Z.quader(28, -28, 14, 12, 7, "#46525e", 0, { lichter: "#7fe8ff" });
    } },
    bohrstation: { hoehe: 86, zeichne: function (Z, t) {
      var tuerme = [[-16, -12], [16, -22], [30, 8], [-32, 16]], n = anzahl(t, [1, 2, 3, 4]);
      for (var i = 0; i < n; i++) { Z.quader(tuerme[i][0], tuerme[i][1], 16, 16, 4, "#3a3d44"); Z.turm(tuerme[i][0], tuerme[i][1], 17, 50 + t * 6 - i * 4, "#4f545e", { spitz: true, licht: "#ff5a3c" }); }
      var tanks = [[12, 20], [-6, 28], [30, 30]], m = anzahl(t, [1, 1, 2, 3]);
      for (var j = 0; j < m; j++) Z.zylinder(tanks[j][0], tanks[j][1], 11, 15, "#a8683c", 0, { ring: "#ffb85a" });
      Z.rohr([-16, -12, 3], [12, 20, 6], "#2e3138", 3);
    } },
    solarfarm: { hoehe: 34, zeichne: function (Z, t) {
      var reihen = anzahl(t, [1, 2, 3, 4]), vs = [-26, -9, 8, 25];
      var start = Math.max(0, 2 - Math.floor(reihen / 2));
      for (var r = 0; r < reihen; r++) { var v = vs[Math.min(3, start + r)]; [-26, 0, 26].forEach(function (u) { Z.paneel(u, v, 24, 12, 7, 5); }); }
      Z.quader(36, 32, 9, 9, 7, "#5a616c", 0, { lichter: "#7fe8ff" });
    } },
    oelverbrennung: { hoehe: 86, zeichne: function (Z, t) {
      Z.quader(-6, 8, 46, 34, 22, "#6c4b37", 0, { lichter: "#ff9d3c" });
      Z.quader(-6, 8, 28, 20, 8, "#5a3e2e", 22);
      var s = [[16, -16], [28, -2], [-24, -18], [30, 14]], n = anzahl(t, [1, 2, 3, 4]);
      for (var i = 0; i < n; i++) Z.schornstein(s[i][0], s[i][1], 5, 38 + t * 6, "#7a5a44", "#ff8a2c");
      if (t >= 2) Z.zylinder(-32, 24, 9, 16, "#8a6040", 0, { ring: "#ff9d3c" });
    } },
    kunststoffwerk_t1: { hoehe: 70, zeichne: function (Z, t) { kunststoff(Z, t, "#ffb347", "#5a4e44"); } },
    kunststoffwerk_t2: { hoehe: 70, zeichne: function (Z, t) { kunststoff(Z, t, "#3fe0d0", "#3e5258"); } },
    kunststoffwerk_t3: { hoehe: 70, zeichne: function (Z, t) { kunststoff(Z, t, "#c07bff", "#4a3f5c"); } },
    forschungseinrichtung: { hoehe: 78, zeichne: function (Z, t) {
      var r = 28 + t * 3.5;
      Z.zylinder(0, 0, r + 5, 5, "#3a4656", 0, { ring: "#7fe8ff", tiefe: -1 });
      Z.kuppel(0, 0, r, 5);
      if (t >= 2) Z.quader(r + 6, 16, 16, 14, 10, "#4b5868", 0, { lichter: "#7fe8ff" });
      if (t >= 3) Z.schale(-r - 2, -10, 20, 9);
      if (t >= 4) Z.quader(-10, r + 4, 18, 10, 8, "#4b5868", 0, { lichter: "#7fe8ff" });
    } },
    werft: { hoehe: 78, zeichne: function (Z, t) {
      Z.quader(0, 10, 84, 30, 16, "#575e6a", 0, { lichter: "#ffb85a" });
      Z.quader(0, 10, 84, 10, 5, "#4a505b", 16);
      if (t >= 2) { Z.quader(-2, -18, 58, 13, 7, "#3c4350", 2); Z.quader(30, -18, 10, 9, 7, "#3c4350", 2); }
      var k = [[-34, -30], [34, -30], [-2, -36]], n = anzahl(t, [1, 2, 2, 3]);
      for (var i = 0; i < n; i++) Z.kran(k[i][0], k[i][1], 48 + t * 4, 30, "#c88a2e");
      if (t >= 3) Z.quader(-40, 36, 20, 16, 12, "#626a77", 0, { lichter: "#ffb85a" });
    } },
    verteidigungswerft: { hoehe: 66, zeichne: function (Z, t) {
      Z.quader(-6, 8, 48, 34, 20, "#4b4d57", 0, { lichter: "#ff6a4a" });
      Z.quader(-6, 8, 30, 20, 9, "#3f414a", 20);
      Z.zylinder(26, -16, 9, 26, "#5a5c66", 0, { ring: "#ff6a4a" });
      if (t >= 2) Z.kran(-30, -22, 44, 26, "#a8742a");
      if (t >= 3) Z.quader(28, 24, 20, 16, 14, "#50525c", 0, { lichter: "#ff6a4a" });
      if (t >= 4) Z.zylinder(-32, 26, 8, 20, "#5a5c66", 0, { ring: "#ff6a4a" });
    } },
    geologiestation: { hoehe: 58, zeichne: function (Z, t) {
      Z.quader(-10, 8, 36, 28, 14, "#3f4b45", 0, { lichter: "#6dffb0" });
      Z.zylinder(17, -10, 10, 14 + t * 3, "#2e7a52", 0, { glut: "#6dffae", glas: true, ring: "#6dffae" });
      Z.schale(-14, -18, 16 + t * 2, 8);
      if (t >= 2) Z.turm(26, 20, 12, 26 + t * 3, "#6a7480", { spitz: true });
      if (t >= 3) Z.quader(-30, 26, 14, 12, 8, "#4a5650", 0, { lichter: "#6dffb0" });
    } }
  };
  function kunststoff(Z, t, akzent, basis) {
    Z.quader(-8, 10, 50, 32, 18, basis, 0, { lichter: akzent });
    var tuerme = [[18, -14], [-22, -18], [28, 6], [-2, -26]], n = anzahl(t, [2, 2, 3, 4]);
    for (var i = 0; i < n; i++) Z.zylinder(tuerme[i][0], tuerme[i][1], 7, 26 + t * 5 - i * 3, basis, 0, { ring: akzent });
    Z.rohr([18, -14, 16], [-8, 10, 16], "#2e3138", 3);
    if (t >= 2) Z.quader(22, 26, 20, 14, 11, basis, 0, { lichter: akzent });
    if (t >= 4) Z.schornstein(-34, 20, 4, 30, basis, akzent);
  }

  /** Wuchsstufe aus der Gebäudestufe: 0 = nicht gebaut, 1: 1–4, 2: 5–9, 3: 10–14, 4: ab 15. */
  function wuchs(n) { return n <= 0 ? 0 : n < 5 ? 1 : n < 10 ? 2 : n < 15 ? 3 : 4; }
  var SKALA = [0, 1.08, 1.22, 1.36, 1.5];

  // ---------- Bauplatz ----------
  function platte(Z, su, sv, opt) {
    opt = opt || {};
    var P = Z.P, e = [[-su, -sv], [su, -sv], [su, sv], [-su, sv]], z = 4, s = "";
    // Kante (nur sichtbare Seiten) + Oberfläche
    var nor = [[0, -1], [1, 0], [0, 1], [-1, 0]];
    for (var i = 0; i < 4; i++) {
      var ny = nor[i][0] * P.sa + nor[i][1] * P.ca, nx = nor[i][0] * P.ca - nor[i][1] * P.sa;
      if (ny <= 0.001) continue;
      var A = e[i], B = e[(i + 1) % 4];
      s += "<polygon points=\"" + pts([P(A[0], A[1], 0), P(B[0], B[1], 0), P(B[0], B[1], z), P(A[0], A[1], z)]) + "\" fill=\"" + (nx < 0 ? "#1a1d24" : "#111318") + "\"/>";
    }
    s += "<polygon points=\"" + pts(e.map(function (x) { return P(x[0], x[1], z); })) + "\" fill=\"" + (opt.farbe || "#262b34") + "\" stroke=\"#4b5566\" stroke-width=\"1\"/>";
    var k = opt.innen || 0.84;
    s += "<polygon points=\"" + pts(e.map(function (x) { return P(x[0] * k, x[1] * k, z); })) + "\" fill=\"none\" stroke=\"#7fa6c6\" stroke-opacity=\".5\" stroke-width=\"1.2\" stroke-dasharray=\"7 5\"/>";
    if (opt.plus) {
      var l = Math.min(su, sv) * 0.24;
      s += "<path d=\"" + linie(P(-l, 0, z), P(l, 0, z)) + linie(P(0, -l, z), P(0, l, z)) + "\" stroke=\"#a9cbe6\" stroke-width=\"3\" stroke-linecap=\"round\" opacity=\".85\"/>";
    }
    if (opt.schloss) s += schlossSymbol(P(0, 0, z)[0], P(0, 0, z)[1] - 2, 1.2);
    Z.roh(-1e6, s);
  }
  function schlossSymbol(x, y, k) {
    k = k || 1;
    return "<g transform=\"translate(" + r1(x) + " " + r1(y) + ") scale(" + k + ")\"><circle r=\"11\" fill=\"#10141c\" stroke=\"#5d6b80\"/><path d=\"M-3.5,-1.5v-2.5a3.5,3.5 0 0 1 7,0v2.5\" stroke=\"#c9d6e6\" stroke-width=\"1.6\" fill=\"none\"/><rect x=\"-5\" y=\"-1.5\" width=\"10\" height=\"7\" rx=\"1.2\" fill=\"#c9d6e6\"/></g>";
  }

  // ---------- Raumflughafen: großes Startfeld mit SpaceX-artigen Starttürmen ----------
  function raumflughafen(Z, pl, info) {
    var su = pl.su, sv = pl.sv, sp = info.startplaetze || { liste: [] };
    var gebaut = info.stufe > 0;
    platte(Z, su, sv, { plus: !gebaut, innen: 0.9, farbe: "#232831" });
    var marken = [];
    if (!gebaut) return { marken: marken, hoehe: 20 };
    var P = Z.P, d = "";
    // Markierungen auf dem Feld
    for (var i = -3; i <= 3; i++) d += linie(P(i * su * 0.26, -sv * 0.75, 4), P(i * su * 0.26, -sv * 0.62, 4));
    d += linie(P(-su * 0.85, sv * 0.45, 4), P(su * 0.85, sv * 0.45, 4));
    Z.roh(-1e5, "<path d=\"" + d + "\" stroke=\"#d9c07a\" stroke-opacity=\".45\" stroke-width=\"1.4\" stroke-dasharray=\"10 7\"/>");
    Z.quader(-su * 0.78, sv * 0.72, 34, 16, 12, "#4d5562", 0, { lichter: "#ffcf7a" }); // Terminal
    Z.zylinder(-su * 0.86, -sv * 0.55, 8, 16, "#c8ccd2", 0, { ring: "#ffb85a" });  // Tank
    var slots = [-0.62, -0.2, 0.22, 0.64].map(function (f) { return su * f; });
    var gebauteListe = sp.liste.filter(function (s) { return s.stufe > 0; });
    var zeigen = gebauteListe.slice(0, 3);
    zeigen.forEach(function (s, i) {
      var u = slots[i], v = -sv * 0.12, hoch = 92 + Math.min(10, s.stufe) * 3;
      Z.quader(u, v, 30, 30, 3, "#3a3f48");
      Z.turm(u + 17, v - 6, 14, hoch + 16, "#4a4f58", { arme: 9, licht: "#ff5a3c" });
      Z.rakete(u - 2, v + 2, hoch, 9);
      var q = P(u, v + 34, 4);
      marken.push({ x: q[0], y: q[1], text: s.buchstabe + (i === 2 && gebauteListe.length > 3 ? "+" + (gebauteListe.length - 3) : ""), art: "buchstabe" });
    });
    if (sp.naechster) {
      var i2 = zeigen.length, u2 = slots[i2], v2 = -sv * 0.12;
      Z.quader(u2, v2, 30, 30, 3, "#2f333b");
      Z.turm(u2 + 17, v2 - 6, 14, 96, sp.naechsterFrei ? "#5d6470" : "#3a3e46", { arme: 8 });
      var q2 = P(u2, v2 + 34, 4);
      marken.push({ x: q2[0], y: q2[1], text: sp.naechsterFrei ? "+" : "", art: sp.naechsterFrei ? "frei" : "schloss", buchstabe: sp.naechster });
    }
    return { marken: marken, hoehe: 150 };
  }

  // ---------- Hintergründe ----------
  var DEFS = "<defs>" +
    "<linearGradient id=\"kp-glanz\" x1=\"0\" x2=\"1\"><stop offset=\"0\" stop-color=\"#fff\" stop-opacity=\".26\"/><stop offset=\".35\" stop-color=\"#fff\" stop-opacity=\".05\"/><stop offset=\".72\" stop-color=\"#000\" stop-opacity=\".18\"/><stop offset=\"1\" stop-color=\"#000\" stop-opacity=\".42\"/></linearGradient>" +
    "<linearGradient id=\"kp-rakete\" x1=\"0\" x2=\"1\"><stop offset=\"0\" stop-color=\"#6e3518\"/><stop offset=\".35\" stop-color=\"#e29a58\"/><stop offset=\".62\" stop-color=\"#b8642e\"/><stop offset=\"1\" stop-color=\"#4e230e\"/></linearGradient>" +
    "<radialGradient id=\"kp-glas\" cx=\".4\" cy=\".35\" r=\".75\"><stop offset=\"0\" stop-color=\"#c8f6ff\" stop-opacity=\".6\"/><stop offset=\".55\" stop-color=\"#2c9ad0\" stop-opacity=\".38\"/><stop offset=\"1\" stop-color=\"#123a70\" stop-opacity=\".7\"/></radialGradient>" +
    "<radialGradient id=\"kp-vignette\" cx=\".5\" cy=\".45\" r=\".75\"><stop offset=\".6\" stop-color=\"#000\" stop-opacity=\"0\"/><stop offset=\"1\" stop-color=\"#000\" stop-opacity=\".55\"/></radialGradient>" +
    "<filter id=\"kp-leuchten\" x=\"-50%\" y=\"-50%\" width=\"200%\" height=\"200%\"><feGaussianBlur stdDeviation=\"2.2\" result=\"b\"/><feMerge><feMergeNode in=\"b\"/><feMergeNode in=\"SourceGraphic\"/></feMerge></filter>" +
    "<filter id=\"kp-koernung\" x=\"0\" y=\"0\" width=\"100%\" height=\"100%\"><feTurbulence type=\"fractalNoise\" baseFrequency=\".85\" numOctaves=\"2\" seed=\"7\"/><feColorMatrix values=\"0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.3 1.05\"/></filter>" +
    "<filter id=\"kp-wolke\" x=\"-20%\" y=\"-50%\" width=\"140%\" height=\"200%\"><feGaussianBlur stdDeviation=\"6\"/></filter>" +
    "</defs>";

  function sterne(rnd, n, yMax, deckkraft) {
    var s = "";
    for (var i = 0; i < n; i++) s += "<circle cx=\"" + r1(rnd() * BREITE) + "\" cy=\"" + r1(rnd() * yMax) + "\" r=\"" + r1(0.4 + rnd() * 1.1) + "\" fill=\"#fff\" opacity=\"" + r1((0.25 + rnd() * 0.7) * deckkraft * 10) / 10 + "\"/>";
    return s;
  }
  function berge(rnd, yBasis, hoehe, farbe, kante, schritt) {
    var p = [[0, yBasis + 30], [0, yBasis]], x = 0;
    while (x < BREITE) { x += schritt * (0.5 + rnd()); var h = rnd() < 0.18 ? hoehe * (0.6 + rnd() * 0.6) : hoehe * rnd() * 0.35; p.push([x, yBasis - h]); }
    p.push([BREITE, yBasis + 30]);
    return "<polygon points=\"" + pts(p) + "\" fill=\"" + farbe + "\"" + (kante ? " stroke=\"" + kante + "\" stroke-width=\"1\" stroke-opacity=\".5\"" : "") + "/>";
  }
  function steine(rnd, n, yVon, yBis, farbe, kappe, frei) {
    var s = "";
    for (var i = 0; i < n; i++) {
      var x = rnd() * BREITE, y = yVon + rnd() * (yBis - yVon), gr = (2 + rnd() * 7) * (0.5 + (y - yVon) / (yBis - yVon));
      if (frei && frei(x, y)) continue;
      var p = [[x - gr, y], [x - gr * 0.6, y - gr * (0.5 + rnd() * 0.5)], [x + gr * 0.2, y - gr * (0.7 + rnd() * 0.4)], [x + gr, y - gr * 0.2], [x + gr * 0.8, y + gr * 0.2]];
      s += "<polygon points=\"" + pts(p) + "\" fill=\"" + farbe + "\"/>";
      if (kappe) s += "<polygon points=\"" + pts([p[1], p[2], [x + gr * 0.1, y - gr * 0.35]]) + "\" fill=\"" + kappe + "\" opacity=\".75\"/>";
    }
    return s;
  }
  function felsen(x, y, gr, farbe, kappe) {
    var p = [[x - gr, y], [x - gr * 0.8, y - gr * 0.55], [x - gr * 0.35, y - gr * 0.8], [x + gr * 0.2, y - gr * 0.95], [x + gr * 0.7, y - gr * 0.6], [x + gr, y - gr * 0.1], [x + gr * 0.9, y + gr * 0.15]];
    return "<polygon points=\"" + pts(p) + "\" fill=\"" + farbe + "\"/><polygon points=\"" + pts([p[1], p[2], p[3], p[4], [x + gr * 0.1, y - gr * 0.45]]) + "\" fill=\"" + kappe + "\" opacity=\".55\"/>";
  }
  var HORIZONT = 172;

  function hintergrundProduktion(frei) {
    var rnd = zufall(1312), s = "";
    s += "<linearGradient id=\"kp-himmel\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#040b14\"/><stop offset=\".65\" stop-color=\"#0d2530\"/><stop offset=\"1\" stop-color=\"#2a4a48\"/></linearGradient>" +
      "<radialGradient id=\"kp-planet\" cx=\".35\" cy=\".3\" r=\".8\"><stop offset=\"0\" stop-color=\"#d4e2ea\"/><stop offset=\".45\" stop-color=\"#7f97a6\"/><stop offset=\".8\" stop-color=\"#2c3c4a\"/><stop offset=\"1\" stop-color=\"#0e1720\"/></radialGradient>" +
      "<linearGradient id=\"kp-boden\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#5a3f2c\"/><stop offset=\".25\" stop-color=\"#6b4429\"/><stop offset=\".7\" stop-color=\"#4d2f1b\"/><stop offset=\"1\" stop-color=\"#2a1910\"/></linearGradient>";
    s = "<defs>" + s + "</defs>";
    s += "<rect width=\"" + BREITE + "\" height=\"" + (HORIZONT + 20) + "\" fill=\"url(#kp-himmel)\"/>" + sterne(rnd, 90, HORIZONT - 20, 1);
    s += "<circle cx=\"640\" cy=\"" + (HORIZONT + 36) + "\" r=\"205\" fill=\"#5fb3c9\" opacity=\".12\" filter=\"url(#kp-wolke)\"/>";
    s += "<circle cx=\"640\" cy=\"" + (HORIZONT + 40) + "\" r=\"190\" fill=\"url(#kp-planet)\"/>";
    s += "<circle cx=\"925\" cy=\"58\" r=\"17\" fill=\"#cfd8de\"/><circle cx=\"931\" cy=\"54\" r=\"17\" fill=\"#0a1620\" opacity=\".75\"/>";
    s += berge(rnd, HORIZONT + 4, 24, "#3a2a22", "#8a6a50", 38) + berge(rnd, HORIZONT + 12, 16, "#4a3324", null, 26);
    s += "<rect y=\"" + (HORIZONT + 8) + "\" width=\"" + BREITE + "\" height=\"" + (HOEHE - HORIZONT) + "\" fill=\"url(#kp-boden)\"/>";
    s += "<rect y=\"" + (HORIZONT + 8) + "\" width=\"" + BREITE + "\" height=\"" + (HOEHE - HORIZONT) + "\" fill=\"#2a170c\" filter=\"url(#kp-koernung)\" opacity=\".35\"/>";
    s += "<rect y=\"" + (HORIZONT + 4) + "\" width=\"" + BREITE + "\" height=\"26\" fill=\"#7fb3b8\" opacity=\".08\" filter=\"url(#kp-wolke)\"/>";
    for (var i = 0; i < 14; i++) { var y = HORIZONT + 30 + rnd() * 400; s += "<ellipse cx=\"" + r1(rnd() * BREITE) + "\" cy=\"" + r1(y) + "\" rx=\"" + r1(40 + rnd() * 120) + "\" ry=\"" + r1(4 + rnd() * 10) + "\" fill=\"" + (rnd() < 0.5 ? "#7a5236" : "#3a2416") + "\" opacity=\".35\"/>"; }
    s += "<ellipse cx=\"600\" cy=\"352\" rx=\"46\" ry=\"14\" fill=\"#2c1a10\" opacity=\".55\"/><ellipse cx=\"600\" cy=\"349\" rx=\"38\" ry=\"10\" fill=\"#3d2818\"/>";
    s += steine(rnd, 120, HORIZONT + 20, HOEHE - 10, "#3a2416", "#8a6448", frei);
    s += felsen(70, 560, 44, "#3a2617", "#7a5436") + felsen(1140, 560, 52, "#3a2617", "#7a5436") + felsen(1110, 220, 22, "#4a3020", "#8a6448") + felsen(40, 240, 26, "#4a3020", "#8a6448");
    return s;
  }
  function hintergrundAnlagen(frei) {
    var rnd = zufall(2207), s = "";
    s += "<linearGradient id=\"kp-himmel-a\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#171433\"/><stop offset=\".38\" stop-color=\"#46285a\"/><stop offset=\".66\" stop-color=\"#b4504a\"/><stop offset=\".86\" stop-color=\"#f08c4c\"/><stop offset=\"1\" stop-color=\"#ffc777\"/></linearGradient>" +
      "<radialGradient id=\"kp-sonne\" cx=\".5\" cy=\".5\" r=\".5\"><stop offset=\"0\" stop-color=\"#fff1c4\" stop-opacity=\".95\"/><stop offset=\".25\" stop-color=\"#ffc472\" stop-opacity=\".55\"/><stop offset=\"1\" stop-color=\"#ff8a4a\" stop-opacity=\"0\"/></radialGradient>" +
      "<linearGradient id=\"kp-riese\" x1=\"0\" y1=\"0\" x2=\".25\" y2=\"1\"><stop offset=\"0\" stop-color=\"#e6b48a\"/><stop offset=\".18\" stop-color=\"#c98a62\"/><stop offset=\".3\" stop-color=\"#e9c39a\"/><stop offset=\".45\" stop-color=\"#b97352\"/><stop offset=\".58\" stop-color=\"#dcaa80\"/><stop offset=\".72\" stop-color=\"#a8664a\"/><stop offset=\".86\" stop-color=\"#d49c74\"/><stop offset=\"1\" stop-color=\"#9a5a40\"/></linearGradient>" +
      "<radialGradient id=\"kp-schatten\" cx=\".22\" cy=\".3\" r=\".95\"><stop offset=\".35\" stop-color=\"#1a1030\" stop-opacity=\"0\"/><stop offset=\"1\" stop-color=\"#1a1030\" stop-opacity=\".85\"/></radialGradient>" +
      "<linearGradient id=\"kp-boden-a\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#b49aa6\"/><stop offset=\".18\" stop-color=\"#857a9a\"/><stop offset=\".6\" stop-color=\"#565071\"/><stop offset=\"1\" stop-color=\"#2b2740\"/></linearGradient>";
    s = "<defs>" + s + "</defs>";
    s += "<rect width=\"" + BREITE + "\" height=\"" + (HORIZONT + 20) + "\" fill=\"url(#kp-himmel-a)\"/>" + sterne(rnd, 40, 70, 0.6);
    s += "<circle cx=\"250\" cy=\"" + (HORIZONT + 4) + "\" r=\"230\" fill=\"url(#kp-sonne)\"/>";
    for (var w = 0; w < 6; w++) s += "<ellipse cx=\"" + r1(rnd() * BREITE) + "\" cy=\"" + r1(60 + rnd() * 90) + "\" rx=\"" + r1(70 + rnd() * 140) + "\" ry=\"" + r1(5 + rnd() * 6) + "\" fill=\"#ffb08a\" opacity=\".22\" filter=\"url(#kp-wolke)\"/>";
    s += "<circle cx=\"585\" cy=\"118\" r=\"104\" fill=\"url(#kp-riese)\"/><circle cx=\"585\" cy=\"118\" r=\"104\" fill=\"url(#kp-schatten)\"/>";
    s += "<circle cx=\"690\" cy=\"150\" r=\"36\" fill=\"#d9b8a0\"/><circle cx=\"690\" cy=\"150\" r=\"36\" fill=\"url(#kp-schatten)\"/>";
    [[170, 84, 1], [252, 66, 1.3], [722, 92, 0.9], [1010, 60, 0.7]].forEach(function (f) {
      s += "<g transform=\"translate(" + f[0] + " " + f[1] + ") scale(" + f[2] + ")\"><path d=\"M-16,0 L-6,-4 L8,-4 L18,0 L8,3 L-6,3Z\" fill=\"#2a2030\"/><path d=\"M-4,-4 L0,-8 L5,-4Z\" fill=\"#3a2d40\"/><circle cx=\"-15\" cy=\"0\" r=\"1.6\" fill=\"#ffcf7a\" filter=\"url(#kp-leuchten)\"/><circle cx=\"17\" cy=\"0\" r=\"1.2\" fill=\"#ff8a5a\"/></g>";
    });
    s += berge(rnd, HORIZONT + 4, 30, "#4a3552", "#ffb27a", 42) + berge(rnd, HORIZONT + 12, 18, "#5e4a68", "#ffcf9a", 28);
    s += "<rect y=\"" + (HORIZONT + 8) + "\" width=\"" + BREITE + "\" height=\"" + (HOEHE - HORIZONT) + "\" fill=\"url(#kp-boden-a)\"/>";
    s += "<rect y=\"" + (HORIZONT + 8) + "\" width=\"" + BREITE + "\" height=\"" + (HOEHE - HORIZONT) + "\" fill=\"#f2f0ff\" filter=\"url(#kp-koernung)\" opacity=\".22\"/>";
    s += "<rect y=\"" + (HORIZONT + 2) + "\" width=\"" + BREITE + "\" height=\"30\" fill=\"#ffc89a\" opacity=\".18\" filter=\"url(#kp-wolke)\"/>";
    for (var i = 0; i < 16; i++) { var y = HORIZONT + 30 + rnd() * 400; s += "<ellipse cx=\"" + r1(rnd() * BREITE) + "\" cy=\"" + r1(y) + "\" rx=\"" + r1(50 + rnd() * 130) + "\" ry=\"" + r1(3 + rnd() * 8) + "\" fill=\"" + (rnd() < 0.55 ? "#d8d2ee" : "#3a3450") + "\" opacity=\".22\"/>"; }
    s += steine(rnd, 130, HORIZONT + 20, HOEHE - 10, "#2e2840", "#e8e4ff", frei);
    s += felsen(60, 570, 50, "#2a2438", "#d9d4f0") + felsen(1150, 585, 46, "#2a2438", "#d9d4f0") + felsen(110, 228, 30, "#3a3250", "#ffd2b0") + felsen(1120, 232, 24, "#3a3250", "#ffd2b0");
    return s;
  }

  function strassen(tab, plaetze, farbe) {
    var s = "", pos = {};
    plaetze.forEach(function (p) { pos[p.id] = p; });
    (STRASSEN[tab] || []).forEach(function (st) {
      var a = pos[st[0]], b = pos[st[1]]; if (!a || !b) return;
      var mx = (a.cx + b.cx) / 2, my = Math.max(a.cy, b.cy) + 12, d = "M" + a.cx + "," + a.cy + " Q" + r1(mx) + "," + r1(my) + " " + b.cx + "," + b.cy;
      s += "<path d=\"" + d + "\" stroke=\"" + farbe + "\" stroke-width=\"11\" fill=\"none\" opacity=\".85\" stroke-linecap=\"round\"/>" +
        "<path d=\"" + d + "\" stroke=\"#ffcf7a\" stroke-width=\"2\" fill=\"none\" stroke-dasharray=\"1 13\" stroke-linecap=\"round\" opacity=\".75\"/>";
    });
    return s;
  }

  /**
   * Baut die Szene eines Tabs.
   * info: { stufen: {id: n}, gesperrt: {id: true}, startplaetze: { liste, naechster, naechsterFrei } }
   * → { svg, plaetze: [{ id, x, y, schildY, mitteY, gross, marken }] } – x/y in Prozent der Szene.
   */
  function szeneSvg(tab, info) {
    var layout = LAYOUT_SVG[tab] || LAYOUT_SVG.produktion, plaetze = [];
    var frei = function (x, y) { return layout.some(function (p) { var sx = (p.su || p.s) * 1.45, sy = (p.sv || p.s) * 1.0; return Math.abs(x - p.cx) < sx && Math.abs(y - p.cy) < sy; }); };
    var svg = "<svg class=\"kp-svg\" viewBox=\"0 0 " + BREITE + " " + HOEHE + "\" preserveAspectRatio=\"none\" xmlns=\"http://www.w3.org/2000/svg\" role=\"img\" aria-label=\"Planetenkarte " + (tab === "anlagen" ? "Anlagen" : "Produktion") + "\">" + DEFS;
    svg += tab === "anlagen" ? hintergrundAnlagen(frei) : hintergrundProduktion(frei);
    svg += strassen(tab, layout, tab === "anlagen" ? "#2c2840" : "#2b1d14");
    layout.slice().sort(function (a, b) { return a.cy - b.cy; }).forEach(function (pl) {
      var n = (info.stufen && info.stufen[pl.id]) || 0, t = wuchs(n), P = projektor(pl.cx, pl.cy, pl.rot), Z = zeichner(P), gesperrt = info.gesperrt && info.gesperrt[pl.id];
      var hoehe, marken = [], k = 1, gebaeudeSvg = "";
      if (pl.gross) {
        var rf = raumflughafen(Z, pl, { stufe: n, startplaetze: info.startplaetze });
        hoehe = rf.hoehe; marken = rf.marken;
        gebaeudeSvg = Z.svg();
      } else {
        platte(Z, pl.s, pl.s, { plus: t === 0 && !gesperrt, schloss: t === 0 && gesperrt });
        var plattenSvg = Z.svg();
        var ZG = zeichner(P), sp = SPRITES[pl.id];
        if (t > 0 && sp) { sp.zeichne(ZG, t); k = SKALA[t]; hoehe = sp.hoehe * k; }
        else hoehe = 12;
        gebaeudeSvg = plattenSvg + (t > 0 ? "<g class=\"kp-gebaeude\" transform=\"translate(" + pl.cx + " " + pl.cy + ") scale(" + k + ") translate(" + (-pl.cx) + " " + (-pl.cy) + ")\">" + ZG.svg() + "</g>" : "");
      }
      var su = pl.su || pl.s, sv = pl.sv || pl.s, ausX = (su * P.ca + sv * P.sa) * 1.02, ausY = (su * P.sa + sv * P.ca) * T;
      var oben = pl.cy - Math.max(hoehe, 14) - 10;
      var marke = marken.map(function (m) {
        if (m.art === "schloss") return schlossSymbol(m.x, m.y, 0.85);
        return "<g class=\"kp-marke\"><circle cx=\"" + r1(m.x) + "\" cy=\"" + r1(m.y) + "\" r=\"10\" fill=\"#10141c\" stroke=\"#6f7f96\"/><text x=\"" + r1(m.x) + "\" y=\"" + r1(m.y + 4) + "\" text-anchor=\"middle\" font-size=\"" + (m.text.length > 1 ? 9 : 11) + "\" font-weight=\"700\" fill=\"#e6eef8\" font-family=\"Verdana, sans-serif\">" + m.text + "</text></g>";
      }).join("");
      svg += "<g class=\"kp-platz" + (t === 0 ? " leer" : "") + "\" data-plot=\"" + pl.id + "\" role=\"button\" tabindex=\"-1\" aria-label=\"" + pl.id + "\">" +
        "<rect class=\"kp-treffer\" x=\"" + r1(pl.cx - ausX) + "\" y=\"" + r1(oben) + "\" width=\"" + r1(2 * ausX) + "\" height=\"" + r1(pl.cy + ausY - oben + 4) + "\" fill=\"transparent\"/>" +
        gebaeudeSvg + marke + "</g>";
      plaetze.push({ id: pl.id, x: pl.cx / BREITE * 100, y: pl.cy / HOEHE * 100, schildY: Math.max(2, (oben - 8) / HOEHE * 100), mitteY: (t === 0 && !pl.gross ? pl.cy + 4 : pl.cy - hoehe * 0.55) / HOEHE * 100, gross: !!pl.gross, stufeWuchs: t });
    });
    svg += "<rect width=\"" + BREITE + "\" height=\"" + HOEHE + "\" fill=\"url(#kp-vignette)\" pointer-events=\"none\"/></svg>";
    return { svg: svg, plaetze: plaetze };
  }


  // =====================================================================================================
  // 0.26.0 (Sandro pt86u): Bitmap-Sprites im Stil der Konzeptbilder (vorgerendert, WebP mit Alpha).
  // Bühne 1280×720 (16:9 wie die Konzeptbilder). Jedes Gebäude: Pad + Sprite in 4 Wuchsstufen.
  // Das SVG oben (szeneSvg) bleibt als Ersatz, falls die Bilder nicht laden (SS.ui.planetenkarte.nurSvg).
  // =====================================================================================================
  var BB = 1280, BH = 720, ASSET = "assets/karte/";
  // Bildmaße (Breite, Höhe) aus /workspace/sternenspiel-sprites/out/manifest.json – nur fürs Seitenverhältnis.
  var MASSE = {"metallmine":[[187,131],[278,210],[334,244],[380,296]],"siliziummine":[[112,96],[204,181],[295,248],[380,325]],"bohrstation":[[144,169],[289,240],[334,257],[380,275]],"solarfarm":[[166,123],[283,188],[280,210],[380,273]],"oelverbrennung":[[183,167],[289,248],[323,276],[380,325]],"kunststoffwerk_t1":[[206,180],[289,235],[334,261],[380,296]],"kunststoffwerk_t2":[[236,181],[289,220],[334,260],[380,304]],"kunststoffwerk_t3":[[205,167],[289,240],[334,284],[380,297]],"forschungseinrichtung":[[139,103],[231,210],[301,253],[380,319]],"werft":[[187,179],[278,230],[334,240],[380,288]],"verteidigungswerft":[[236,182],[289,218],[334,248],[380,253]],"geologiestation":[[236,168],[289,208],[334,250],[380,266]],"turm-rakete":[220,321],"turm-leer":[200,339],"pad-plus":[300,190],"pad":[300,192],"startfeld":[640,319]};
  // 0.27.0 (Sandro pt87u/t88u): Anordnung, Größe und Perspektive wie die Frühphasen-Konzeptbilder
  // produktion-final(-v3)-fruehphase.jpg / anlagen-final-v3-fruehphase.jpg (Koordinaten 1280×720 = Mittelpunkt am Boden).
  // Steht ein Gebäude, gibt es KEIN Pad mehr – nur leere Plätze zeigen das „+“-Pad. Deko-Pads = freie Flächen ohne Funktion.
  var LAYOUT = {
    produktion: [
      { id: "metallmine",        cx: 275,  cy: 372, typ: 1.05 },
      { id: "siliziummine",      cx: 650,  cy: 345, typ: 0.55 },
      { id: "solarfarm",         cx: 960,  cy: 395, typ: 0.85 },
      { id: "bohrstation",       cx: 575,  cy: 233, typ: 0.85 },
      { id: "kunststoffwerk_t1", cx: 848,  cy: 262, typ: 0.85 },
      { id: "kunststoffwerk_t2", cx: 945,  cy: 205, typ: 0.85 },
      { id: "kunststoffwerk_t3", cx: 1170, cy: 368, typ: 0.8 },
      { id: "oelverbrennung",    cx: 882,  cy: 550, typ: 0.8 }
    ],
    anlagen: [
      { id: "verteidigungswerft",    cx: 650, cy: 262, typ: 0.75 },
      { id: "werft",                 cx: 452, cy: 318, typ: 0.62 },
      { id: "forschungseinrichtung", cx: 220, cy: 392, typ: 0.82 },
      { id: "geologiestation",       cx: 640, cy: 458, typ: 0.66 },
      { id: "raumflughafen",         cx: 955, cy: 420, w: 520, gross: true }
    ]
  };
  var DEKO = {
    produktion: [[380, 205], [410, 276], [102, 282], [477, 445], [291, 532]],
    anlagen: [[330, 215], [1140, 300], [330, 520]]
  };
  var WUCHS = [0, 1, 1.25, 1.45, 1.65];          // Gebäudegröße je Wuchsstufe (Stufe 1–4, 5–9, 10–14, 15+)
  var BODEN = { produktion: "#3a2315", anlagen: "#4d4160" };
  /** Pad-Breite nach Perspektive (aus dem Konzeptbild gemessen). */
  function padBreite(tab, y) { return tab === "anlagen" ? 196 + 0.13 * y : 49 + 0.284 * y; }
  function padTiefe(y) { return 0.2 + Math.max(0, y - 205) * 0.00048; }
  // Starttürme relativ zur Feldmitte (Fußpunkt) – wie im Konzept auf der Feldachse.
  var TUERME = [[-150, 4], [-48, 34], [54, 64], [156, 94]];

  function bild(name) { return ASSET + name + ".webp" + (SS.VERSION ? "?v=" + SS.VERSION : ""); }
  function img(name, x, y, w, h, kl) {
    return "<image class=\"" + (kl || "kp-sprite") + "\" href=\"" + bild(name) + "\" x=\"" + r1(x) + "\" y=\"" + r1(y) + "\" width=\"" + r1(w) + "\" height=\"" + r1(h) + "\" preserveAspectRatio=\"none\"/>";
  }
  function markeText(x, y, text) {
    return "<g class=\"kp-marke\"><circle cx=\"" + r1(x) + "\" cy=\"" + r1(y) + "\" r=\"12\" fill=\"#0e131b\" fill-opacity=\".88\" stroke=\"#56657a\" stroke-width=\"1.2\"/><text x=\"" + r1(x) + "\" y=\"" + r1(y + 4.5) + "\" text-anchor=\"middle\" font-size=\"" + (text.length > 1 ? 10 : 13) + "\" font-weight=\"600\" fill=\"#e6eef8\" font-family=\"Segoe UI, Roboto, Verdana, sans-serif\">" + text + "</text></g>";
  }
  function markeSchloss(x, y) {
    return "<g class=\"kp-marke\"><circle cx=\"" + r1(x) + "\" cy=\"" + r1(y) + "\" r=\"12\" fill=\"#0e131b\" fill-opacity=\".88\" stroke=\"#56657a\" stroke-width=\"1.2\"/>" +
      "<rect x=\"" + r1(x - 4.5) + "\" y=\"" + r1(y - 1) + "\" width=\"9\" height=\"7\" rx=\"1.2\" fill=\"#dfe6ee\"/><path d=\"M" + r1(x - 2.8) + "," + r1(y - 1) + " v-2.6 a2.8,2.8 0 0 1 5.6,0 v2.6\" fill=\"none\" stroke=\"#dfe6ee\" stroke-width=\"1.5\"/></g>";
  }
  function plusZeichen(x, y, gr) {
    return "<path d=\"M" + r1(x - gr) + "," + r1(y) + "h" + r1(2 * gr) + "M" + r1(x) + "," + r1(y - gr * 0.62) + "v" + r1(gr * 1.24) + "\" stroke=\"#9fb2c8\" stroke-width=\"2.4\" stroke-linecap=\"round\" opacity=\".85\"/>";
  }

  function defs(tab) {
    var mx = tab === "anlagen"
      ? "1.02 0.06 0 0 0.01  0.02 0.86 0.03 0 0  0.04 0.02 0.84 0 0.015  0 0 0 1 0"   // Sonnenuntergang: warm, leicht violette Schatten
      : "0.86 0.05 0 0 0  0.02 0.74 0.02 0 0  0 0.03 0.66 0 0  0 0 0 1 0";             // Wüstennacht: wärmer + dunkler
    var b = BODEN[tab] || BODEN.produktion;
    return "<defs><filter id=\"kp-farbe\" color-interpolation-filters=\"sRGB\"><feColorMatrix type=\"matrix\" values=\"" + mx + "\"/></filter>" +
      "<filter id=\"kp-weich\" x=\"-50%\" y=\"-50%\" width=\"200%\" height=\"200%\"><feGaussianBlur stdDeviation=\"7\"/></filter>" +
      "<filter id=\"kp-weich-k\" x=\"-50%\" y=\"-50%\" width=\"200%\" height=\"200%\"><feGaussianBlur stdDeviation=\"2.2\"/></filter>" +
      "<radialGradient id=\"kp-staub\"><stop offset=\".62\" stop-color=\"" + b + "\" stop-opacity=\"0\"/><stop offset=\".84\" stop-color=\"" + b + "\" stop-opacity=\".28\"/><stop offset=\"1\" stop-color=\"" + b + "\" stop-opacity=\"0\"/></radialGradient>" +
      "<linearGradient id=\"kp-padflaeche\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#22262c\"/><stop offset=\"1\" stop-color=\"#15171b\"/></linearGradient></defs>";
  }
  /** Kontaktschatten (Licht von hinten/oben → Schatten leicht nach vorne rechts) + Erde/Staub am Fuß. */
  function schatten(cx, cy, w, tiefe) {
    return "<ellipse cx=\"" + r1(cx + w * 0.05) + "\" cy=\"" + r1(cy + w * 0.03) + "\" rx=\"" + r1(w * 0.56) + "\" ry=\"" + r1(w * tiefe * 0.62) + "\" fill=\"#000\" opacity=\".55\" filter=\"url(#kp-weich)\"/>";
  }
  function staub(cx, cy, w, tiefe) {
    return "<ellipse cx=\"" + r1(cx) + "\" cy=\"" + r1(cy + w * 0.02) + "\" rx=\"" + r1(w * 0.54) + "\" ry=\"" + r1(w * tiefe * 0.62) + "\" fill=\"url(#kp-staub)\" pointer-events=\"none\"/>";
  }
  /** Produktion: frontales, perspektivisches Pad wie im Konzept (gestrichelte Kante, „+“), leicht in den Boden gesetzt. */
  function padFrontal(cx, cy, w, plus, schloss) {
    var h = w * padTiefe(cy), ob = w * 0.47, un = w * 0.5, d = Math.max(2, h * 0.12), s = "";
    var P = [[cx - ob, cy - h / 2], [cx + ob, cy - h / 2], [cx + un, cy + h / 2], [cx - un, cy + h / 2]];
    var i = 0.075, I = [[cx - ob * (1 - i * 1.2), cy - h / 2 + h * i * 1.6], [cx + ob * (1 - i * 1.2), cy - h / 2 + h * i * 1.6], [cx + un * (1 - i * 1.15), cy + h / 2 - h * i * 1.6], [cx - un * (1 - i * 1.15), cy + h / 2 - h * i * 1.6]];
    s += "<ellipse cx=\"" + r1(cx + 4) + "\" cy=\"" + r1(cy + h * 0.35) + "\" rx=\"" + r1(un * 1.02) + "\" ry=\"" + r1(h * 0.55) + "\" fill=\"#000\" opacity=\".45\" filter=\"url(#kp-weich)\"/>";
    s += "<polygon points=\"" + pts([[cx - un, cy + h / 2], [cx + un, cy + h / 2], [cx + un, cy + h / 2 + d], [cx - un, cy + h / 2 + d]]) + "\" fill=\"#0b0c0e\" opacity=\".9\"/>";
    s += "<polygon points=\"" + pts(P) + "\" fill=\"url(#kp-padflaeche)\" opacity=\".93\"/>";
    s += "<polygon points=\"" + pts(I) + "\" fill=\"none\" stroke=\"#8fb0cf\" stroke-opacity=\".62\" stroke-width=\"" + r1(Math.max(1.2, w * 0.009)) + "\" stroke-dasharray=\"" + r1(w * 0.045) + " " + r1(w * 0.03) + "\"/>";
    s += "<polygon points=\"" + pts(P) + "\" fill=\"none\" stroke=\"" + BODEN.produktion + "\" stroke-width=\"4\" opacity=\".55\" filter=\"url(#kp-weich-k)\"/>";
    if (plus) s += "<path d=\"M" + r1(cx - w * 0.07) + "," + r1(cy) + "h" + r1(w * 0.14) + "M" + r1(cx) + "," + r1(cy - h * 0.22) + "v" + r1(h * 0.44) + "\" stroke=\"#9fb6cc\" stroke-opacity=\".8\" stroke-width=\"" + r1(Math.max(1.6, w * 0.012)) + "\" stroke-linecap=\"round\"/>";
    if (schloss) s += markeSchloss(cx, cy);
    return s;
  }
  /** Anlagen: gedrehtes Pad (Sprite) wie im Konzept, mit Schatten und Staubrand eingebettet. */
  function padSprite(cx, cy, w, plus, schloss) {
    var h = w * MASSE.pad[1] / MASSE.pad[0];
    return schatten(cx, cy, w * 0.92, 0.5) + "<g filter=\"url(#kp-farbe)\" opacity=\".9\">" + img(plus ? "pad-plus" : "pad", cx - w / 2, cy - h / 2, w, h, "kp-pad leer") + "</g>" + staub(cx, cy, w * 0.95, 0.55) + (schloss ? markeSchloss(cx, cy) : "");
  }

  function raumflughafenBild(pl, n, gesperrt, sp) {
    var fw = pl.w, fh = fw * MASSE.startfeld[1] / MASSE.startfeld[0], s = "", marken = "", oben = pl.cy - fh * 0.3;
    s += schatten(pl.cx, pl.cy, fw * 0.9, 0.42) + "<g filter=\"url(#kp-farbe)\" opacity=\".93\">" + img("startfeld", pl.cx - fw / 2, pl.cy - fh / 2, fw, fh, "kp-pad" + (n === 0 ? " leer" : "")) + "</g>" + staub(pl.cx, pl.cy, fw * 0.98, 0.5);
    if (n === 0) {
      if (gesperrt) marken += markeSchloss(pl.cx, pl.cy); else s += plusZeichen(pl.cx, pl.cy, 18);
      return { svg: s + marken, oben: pl.cy - 30, mitte: pl.cy };
    }
    sp = sp || {};
    var gebaut = (sp.liste || []).filter(function (x) { return x.stufe > 0; });
    var zeige = gebaut.slice(0, 3), extra = gebaut.length - zeige.length;
    var tw = 150, th = tw * MASSE["turm-rakete"][1] / MASSE["turm-rakete"][0];
    var lw = 118, lh = lw * MASSE["turm-leer"][1] / MASSE["turm-leer"][0];
    var teile = [];
    zeige.forEach(function (x, i) {
      var f = TUERME[i], bx = pl.cx + f[0], by = pl.cy + f[1];
      teile.push({ y: by, s: schatten(bx, by - 18, tw * 0.75, 0.4) + "<g filter=\"url(#kp-farbe)\">" + img("turm-rakete", bx - tw / 2, by - th, tw, th, "kp-sprite kp-rakete") + "</g>" });
      oben = Math.min(oben, by - th);
      marken += markeText(bx + 4, by + 22, i === 2 && extra > 0 ? x.buchstabe + "+" + extra : x.buchstabe);
    });
    if (sp.naechster) {
      var f2 = TUERME[zeige.length], bx2 = pl.cx + f2[0], by2 = pl.cy + f2[1];
      teile.push({ y: by2, s: "<g filter=\"url(#kp-farbe)\">" + img("turm-leer", bx2 - lw / 2, by2 - lh, lw, lh, "kp-sprite kp-turm-leer" + (sp.naechsterFrei ? "" : " gesperrt")) + "</g>" });
      marken += sp.naechsterFrei ? "<g class=\"kp-marke\"><circle cx=\"" + r1(bx2 + 4) + "\" cy=\"" + r1(by2 + 22) + "\" r=\"12\" fill=\"#0e131b\" fill-opacity=\".88\" stroke=\"#56657a\" stroke-width=\"1.2\"/>" + plusZeichen(bx2 + 4, by2 + 22, 6) + "</g>" : markeSchloss(bx2 + 4, by2 + 22);
      oben = Math.min(oben, by2 - lh);
    }
    teile.sort(function (a, b) { return a.y - b.y; }).forEach(function (t) { s += t.s; });
    return { svg: s + marken, oben: oben, mitte: pl.cy - 70 };
  }

  function szeneBild(tab, info) {
    tab = tab === "anlagen" ? "anlagen" : "produktion";
    var layout = LAYOUT[tab], plaetze = [], teile = [];
    var svg = "<svg class=\"kp-svg kp-bitmap\" viewBox=\"0 0 " + BB + " " + BH + "\" preserveAspectRatio=\"xMidYMid slice\" xmlns=\"http://www.w3.org/2000/svg\" role=\"img\" aria-label=\"Planetenkarte " + (tab === "anlagen" ? "Anlagen" : "Produktion") + "\">" + defs(tab);
    svg += img("bg-" + tab, 0, 0, BB, BH, "kp-hintergrund");
    var pad = tab === "anlagen" ? padSprite : padFrontal;
    (DEKO[tab] || []).forEach(function (d) {
      teile.push({ y: d[1], s: "<g class=\"kp-deko\" aria-hidden=\"true\">" + pad(d[0], d[1], padBreite(tab, d[1]), true, false) + "</g>" });
    });
    layout.forEach(function (pl) {
      var n = (info.stufen && info.stufen[pl.id]) || 0, t = wuchs(n), gesperrt = !!(info.gesperrt && info.gesperrt[pl.id]);
      var inhalt, oben, mitte, tO, tU, tB;
      if (pl.gross) {
        var rf = raumflughafenBild(pl, n, gesperrt, info.startplaetze);
        var fh = pl.w * MASSE.startfeld[1] / MASSE.startfeld[0];
        inhalt = rf.svg; oben = rf.oben; mitte = rf.mitte; tO = oben; tU = pl.cy + fh / 2; tB = pl.w * 0.42;
      } else {
        var pw = padBreite(tab, pl.cy);
        if (t === 0) {
          inhalt = pad(pl.cx, pl.cy, pw, !gesperrt, gesperrt);
          var ph = pw * (tab === "anlagen" ? 0.63 : padTiefe(pl.cy));
          oben = pl.cy - ph / 2 - 4; mitte = pl.cy; tO = pl.cy - ph / 2; tU = pl.cy + ph / 2; tB = pw * 0.5;
        } else {
          var m = MASSE[pl.id][t - 1], bw = pw * pl.typ * WUCHS[t], bh = bw * m[1] / m[0], unten = pl.cy + bw * 0.27;
          inhalt = schatten(pl.cx, pl.cy, bw, 0.5) +
            "<g filter=\"url(#kp-farbe)\">" + img(pl.id + "-" + t, pl.cx - bw / 2, unten - bh, bw, bh, "kp-sprite kp-gebaeude") + "</g>" + staub(pl.cx, pl.cy + bw * 0.04, bw, 0.5);
          oben = unten - bh; mitte = unten - bh * 0.55; tO = oben; tU = unten; tB = bw * 0.5;
        }
      }
      teile.push({ y: pl.cy, s: "<g class=\"kp-platz" + (t === 0 ? " leer" : "") + "\" data-plot=\"" + pl.id + "\" role=\"button\" tabindex=\"-1\" aria-label=\"" + pl.id + "\">" +
        "<rect class=\"kp-treffer\" x=\"" + r1(pl.cx - tB) + "\" y=\"" + r1(tO) + "\" width=\"" + r1(2 * tB) + "\" height=\"" + r1(tU - tO) + "\" fill=\"transparent\"/>" + inhalt + "</g>" });
      plaetze.push({ id: pl.id, x: pl.cx / BB * 100, y: pl.cy / BH * 100, schildY: Math.max(2, (oben - 6) / BH * 100), mitteY: mitte / BH * 100, gross: !!pl.gross, stufeWuchs: t });
    });
    teile.sort(function (a, b) { return a.y - b.y; }).forEach(function (x) { svg += x.s; });
    svg += "</svg>";
    return { svg: svg, plaetze: plaetze };
  }

  function szene(tab, info) {
    return SS.ui.planetenkarte && SS.ui.planetenkarte.nurSvg ? szeneSvg(tab, info) : szeneBild(tab, info);
  }

  SS.ui.planetenkarte = {
    szene: szene, szeneSvg: szeneSvg, szeneBild: szeneBild, wuchs: wuchs, LAYOUT: LAYOUT, BREITE: BB, HOEHE: BH, nurSvg: false,
    bilder: function () { var l = ["bg-produktion", "bg-anlagen", "pad", "pad-plus", "startfeld", "turm-rakete", "turm-leer"]; Object.keys(MASSE).forEach(function (k) { if (Array.isArray(MASSE[k][0])) for (var i = 1; i <= 4; i++) l.push(k + "-" + i); }); return l.map(bild); },
    tabVon: function (id) { return LAYOUT.anlagen.some(function (p) { return p.id === id; }) ? "anlagen" : LAYOUT.produktion.some(function (p) { return p.id === id; }) ? "produktion" : null; },
    ids: function (tab) { return (LAYOUT[tab] || []).map(function (p) { return p.id; }); }
  };
})(typeof window !== "undefined" ? window : globalThis);
