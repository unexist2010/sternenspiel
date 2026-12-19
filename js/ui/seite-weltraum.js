/*
 * Sternenspiel – Seite „Weltraum“ (0.16.0, Sandro pt40u): Sektor → Sonnensystem → Planet, OGame-artig reduziert.
 * Systemansicht: Positionen 1–12 (+ Expeditionsraum :13). Knöpfe springen per Deeplink ins Flottenfenster:
 *   #flotte/senden/<mission>/<S:SYS:P>  (Mission + Koordinaten vorausgefüllt)
 * Spionage schickt – wie OGame – automatisch eine Spionagesonde los (app.js → spionageSchnell).
 * Datenmodell unverändert (js/data/weltraum.js: 5 Sektoren, 300 Systeme, 60 je Sektor); sichtbar ist je Sektor
 * ein Fenster von SICHTBAR (=5) Sonnensystemen um das gewählte System. Beim Laden DOM-frei (Node-Tests).
 * 0.31.0: breite Bildschirme (h.breit()) → Galaxieansicht „Hybrid 1“ (Orbit + Zielliste), schmal → klassische Tabelle.
 */
(function (g) {
  "use strict";
  var SS = (g.SS = g.SS || {});
  SS.ui = SS.ui || {};
  var SICHTBAR = 5; // ANNAHME (Sandro: „4–5 Sonnensysteme pro Sektor“ in der Ansicht)

  /** Belegung eines Systems: 12 Zeilen {position, koord, art: eigen|gegner|leer, name, spieler, vernichtet}. DOM-frei. */
  function belegung(z, sys) {
    var D = SS.DATEN, W = D.weltraum, FL = SS.kern.flotte, s = W.system(sys);
    if (!s) return [];
    var eigene = FL.eigenePlaneten(z), gg = SS.kern.testphase ? SS.kern.testphase.alleGegner(z) : (z.gegner || []);
    return s.planeten.map(function (pl) {
      var k = { sektor: pl.sektor, system: pl.system, planet: pl.position };
      var gl = function (x) { return x.sektor === k.sektor && x.system === k.system && x.planet === k.planet; };
      var e = eigene.filter(gl)[0], x = gg.filter(gl)[0];
      var r = { position: pl.position, koord: W.koordinatenText(k), ziel: k, typ: pl.typ, art: "leer", name: "", spieler: "" };
      // 0.29.1 (Sandro pt109u): eigene Spionagesonden unterwegs zu diesem Planeten (Hin- und Rückflug) → Symbol in der Zeile
      r.sonden = (z.flotten || []).filter(function (f) { return f.mission === "spionieren" && f.ziel && gl(f.ziel); }).map(function (f) { return { id: f.id, phase: f.phase }; });
      var pt = function (t, o) { return t && t[o] ? (t[o].metall || 0) + (t[o].silizium || 0) : 0; };
      if (e) { r.art = "eigen"; r.name = e.name || pl.name; r.spieler = (z.spieler && z.spieler.name) || z.name || "Du";
        var ep = (z.planeten || []).filter(function (q) { return q.id === e.id; })[0];
        r.truemmerOrbit = pt(ep && ep.truemmer, "orbit"); r.schrottBoden = pt(ep && ep.truemmer, "boden");
        r.schild = !!(SS.kern.bergung && SS.kern.bergung.schildStatus(ep, Date.now()).aktiv); }
      else if (x) { r.truemmerOrbit = pt(x.truemmer, "orbit"); r.art = "gegner"; r.name = x.name; r.spieler = x.name;
        if (x.ki && SS.kern.ki) { var jt = (z.zeit && z.zeit.letzterTick) || Date.now(); r.kiArt = x.ki.art; r.punkte = SS.kern.ki.punkte(z, x, jt); r.kiAktiv = SS.kern.ki.aktiv(x, jt, z); r.tfAlter = SS.kern.ki.tfAlterTage(x, jt, z); } r.vernichtet = !x.ki && !(FL.summe(x.schiffe) + FL.summe(x.verteidigung)); } // 0.29.1: KI-Planeten ohne Militär (früh) sind nicht „vernichtet“
      return r;
    });
  }
  /** Sichtbares Fenster (SICHTBAR Systeme) im Sektor um sys. */
  function fenster(sys) {
    var W = SS.DATEN.weltraum, sk = W.sektor(W.sektorVonSystem(sys));
    var von = Math.max(sk.systemVon, Math.min(sys - Math.floor(SICHTBAR / 2), sk.systemBis - SICHTBAR + 1)), out = [];
    for (var n = von; n < von + SICHTBAR; n++) out.push(n);
    return out;
  }
  /** Deeplink ins Flottenfenster. */
  function link(mission, koord) { return "#flotte/senden/" + mission + "/" + koord; }

  SS.ui.weltraum = function (h) {
    var D = SS.DATEN, W = D.weltraum, esc = h.esc;
    function knopf(mission, koord, text, extra) {
      return "<a class=\"knopf klein wr-knopf wr-" + mission + "\" href=\"" + link(mission, koord) + "\" data-mission=\"" + mission + "\" data-koord=\"" + koord + "\" data-tip=\"" + text + "\" aria-label=\"" + text + "\"" + (extra || "") + ">" + SS.ui.symbole.svg(mission) + "</a>";
    }
    /** 0.30.0: „Flotten x/y“ (1 + Computer-Technologie, Sonden zählen mit). */
    function flottenChip(zz) {
      var sl = SS.kern.flotte.slots(zz);
      return "<span class=\"flotten-chip" + (sl.voll ? " voll" : "") + "\" id=\"wr-flotten-chip\" title=\"Gleichzeitige Flotten: 1 + Computer-Technologie (Sonden zählen mit)\">Flotten " + sl.belegt + "/" + (sl.max === null ? "∞" : sl.max) + "</span>";
    }
    function sondeHtml(r) {
      return (r.sonden || []).map(function (f) {
        var t = f.phase === "hin" ? "Spionagesonde unterwegs" : "Spionagesonde kehrt zurück";
        return " <span class=\"wr-sonde wr-sonde-" + (f.phase === "hin" ? "hin" : "rueck") + "\" data-sonde=\"" + esc(f.id) + "\" title=\"" + t + "\" aria-label=\"" + t + "\">" +
          SS.ui.symbole.svg("spionieren") + "<span class=\"wr-sonde-zeit\">" + (f.phase === "hin" ? "→ " : "← ") + "<span data-live=\"flug-rest:" + esc(f.id) + "\"></span></span></span>";
      }).join("");
    }
    // ---------------------------------------------------------------------------------------------
    // 0.31.0 (Sandro pt112u): Galaxieansicht „Hybrid 1“ für breite Bildschirme (PC, aufgeklapptes Fold,
    // Tablet quer): Orbit-Ansicht links (Sonne, 12 Positionen, Besitzer-Ring, Trümmer, Fluglinien),
    // kompakte Zielliste rechts. Auswahl in der Liste markiert den Planeten und umgekehrt (kein Popup).
    // Schmale Handys behalten die klassische Ansicht (h.breit() → false; in Node immer klassisch).
    var VB_W = 700, VB_H = 470, CX = 350, CY = 235, ORB = [[129, 84], [192, 116], [255, 147], [318, 178]];
    var A_POS = { 1: [0, 200], 2: [0, 300], 3: [0, 60], 4: [1, 150], 5: [1, 330], 6: [1, 100], 7: [2, 215], 8: [2, 260], 9: [2, 20], 10: [3, 150], 11: [3, 280], 12: [3, 50] };
    var EX_PT = [662, 34]; // Expeditionsraum: kleine Galaxie „in weiter Ferne“ (oben rechts im Orbit-Hintergrund)
    var RC = { eigen: "#3fe0e0", siedler: "#8fe08f", pirat: "#ff7a5a", rivale: "#c9a6ff", soeldner: "#ffd24a", gegner: "#ff7a5a", leer: "rgba(150,165,185,.5)" };
    var ART_NAME = { eigen: "Du", siedler: "Siedler", pirat: "Pirat", rivale: "Rivale", soeldner: "Söldner", gegner: "Gegner", leer: "Frei" };
    var BILD_TYP = { lava: [5], wueste: [1, 7], gestein: [10, 9], ozean: [3, 4], gas: [6, 8], eis: [2] };
    var URTEIL = { lohnt: ["lohnt", "✔ Lohnt sich"], riskant: ["riskant", "⚠ Riskant"], zu_stark: ["stark", "✖ Zu stark"], keine_flotte: ["unb", "Keine Kampfflotte"], unsicher: ["unb", "? Unsicher"] };
    var FARBE = { sonde: "#37c8ee", angriff: "#ff5a4f", rueck: "#7bf0a8", flug: "#cfd8e3" };
    var STRICH = { sonde: "7 6", angriff: "", rueck: "3 7", flug: "2 4" };
    var auswahl = {}, filterArt = "alle";
    function punkt(pos) { if (pos === SS.BALANCE.EXPEDITION.POSITION) return EX_PT; var o = A_POS[pos] || A_POS[1], r = ORB[o[0]], a = o[1] * Math.PI / 180; return [CX + r[0] * Math.cos(a), CY + r[1] * Math.sin(a)]; }
    function pz(x, y) { return "left:" + (x / VB_W * 100).toFixed(2) + "%;top:" + (y / VB_H * 100).toFixed(2) + "%"; }
    function kurz(n) { n = Math.floor(n || 0); return n >= 1e6 ? (n / 1e6).toFixed(n >= 1e7 ? 0 : 1).replace(".", ",") + " Mio." : n >= 1000 ? (n / 1000).toFixed(n >= 1e4 ? 0 : 1).replace(".", ",") + "k" : String(n); }
    function artVon(r) { return r.art === "gegner" ? (r.kiArt || "gegner") : r.art; }
    function gleich(a, b) { return a && b && a.sektor === b.sektor && a.system === b.system && a.planet === b.planet; }
    function eigenerPlanet(zz, ziel) { return (zz.planeten || []).filter(function (p) { return gleich(SS.kern.flotte.herkunftKoord(zz, p), ziel); })[0]; }
    function bildNr(zz, r, sys) {
      var ep = r.art === "eigen" && eigenerPlanet(zz, r.ziel);
      if (ep && ep.bild) return ep.bild;
      var l = BILD_TYP[r.typ] || [10]; return l[(sys * 7 + r.position * 3) % l.length];
    }
    /** Neuester Spionagebericht je Koordinate (Nachrichten, kat „spionage“). */
    function berichte(zz) {
      var m = {};
      (zz.nachrichten || []).forEach(function (n) {
        if (n.kat !== "spionage" || !n.daten || n.daten.veraltet) return; // 0.34.0: Berichte alter (ersetzter) KI-Planeten nicht mehr im Weltraum zeigen
        var k = typeof n.koord === "string" ? n.koord : n.koord ? W.koordinatenText(n.koord) : "";
        if (k && (!m[k] || (n.zeit || 0) > (m[k].zeit || 0))) m[k] = n.daten;
      });
      var lb = zz.letzterSpionagebericht; if (lb && lb.koordinaten && !lb.veraltet) { var kk = W.koordinatenText(lb.koordinaten); if (!m[kk] || (lb.zeit || 0) >= (m[kk].zeit || 0)) m[kk] = lb; }
      return m;
    }
    function rsSumme(o) { var s = 0; Object.keys(o || {}).forEach(function (k) { if (typeof o[k] === "number") s += o[k]; }); return s; }
    /** Flüge mit Bezug zu diesem System → Linien (Start/Ziel außerhalb: vom Rand). */
    function fluege(zz, sys, sektor) {
      var out = [];
      (zz.flotten || []).forEach(function (f) {
        if (!f.start || !f.ziel || f.phase === "halten") return;
        var rueck = f.phase === "rueck", von = rueck ? f.ziel : f.start, nach = rueck ? f.start : f.ziel;
        var hier = function (k) { return k.sektor === sektor && k.system === sys; };
        if (!hier(von) && !hier(nach)) return;
        var rand = function (k, ander) { var links = (k.system < sys) || (k.system === sys && k.sektor < sektor); var p = punkt(ander.planet); return [links ? 6 : VB_W - 6, Math.max(30, Math.min(VB_H - 30, p[1] - 40))]; };
        var a = hier(von) ? punkt(von.planet) : rand(von, nach), b = hier(nach) ? punkt(nach.planet) : rand(nach, von);
        var typ = rueck ? "rueck" : f.mission === "spionieren" ? "sonde" : f.mission === "angriff" ? "angriff" : "flug";
        out.push({ f: f, typ: typ, a: a, b: b, zielPos: !rueck && hier(nach) ? nach.planet : 0 });
      });
      return out;
    }
    function kuerze(a, b, da, db) { var dx = b[0] - a[0], dy = b[1] - a[1], l = Math.sqrt(dx * dx + dy * dy) || 1; return [[a[0] + dx / l * da, a[1] + dy / l * da], [b[0] - dx / l * db, b[1] - dy / l * db]]; }
    var FLUG_TEXT = { sonde: "Sonde", angriff: "Angriff", rueck: "Rückkehr", flug: "Flug" };
    function flugIcon(typ) { return typ === "sonde" ? SS.ui.symbole.svg("spionieren") : typ === "angriff" ? SS.ui.symbole.svg("angriff") : "<svg class=\"sym\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"" + (typ === "rueck" ? "M19 12H5M11 6l-6 6 6 6" : "M5 12h14M13 6l6 6-6 6") + "\"/></svg>"; }
    function flugHtml(fl) {
      var svg = "<svg class=\"gx-fluglinien\" viewBox=\"0 0 " + VB_W + " " + VB_H + "\" aria-hidden=\"true\"><defs>" + Object.keys(FARBE).map(function (k) {
        return "<marker id=\"gx-pfeil-" + k + "\" markerWidth=\"9\" markerHeight=\"9\" refX=\"8\" refY=\"4.5\" orient=\"auto\"><path d=\"M0,0.6 L0,8.4 L8.2,4.5 z\" fill=\"" + FARBE[k] + "\"/></marker>"; }).join("") + "</defs>";
      var chips = "";
      fl.forEach(function (x, i) {
        var l = kuerze(x.a, x.b, 30, 36);
        svg += "<line class=\"gx-linie gx-" + x.typ + "\" x1=\"" + l[0][0].toFixed(1) + "\" y1=\"" + l[0][1].toFixed(1) + "\" x2=\"" + l[1][0].toFixed(1) + "\" y2=\"" + l[1][1].toFixed(1) + "\" stroke=\"" + FARBE[x.typ] + "\" stroke-width=\"2.2\" stroke-linecap=\"round\"" + (STRICH[x.typ] ? " stroke-dasharray=\"" + STRICH[x.typ] + "\"" : "") + " marker-end=\"url(#gx-pfeil-" + x.typ + ")\"/>";
        // Chip auf der Linie, leicht seitlich versetzt (abwechselnd), damit sich kurze Linien nicht überdecken
        var dx = l[1][0] - l[0][0], dy = l[1][1] - l[0][1], len = Math.sqrt(dx * dx + dy * dy) || 1, t = len < 140 ? 0.5 : 0.42 + (i % 3) * 0.08;
        var seite = (i % 2 ? -1 : 1) * (len < 140 ? 24 : 12), cx = l[0][0] + dx * t - dy / len * seite, cy = l[0][1] + dy * t + dx / len * seite;
        chips += "<span class=\"gx-flugchip gx-" + x.typ + "\" data-flug=\"" + esc(x.f.id) + "\" style=\"" + pz(cx, cy) + "\">" + flugIcon(x.typ) + " " + FLUG_TEXT[x.typ] + " " + (x.typ === "rueck" ? "←" : "→") + " <span data-live=\"flug-rest:" + esc(x.f.id) + "\"></span></span>";
      });
      return svg + "</svg>" + chips;
    }
    function planetHtml(zz, r, sys, sel, ziele, heimK) {
      var c = punkt(r.position), art = artVon(r), frei = r.art === "leer", tf = r.truemmerOrbit || 0;
      var heim = r.art === "eigen" && gleich(r.ziel, heimK), zl = ziele[r.position];
      return "<div class=\"gx-pl gx-" + art + (frei ? " frei" : "") + (sel === r.position ? " gx-sel" : "") + "\" data-gx-pos=\"" + r.position + "\" data-koord=\"" + r.koord + "\" role=\"button\" tabindex=\"0\" aria-label=\"Position " + r.position + ": " + esc(frei ? "frei" : r.name) + "\" style=\"" + pz(c[0], c[1]) + ";--rc:" + RC[art] + "\">" +
        (tf > 0 ? "<img class=\"gx-tf" + (tf < 10000 ? " klein" : "") + "\" src=\"assets/weltraum/truemmer-ring.webp\" alt=\"\">" : "") +
        "<span class=\"gx-ring\"></span><img class=\"gx-bild\" src=\"" + D.planetBildPfad(bildNr(zz, r, sys), true) + "\" alt=\"\" loading=\"lazy\"><span class=\"gx-nr\">" + r.position + "</span>" +
        (heim ? "<span class=\"gx-stern\" title=\"Heimatplanet\">★</span>" : "") +
        (tf > 0 ? "<span class=\"gx-tfb\" title=\"Trümmerfeld " + kurz(tf) + "\"><img src=\"assets/icons/wracksammlung.svg\" alt=\"\"></span>" : "") +
        (zl ? "<span class=\"gx-zielzahl gx-" + zl.typ + "\" title=\"Eigene Flotten im Anflug\">" + zl.n + "</span>" : "") +
        (r.schild ? "<img class=\"gx-schild\" src=\"assets/icons/schild.svg\" alt=\"Schild aktiv\" title=\"Angriffsschild aktiv\">" : "") +
        "<span class=\"gx-name\">" + esc(frei ? "Frei" : r.name) + "</span></div>";
    }
    function zeileHtml(zz, r, sys, sel, ber, heimK) {
      var art = artVon(r), frei = r.art === "leer", b = ber[r.koord], tf = r.truemmerOrbit || 0;
      var heim = r.art === "eigen" && gleich(r.ziel, heimK);
      var aktion = frei ? knopf("kolonisieren", r.koord, "Kolonisieren") :
        (r.art === "gegner" ? knopf("spionieren", r.koord, "Spionage – sendet 1 Sonde direkt", " data-aktion=\"wr-spionage\"") + knopf("angriff", r.koord, "Angriff") : "") +
        knopf("transportieren", r.koord, "Transport") + (r.art === "eigen" ? knopf("stationieren", r.koord, "Stationieren") : "");
      var sondeHin = (r.sonden || []).some(function (f) { return f.phase === "hin"; });
      var urt = "";
      if (r.art === "gegner") {
        var u = b && b.einschaetzung && URTEIL[b.einschaetzung.urteil];
        urt = sondeHin ? "" : u ? "<span class=\"gx-urteil v-" + u[0] + (SS.kern.ki.berichtVeraltet(b, Date.now()) ? " veraltet" : "") + "\" title=\"" + esc((b.einschaetzung.text || "") + (b.zeit ? " (Bericht " + new Date(b.zeit).toLocaleString("de-AT", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) + (SS.kern.ki.berichtVeraltet(b, Date.now()) ? ", veraltet" : "") + ")" : "")) + "\">" + u[1] + (SS.kern.ki.berichtVeraltet(b, Date.now()) ? " (veraltet)" : "") + "</span>" : "<span class=\"gx-urteil v-unb\">? nicht erkundet</span>";
        urt += sondeHtml(r);
      } else if (r.art === "eigen") urt = sondeHtml(r);
      var rs = r.art === "gegner" ? (b && b.rohstoffe ? kurz(rsSumme(b.rohstoffe)) : "<span class=\"leer\">–</span>") : "";
      var tfz = (tf > 0 ? "<a class=\"wr-tf\" href=\"" + link("sammeln", r.koord) + "\" data-mission=\"sammeln\" title=\"Trümmerfeld (Orbit): " + tf + (r.tfAlter !== null && r.tfAlter !== undefined && SS.kern.ki ? " · Tag " + (r.tfAlter + 1) + "/" + SS.kern.ki.K.TF_MAX_TAGE : "") + " – Wracksammler senden\"><img src=\"assets/icons/wracksammlung.svg\" alt=\"Trümmerfeld\" width=\"14\" height=\"14\">" + kurz(tf) + "</a>" : "") +
        (r.schrottBoden > 0 ? "<a class=\"wr-bs\" href=\"" + link("bodensammlung", r.koord) + "\" data-mission=\"bodensammlung\" title=\"Boden-Schrott: " + r.schrottBoden + " – Bodensammler senden\"><img src=\"assets/icons/bodensammlung.svg\" alt=\"Boden-Schrott\" width=\"14\" height=\"14\"></a>" : "");
      var f = ["f-" + (frei ? "frei" : r.art === "eigen" ? "eigen" : "npc")].concat(tf > 0 || r.schrottBoden > 0 ? ["f-tf"] : []);
      return "<tr class=\"wr-" + r.art + " " + f.join(" ") + (sel === r.position ? " gx-sel wr-markiert" : "") + "\" data-gx-pos=\"" + r.position + "\" data-position=\"" + r.position + "\" data-koord=\"" + r.koord + "\">" +
        "<td class=\"z\">" + r.position + "</td>" +
        "<td class=\"nm\" title=\"[" + r.koord + "]" + (r.spieler && r.art === "gegner" ? " · " + esc(r.spieler) : "") + "\"><img class=\"th\" src=\"" + D.planetBildPfad(bildNr(zz, r, sys), true) + "\" alt=\"\" loading=\"lazy\">" + (frei ? "Frei" : "<b>" + esc(r.name) + "</b>") + (heim ? " <span class=\"gx-stern-t\">★</span>" : "") + (r.schild ? " <img class=\"schild-symbol\" src=\"assets/icons/schild.svg\" alt=\"Schild aktiv\" title=\"Angriffsschild aktiv\" width=\"14\" height=\"14\">" : "") + (r.vernichtet ? " <i>vernichtet</i>" : "") + "</td>" +
        "<td>" + (frei ? "" : "<span class=\"gx-art a-" + art + "\">" + ART_NAME[art] + (r.kiArt === "rivale" && !r.kiAktiv ? " (inaktiv)" : "") + "</span>") + "</td>" +
        "<td class=\"pkt\">" + (r.punkte ? (SS.format ? SS.format.zahl(r.punkte) : r.punkte) : "") + "</td>" +
        "<td class=\"gxr\">" + rs + "</td><td class=\"tfz wr-truemmer\">" + tfz + "</td><td class=\"urt\">" + urt + "</td><td class=\"wr-aktionen ak\">" + aktion + "</td></tr>";
    }
    function seiteH1(zz, sys, markPos, heim) {
      var s = W.system(sys), sk = W.sektor(s.sektor), U = W.universum(), EP = SS.BALANCE.EXPEDITION.POSITION;
      var bel = belegung(zz, sys), ber = berichte(zz), heimK = SS.kern.flotte.herkunftKoord(zz, zz.planeten[0]);
      if (markPos) auswahl[sys] = markPos;
      var sel = auswahl[sys] || 0;
      var fl = fluege(zz, sys, s.sektor), ziele = {};
      fl.forEach(function (x) { if (x.zielPos) { var o = ziele[x.zielPos] || (ziele[x.zielPos] = { n: 0, typ: x.typ }); o.n++; if (x.typ === "angriff") o.typ = "angriff"; } });
      var sterne = { gelb: 1, rot: 1, blau: 1, weiss: 1, orange: 1 }, stern = sterne[s.stern.id] ? s.stern.id : "gelb";
      var bahnen = "<svg class=\"gx-bahnen\" viewBox=\"0 0 " + VB_W + " " + VB_H + "\" aria-hidden=\"true\">" + ORB.map(function (r, i) {
        return "<ellipse cx=\"" + CX + "\" cy=\"" + CY + "\" rx=\"" + r[0] + "\" ry=\"" + r[1] + "\" fill=\"none\" stroke=\"rgba(160,190,230," + (0.16 + i * 0.03) + ")\" stroke-width=\"1.3\"" + (i % 2 ? " stroke-dasharray=\"2 7\"" : "") + "/>"; }).join("") + "</svg>";
      var orbit = "<div class=\"gx-orbit\" id=\"gx-orbit\">" + bahnen +
        "<div class=\"gx-expo" + (sel === EP ? " gx-sel" : "") + "\" data-gx-pos=\"" + EP + "\" role=\"button\" tabindex=\"0\" aria-label=\"Expeditionsraum\" style=\"" + pz(EX_PT[0], EX_PT[1]) + "\"><img src=\"assets/weltraum/mini-galaxie.webp\" alt=\"\"></div>" +
        "<img class=\"gx-sonne gx-sonne-" + stern + "\" src=\"assets/weltraum/sonne-" + stern + ".webp\" alt=\"" + esc(s.stern.name) + "\" style=\"" + pz(CX, CY) + "\">" +
        flugHtml(fl) + bel.map(function (r) { return planetHtml(zz, r, sys, sel, ziele, heimK); }).join("") + "</div>";
      var vor = Math.max(sk.systemVon, sys - 1), nach = Math.min(sk.systemBis, sys + 1);
      var kopf = "<div class=\"gx-kopf\"><span class=\"gx-chip gx-sysname\"><b><span class=\"gx-feld-text\">Sonnensystem</span><span class=\"gx-kurz\">System</span> " + s.sektor + ":" + sys + "</b>&nbsp;· " + esc(s.stern.name) + "</span>" +
        "<ol class=\"gx-fenster\" id=\"wr-fenster\">" + fenster(sys).map(function (n) {
          var b = belegung(zz, n).filter(function (r) { return r.art !== "leer"; }).length;
          return "<li" + (n === sys ? " class=\"aktiv\"" : "") + "><a href=\"#weltraum/system/" + n + "\" data-system=\"" + n + "\">" + n + (b ? "<span class=\"tab-zahl\">" + b + "</span>" : "") + "</a></li>"; }).join("") + "</ol>" +
        "<label class=\"gx-feld\" title=\"Sektor\"><span class=\"gx-feld-text\">Sektor</span><select id=\"wr-sektor\">" + U.sektoren.map(function (x) { return "<option value=\"" + x.nummer + "\"" + (x.nummer === sk.nummer ? " selected" : "") + ">" + esc(x.name) + "</option>"; }).join("") + "</select></label>" +
        "<label class=\"gx-feld\" title=\"Sonnensystem (" + sk.systemVon + "–" + sk.systemBis + ")\"><span class=\"gx-feld-text\">System</span><input id=\"wr-system\" type=\"number\" min=\"" + sk.systemVon + "\" max=\"" + sk.systemBis + "\" value=\"" + sys + "\" inputmode=\"numeric\"></label>" +
        "<a class=\"gx-chip gx-heim\" href=\"#weltraum/system/" + heim.system + "\" id=\"wr-heimat\" title=\"Heimatsystem\">⌂</a></div>";
      var buehne = "<div class=\"gx-buehne\">" + orbit +
        "<a class=\"gx-pfeil l\" href=\"#weltraum/system/" + vor + "\" id=\"wr-zurueck\" aria-label=\"Vorheriges Sonnensystem\">‹</a>" +
        "<a class=\"gx-pfeil r\" href=\"#weltraum/system/" + nach + "\" id=\"wr-vor\" aria-label=\"Nächstes Sonnensystem\">›</a></div>";
      var legende = "<div class=\"gx-fuss\"><div class=\"gx-legende\">" + ["eigen", "siedler", "pirat", "rivale", "soeldner", "leer"].map(function (a) { return "<span><i style=\"border-color:" + RC[a] + "\"></i>" + ART_NAME[a] + "</span>"; }).join("") + "</div>" +
        "<div class=\"gx-flugleg\"><span class=\"gx-sonde\"><i></i>Sonde</span><span class=\"gx-angriff\"><i></i>Angriff</span><span class=\"gx-rueck\"><i></i>Rückkehr</span></div></div>";
      var filter = [["alle", "Alle"], ["eigen", "Eigene"], ["npc", "NPC"], ["frei", "Frei"], ["tf", "♻ Trümmer"]].map(function (f) {
        return "<button type=\"button\" class=\"gx-f" + (filterArt === f[0] ? " an" : "") + "\" data-aktion=\"gx-filter\" data-filter=\"" + f[0] + "\">" + f[1] + "</button>"; }).join("");
      var exKoord = s.sektor + ":" + sys + ":" + EP;
      var liste = "<div class=\"gx-liste\" id=\"wr-system-box\" data-filter=\"" + filterArt + "\"><div class=\"gx-tabk\">" + filter + "<span class=\"sp\"></span>" + flottenChip(zz) + "</div>" +
        "<div class=\"gx-tab-huelle\"><table class=\"gx-tabelle\" id=\"wr-tabelle\"><thead><tr><th class=\"z\"></th><th>Planet</th><th>Art</th><th class=\"pkt\">Punkte</th><th>Rohst.</th><th>TF</th><th>Einschätzung</th><th>Aktionen</th></tr></thead><tbody>" +
        bel.map(function (r) { return zeileHtml(zz, r, sys, sel, ber, heimK); }).join("") +
        "<tr class=\"wr-expedition f-expo" + (sel === EP ? " gx-sel" : "") + "\" data-gx-pos=\"" + EP + "\" data-position=\"" + EP + "\"><td class=\"z\">" + EP + "</td><td class=\"nm gx-expo-name\" colspan=\"6\" title=\"[" + exKoord + "]\">" + SS.ui.symbole.svg("expedition") + " Expedition</td><td class=\"wr-aktionen ak\">" + knopf("expedition", exKoord, "Expedition") + "</td></tr></tbody></table></div></div>";
      var hd = !!(h.hd && h.hd()), bg = D.hintergrundPfad(((sys * 7) % 2) + 1, hd);
      return "<section class=\"ue-szene gx-szene" + (hd ? " ue-hd" : "") + "\" id=\"gx-szene\" data-system=\"" + sys + "\">" +
        "<div class=\"ue-bg\" aria-hidden=\"true\" style=\"background-image:url('" + bg + "')\"></div><div class=\"gx-vign\" aria-hidden=\"true\"></div>" +
        (h.leiste ? h.leiste() : "") + (h.rohstoffe ? h.rohstoffe() : "") +
        "<div class=\"gx-haupt\"><div class=\"gx-links\">" + kopf + buehne + legende + "</div>" + liste + "</div></section>";
    }
    /** Auswahl (Liste ↔ Planet) ohne Neuaufbau umschalten. */
    function waehle(pos, root) {
      var sz = root && root.querySelector("#gx-szene"); if (!sz) return;
      var sys = Number(sz.getAttribute("data-system")); auswahl[sys] = auswahl[sys] === pos ? 0 : pos;
      Array.prototype.forEach.call(sz.querySelectorAll("[data-gx-pos]"), function (el) { el.classList.toggle("gx-sel", Number(el.getAttribute("data-gx-pos")) === auswahl[sys]); });
      var tr = sz.querySelector("tr[data-gx-pos=\"" + pos + "\"]");
      if (auswahl[sys] && tr && tr.scrollIntoView && tr.offsetParent !== null) { try { tr.scrollIntoView({ block: "nearest" }); } catch (e) { /* alt */ } }
    }
    function setzeFilter(f, root) {
      filterArt = f || "alle";
      var l = root && root.querySelector(".gx-liste"); if (!l) return;
      l.setAttribute("data-filter", filterArt);
      Array.prototype.forEach.call(l.querySelectorAll(".gx-f"), function (b) { b.classList.toggle("an", b.getAttribute("data-filter") === filterArt); });
    }
    function seite() {
      var zz = h.zustand(), heim = SS.kern.flotte.herkunftKoord(zz, h.hp()), teile = h.teile();
      var sys = teile[0] === "system" ? parseInt(teile[1], 10) : teile[0] === "sektor" ? W.sektor(parseInt(teile[1], 10)) && W.sektor(parseInt(teile[1], 10)).systemVon : heim.system;
      if (!W.system(sys)) sys = heim.system;
      var markPos = teile[2] === "planet" ? parseInt(teile[3], 10) : 0; // 0.23.0: Koordinaten-Link aus Nachrichten
      if (h.breit && h.breit()) return seiteH1(zz, sys, markPos, heim);
      var s = W.system(sys), sk = W.sektor(s.sektor), U = W.universum();
      var prevSek = W.sektor(Math.max(1, sk.nummer - 1)), nextSek = W.sektor(Math.min(U.sektoren.length, sk.nummer + 1));
      var prevSys = Math.max(1, sys - 1), nextSys = Math.min(SS.BALANCE.WELTRAUM.SYSTEME_GESAMT, sys + 1);
      // 0.42.0 (Sandro pt200u): Navigation am Handy direkt im Kopf der Sonnensystem-Ansicht mit ◀/▶ vor & hinter Sektor und System
      var sekSel = "<select id=\"wr-sektor\" aria-label=\"Sektor\">" + U.sektoren.map(function (x) { return "<option value=\"" + x.nummer + "\"" + (x.nummer === sk.nummer ? " selected" : "") + ">Sektor " + x.nummer + "</option>"; }).join("") + "</select>";
      var kopfNav = "<div class=\"wr-mobil-nav\" id=\"wr-navigation\">" +
        "<div class=\"wr-stepper\"><a class=\"knopf klein\" href=\"#weltraum/system/" + prevSek.systemVon + "\" id=\"wr-sek-zurueck\" aria-label=\"Vorheriger Sektor\"" + (sk.nummer <= 1 ? " aria-disabled=\"true\"" : "") + ">◀</a>" +
        sekSel +
        "<a class=\"knopf klein\" href=\"#weltraum/system/" + nextSek.systemVon + "\" id=\"wr-sek-vor\" aria-label=\"Nächster Sektor\"" + (sk.nummer >= U.sektoren.length ? " aria-disabled=\"true\"" : "") + ">▶</a></div>" +
        "<div class=\"wr-stepper\"><a class=\"knopf klein\" href=\"#weltraum/system/" + prevSys + "\" id=\"wr-zurueck\" aria-label=\"Vorheriges Sonnensystem\"" + (sys <= 1 ? " aria-disabled=\"true\"" : "") + ">◀</a>" +
        "<label class=\"wr-sys-feld\"><span>Sys</span><input id=\"wr-system\" type=\"number\" min=\"1\" max=\"" + SS.BALANCE.WELTRAUM.SYSTEME_GESAMT + "\" value=\"" + sys + "\" inputmode=\"numeric\" aria-label=\"Sonnensystem\"></label>" +
        "<a class=\"knopf klein\" href=\"#weltraum/system/" + nextSys + "\" id=\"wr-vor\" aria-label=\"Nächstes Sonnensystem\"" + (sys >= SS.BALANCE.WELTRAUM.SYSTEME_GESAMT ? " aria-disabled=\"true\"" : "") + ">▶</a></div>" +
        "<div class=\"wr-mobil-meta\"><a class=\"knopf klein\" href=\"#weltraum/system/" + heim.system + "\" id=\"wr-heimat\" title=\"Zum Heimatsystem\">⌂ Heimat</a>" + flottenChip(zz) + "</div>" +
        "</div>" +
        "<ul class=\"wr-fenster\" id=\"wr-fenster\">" + fenster(sys).map(function (n) {
          var x = W.system(n), b = belegung(zz, n).filter(function (r) { return r.art !== "leer"; }).length;
          return "<li" + (n === sys ? " class=\"aktiv\"" : "") + "><a href=\"#weltraum/system/" + n + "\" data-system=\"" + n + "\"><b>" + x.sektor + ":" + n + "</b>" + (b ? " <span class=\"tab-zahl\">" + b + "</span>" : "") + "</a></li>"; }).join("") + "</ul>";
      var zeilen = belegung(zz, sys).map(function (r) {
        var aktion = r.art === "leer" ? knopf("kolonisieren", r.koord, "Kolonisieren") :
          (r.art === "gegner" ? knopf("spionieren", r.koord, "Spionage", " data-aktion=\"wr-spionage\"") + knopf("angriff", r.koord, "Angriff") : "") +
          knopf("transportieren", r.koord, "Transport") + (r.art === "eigen" ? knopf("stationieren", r.koord, "Stationieren") : "");
        return "<tr class=\"wr-" + r.art + (r.position === markPos ? " wr-markiert" : "") + "\" data-position=\"" + r.position + "\" data-koord=\"" + r.koord + "\"><td class=\"z\">" + r.position + "</td>" +
          "<td>" + (r.art === "leer" ? "<span class=\"hinweis\">– frei –</span>" : "<b>" + esc(r.name) + "</b>" + (r.schild ? " <img class=\"schild-symbol\" src=\"assets/icons/schild.svg\" alt=\"Schild aktiv\" title=\"Angriffsschild aktiv\" width=\"16\" height=\"16\">" : "") + (r.vernichtet ? " <i>vernichtet</i>" : "")) + sondeHtml(r) + "</td>" +
          "<td class=\"wr-truemmer\">" + (r.truemmerOrbit > 0 ? "<a class=\"wr-tf\" href=\"" + link("sammeln", r.koord) + "\" data-mission=\"sammeln\" title=\"Trümmerfeld (Orbit): " + r.truemmerOrbit + (r.tfAlter !== null && r.tfAlter !== undefined ? " · Tag " + (r.tfAlter + 1) + "/" + SS.kern.ki.K.TF_MAX_TAGE : "") + " – Wracksammler senden\"><img src=\"assets/icons/wracksammlung.svg\" alt=\"Trümmerfeld\" width=\"20\" height=\"20\"></a>" : "") +
            (r.schrottBoden > 0 ? "<a class=\"wr-bs\" href=\"" + link("bodensammlung", r.koord) + "\" data-mission=\"bodensammlung\" title=\"Boden-Schrott: " + r.schrottBoden + " – Bodensammler senden\"><img src=\"assets/icons/bodensammlung.svg\" alt=\"Boden-Schrott\" width=\"20\" height=\"20\"></a>" : "") + "</td>" +
          "<td>[" + r.koord + "]</td><td>" + (r.art === "eigen" ? "<span class=\"gut\">" + esc(r.spieler) + " (du)</span>" : r.art === "gegner" ? "<span class=\"schlecht\">⚔ " + esc(r.spieler) + "</span>" + (r.kiArt ? " <span class=\"wr-ki wr-ki-" + r.kiArt + "\">" + ({ siedler: "Siedler", pirat: "Pirat", rivale: "Rivale", soeldner: "Söldner" })[r.kiArt] + (r.kiArt === "rivale" && !r.kiAktiv ? " (inaktiv)" : "") + " · " + (SS.format ? SS.format.zahl(r.punkte) : r.punkte) + " P</span>" : "") : "") + "</td>" +
          "<td class=\"wr-aktionen\">" + aktion + "</td></tr>";
      }).join("");
      var exKoord = s.sektor + ":" + sys + ":" + SS.BALANCE.EXPEDITION.POSITION;
      var tab = "<div class=\"tabelle-huelle\"><table class=\"tabelle wr-tabelle\" id=\"wr-tabelle\"><thead><tr><th class=\"z\">Pos.</th><th>Planet</th><th title=\"Trümmerfeld / Boden-Schrott\">TF</th><th>Koordinaten</th><th>Spieler</th><th>Aktionen</th></tr></thead><tbody>" + zeilen +
        "<tr class=\"wr-expedition" + (markPos === SS.BALANCE.EXPEDITION.POSITION ? " wr-markiert" : "") + "\" data-position=\"" + SS.BALANCE.EXPEDITION.POSITION + "\"><td class=\"z\">" + SS.BALANCE.EXPEDITION.POSITION + "</td><td><i>Expeditionsraum</i></td><td></td><td>[" + exKoord + "]</td><td></td><td class=\"wr-aktionen\">" + knopf("expedition", exKoord, "Expedition") + "</td></tr></tbody></table></div>";
      return h.box("Sonnensystem " + sys + " [" + s.sektor + ":" + sys + "] · " + esc(s.stern.name), kopfNav + tab, "", " id=\"wr-system-box\"");
    }
    return { seite: seite, waehle: waehle, filter: setzeFilter };
  };
  SS.ui.weltraum.belegung = belegung;
  SS.ui.weltraum.fenster = fenster;
  SS.ui.weltraum.link = link;
  SS.ui.weltraum.SICHTBAR = SICHTBAR;
})(typeof globalThis !== "undefined" ? globalThis : this);
