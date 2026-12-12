/*
 * Sternenspiel – Übersicht als Planeten-Szene (0.29.0, Konzept A2 – Sandro pt105u–pt107u).
 * Oben: Planetenleiste (Kachel je Planet mit Bild, Name, Koordinaten, ★ Heimat, laufendem Auftrag + Restzeit + Fortschritt,
 * aktiv = türkis, angegriffen = rot + „!“), Wechsel per Klick, ‹ › oder Q / E; „+ Kolonie gründen“, wenn ein Platz frei ist.
 * Mitte: großes Planetenbild (planet.bild) vor dem Raumhintergrund (planet.hintergrund, HD auf großen Schirmen).
 * Links: Kommandant + Laufende Aufträge + Nachrichten · rechts: Rohstoffe + Flottenbewegungen · Angriffswarnung unter der Leiste.
 * Beim Laden DOM-frei (Node-Tests); nachRender()/rad() arbeiten erst im Browser.
 */
(function (g) {
  "use strict";
  var SS = (g.SS = g.SS || {});
  SS.ui = SS.ui || {};

  SS.ui.uebersicht = function (h) {
    var D = SS.DATEN, F = SS.format, esc = h.esc;
    var ICON = { bau: "assets/menue/gebaeude.webp", forschung: "assets/menue/forschung.webp", werft: "assets/menue/werft.webp", vert: "assets/menue/verteidigung.webp" };
    var ART_NAME = { bau: "Bau", forschung: "Forschung", werft: "Werft", vert: "Verteidigung" };
    var SYM = { angriff: "⚔", transportieren: "⇄", stationieren: "➜", spionieren: "◉", expedition: "✦", kolonisieren: "✚", sammeln: "♻", bodensammlung: "♻", unterstuetzen: "⛨" };
    function z() { return h.zustand(); }
    function W() { return D.weltraum; }
    function uhr(ms) { var x = Math.ceil(Math.max(0, ms) / 1000), hh = Math.floor(x / 3600), mm = Math.floor(x % 3600 / 60), ss = x % 60; if (hh >= 100) return Math.floor(hh / 24) + " T."; return (hh ? hh + ":" + (mm < 10 ? "0" : "") : "") + mm + ":" + (ss < 10 ? "0" : "") + ss; }
    function proz(a, t) { return a ? Math.min(100, Math.max(0, (t - a.start) / Math.max(1, a.ende - a.start) * 100)) : 0; }
    function planetName(p) { return h.planetName(p); }
    function planetNachId(id) { return (z().planeten || []).filter(function (p) { return p.id === id; })[0] || null; }

    /** Laufende Aufträge eines Planeten: Bau, Forschung (läuft auf dem Planeten, wo sie gestartet wurde), Werft, Verteidigung. */
    function auftraege(p) {
      var zz = z(), l = [], fa = zz.forschungsauftrag;
      if (p.bauauftrag) l.push({ art: "bau", a: p.bauauftrag, name: p.bauauftrag.name + " → " + p.bauauftrag.stufe, bild: (D.gebaeudeNachId && D.gebaeudeNachId(p.bauauftrag.id) || {}).bild });
      if (fa && (fa.planet ? fa.planet === p.id : p === zz.planeten[0])) l.push({ art: "forschung", a: fa, name: fa.name + " → " + fa.stufe, bild: (D.forschungNachId(fa.id) || {}).bild });
      var w = (p.werftauftraege || [])[0];
      if (w) l.push({ art: "werft", a: w, name: w.name + " " + F.zahl(Math.min(w.menge, w.fertig || 0)) + " / " + F.zahl(w.menge), bild: (D.schiffNachId(w.id) || {}).bild, mehr: (p.werftauftraege || []).length - 1 });
      var v = (p.verteidigungsauftraege || [])[0];
      if (v) l.push({ art: "vert", a: v, name: v.name + " " + F.zahl(Math.min(v.menge, v.fertig || 0)) + " / " + F.zahl(v.menge), bild: (D.verteidigungNachId(v.id) || {}).bild, mehr: (p.verteidigungsauftraege || []).length - 1 });
      return l;
    }
    function angriffe(t) { return SS.kern.zustand.eingehendeAngriffe ? SS.kern.zustand.eingehendeAngriffe(z(), t) : []; }

    function kachel(p, i, ak, alarm) {
      var l = auftraege(p), erst = l[0], heim = i === 0, k = h.planetKoord(p);
      var cls = "ue-pl" + (p === ak ? " akt" : "") + (alarm ? " alarm" : "") + (erst ? "" : " ruhig");
      var badges = l.slice(1).map(function (x) { return "<img src=\"" + ICON[x.art] + "\" alt=\"" + ART_NAME[x.art] + "\" title=\"" + esc(ART_NAME[x.art] + ": " + x.name) + "\">"; }).join("");
      return "<a href=\"#\" class=\"" + cls + "\" data-planet=\"" + esc(p.id) + "\"" + (p === ak ? " aria-current=\"true\"" : "") + " title=\"" + esc(planetName(p) + " [" + W().koordinatenText(k) + "]" + (heim ? " · Heimatplanet" : "") + (alarm ? " · wird angegriffen!" : "")) + "\">" +
        "<span class=\"ue-th\"><img src=\"" + D.planetBildPfad(p.bild, true) + "\" alt=\"\" width=\"30\" height=\"30\">" + (heim ? "<span class=\"ue-stern\" title=\"Heimatplanet\">★</span>" : "") + (badges ? "<span class=\"ue-bd\">" + badges + "</span>" : "") + "</span>" +
        "<b>" + esc(planetName(p)) + "</b><span class=\"ue-ko\">" + W().koordinatenText(k) + "</span>" +
        "<span class=\"ue-st\">" + (erst ? "<img src=\"" + ICON[erst.art] + "\" alt=\"" + ART_NAME[erst.art] + "\"><span data-live=\"ue-kurz:" + esc(p.id) + "\"></span>" : "<span>– frei –</span>") + "</span>" +
        (erst ? "<span class=\"ue-mb\"><span data-live=\"ue-mb:" + esc(p.id) + "\"></span></span>" : "") + (alarm ? "<span class=\"ue-warn\" aria-label=\"Angriff\">!</span>" : "") + "</a>";
    }

    function leiste(t) {
      var zz = z(), ak = h.hp(), n = zz.planeten.length, idx = zz.planeten.indexOf(ak) + 1, an = {};
      angriffe(t).forEach(function (a) { an[a.planet] = true; });
      var Ko = SS.kern.kolonie, frei = Ko ? Math.max(0, Ko.maxKolonien(zz) - Ko.kolonien(zz)) : 0;
      var kacheln = zz.planeten.map(function (p, i) { return kachel(p, i, ak, !!an[p.id]); }).join("") +
        (frei > 0 ? "<a class=\"ue-pl neu\" href=\"#flotte/senden/kolonisieren\" title=\"Kolonieschiff zu einem freien Platz schicken\">＋ Kolonie<br>gründen (" + frei + " frei)</a>" : "");
      var pf = n > 1;
      return "<nav class=\"ue-leiste" + (n > 7 ? " viele" : "") + "\" aria-label=\"Planeten\">" +
        (pf ? "<button type=\"button\" class=\"ue-pf\" data-aktion=\"ue-vorher\" title=\"Vorheriger Planet (Q)\" aria-label=\"Vorheriger Planet\">‹</button>" : "") +
        "<div class=\"ue-kacheln\" id=\"ue-kacheln\">" + kacheln + "</div>" +
        (pf ? "<button type=\"button\" class=\"ue-pf\" data-aktion=\"ue-weiter\" title=\"Nächster Planet (E)\" aria-label=\"Nächster Planet\">›</button>" : "") +
        "<div class=\"ue-info\"><b id=\"ue-zaehler\">" + idx + " / " + n + "</b>" + (pf ? "<span><kbd>Q</kbd><kbd>E</kbd></span>" : "<span>Planet</span>") + "</div></nav>";
    }

    function warnung(t) {
      var l = angriffe(t); if (!l.length) return "";
      var a = l[0], p = planetNachId(a.planet), ak = h.hp(); if (!p) return "";
      var k = h.planetKoord(p), knopf;
      if (p === ak) {
        var pr = SS.kern.bergung ? SS.kern.bergung.schildPruefe(z(), p, t) : { ok: false, grund: "" }, st = SS.kern.bergung ? SS.kern.bergung.schildStatus(p, t) : {};
        knopf = st.aktiv ? "<span class=\"ue-schild-an\">🛡 Schild aktiv</span>" : "<button type=\"button\" class=\"knopf klein gefahr\" data-aktion=\"schild-an\" data-id=\"" + esc(p.id) + "\"" + (pr.ok ? "" : " disabled title=\"" + esc(pr.grund || "") + "\"") + ">Schild</button>";
      } else knopf = "<a href=\"#\" class=\"knopf klein gefahr\" data-planet=\"" + esc(p.id) + "\">Hinwechseln</a>";
      return "<div class=\"ue-warnung\" id=\"ue-warnung\" role=\"alert\"><span class=\"ue-sym\">!</span><div><b>Angriff auf " + esc(planetName(p)) + "</b> <small>[" + W().koordinatenText(k) + "]</small>" +
        "<small class=\"ue-zeile\">" + esc(a.von || "Unbekannt") + " · " + F.zahl(a.anzahl || 0) + " Schiffe · Ankunft in <b data-live=\"ue-angriff:" + esc(a.id) + "\">" + uhr(a.ankunft - t) + "</b>" + (l.length > 1 ? " · +" + (l.length - 1) + " weitere" : "") + "</small></div>" + knopf + "</div>";
    }

    function kommandant(t) {
      var zz = z(), rl = SS.kern.rangliste ? SS.kern.rangliste.liste(zz, "gesamt", t) : [], ich = rl.filter(function (e) { return e.eigen; })[0];
      var av = D.avatarNachId(zz.avatar) || D.avatare[0]; // 0.35.0 (Sandro t160u): Porträt mit eigenem Stift
      return "<section class=\"ue-panel ue-kmd\"><div class=\"ue-avatar\" id=\"ue-avatar\" data-avatar=\"" + av.id + "\"><img src=\"" + D.avatarPfad(av.id, true) + "\" srcset=\"" + D.avatarPfad(av.id, true) + " 1x, " + D.avatarPfad(av.id) + " 2x\" alt=\"" + esc(av.name) + "\" width=\"64\" height=\"64\">" +
        "<button type=\"button\" class=\"ue-avatar-stift\" id=\"ue-avatar-stift\" data-aktion=\"avatar\" title=\"Avatar ändern\" aria-label=\"Avatar ändern\">✎</button></div>" +
        "<h2>Kommandant <span>" + esc(zz.name || "") + "</span><small class=\"ue-avatar-name\">" + esc(av.name) + "</small></h2><div class=\"ue-kmd-werte\">" +
        "<a href=\"#rangliste\"><small>Spielerpunkte</small><b class=\"ue-gold\" data-live=\"punkte\"></b></a>" +
        "<a href=\"#rangliste\"><small>Rang</small><b id=\"ue-rang\">" + (ich ? ich.platz : "–") + "<small> / " + (rl.length || 1) + "</small></b></a></div></section>";
    }

    function auftragsPanel() {
      var p = h.hp(), l = auftraege(p), Bau = SS.kern.bau;
      var danach = function (x) {
        if (x.art === "bau") { var q = (Bau.schlangeAnsicht(z(), p) || []).slice(0, 2).map(function (s) { return s.name + " " + s.stufe; }); return q.length ? " · danach " + q.join(", ") : ""; }
        if (x.art === "forschung") { var f = (SS.kern.forschung.schlangeAnsicht(z()) || []).slice(0, 2).map(function (s) { return s.name + " " + s.stufe; }); return f.length ? " · danach " + f.join(", ") : ""; }
        return x.mehr > 0 ? " · +" + x.mehr + " weitere Aufträge" : "";
      };
      var zeilen = l.map(function (x) {
        var ziel = x.art === "bau" ? "#gebaeude" : x.art === "forschung" ? "#forschung" : x.art === "werft" ? "#werft" : "#verteidigung";
        return "<a class=\"ue-auf\" href=\"" + ziel + "\" data-auftrag=\"" + x.art + "\"><img src=\"" + esc(x.bild || ICON[x.art]) + "\" alt=\"\" width=\"34\" height=\"34\"><span class=\"ue-n\">" + esc(x.name) + "</span><span class=\"ue-t\" data-live=\"ue-rest:" + x.art + "\"></span>" +
          "<span class=\"ue-balken\"><span data-live=\"ue-balken:" + x.art + "\"></span></span><span class=\"ue-q\">" + ART_NAME[x.art] + esc(danach(x)) + "</span></a>";
      }).join("");
      return "<section class=\"ue-panel ue-auftraege\" id=\"ue-auftraege\"><h2>Laufende Aufträge <span>" + l.length + "</span></h2>" +
        (zeilen || "<p class=\"ue-leer\">Nichts in Arbeit auf diesem Planeten. <a href=\"#gebaeude\">Gebäude</a> · <a href=\"#forschung\">Forschung</a> · <a href=\"#werft\">Werft</a></p>") + "</section>";
    }

    function zeitText(ms) { var m = Math.max(0, Math.round(ms / 60000)); return m < 1 ? "gerade eben" : m < 60 ? "vor " + m + " Min." : m < 1440 ? "vor " + Math.floor(m / 60) + " Std." : "vor " + Math.floor(m / 1440) + " T."; }
    function nachrichtenPanel(t) {
      var N = SS.kern.nachrichten, l = (z().nachrichten || []).slice(0, 4), u = N ? N.ungelesen(z()) : 0;
      return "<section class=\"ue-panel ue-nachr\"><h2><a href=\"#nachrichten\">Nachrichten</a> <span>" + (u ? u + " neu" : "") + "</span></h2>" +
        (l.length ? l.map(function (n) {
          return "<a class=\"ue-nz" + (n.gelesen ? " gel" : "") + "\" href=\"#nachrichten/" + esc(n.kat) + "/" + esc(n.id) + "\"><span class=\"ue-dot\"></span><span><b>" + esc(n.titel) + "</b> <small>· " + zeitText(t - n.zeit) + "</small></span></a>";
        }).join("") : "<p class=\"ue-leer\">Keine Nachrichten.</p>") + "</section>";
    }

    function flottenPanel(t) {
      var zz = z(), fl = (zz.flotten || []).slice().sort(function (a, b) { return SS.kern.flotte.status(a, t).rest - SS.kern.flotte.status(b, t).rest; }), an = angriffe(t);
      var zeilen = an.map(function (a) {
        var p = planetNachId(a.planet);
        return "<li class=\"ue-fz rot\"><span class=\"ue-fs\">⚔</span><span>Angriff · " + esc(a.von || "?") + " → " + esc(p ? planetName(p) : "?") + "</span><b data-live=\"ue-angriff:" + esc(a.id) + "\">" + uhr(a.ankunft - t) + "</b></li>";
      }).join("") + fl.slice(0, 6).map(function (f) {
        var m = SS.kern.flotte.missionNachId(f.mission), st = SS.kern.flotte.status(f, t);
        var richt = f.phase === "rueck" ? " ← " : f.phase === "halten" ? " ◎ " : " → ";
        return "<li class=\"ue-fz\" data-flotte=\"" + esc(f.id) + "\"><span class=\"ue-fs\">" + (f.phase === "rueck" ? "↩" : SYM[f.mission] || "➜") + "</span><span>" + esc(m ? m.name : f.mission) + richt + W().koordinatenText(f.ziel) + (f.zielName ? " " + esc(f.zielName) : "") + (f.phase === "halten" ? " · hält" : "") + "</span>" +
          "<b data-live=\"flug-rest:" + esc(f.id) + "\">" + uhr(st.rest) + "</b><span class=\"ue-balken\"><span data-live=\"flug-proz:" + esc(f.id) + "\" style=\"width:" + st.prozent.toFixed(1) + "%\"></span></span></li>";
      }).join("");
      var n = fl.length + an.length;
      return "<section class=\"ue-panel ue-flotten\"><h2><a href=\"#flotte\">Flottenbewegungen</a> <span>" + n + "</span></h2>" +
        (zeilen ? "<ul>" + zeilen + "</ul>" + (fl.length > 6 ? "<p class=\"ue-leer\"><a href=\"#flotte\">+" + (fl.length - 6) + " weitere</a></p>" : "") : "<p class=\"ue-leer\">Keine Flotte unterwegs. <a href=\"#flotte/senden\">Flotte senden</a></p>") + "</section>";
    }

    /** Ganze Szene (HTML). opt: { hd, rohstoffe (HTML der Rohstoff-Kästchen) } */
    function szene(opt) {
      var zz = z(), t = Date.now(), p = h.hp(), k = h.planetKoord(p), heim = p === zz.planeten[0], idx = zz.planeten.indexOf(p) + 1, n = zz.planeten.length;
      var bild = D.planetBildNachNr(p.bild), sek = W().sektor(k.sektor);
      var bg = D.hintergrundPfad(p.hintergrund, opt && opt.hd);
      return "<section class=\"ue-szene" + (opt && opt.hd ? " ue-hd" : "") + "\" id=\"ue-szene\" data-bild=\"" + bild.nr + "\" data-hintergrund=\"" + (p.hintergrund || 1) + "\">" +
        "<div class=\"ue-bg\" aria-hidden=\"true\" style=\"background-image:url('" + bg + "')\"></div><div class=\"ue-vign\" aria-hidden=\"true\"></div>" +
        "<div class=\"ue-mitte\"><img class=\"ue-planet\" id=\"ue-planet\" src=\"" + D.planetBildPfad(p.bild) + "\" alt=\"" + esc(bild.name + " " + planetName(p)) + "\" width=\"1024\" height=\"1024\">" +
        "<button type=\"button\" class=\"ue-stift\" id=\"ue-stift\" data-aktion=\"planetbild\" title=\"Planetenbild ändern\" aria-label=\"Planetenbild ändern\">✎</button>" + // 0.35.0
        "<div class=\"ue-name\"><b id=\"ue-name\">" + esc(planetName(p)) + h.schildSymbol(p) + "</b><span>" + esc(bild.name) + " · " + esc(sek ? sek.name : "Sektor " + k.sektor) + " · System " + k.system + " · Position " + k.planet + "</span>" +
        "<small>" + (heim ? "Heimatplanet" : "Kolonie") + " · Planet " + idx + " von " + n + (n > 1 ? "<span class=\"ue-tasten\"> · Wechseln: Klick, ‹ › oder Q / E</span><span class=\"ue-wisch\"> · Leiste wischen, Planet antippen</span>" : "") + "</small></div></div>" +
        leiste(t) + warnung(t) +
        "<div class=\"ue-links\">" + kommandant(t) + auftragsPanel() + nachrichtenPanel(t) + "</div>" +
        "<div class=\"ue-rechts\">" + ((opt && opt.rohstoffe) || "") + flottenPanel(t) + "</div>" +
        (SS.ui.ansicht ? SS.ui.ansicht.schalter("standard", "ue-ansicht") : "") + // 0.37.0: Umschalter Grafik/Retro
        "<button type=\"button\" class=\"ue-mehr\" data-aktion=\"ue-details\">Details &amp; Spielstand ▾</button></section>";
    }

    function live(el, art, id, t) {
      if (art === "ue-kurz" || art === "ue-mb") {
        var p = planetNachId(id), x = p && auftraege(p)[0];
        if (art === "ue-mb") { el.style.width = (x ? proz(x.a, t) : 0).toFixed(1) + "%"; return null; }
        return x ? (t < x.a.start ? "wartet" : uhr(x.a.ende - t)) : "";
      }
      if (art === "ue-rest" || art === "ue-balken") {
        var y = auftraege(h.hp()).filter(function (q) { return q.art === id; })[0];
        if (art === "ue-balken") { el.style.width = (y ? proz(y.a, t) : 0).toFixed(1) + "%"; return null; }
        return y ? (t < y.a.start ? "wartet" : uhr(y.a.ende - t)) : "fertig";
      }
      if (art === "ue-angriff") { var a = angriffe(0).filter(function (q) { return q.id === id; })[0]; return a ? (a.ankunft > t ? uhr(a.ankunft - t) : "jetzt") : "–"; }
      return undefined;
    }

    /** Nach dem Einsetzen ins DOM: aktive Kachel in der Leiste sichtbar scrollen. */
    function nachRender(wurzel) {
      var k = wurzel && wurzel.querySelector(".ue-kacheln"), a = k && k.querySelector(".ue-pl.akt");
      if (!k || !a || k.scrollWidth <= k.clientWidth) return;
      var l = a.offsetLeft - k.offsetLeft;
      if (l < k.scrollLeft || l + a.offsetWidth > k.scrollLeft + k.clientWidth) k.scrollLeft = Math.max(0, l - (k.clientWidth - a.offsetWidth) / 2);
    }
    /** Nachbar-Planet (richtung −1/+1, rundum). */
    function nachbar(richtung) {
      var pl = z().planeten, i = pl.indexOf(h.hp());
      return pl.length > 1 ? pl[(i + richtung + pl.length) % pl.length].id : null;
    }
    return { szene: szene, leiste: leiste, live: live, nachRender: nachRender, nachbar: nachbar, auftraege: auftraege };
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
