/*
 * Sternenspiel – Seite „Verteidigung“ (Kapitel 5, 0.42.0). Reine HTML-Erzeugung; app.js übergibt die gemeinsamen Helfer (h).
 * Enthält: Verteidigungs-Stellungen (D1, D2, S), schlanke Liste, Aufträge, Waffenprofile (eingeklappt) und Kampf-Simulator
 * (Code für Premium erhalten, nur bei SS.BALANCE.PREMIUM_SIMULATOR === true gerendert). Beim Laden DOM-frei (Node-Tests).
 */
(function (g) {
  "use strict";
  var SS = (g.SS = g.SS || {});
  SS.ui = SS.ui || {};

  SS.ui.verteidigung = function (h) {
    var D = SS.DATEN, VT = SS.kern.verteidigung, KA = SS.kern.kampf, F = SS.format, esc = h.esc;
    var letzterBericht = null;
    function z() { return h.zustand(); }
    function p() { return h.hp(); }
    function zahl(n) { return F.zahl(Math.round(n)); }

    function waffenMarken(d) {
      if (d && d.empWerfer) return "<span class=\"waffe-marke emp\">EMP</span>";
      var waffen = (d && d.waffen) || d || {};
      return Object.keys(waffen).map(function (id) {
        var wt = D.waffentypNachId(id);
        return "<span class=\"waffe-marke\" style=\"border-color:" + wt.farbe + ";color:" + wt.farbe + "\">" + wt.name + (waffen[id] < 1 ? " " + Math.round(waffen[id] * 100) + " %" : "") + "</span>";
      }).join("") || "<span class=\"waffe-marke leer\">unbewaffnet</span>";
    }
    function kachel(d) {
      var zz = z(), pp = p(), master = VT.istMaster(zz), n = VT.anzahl(pp, d.id), vorOk = VT.voraussetzungenOk(zz, pp, d);
      var laeuft = (pp.verteidigungsauftraege || []).some(function (a) { return a.id === d.id; });
      var fehlt = !vorOk ? VT.voraussetzungen(zz, pp, d).filter(function (x) { return !x.ok; }).map(function (x) { return esc(x.name) + " " + x.stufe; }) : [];
      return "<article class=\"schiff-zeile schiff-kachel def-kachel" + (laeuft ? " im-bau" : "") + (!vorOk ? " gesperrt" : "") + "\" data-def=\"" + d.id + "\">" +
        "<div class=\"schiff-bildspalte\"><img class=\"anlage-bild schiff-bild\" src=\"" + D.verteidigungBild(d, n) + "\" alt=\"" + esc(d.name) + "\" width=\"200\" height=\"200\"></div><div class=\"schiff-inhalt\">" +
        "<div class=\"anlage-kopf schiff-kopf\"><div class=\"anlage-titel\"><h3>" + d.name + " " + h.infoKnopf("verteidigung", d.id, d.name) + "</h3>" +
        "<span class=\"stufe\">Anzahl <b data-def-anzahl=\"" + d.id + "\">" + F.zahl(n) + "</b>" + (d.max ? " / " + d.max : "") + "</span>" +
        (!vorOk ? "<span class=\"sperr-marke\">🔒 " + (master ? "(Master) " : "") + "fehlt: " + fehlt.join(", ") + "</span>" : "") + "</div></div>" +
        "<p class=\"schiff-marken\"><span class=\"huelle-marke " + d.huelle + "\">" + (d.phase === "orbit" ? "Phase Orbit" : "Phase Boden") + "</span>" + waffenMarken(d) +
        (d.schutzschild ? "<span class=\"antrieb-marke\">Planetenschild</span>" : "") + "</p>" +
        "<dl class=\"anlage-werte\"><dt>Kosten je Stück</dt><dd>" + h.kostenHtml(d.kosten) + (master ? " <span class=\"master-marke\">kostenlos</span>" : "") + "</dd>" +
        "<dt>Bauzeit je Stück</dt><dd>" + (master ? "sofort <span class=\"master-marke\">Master</span>" : VT.vwStufe(pp) > 0 ? F.dauer(VT.stueckMs(zz, pp, d)) : "–") + "</dd></dl>" +
        "<div class=\"bau-aktion schiff-bestellung\"><label class=\"menge\"><span>Menge</span><input type=\"number\" min=\"1\" step=\"1\" value=\"1\" inputmode=\"numeric\" data-def-menge=\"" + d.id + "\" aria-label=\"Menge " + esc(d.name) + "\"></label>" +
        "<button class=\"knopf klein\" type=\"button\" data-aktion=\"def-max\" data-id=\"" + d.id + "\">max</button>" +
        "<button class=\"knopf primaer\" type=\"button\" data-aktion=\"def-bauen\" data-id=\"" + d.id + "\">" + (master ? "Sofort bauen" : "Bauen") + "</button><span class=\"grund hinweis\"></span></div>" +
        "</div></article>";
    }

    function auftragZeile(a, i) {
      return "<div class=\"bau-laufend werft-auftrag\" data-def-index=\"" + i + "\"><div class=\"bau-zeile\"><b>" + F.zahl(a.menge) + "× " + esc(a.name) + "</b><span data-live=\"vert-rest:" + i + "\"></span></div>" +
        "<div class=\"balken\"><div class=\"balken-fuellung werft\" data-live=\"vert-balken:" + i + "\"></div></div>" +
        "<div class=\"knopf-reihe\"><span class=\"hinweis\" data-live=\"vert-stand:" + i + "\"></span><button class=\"knopf klein gefahr\" type=\"button\" data-aktion=\"def-abbrechen\" data-index=\"" + i + "\">Abbrechen</button></div></div>";
    }
    function auftragBox(aufSeite) {
      var pp = p(), q = pp.verteidigungsauftraege || [], ohne = !(VT.vwStufe(pp) > 0);
      var inhalt = q.length ? q.map(auftragZeile).join("") :
        "<p class=\"hinweis\">" + (ohne ? "Noch keine Verteidigungswerft – zuerst unter Gebäude › Anlagen bauen." : "Keine Anlagen im Bau") + "</p>";
      if (!aufSeite) inhalt += "<a class=\"knopf klein\" href=\"" + (ohne ? "#gebaeude/anlagen" : "#verteidigung") + "\">" + (ohne ? "Verteidigungswerft bauen" : "Zur Verteidigung") + "</a>";
      return h.box("Aktuelle Verteidigungsaufträge", inhalt, "<span class=\"box-zahl\">" + q.length + "</span>", " id=\"def-box\"");
    }

    function waffenTabelleInhalt() {
      var K = SS.BALANCE.KAMPF;
      var zeilen = D.waffentypen.map(function (w) {
        return "<tr><td><span class=\"waffe-marke\" style=\"border-color:" + w.farbe + ";color:" + w.farbe + "\">" + w.name + "</span></td><td class=\"z\">×" + F.rate(w.profil.energie) + "</td><td class=\"z\">×" + F.rate(w.profil.metall) +
          "</td><td class=\"z\">×" + F.rate(Math.round(w.profil.metall * (w.profil.metall >= K.BONUS_SCHWELLE ? K.BONUS_NACH_ENERGIE : K.MALUS_NACH_ENERGIE) * 100) / 100) + "</td><td>" + esc(w.rolle) + "</td></tr>";
      }).join("");
      return "<p class=\"hinweis\">Jedes Schiff und jede Anlage hat eine <b>Metallhülle</b> und eine <b>Energiehülle</b>; beide werden gleichzeitig getroffen. " +
        "Fällt die Energiehülle, treffen metallwirksame Waffen die Metallhülle ×" + F.rate(K.BONUS_NACH_ENERGIE) + ", reine Energiewaffen nur noch ×" + F.rate(K.MALUS_NACH_ENERGIE) + ". " +
        "Ziele ganz ohne Energiehülle (frühe Schiffe) zählen wie „Hülle schon gebrochen“: Metallwaffen bekommen den Bonus, Laser &amp; Ionen sind nahezu wirkungslos. Planetenschild ohne Abklingzeit – nach jedem Angriff wieder aktiv. Orbitalplattformen sind danach immer wieder vollständig da, außer ein Titan hat überlebt.</p>" +
        "<div class=\"tabelle-wrap\"><table class=\"info-tabelle\" id=\"waffen-tabelle\"><thead><tr><th>Waffe</th><th class=\"z\">vs Energie</th><th class=\"z\">vs Metall</th><th class=\"z\">Metall nach Zusammenbruch</th><th>Rolle</th></tr></thead><tbody>" + zeilen + "</tbody></table></div>";
    }
    function waffenTabelle() {
      return "<details class=\"box\" id=\"vert-mehr-info\"><summary class=\"box-kopf\"><span>Weitere Informationen</span></summary><div class=\"box-inhalt\" id=\"waffen-box\">" + waffenTabelleInhalt() + "</div></details>";
    }

    function berichtHtml(b) { return SS.ui.kampfbericht.html(b); }
    function simulator() {
      var opts = D.schiffe.filter(function (s) { return s.gruppe === "kampf"; }).map(function (s) { return "<option value=\"" + s.id + "\">" + esc(s.name) + "</option>"; }).join("");
      return h.box("Kampf-Simulator (Test)", "<p class=\"hinweis\">Probe-Angriff auf diesen Planeten: Phase 1 Orbit, Phase 2 Boden. Der Spielstand wird <b>nicht</b> verändert. " +
        "Angreifer ohne Forschung; kein Zufall (Erwartungswerte).</p>" +
        "<div class=\"bau-aktion\"><label class=\"menge\"><span>Schiff</span><select id=\"sim-schiff\">" + opts + "</select></label>" +
        "<label class=\"menge\"><span>Anzahl</span><input type=\"number\" id=\"sim-anzahl\" min=\"1\" value=\"10\"></label>" +
        "<label class=\"menge\"><span>Bergung</span><input type=\"checkbox\" id=\"sim-bergung\"></label>" +
        "<button class=\"knopf primaer\" type=\"button\" data-aktion=\"sim-start\">Simulieren</button></div><div id=\"sim-ausgabe\">" + (letzterBericht ? berichtHtml(letzterBericht) : "") + "</div>", "", " id=\"sim-box\"");
    }
    function simuliere(id, n, bergung) {
      var ang = {}; ang[id] = Math.max(1, Math.floor(Number(n) || 1));
      letzterBericht = KA.simuliere(z(), p(), { angreifer: ang, bergung: !!bergung });
      return berichtHtml(letzterBericht);
    }

    /* ---------- 0.41.0 / 0.42.0: Verteidigungs-Stellungen (PC: Konzept C · Handy: Konzept 1) ---------- */
    var HANGAR_KARTE_BREITE = { 2: 30, 3: 30, 4: 23.2 };
    function kartenMitten(cxs, w, gap) {
      var pos = cxs.slice(), n = pos.length, i, lo = w / 2 + 0.8, hi = 100 - w / 2 - 0.8;
      for (i = 0; i < n; i++) pos[i] = Math.max(i ? pos[i - 1] + w + gap : lo, pos[i]);
      pos[n - 1] = Math.min(pos[n - 1], hi);
      for (i = n - 2; i >= 0; i--) pos[i] = Math.min(pos[i], pos[i + 1] - w - gap);
      if (pos[0] < lo) { var d = lo - pos[0]; for (i = 0; i < n; i++) pos[i] += d; }
      return pos.map(function (x) { return Math.round(x * 10) / 10; });
    }
    function pz(v) { return v + "%"; }
    /** 0.42.0 (Sandro t201u): Ist mindestens eine Anlage in dieser Stellung baubar? (Im Master-Modus immer offen.) */
    function hangarOffen(zz, pp, hObj) {
      if (!hObj) return false;
      if (VT.istMaster(zz)) return true;
      return hObj.quer.some(function (q) {
        var d = D.verteidigungNachId(q.id);
        return d && VT.voraussetzungenOk(zz, pp, d);
      });
    }
    function hangarTierWahl(zz, pp) {
      var t = (zz.einstellungen || {}).vertHangar, hObj = D.verteidigungHangarNachId && D.verteidigungHangarNachId(t);
      if (hObj && hangarOffen(zz, pp, hObj)) return hObj.id;
      var offen = D.verteidigungHangars.filter(function (x) { return hangarOffen(zz, pp, x); })[0];
      return offen ? offen.id : D.verteidigungHangars[0].id;
    }
    function hangarKarte(d, lage, mitte, breite, reihenIndex) {
      var zz = z(), pp = p(), master = VT.istMaster(zz), vorOk = VT.voraussetzungenOk(zz, pp, d);
      var anz = VT.anzahl(pp, d.id), freiN = VT.frei(pp, d);
      var laeuft = (pp.verteidigungsauftraege || []).some(function (a) { return a.id === d.id; });
      var kopf = "<span class=\"wh-name\"><button type=\"button\" class=\"wh-name-knopf\" data-aktion=\"vert-hangar-fokus\" data-id=\"" + d.id + "\">" + esc((D.hangarTrennung && D.hangarTrennung[d.id]) || d.name) + "</button>" + h.infoKnopf("verteidigung", d.id, d.name) + "</span>";
      var stil = " style=\"--l:" + pz(mitte) + ";--w:" + pz(breite) + ";--qo:" + reihenIndex + "\"";
      var fehlt = VT.voraussetzungen(zz, pp, d).filter(function (x) { return !x.ok; }).map(function (x) { return esc(x.name) + " " + x.stufe; });
      var voll = !!(d.max && freiN === 0);
      // 0.42.0 (Sandro t201u): Gesperrte Verteidigungsanlagen zeigen NUR Namen (+ i) und fehlende Voraussetzungen – keine Preise/Buttons.
      if (!vorOk && !master && !voll) {
        return "<div class=\"wh-karte gesperrt\" data-hangar-def=\"" + d.id + "\"" + stil + ">" + kopf +
          "<span class=\"wh-zeit wh-fehlt\" title=\"Voraussetzungen fehlen\">🔒 fehlt: " + fehlt.join(", ") + "</span></div>";
      }
      var zeit = master ? "sofort <span class=\"master-marke\">Master</span>" : "je Stück " + F.dauer(VT.stueckMs(zz, pp, d));
      var aktion = voll
        ? "<span class=\"wh-zeile\"><span class=\"wh-gebaut\">✔ " + (anz >= d.max ? "Bereits gebaut" : "Im Bau") + " (max. " + d.max + ")</span></span>"
        : "<span class=\"wh-zeile\"><input class=\"wh-eingabe\" type=\"number\" min=\"1\" step=\"1\" value=\"1\"" + (d.max ? " max=\"" + freiN + "\"" : "") + " inputmode=\"numeric\" data-def-menge=\"" + d.id + "\" aria-label=\"Menge " + esc(d.name) + "\">" +
          "<button class=\"knopf klein wh-max\" type=\"button\" data-aktion=\"def-max\" data-id=\"" + d.id + "\" title=\"Höchstmenge, die du dir leisten kannst\">max</button>" +
          "<button class=\"knopf primaer wh-bauen\" type=\"button\" data-aktion=\"def-bauen\" data-id=\"" + d.id + "\">" + (master ? "Sofort" : "Bauen") + "</button></span>";
      return "<div class=\"wh-karte" + (laeuft ? " im-bau" : "") + (voll ? " gebaut" : "") + "\" data-hangar-def=\"" + d.id + "\"" + stil + ">" + kopf + aktion +
        (voll ? "" : "<span class=\"wh-kosten\" data-def-kosten-fuer=\"" + d.id + "\">" + h.kostenHtml(d.kosten) + (master ? " <span class=\"master-marke\">kostenlos</span>" : "") + "</span>" +
          "<span class=\"wh-zeit\">" + zeit + (d.max ? " · max. " + d.max : "") + "</span>") +
        "<span class=\"grund hinweis\"></span></div>";
    }
    function hangarBox() {
      var zz = z(), pp = p(), master = VT.istMaster(zz), tier = hangarTierWahl(zz, pp), H = D.verteidigungHangarNachId(tier), quer = H.quer, n = quer.length;
      var w = HANGAR_KARTE_BREITE[n] || (96 / n), mitten = kartenMitten(quer.map(function (x) { return x.cx; }), w, 0.9);
      var imBau = {};
      (pp.verteidigungsauftraege || []).forEach(function (a) { imBau[a.id] = (imBau[a.id] || 0) + Math.max(0, a.menge - (a.fertig || 0)); });
      var tabs = "<div class=\"wh-tabs\" role=\"tablist\" aria-label=\"Verteidigungs-Stellungen\" id=\"vert-hangar-tabs\">" + D.verteidigungHangars.map(function (x) {
        var an = x.id === tier, bau = x.quer.some(function (q) { return imBau[q.id]; }), offen = hangarOffen(zz, pp, x);
        return "<button type=\"button\" role=\"tab\" class=\"knopf klein" + (an ? " aktiv" : "") + (!offen ? " gesperrt" : "") + "\" aria-selected=\"" + an + "\"" +
          (!offen ? " disabled aria-disabled=\"true\"" : "") + " data-aktion=\"vert-hangar-tier\" data-tier=\"" + x.id + "\" title=\"" + esc(x.name) + (!offen ? " (noch gesperrt)" : "") + "\">" +
          x.tab + (!offen ? "<span class=\"wh-tab-lock\" aria-hidden=\"true\">🔒</span>" : "") + (bau ? "<span class=\"wh-tab-bau\" title=\"Anlagen im Bau\"></span>" : "") + "</button>";
      }).join("") + "</div>";
      var buehne = "", karten = "";
      quer.forEach(function (q, i) {
        var d = D.verteidigungNachId(q.id), ql = H.quadrat.lage[q.id], qi = H.quadrat.reihe.indexOf(q.id), hq = q.hit, hh = ql.hit, pq = q.plane || hq, anz = VT.anzahl(pp, q.id);
        var gesperrt = !master && !VT.voraussetzungenOk(zz, pp, d) && !(d.max && VT.frei(pp, d) === 0);
        var pSrc = D.planeBild ? D.planeBild(q.id) : (D.schiffPlaneBild || "assets/hangar/schiff-plane.webp");
        var vars = "--x:" + pz(q.cx) + ";--y:" + pz(q.oben) + ";--qx:" + pz(ql.cx) + ";--qy:" + pz(ql.schild != null ? ql.schild : ql.oben);
        var hitVars = "--hx:" + pz(hq[0]) + ";--hy:" + pz(hq[1]) + ";--hw:" + pz(hq[2]) + ";--hh:" + pz(hq[3]) + ";--qhx:" + pz(hh[0]) + ";--qhy:" + pz(hh[1]) + ";--qhw:" + pz(hh[2]) + ";--qhh:" + pz(hh[3]);
        var planeVars = "--px:" + pz(pq[0]) + ";--py:" + pz(pq[1]) + ";--pw:" + pz(pq[2]) + ";--ph:" + pz(pq[3]) + ";--qpx:" + pz(Math.max(0, hh[0] - hh[2] * 0.05)) + ";--qpy:" + pz(Math.max(0, hh[1] - hh[3] * 0.05)) + ";--qpw:" + pz(Math.min(100, hh[2] * 1.1)) + ";--qph:" + pz(Math.min(100, hh[3] * 1.1));
        buehne += "<span class=\"wh-kegel\" data-hangar-def=\"" + q.id + "\" style=\"--x:" + pz(q.cx) + ";--y:" + pz(q.boden) + ";--b:" + pz(hq[2] + 2) + ";--qx:" + pz(ql.cx) + ";--qy:" + pz(ql.boden) + ";--qb:" + pz(hh[2] * 0.84) + "\"></span>" +
          (gesperrt ? "<img class=\"wh-plane\" src=\"" + pSrc + "\" alt=\"\" aria-hidden=\"true\" data-hangar-def=\"" + q.id + "\" style=\"" + planeVars + "\">" : "") +
          "<button type=\"button\" class=\"wh-klick" + (gesperrt ? " gesperrt" : "") + "\" data-aktion=\"vert-hangar-fokus\" data-id=\"" + q.id + "\" data-hangar-def=\"" + q.id + "\" aria-label=\"" + esc(d.name) + (gesperrt ? " (gesperrt)" : " auswählen, Menge eingeben") + "\" style=\"" +
          hitVars + "\"></button>" +
          "<span class=\"wh-anzahl" + (gesperrt ? " gesperrt" : "") + "\" data-hangar-def=\"" + q.id + "\" style=\"" + vars + "\" title=\"" + esc(d.name) + (gesperrt ? ": gesperrt" : ": vorhanden" + (d.max ? " (max. " + d.max + ")" : "") + (imBau[q.id] ? " (+" + F.zahl(imBau[q.id]) + " im Bau)" : "")) + "\">" +
          (gesperrt ? "<span aria-hidden=\"true\">🔒</span>" : "<b data-def-anzahl=\"" + q.id + "\">" + F.zahl(anz) + "</b>" + (d.max ? "<small class=\"wh-cap\">/" + d.max + "</small>" : "") + (imBau[q.id] ? "<small class=\"wh-plus\">+" + F.zahl(imBau[q.id]) + "</small>" : "")) + "</span>";
        karten += hangarKarte(d, q, mitten[i], w, qi);
      });
      return "<section class=\"box werft-hangar vert-hangar\" id=\"vert-hangar\" data-tier=\"" + tier + "\">" +
        "<div class=\"box-kopf\"><span>" + esc(H.name) + "</span><span class=\"wh-tipp\">Anlage antippen → Menge eingeben</span></div>" + tabs +
        "<div class=\"wh-halle n" + n + " " + H.raster + "\">" +
        "<div class=\"wh-buehne\"><picture><source media=\"(max-width: 1023px)\" srcset=\"" + D.verteidigungHangarBild(H, true) + "\" width=\"1024\" height=\"1024\">" +
        "<img class=\"wh-bild\" src=\"" + D.verteidigungHangarBild(H, false) + "\" alt=\"" + esc(H.name) + "\" width=\"1280\" height=\"720\" decoding=\"async\"></picture>" + buehne + "</div>" +
        "<div class=\"wh-karten\">" + karten + "</div></div></section>";
    }

    /** 0.42.0: Kompakter Seiten-Info-Inhalt für das Seitenkopf-ⓘ der Verteidigung. */
    function seiteInfo() {
      var zz = z(), pp = p(), st = VT.vwStufe(pp), master = VT.istMaster(zz);
      var vt = KA.verteilung(pp, zz), sum = function (o) { return Object.keys(o).reduce(function (s, k) { return s + o[k]; }, 0); };
      var bestand = D.verteidigung.reduce(function (s, d) { return s + (d.schutzschild ? 0 : VT.anzahl(pp, d.id)); }, 0);
      var schild = D.verteidigung.filter(function (d) { return d.schutzschild; }).reduce(function (s, d) { return s + VT.anzahl(pp, d.id) * VT.werte(zz, d).energie; }, 0);
      var zeilen = "<tr><td>Verteidigungswerft</td><td class=\"z\">Stufe " + st + " (÷ " + (1 + st) + " × Roboter)</td></tr>" +
        "<tr><td>Anlagen am Planeten</td><td class=\"z\">" + F.zahl(bestand) + "</td></tr>" +
        "<tr><td>Planetenschild</td><td class=\"z\">" + (schild ? zahl(schild) : "–") + "</td></tr>" +
        "<tr><td>Startplätze / Hangar</td><td class=\"z\">" + F.zahl(sum(vt.startplatz)) + " / " + F.zahl(sum(vt.hangar)) + " (Kap. " + F.zahl(vt.kapazitaet) + ")</td></tr>" +
        "<tr><td>Trümmer Orbit / Boden</td><td class=\"z\">" + F.zahl((pp.truemmer && pp.truemmer.orbit.metall + pp.truemmer.orbit.silizium) || 0) + " / " + F.zahl((pp.truemmer && pp.truemmer.boden.metall + pp.truemmer.boden.silizium) || 0) + "</td></tr>";
      return {
        titel: "Verteidigungswerft · Stufe " + st,
        text: "Kampfablauf: 1. Orbit – Angreifer gegen Schiffe auf den Startplätzen (starten automatisch) und Orbitalplattformen. 2. Boden – verbleibende Angreifer gegen die Bodenverteidigung. Schiffe im Hangar sind geschützt.",
        extra: "<p class=\"hinweis\">Die Warteschlange der Verteidigungswerft läuft unabhängig von Werft, Bau und Forschung. Waffenprofile stehen unten unter „Weitere Informationen“.</p>" +
          (master ? "<p class=\"hinweis\">Master: sofort und kostenlos, Voraussetzungen ignoriert (Verteidigungswerft bleibt Pflicht).</p>" : ""),
        kopf: "<tr><th>Kennzahl</th><th class=\"z\">Wert</th></tr>",
        zeilen: zeilen,
        hinweis: "Tippe das ⓘ an einer Anlage für alle Kampfwerte und Voraussetzungen.",
        bild: D.gebaeudeNachId("verteidigungswerft").bild
      };
    }

    function seite(opt) {
      opt = opt || {};
      var zz = z(), pp = p(), st = VT.vwStufe(pp), master = VT.istMaster(zz);
      var sim = SS.BALANCE.PREMIUM_SIMULATOR === true ? simulator() : "";
      if (!(st > 0)) {
        return h.box("Verteidigung", "<p class=\"forschung-fehlt\" id=\"def-hinweis\"><b>Verteidigungswerft bauen</b> – Verteidigungsanlagen und die Orbitalverteidigungsplattform werden in der Verteidigungswerft gebaut (Stufe 1 nötig, auch im Master-Modus).</p>" +
          "<a class=\"knopf primaer\" href=\"#gebaeude/anlagen\" id=\"knopf-vw-bauen\">Verteidigungswerft bauen</a>", "", " id=\"def-info\"") + waffenTabelle();
      }
      var einst = zz.einstellungen || {}, nurBaubar = !!einst.vertNurBaubar, zu = einst.vertGruppenZu && typeof einst.vertGruppenZu === "object" ? einst.vertGruppenZu : {};
      var alsHangar = !opt.liste && D.verteidigungHangars && einst.vertAnsicht !== "liste";
      var umschalter = opt.liste || !D.verteidigungHangars ? "" : "<div class=\"wh-ansicht\" role=\"group\" aria-label=\"Darstellung\">" +
        "<button type=\"button\" class=\"knopf klein" + (alsHangar ? " aktiv" : "") + "\" aria-pressed=\"" + alsHangar + "\" data-aktion=\"vert-ansicht\" data-wert=\"hangar\">Stellung</button>" +
        "<button type=\"button\" class=\"knopf klein" + (!alsHangar ? " aktiv" : "") + "\" aria-pressed=\"" + !alsHangar + "\" data-aktion=\"vert-ansicht\" data-wert=\"liste\">Liste</button></div>";
      if (alsHangar) {
        return "<div class=\"klassen-leiste\" id=\"vert-leiste\">" + umschalter + "</div>" + hangarBox() + auftragBox(true) + waffenTabelle() + sim;
      }
      var gruppen = D.verteidigungGruppen.map(function (gr) {
        var liste = D.verteidigung.filter(function (d) { return d.gruppe === gr.id; });
        var gezeigt = nurBaubar ? liste.filter(function (d) { return master || VT.voraussetzungenOk(zz, pp, d); }) : liste;
        var zahl = nurBaubar ? gezeigt.length + " baubar" : String(liste.length);
        var inhalt = gezeigt.length ? "<div class=\"schiff-liste\">" + gezeigt.map(kachel).join("") + "</div>"
          : "<p class=\"hinweis\">Keine Anlage dieser Klasse ist derzeit baubar.</p>";
        return "<details class=\"box klassen-gruppe\" id=\"vert-gruppe-" + gr.id + "\" data-def-gruppe=\"" + gr.id + "\"" + (zu[gr.id] ? "" : " open") + ">" +
          "<summary class=\"box-kopf\"><span>" + esc(gr.name) + "</span><span class=\"box-zahl\">" + zahl + "</span></summary>" +
          "<div class=\"box-inhalt\">" + inhalt + "</div></details>";
      }).join("");
      var leiste = "<div class=\"klassen-leiste\" id=\"vert-leiste\">" + umschalter + "<label class=\"klassen-filter\"><input type=\"checkbox\" data-aktion=\"vert-filter\"" + (nurBaubar ? " checked" : "") + "> Nicht baubare ausblenden</label></div>";
      return leiste + gruppen + auftragBox(true) + waffenTabelle() + sim;
    }

    function info(d) {
      var zz = z(), pp = p(), w = VT.werte(zz, d);
      var zeile = function (t, grund, v, b) { return "<tr><td>" + t + "</td><td class=\"z\">" + zahl(grund) + "</td><td class=\"z\">" + zahl(v) + "</td><td class=\"z\">" + (b > 1e-9 ? "<span class=\"plus\">+" + F.rate(Math.round(b * 10) / 10) + " %</span>" : "–") + "</td></tr>"; };
      var waffen = d.empWerfer ? "EMP (legt Schilde ≤ 5.000 in Runde 2 lahm)" : (Object.keys(d.waffen).map(function (id) { return D.waffentypNachId(id).name + " " + Math.round(d.waffen[id] * 100) + " %"; }).join(", ") || "keine");
      var vor = VT.voraussetzungen(zz, pp, d).map(function (x) { return (x.ok ? "✔ " : "✘ ") + esc(x.name) + " " + x.stufe; }).join(", ");
      return { titel: d.name + " · Anzahl " + F.zahl(VT.anzahl(pp, d.id)), text: d.info || d.beschreibung,
        extra: "<p class=\"hinweis\">Phase: <b>" + (d.phase === "orbit" ? "Orbit" : "Boden") + "</b> · Waffen: <b>" + waffen + "</b>" + (d.max ? " · höchstens " + d.max : "") + "</p><p class=\"hinweis\">Voraussetzungen: " + vor + "</p>",
        kopf: "<tr><th>Wert</th><th class=\"z\">Grund</th><th class=\"z\">mit Forschung</th><th class=\"z\">Bonus</th></tr>",
        zeilen: zeile("Angriff", w.grund.angriff, w.angriff, w.bonus.waffen) + zeile("Energiehülle", w.grund.energie, w.energie, w.bonus.schild) + zeile("Metallhülle", w.grund.metall, w.metall, w.bonus.panzerung),
        hinweis: "Kampfwerte inklusive deiner aktuellen Forschungsboni.", bild: D.verteidigungBild(d, VT.anzahl(pp, d.id)) };
    }

    function live(el, art, i, t) {
      var a = (p().verteidigungsauftraege || [])[Number(i)];
      if (art === "vert-balken") { el.style.width = a ? Math.min(100, Math.max(0, (t - a.start) / Math.max(1, a.ende - a.start) * 100)).toFixed(1) + "%" : "0%"; return null; }
      if (art === "vert-rest") return a ? (t < a.start ? "wartet · " : "noch ") + F.dauer(Math.max(0, a.ende - t)) : "";
      if (art === "vert-stand") return a ? F.zahl(Math.min(a.menge, Math.max(a.fertig, Math.floor((t - a.start) / a.stueckMs)))) + " / " + F.zahl(a.menge) + " fertig · je " + F.dauer(a.stueckMs) + " · Ende " + F.uhrzeit(a.ende) : "";
      return undefined;
    }
    return { seite: seite, auftragBox: auftragBox, info: info, seiteInfo: seiteInfo, live: live, simuliere: simuliere, kartenMitten: kartenMitten, hangarOffen: hangarOffen };
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
