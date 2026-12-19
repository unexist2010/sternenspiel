/*
 * Sternenspiel – Seite „Werft“ (Kapitel 4, 0.42.0). Reine HTML-Erzeugung; app.js übergibt die gemeinsamen Helfer (h).
 * Beim Laden DOM-frei (wird auch in den Node-Tests geladen).
 */
(function (g) {
  "use strict";
  var SS = (g.SS = g.SS || {});
  SS.ui = SS.ui || {};

  SS.ui.werft = function (h) {
    var D = SS.DATEN, WF = SS.kern.werft, F = SS.format, esc = h.esc;
    var ANTRIEB = { verbrennung: "Verbrennung", impuls: "Impuls", hyperraumantrieb: "Hyperraum" };
    function z() { return h.zustand(); }
    function p() { return h.hp(); }
    function zahl(n) { return F.zahl(Math.round(n)); }

    function marken(s) {
      var hu = D.huellentypNachId(s.huelle);
      var w = Object.keys(s.waffen).map(function (id) {
        var wt = D.waffentypNachId(id);
        return "<span class=\"waffe-marke\" style=\"border-color:" + wt.farbe + ";color:" + wt.farbe + "\">" + wt.name + (s.waffen[id] < 1 ? " " + Math.round(s.waffen[id] * 100) + " %" : "") + "</span>";
      }).join("");
      return "<p class=\"schiff-marken\"><span class=\"huelle-marke " + s.huelle + "\">" + hu.name + "</span>" + (w || "<span class=\"waffe-marke leer\">unbewaffnet</span>") +
        "<span class=\"antrieb-marke\">" + (s.antrieb ? ANTRIEB[s.antrieb] : "kein Antrieb") + "</span>" + (s.stationaer ? "<span class=\"antrieb-marke\">stationär</span>" : "") + "</p>";
    }

    function kachel(s) {
      var zz = z(), pp = p(), master = WF.istMaster(zz), n = WF.anzahl(pp, s.id), vorOk = WF.voraussetzungenOk(zz, pp, s);
      var laeuft = (pp.werftauftraege || []).some(function (a) { return a.id === s.id; });
      var fehlt = !vorOk ? WF.voraussetzungen(zz, pp, s).filter(function (x) { return !x.ok; }).map(function (x) { return esc(x.name) + " " + x.stufe; }) : [];
      return "<article class=\"schiff-zeile schiff-kachel" + (laeuft ? " im-bau" : "") + (!vorOk ? " gesperrt" : "") + "\" data-schiff=\"" + s.id + "\">" +
        "<div class=\"schiff-bildspalte\"><img class=\"anlage-bild schiff-bild\" src=\"" + D.schiffBild(s, n) + "\" alt=\"" + esc(s.name) + "\" width=\"200\" height=\"200\"></div><div class=\"schiff-inhalt\"><div class=\"anlage-kopf schiff-kopf\"><div class=\"anlage-titel\"><h3>" + s.name + " " + h.infoKnopf("schiff", s.id, s.name) + "</h3>" +
        "<span class=\"stufe\">Anzahl <b data-schiff-anzahl=\"" + s.id + "\">" + F.zahl(n) + "</b></span>" +
        (!vorOk ? "<span class=\"sperr-marke\">🔒 " + (master ? "(Master) " : "") + "fehlt: " + fehlt.join(", ") + "</span>" : "") + "</div></div>" +
        marken(s) +
        "<dl class=\"anlage-werte\"><dt>Kosten je Stück</dt><dd>" + h.kostenHtml(s.kosten) + (master ? " <span class=\"master-marke\">kostenlos</span>" : "") + "</dd>" +
        "<dt>Bauzeit je Stück</dt><dd>" + (master ? "sofort <span class=\"master-marke\">Master</span>" : WF.werftStufe(pp) > 0 ? F.dauer(WF.stueckMs(zz, pp, s)) : "–") + "</dd></dl>" +
        "<div class=\"bau-aktion schiff-bestellung\"><label class=\"menge\"><span>Menge</span><input type=\"number\" min=\"1\" step=\"1\" value=\"1\" inputmode=\"numeric\" data-menge=\"" + s.id + "\" aria-label=\"Menge " + esc(s.name) + "\"></label>" +
        "<button class=\"knopf klein\" type=\"button\" data-aktion=\"schiff-max\" data-id=\"" + s.id + "\">max</button>" +
        "<button class=\"knopf primaer\" type=\"button\" data-aktion=\"schiff-bauen\" data-id=\"" + s.id + "\">" + (master ? "Sofort bauen" : "Bauen") + "</button><span class=\"grund hinweis\"></span></div>" +
        "</div></article>";
    }

    function auftragZeile(a, i) {
      return "<div class=\"bau-laufend werft-auftrag\" data-werft-index=\"" + i + "\"><div class=\"bau-zeile\"><b>" + F.zahl(a.menge) + "× " + esc(a.name) + "</b><span data-live=\"werft-rest:" + i + "\"></span></div>" +
        "<div class=\"balken\"><div class=\"balken-fuellung werft\" data-live=\"werft-balken:" + i + "\"></div></div>" +
        "<div class=\"knopf-reihe\"><span class=\"hinweis\" data-live=\"werft-stand:" + i + "\"></span><button class=\"knopf klein gefahr\" type=\"button\" data-aktion=\"werft-abbrechen\" data-index=\"" + i + "\">Abbrechen</button></div></div>";
    }
    /** Box „Werft-Aufträge“ (Werft-Seite und Übersicht). */
    function auftragBox(aufSeite) {
      var pp = p(), q = pp.werftauftraege || [], ohne = !(WF.werftStufe(pp) > 0);
      var inhalt = q.length ? q.map(auftragZeile).join("") :
        "<p class=\"hinweis\">" + (ohne ? "Noch keine Werft – zuerst unter Gebäude › Anlagen bauen." : "Keine Schiffe im Bau") + "</p>";
      if (!aufSeite) inhalt += "<a class=\"knopf klein\" href=\"" + (ohne ? "#gebaeude/anlagen" : "#werft") + "\">" + (ohne ? "Werft bauen" : "Zur Werft") + "</a>";
      return h.box("Werft-Aufträge", inhalt, "<span class=\"box-zahl\">" + q.length + "</span>", " id=\"werft-box\"");
    }

    /* ---------- 0.40.0 / 0.42.0: Hangar-Ansicht (PC: Konzept C · Handy: Konzept 1 · gesperrte Reiter & Plane) ---------- */
    var HANGAR_KARTE_BREITE = { 2: 30, 3: 30, 4: 23.2, 6: 15.6 };
    function kartenMitten(cxs, w, gap) {
      var pos = cxs.slice(), n = pos.length, i, lo = w / 2 + 0.8, hi = 100 - w / 2 - 0.8;
      for (i = 0; i < n; i++) pos[i] = Math.max(i ? pos[i - 1] + w + gap : lo, pos[i]);
      pos[n - 1] = Math.min(pos[n - 1], hi);
      for (i = n - 2; i >= 0; i--) pos[i] = Math.min(pos[i], pos[i + 1] - w - gap);
      if (pos[0] < lo) { var d = lo - pos[0]; for (i = 0; i < n; i++) pos[i] += d; }
      return pos.map(function (x) { return Math.round(x * 10) / 10; });
    }
    function pz(v) { return v + "%"; }
    /** 0.42.0: Ist mindestens ein Schiff in diesem Hangar baubar? (Im Master-Modus immer offen.) */
    function hangarOffen(zz, pp, hObj) {
      if (!hObj) return false;
      if (WF.istMaster(zz)) return true;
      return hObj.quer.some(function (q) {
        var s = D.schiffNachId(q.id);
        return s && WF.sichtbar(zz, s) && WF.voraussetzungenOk(zz, pp, s);
      });
    }
    function hangarTierWahl(zz, pp) {
      var t = (zz.einstellungen || {}).werftHangar, hObj = D.hangarNachId(t);
      if (hObj && hangarOffen(zz, pp, hObj)) return hObj.id;
      var offen = D.hangars.filter(function (x) { return hangarOffen(zz, pp, x); })[0];
      return offen ? offen.id : D.hangars[0].id;
    }
    function hangarKarte(s, lage, mitte, breite, reihenIndex) {
      var zz = z(), pp = p(), master = WF.istMaster(zz), sicht = WF.sichtbar(zz, s), vorOk = WF.voraussetzungenOk(zz, pp, s);
      var laeuft = (pp.werftauftraege || []).some(function (a) { return a.id === s.id; });
      var kopf = "<span class=\"wh-name\"><button type=\"button\" class=\"wh-name-knopf\" data-aktion=\"hangar-fokus\" data-id=\"" + s.id + "\">" + esc(D.hangarTrennung[s.id] || s.name) + "</button>" + h.infoKnopf("schiff", s.id, s.name) + "</span>";
      var stil = " style=\"--l:" + pz(mitte) + ";--w:" + pz(breite) + ";--qo:" + reihenIndex + "\"";
      if (!sicht && !master) {
        return "<div class=\"wh-karte unbekannt gesperrt\" data-hangar-schiff=\"" + s.id + "\"" + stil + ">" + kopf + "<span class=\"wh-zeit wh-fehlt\">🔒 Noch unbekannt – Antimaterie nötig</span></div>";
      }
      var fehlt = WF.voraussetzungen(zz, pp, s).filter(function (x) { return !x.ok; }).map(function (x) { return esc(x.name) + " " + x.stufe; });
      // 0.42.0: Gesperrte Schiffe zeigen NUR Namen (+ i) und fehlende Voraussetzungen – keine Preise, kein Mengenfeld, kein Bauen-Button.
      if (!vorOk && !master) {
        return "<div class=\"wh-karte gesperrt\" data-hangar-schiff=\"" + s.id + "\"" + stil + ">" + kopf +
          "<span class=\"wh-zeit wh-fehlt\" title=\"Voraussetzungen fehlen\">🔒 fehlt: " + fehlt.join(", ") + "</span></div>";
      }
      var zeit = master ? "sofort <span class=\"master-marke\">Master</span>" : "je Stück " + F.dauer(WF.stueckMs(zz, pp, s));
      return "<div class=\"wh-karte" + (laeuft ? " im-bau" : "") + "\" data-hangar-schiff=\"" + s.id + "\"" + stil + ">" + kopf +
        "<span class=\"wh-zeile\"><input class=\"wh-eingabe\" type=\"number\" min=\"1\" step=\"1\" value=\"1\" inputmode=\"numeric\" data-menge=\"" + s.id + "\" aria-label=\"Menge " + esc(s.name) + "\">" +
        "<button class=\"knopf klein wh-max\" type=\"button\" data-aktion=\"schiff-max\" data-id=\"" + s.id + "\" title=\"Höchstmenge, die du dir leisten kannst\">max</button>" +
        "<button class=\"knopf primaer wh-bauen\" type=\"button\" data-aktion=\"schiff-bauen\" data-id=\"" + s.id + "\">" + (master ? "Sofort" : "Bauen") + "</button></span>" +
        "<span class=\"wh-kosten\" data-kosten-fuer=\"" + s.id + "\">" + h.kostenHtml(s.kosten) + (master ? " <span class=\"master-marke\">kostenlos</span>" : "") + "</span>" +
        "<span class=\"wh-zeit\">" + zeit + "</span>" +
        "<span class=\"grund hinweis\"></span></div>";
    }
    function hangarBox() {
      var zz = z(), pp = p(), master = WF.istMaster(zz), tier = hangarTierWahl(zz, pp), H = D.hangarNachId(tier), quer = H.quer, n = quer.length;
      var w = HANGAR_KARTE_BREITE[n] || (96 / n), mitten = kartenMitten(quer.map(function (x) { return x.cx; }), w, 0.9);
      var imBau = {};
      (pp.werftauftraege || []).forEach(function (a) { imBau[a.id] = (imBau[a.id] || 0) + Math.max(0, a.menge - (a.fertig || 0)); });
      var tabs = "<div class=\"wh-tabs\" role=\"tablist\" aria-label=\"Hangars\" id=\"werft-hangar-tabs\">" + D.hangars.map(function (x) {
        var an = x.id === tier, bau = x.quer.some(function (q) { return imBau[q.id]; }), offen = hangarOffen(zz, pp, x);
        return "<button type=\"button\" role=\"tab\" class=\"knopf klein" + (an ? " aktiv" : "") + (!offen ? " gesperrt" : "") + "\" aria-selected=\"" + an + "\"" +
          (!offen ? " disabled aria-disabled=\"true\"" : "") + " data-aktion=\"hangar-tier\" data-tier=\"" + x.id + "\" title=\"" + esc(x.name) + (!offen ? " (noch gesperrt)" : "") + "\">" +
          x.tab + (!offen ? "<span class=\"wh-tab-lock\" aria-hidden=\"true\">🔒</span>" : "") + (bau ? "<span class=\"wh-tab-bau\" title=\"Schiffe im Bau\"></span>" : "") + "</button>";
      }).join("") + "</div>";
      var buehne = "", karten = "";
      quer.forEach(function (q, i) {
        var s = D.schiffNachId(q.id), ql = H.quadrat.lage[q.id], qi = H.quadrat.reihe.indexOf(q.id), hq = q.hit, hh = ql.hit, pq = q.plane || hq, anz = WF.anzahl(pp, q.id);
        var gesperrt = !master && (!WF.sichtbar(zz, s) || !WF.voraussetzungenOk(zz, pp, s));
        var pSrc = D.planeBild ? D.planeBild(q.id) : (D.schiffPlaneBild || "assets/hangar/schiff-plane.webp");
        var vars = "--x:" + pz(q.cx) + ";--y:" + pz(q.oben) + ";--qx:" + pz(ql.cx) + ";--qy:" + pz(ql.schild != null ? ql.schild : ql.oben);
        var hitVars = "--hx:" + pz(hq[0]) + ";--hy:" + pz(hq[1]) + ";--hw:" + pz(hq[2]) + ";--hh:" + pz(hq[3]) + ";--qhx:" + pz(hh[0]) + ";--qhy:" + pz(hh[1]) + ";--qhw:" + pz(hh[2]) + ";--qhh:" + pz(hh[3]);
        var planeVars = "--px:" + pz(pq[0]) + ";--py:" + pz(pq[1]) + ";--pw:" + pz(pq[2]) + ";--ph:" + pz(pq[3]) + ";--qpx:" + pz(Math.max(0, hh[0] - hh[2] * 0.04)) + ";--qpy:" + pz(Math.max(0, hh[1] - hh[3] * 0.04)) + ";--qpw:" + pz(Math.min(100, hh[2] * 1.08)) + ";--qph:" + pz(Math.min(100, hh[3] * 1.08));
        buehne += "<span class=\"wh-kegel\" data-hangar-schiff=\"" + q.id + "\" style=\"--x:" + pz(q.cx) + ";--y:" + pz(q.boden) + ";--b:" + pz(hq[2] + 2) + ";--qx:" + pz(ql.cx) + ";--qy:" + pz(ql.boden) + ";--qb:" + pz(hh[2] * 0.84) + "\"></span>" +
          (gesperrt ? "<img class=\"wh-plane\" src=\"" + pSrc + "\" alt=\"\" aria-hidden=\"true\" data-hangar-schiff=\"" + q.id + "\" style=\"" + planeVars + "\">" : "") +
          "<button type=\"button\" class=\"wh-klick" + (gesperrt ? " gesperrt" : "") + "\" data-aktion=\"hangar-fokus\" data-id=\"" + q.id + "\" data-hangar-schiff=\"" + q.id + "\" aria-label=\"" + esc(s.name) + (gesperrt ? " (gesperrt)" : " auswählen, Menge eingeben") + "\" style=\"" +
          hitVars + (ql.clip ? ";--qclip:" + ql.clip : "") + "\"></button>" +
          "<span class=\"wh-anzahl" + (gesperrt ? " gesperrt" : "") + "\" data-hangar-schiff=\"" + q.id + "\" style=\"" + vars + "\" title=\"" + esc(s.name) + (gesperrt ? ": gesperrt" : ": vorhanden" + (imBau[q.id] ? " (+" + F.zahl(imBau[q.id]) + " im Bau)" : "")) + "\">" +
          (gesperrt ? "<span aria-hidden=\"true\">🔒</span>" : "<b data-schiff-anzahl=\"" + q.id + "\">" + F.zahl(anz) + "</b>" + (imBau[q.id] ? "<small class=\"wh-plus\">+" + F.zahl(imBau[q.id]) + "</small>" : "")) + "</span>";
        karten += hangarKarte(s, q, mitten[i], w, qi);
      });
      return "<section class=\"box werft-hangar" + (H.hell ? " hell" : "") + "\" id=\"werft-hangar\" data-tier=\"" + tier + "\">" +
        "<div class=\"box-kopf\"><span>" + esc(H.name) + "</span><span class=\"wh-tipp\">Schiff antippen → Menge eingeben</span></div>" + tabs +
        "<div class=\"wh-halle n" + n + " " + H.raster + "\">" +
        "<div class=\"wh-buehne\"><picture><source media=\"(max-width: 1023px)\" srcset=\"" + D.hangarBild(H, true) + "\" width=\"1024\" height=\"1024\">" +
        "<img class=\"wh-bild\" src=\"" + D.hangarBild(H, false) + "\" alt=\"" + esc(H.name) + "\" width=\"1280\" height=\"720\" decoding=\"async\"></picture>" + buehne + "</div>" +
        "<div class=\"wh-karten\">" + karten + "</div></div></section>";
    }

    /** 0.42.0: Kompakter Seiten-Info-Inhalt für das Seitenkopf-ⓘ der Werft. */
    function seiteInfo() {
      var zz = z(), pp = p(), st = WF.werftStufe(pp), master = WF.istMaster(zz);
      var bestand = D.schiffe.reduce(function (s, x) { return s + (x.id === "solarsatellit" ? 0 : WF.anzahl(pp, x.id)); }, 0);
      var zeilen = "<tr><td>Werftstufe</td><td class=\"z\">" + st + "</td></tr>" +
        "<tr><td>Bauzeit-Faktor</td><td class=\"z\">÷ " + (1 + st) + " (1 + Stufe) × Roboter</td></tr>" +
        "<tr><td>Schiffe am Planeten</td><td class=\"z\">" + F.zahl(bestand) + "</td></tr>" +
        "<tr><td>Solarsatelliten</td><td class=\"z\">" + F.zahl(pp.solarsatelliten || 0) + "</td></tr>" +
        "<tr><td>Startkapazität</td><td class=\"z\">" + F.zahl(SS.kern.bau.kapazitaet(pp)) + "</td></tr>";
      return {
        titel: "Werft · Stufe " + st,
        text: "Die Werft baut Schiffe und Solarsatelliten in einer eigenen Warteschlange (unabhängig von Bau und Forschung). Während Schiffe gebaut werden, kann die Werft nicht ausgebaut werden.",
        extra: "<p class=\"hinweis\">Die Startplatz-Kapazität begrenzt nur, wie viele Schiffe gleichzeitig starten – gebaut werden darf beliebig viel; der Rest steht geschützt im Hangar.</p>" +
          (master ? "<p class=\"hinweis\">Master: sofort und kostenlos, Voraussetzungen ignoriert (Werft bleibt Pflicht).</p>" : ""),
        kopf: "<tr><th>Kennzahl</th><th class=\"z\">Wert</th></tr>",
        zeilen: zeilen,
        hinweis: "Tippe ein Schiff im Hangar an oder nutze das ⓘ an einem Schiff für alle Kampf- und Flugwerte.",
        bild: D.gebaeudeNachId("werft").bild
      };
    }

    function seite(opt) {
      opt = opt || {};
      var zz = z(), pp = p(), st = WF.werftStufe(pp), master = WF.istMaster(zz);
      if (!(st > 0)) {
        return h.box("Werft", "<p class=\"forschung-fehlt\" id=\"werft-hinweis\"><b>Werft bauen</b> – Schiffe und Solarsatelliten werden in der Werft gebaut (Stufe 1 nötig, auch im Master-Modus).</p>" +
          "<a class=\"knopf primaer\" href=\"#gebaeude/anlagen\" id=\"knopf-werft-bauen\">Werft bauen</a>", "", " id=\"werft-info\"");
      }
      var einst = zz.einstellungen || {}, nurBaubar = !!einst.werftNurBaubar, zu = einst.werftGruppenZu && typeof einst.werftGruppenZu === "object" ? einst.werftGruppenZu : {};
      var alsHangar = !opt.liste && einst.werftAnsicht !== "liste";
      var umschalter = opt.liste ? "" : "<div class=\"wh-ansicht\" role=\"group\" aria-label=\"Darstellung\">" +
        "<button type=\"button\" class=\"knopf klein" + (alsHangar ? " aktiv" : "") + "\" aria-pressed=\"" + alsHangar + "\" data-aktion=\"werft-ansicht\" data-wert=\"hangar\">Hangar</button>" +
        "<button type=\"button\" class=\"knopf klein" + (!alsHangar ? " aktiv" : "") + "\" aria-pressed=\"" + !alsHangar + "\" data-aktion=\"werft-ansicht\" data-wert=\"liste\">Liste</button></div>";
      if (alsHangar) {
        return "<div class=\"klassen-leiste\" id=\"werft-leiste\">" + umschalter + "</div>" + hangarBox() + auftragBox(true);
      }
      var versteckt = 0;
      var gruppen = D.schiffGruppen.map(function (gr) {
        var liste = D.schiffe.filter(function (s) { return s.gruppe === gr.id; }), sicht = liste.filter(function (s) { return WF.sichtbar(zz, s); });
        versteckt += liste.length - sicht.length;
        var gezeigt = nurBaubar ? sicht.filter(function (s) { return master || WF.voraussetzungenOk(zz, pp, s); }) : sicht;
        var zahl = nurBaubar ? gezeigt.length + " baubar" : String(sicht.length);
        var inhalt = gezeigt.length ? "<div class=\"schiff-liste\">" + gezeigt.map(kachel).join("") + "</div>"
          : "<p class=\"hinweis\">Kein Schiff dieser Klasse ist derzeit baubar.</p>";
        return "<details class=\"box klassen-gruppe\" id=\"werft-gruppe-" + gr.id + "\" data-gruppe=\"" + gr.id + "\"" + (zu[gr.id] ? "" : " open") + ">" +
          "<summary class=\"box-kopf\"><span>" + esc(gr.name) + "</span><span class=\"box-zahl\">" + zahl + "</span></summary>" +
          "<div class=\"box-inhalt\">" + inhalt + "</div></details>";
      }).join("");
      var hinweis = versteckt ? "<p class=\"hinweis\" id=\"werft-ausgeblendet\">" + versteckt + " Schiff ist noch ausgeblendet – erscheint mit der Antimaterie-Freischaltung.</p>" : "";
      var leiste = "<div class=\"klassen-leiste\" id=\"werft-leiste\">" + umschalter + "<label class=\"klassen-filter\"><input type=\"checkbox\" data-aktion=\"werft-filter\"" + (nurBaubar ? " checked" : "") + "> Nicht baubare ausblenden</label></div>";
      return leiste + hinweis + gruppen + auftragBox(true);
    }

    function info(s) {
      var zz = z(), pp = p(), w = WF.werte(zz, s), hu = D.huellentypNachId(s.huelle);
      var zeile = function (t, grund, v, b) { return "<tr><td>" + t + "</td><td class=\"z\">" + zahl(grund) + "</td><td class=\"z\">" + zahl(v) + "</td><td class=\"z\">" + (b > 1e-9 ? "<span class=\"plus\">+" + F.rate(Math.round(b * 10) / 10) + " %</span>" : "–") + "</td></tr>"; };
      var zeilen = zeile("Angriff", w.grund.angriff, w.angriff, w.bonus.waffen) + zeile("Energiehülle", w.grund.schild, w.schild, w.bonus.schild) + zeile("Metallhülle", w.grund.huelle, w.huelle, w.bonus.panzerung) +
        (s.antrieb ? zeile("Tempo", w.grund.tempo, w.tempo, w.bonus.antrieb) + zeile("Ladung", w.grund.ladung, w.ladung, w.bonus.ladung) + "<tr><td>Rohöl je Flug</td><td class=\"z\">" + zahl(w.verbrauch) + "</td><td class=\"z\">" + zahl(w.verbrauch) + "</td><td class=\"z\">–</td></tr>" : "");
      var waffen = Object.keys(s.waffen).map(function (id) { return D.waffentypNachId(id).name + " " + Math.round(s.waffen[id] * 100) + " %"; }).join(", ") || "keine";
      var vor = WF.voraussetzungen(zz, pp, s).map(function (x) { return (x.ok ? "✔ " : "✘ ") + esc(x.name) + " " + x.stufe; }).join(", ");
      return { titel: s.name + " · Anzahl " + F.zahl(WF.anzahl(pp, s.id)), text: s.info || s.beschreibung,
        extra: "<p class=\"hinweis\">Hülle: <b>" + hu.name + "</b> (Struktur " + zahl(w.struktur) + ") · Waffen: <b>" + waffen + "</b> · Antrieb: <b>" + (s.antrieb ? ANTRIEB[s.antrieb] : "keiner") + "</b></p>" +
          "<p class=\"hinweis\">Voraussetzungen: " + vor + "</p>",
        kopf: "<tr><th>Wert</th><th class=\"z\">Grund</th><th class=\"z\">mit Forschung</th><th class=\"z\">Bonus</th></tr>", zeilen: zeilen,
        hinweis: "Kampf- und Flugwerte inklusive deiner aktuellen Forschungsboni.", bild: D.schiffBild(s, WF.anzahl(pp, s.id)) };
    }

    function live(el, art, i, t) {
      var a = (p().werftauftraege || [])[Number(i)];
      if (art === "werft-balken") { el.style.width = a ? Math.min(100, Math.max(0, (t - a.start) / Math.max(1, a.ende - a.start) * 100)).toFixed(1) + "%" : "0%"; return null; }
      if (art === "werft-rest") return a ? (t < a.start ? "wartet · " : "noch ") + F.dauer(Math.max(0, a.ende - t)) : "";
      if (art === "werft-stand") return a ? F.zahl(Math.min(a.menge, Math.max(a.fertig, Math.floor((t - a.start) / a.stueckMs)))) + " / " + F.zahl(a.menge) + " fertig · je " + F.dauer(a.stueckMs) + " · Ende " + F.uhrzeit(a.ende) : "";
      return undefined;
    }
    return { seite: seite, auftragBox: auftragBox, info: info, seiteInfo: seiteInfo, live: live, kartenMitten: kartenMitten, hangarOffen: hangarOffen };
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
