/*
 * Sternenspiel – Seite „Nachrichten“ (0.23.0, Sandro pt67u). OGame-artig: Tabs je Kategorie, Liste + Detail, gelesen/ungelesen, löschen.
 * Routen: #nachrichten[/<kat|alle>[/<id>]]. Koordinaten → #weltraum/system/<sys>/planet/<pos> (Zeile markiert).
 * DOM-frei beim Laden (Node-Tests): SS.ui.nachrichten.koordLink / verlinke / liste / detail.
 */
(function (g) {
  "use strict";
  var SS = (g.SS = g.SS || {});
  SS.ui = SS.ui || {};
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;" }[c]; }); }
  function F() { return SS.format; }
  function kt(k) { return k.sektor + ":" + k.system + ":" + k.planet; }
  /** Anklickbarer Koordinaten-Link [S:SYS:P] → Weltraum-Ansicht. */
  function koordLink(k) {
    if (!k) return "";
    return "<a class=\"koord-link\" href=\"#weltraum/system/" + k.system + "/planet/" + k.planet + "\" data-koord=\"" + kt(k) + "\" title=\"In der Weltraum-Ansicht öffnen\">[" + kt(k) + "]</a>";
  }
  /** Ersetzt [S:SYS:P] bzw. S:SYS:P in bereits escaptem HTML durch Links (nur gültige Koordinaten). */
  function verlinke(html) {
    var W = SS.DATEN && SS.DATEN.weltraum;
    return String(html).replace(/\[?\b(\d{1,2}):(\d{1,3}):(\d{1,2})\b\]?(?![^<]*<\/a>)/g, function (m, a, b, c) {
      var k = W && W.leseKoordinaten(a + ":" + b + ":" + c);
      return k ? koordLink(k) : m;
    });
  }
  function namen(o, art) {
    if (o === null) return "<i>nicht aufgeklärt</i>";
    var D = SS.DATEN, ids = Object.keys(o || {});
    return ids.length ? ids.map(function (id) { var name = art === "s" ? ((D.schiffNachId(id) || {}).name) : (D.verteidigungName ? D.verteidigungName(id) : ((D.verteidigungNachId(id) || {}).name)); return esc(name || id) + " " + F().zahl(o[id]); }).join(", ") : "keine";
  }
  var RS = [["metall", "Metall"], ["silizium", "Silizium"], ["rohoel", "Rohöl"], ["kunststoff_t1", "Kunststoff T1"], ["kunststoff_t2", "Kunststoff T2"], ["kunststoff_t3", "Kunststoff T3"]];
  /** Rohstoffe im Spionagebericht (Metall/Silizium/Rohöl immer, Kunststoff nur wenn vorhanden). 0.30.0: null = nicht aufgeklärt. */
  function rohstoffe(r) {
    if (r === null) return "<i>" + VERBORGEN + "</i>";
    r = r || {};
    return RS.filter(function (x, i) { return i < 3 || r[x[0]] > 0; }).map(function (x) { return "<span class=\"sp-rs\" data-rs=\"" + x[0] + "\">" + x[1] + " <b>" + F().zahl(r[x[0]] || 0) + "</b></span>"; }).join(" · ");
  }
  var URTEIL = { lohnt: ["gut", "✔ Lohnt sich"], riskant: ["warn", "⚠ Riskant"], zu_stark: ["schlecht", "✖ Zu stark"], keine_flotte: ["hinweis", "– Keine Kampfflotte startklar"], unsicher: ["hinweis", "? Unsicher"] };
  function einschaetzungHtml(e) {
    if (!e) return "";
    var u = URTEIL[e.urteil] || URTEIL.unsicher, z = function (n) { return F().zahl(n || 0); };
    var eig = Object.keys(e.eigene || {}).reduce(function (s, id) { return s + e.eigene[id]; }, 0);
    var zahlen = e.urteil === "keine_flotte" ? "" :
      "<dt>Eigene Flotte</dt><dd>" + z(eig) + " Schiffe auf den Startplätzen" + (e.planet ? " von " + esc(e.planet) : "") + "</dd>" +
      "<dt>Erwartete Beute</dt><dd>" + (e.beuteSumme ? z(e.beuteSumme) + " Rohstoffe" : "keine") + "</dd>" +
      "<dt>Erwartete Verluste</dt><dd>" + (e.verlust ? "≈ " + z(e.verlust) + " Rohstoffe (Schiffswert)" : "keine") + "</dd>" +
      (e.truemmer ? "<dt>Trümmerfeld danach</dt><dd>≈ " + z(e.truemmer) + " (Metall + Silizium, mit Wracksammlern bergbar)</dd>" : "");
    return "<div class=\"sp-einschaetzung sp-" + e.urteil + (e.unsicher ? " sp-unsicher" : "") + "\" id=\"spionage-einschaetzung\" data-urteil=\"" + e.urteil + "\">" +
      "<p class=\"sp-urteil " + u[0] + "\"><b>Angriffs-Einschätzung: " + u[1] + "</b>" + (e.unsicher ? " <span class=\"sp-unsicher-marke\">(unsicher)</span>" : "") + "</p>" +
      (e.urteil === "keine_flotte" ? "<p class=\"hinweis\">" + esc(e.text || "") + "</p>" : "") +
      (zahlen ? "<dl class=\"info-liste\">" + zahlen + "</dl>" : "") +
      (e.gruende && e.gruende.length ? "<p class=\"hinweis\">" + e.gruende.map(esc).join(" · ") + "</p>" : "") +
      "<p class=\"hinweis\">Grobe Simulation mit dem aktuellen Kampfsystem – keine Garantie.</p></div>";
  }
  var VERBORGEN = "nicht aufgeklärt – Spionage des Gegners zu hoch";
  var FO_NAME = function (id) { var d = SS.DATEN.forschungNachId && SS.DATEN.forschungNachId(id); return d ? d.name : id; };
  /** 0.30.0: Zeile „Spionage-Vergleich“ (Differenz-Regel). */
  function spioText(s) {
    var sp = s.spio;
    if (!sp) return s.stufe === null || s.stufe === undefined ? "Master: volle Sicht" : "Spionage-Technologie " + s.stufe;
    if (sp.grund === "master") return "Master: volle Sicht";
    if (sp.grund === "keine_spionage") return "keine Spionageabwehr – volle Sicht";
    return "Spionage du " + sp.eigen + " / Gegner " + sp.gegner + " (" + (sp.d > 0 ? "+" : sp.d < 0 ? "−" : "±") + Math.abs(sp.d) + ")";
  }
  /** 0.36.0: „(veraltet)“, sobald der Bericht älter als die 6-h-Sperre ist (keine Restzeit-Anzeige, solange er gilt). */
  function veraltetMarke(zeit) { return SS.kern.ki && SS.kern.ki.berichtVeraltet({ zeit: zeit }, Date.now()) ? " <span class=\"veraltet-marke\" title=\"Älter als 6 Stunden – der Gegner hat sich seitdem weiterentwickelt\">(veraltet)</span>" : ""; }
  function spionageHtml(s) {
    var t = s.truemmer || { orbit: { metall: 0, silizium: 0 } };
    var fehlt = function () { return "<i>" + VERBORGEN + "</i>"; };
    var fo = s.forschung ? Object.keys(s.forschung).filter(function (id) { return s.forschung[id] > 0; }) : null;
    return "<div class=\"spionage-detail\" id=\"nachricht-spionage\"><p><b>" + esc(s.name || "") + "</b> " + koordLink(s.koordinaten) + (s.art ? " · <span class=\"wr-ki wr-ki-" + esc(s.art) + "\" id=\"spionage-art\">" + esc(({ siedler: "Siedler", pirat: "Pirat", rivale: "Rivale", soeldner: "Söldner" })[s.art] || s.art) + "</span>" : "") + (s.punkte != null ? " · " + F().zahl(s.punkte) + " Punkte" : "") +
      (s.sichtbar ? " · <span class=\"hinweis\" id=\"spionage-vergleich\">" + esc(spioText(s)) + "</span>" : "") + "</p>" +
      "<dl class=\"info-liste\"><dt>Rohstoffe</dt><dd id=\"spionage-rohstoffe\">" + rohstoffe(s.rohstoffe) + "</dd>" +
      "<dt>Schiffe (Startplätze)</dt><dd>" + (s.schiffe === null ? fehlt() : namen(s.schiffe, "s")) + "</dd><dt>Verteidigung</dt><dd>" + (s.verteidigung === null ? fehlt() : namen(s.verteidigung, "v")) + "</dd>" +
      (s.art ? "<dt>Forschung</dt><dd id=\"spionage-forschung\">" + (fo === null ? fehlt() : fo.length ? fo.map(function (id) { return esc(FO_NAME(id)) + " " + s.forschung[id]; }).join(", ") : "keine") + "</dd>" +
        "<dt>Ausbau</dt><dd>" + (s.ausbau ? "Gebäude ≈ " + F().zahl(s.ausbau.gebaeude) + " P · Forschung ≈ " + F().zahl(s.ausbau.forschung) + " P" : fehlt()) + "</dd>" : "") +
      (s.solarsatelliten ? "<dt>Solarsatelliten</dt><dd>" + F().zahl(s.solarsatelliten) + "</dd>" : "") +
      "<dt>Trümmer Orbit</dt><dd>" + F().zahl(t.orbit.metall) + " Metall · " + F().zahl(t.orbit.silizium) + " Silizium</dd>" +
      (s.tfAlterTage != null ? "<dt>Trümmerfeld-Alter</dt><dd>Tag " + (s.tfAlterTage + 1) + "</dd>" : "") + "</dl>" +
      (s.hinweis ? "<p class=\"spionage-hinweis\">» " + esc(s.hinweis) + "</p>" : "") +
      (s.sichtbar && !s.sichtbar.genau && s.art ? "<p class=\"hinweis\">Zahlen geschätzt (±5 %) – genau erst, wenn deine Spionage mindestens so hoch ist wie die des Gegners.</p>" : "") +
      einschaetzungHtml(s.einschaetzung) + "</div>";
  }
  function detail(n) {
    var kopf = "<div class=\"nachricht-kopf\"><span>Von: <b>" + esc(n.von || "System") + "</b></span><span>" + F().uhrzeit(n.zeit) + (n.kat === "spionage" ? veraltetMarke(n.zeit) : "") + "</span>" + (n.koord ? "<span>Ort: " + koordLink(n.koord) + "</span>" : "") + "</div>";
    var inhalt = n.kat === "kampf" && n.daten && SS.ui.kampfbericht ? "<p class=\"nachricht-text\">" + esc(n.text) + "</p>" + SS.ui.kampfbericht.html(n.daten).replace(/ id="kampf-bericht"/, " id=\"nachricht-kampfbericht\"")
      : n.kat === "spionage" && n.daten ? spionageHtml(n.daten)
      : "<p class=\"nachricht-text\">" + verlinke(esc(n.text)) + "</p>";
    return "<article class=\"nachricht-detail\" id=\"nachricht-detail\" data-id=\"" + esc(n.id) + "\">" + kopf + inhalt + "</article>";
  }
  function zeile(n, kat) {
    var K = SS.kern.nachrichten.katNachId(n.kat);
    return "<li class=\"nachricht-zeile" + (n.gelesen ? "" : " ungelesen") + "\" data-id=\"" + esc(n.id) + "\" data-kat=\"" + n.kat + "\">" +
      "<input type=\"checkbox\" class=\"nachricht-wahl\" value=\"" + esc(n.id) + "\" aria-label=\"Auswählen\">" +
      "<a class=\"nachricht-titel\" href=\"#nachrichten/" + kat + "/" + esc(n.id) + "\"><span class=\"nachricht-symbol\" title=\"" + K.name + "\">" + K.symbol + "</span> " + esc(n.titel) + (n.kat === "spionage" && String(n.titel).indexOf("[veraltet]") !== 0 ? veraltetMarke(n.zeit) : "") +
      (n.text ? " <small>– " + esc(n.text.length > 90 ? n.text.slice(0, 90) + "…" : n.text) + "</small>" : "") + "</a>" +
      (n.koord ? koordLink(n.koord) : "<span></span>") + "<time>" + F().uhrzeit(n.zeit) + "</time>" +
      "<button type=\"button\" class=\"knopf klein\" data-aktion=\"nachricht-loeschen\" data-id=\"" + esc(n.id) + "\" title=\"Löschen\" aria-label=\"Löschen\">✕</button></li>";
  }

  SS.ui.nachrichten = function (h) {
    function seite() {
      var z = h.zustand(), N = SS.kern.nachrichten, t = h.teile(), kat = N.katNachId(t[0]) ? t[0] : "alle";
      var tabs = "<nav class=\"nachrichten-tabs\" id=\"nachrichten-tabs\">" + [{ id: "alle", name: "Alle", symbol: "" }].concat(N.KATEGORIEN).map(function (k) {
        var u = N.ungelesen(z, k.id === "alle" ? null : k.id);
        return "<a href=\"#nachrichten/" + k.id + "\" data-kat=\"" + k.id + "\" class=\"" + (k.id === kat ? "aktiv" : "") + "\">" + (k.symbol ? k.symbol + " " : "") + k.name + (u ? " <span class=\"tab-zahl\">" + u + "</span>" : "") + "</a>";
      }).join("") + "</nav>";
      var l = z.nachrichten.filter(function (n) { return kat === "alle" || n.kat === kat; });
      var n = t[1] ? N.finde(z, t[1]) : null, kq = kat === "alle" ? "" : " data-kat=\"" + kat + "\"";
      var knoepfe = "<div class=\"knopf-reihe nachrichten-aktionen\">" +
        "<button type=\"button\" class=\"knopf klein\" data-aktion=\"nachrichten-gelesen\"" + kq + ">Alle als gelesen</button>" +
        "<button type=\"button\" class=\"knopf klein\" data-aktion=\"nachrichten-auswahl-loeschen\">Markierte löschen</button>" +
        "<button type=\"button\" class=\"knopf klein\" data-aktion=\"nachrichten-gelesene-loeschen\"" + kq + ">Gelesene löschen</button>" +
        "<button type=\"button\" class=\"knopf klein\" data-aktion=\"nachrichten-alle-loeschen\"" + kq + ">Alle löschen</button></div>";
      var liste = l.length ? "<ul class=\"nachrichten-liste\" id=\"nachrichten-liste\">" + l.map(function (x) { return zeile(x, kat); }).join("") + "</ul>" : "<p class=\"hinweis\" id=\"nachrichten-leer\">Keine Nachrichten in dieser Kategorie.</p>";
      // 0.31.0 (Sandro t115u): Symbol-Knöpfe ↩ / 🗑 und ‹ › zur vorherigen/nächsten Nachricht im aktuellen Tab (auch ← → und Wischen)
      var det = "";
      if (n) {
        var i = l.indexOf(n), vor = i > 0 ? l[i - 1] : null, nach = i >= 0 && i < l.length - 1 ? l[i + 1] : null;
        var pfeil = function (ziel, id, sym, text) {
          return ziel ? "<a class=\"knopf klein nachricht-nav\" id=\"" + id + "\" href=\"#nachrichten/" + kat + "/" + esc(ziel.id) + "\" title=\"" + text + ": " + esc(ziel.titel) + "\" aria-label=\"" + text + "\">" + sym + "</a>"
            : "<span class=\"knopf klein nachricht-nav aus\" id=\"" + id + "\" aria-disabled=\"true\" title=\"" + text + " – keine weitere\" aria-label=\"" + text + " (keine weitere)\">" + sym + "</span>";
        };
        det = h.box(esc(n.titel) + (n.kat === "spionage" && String(n.titel).indexOf("[veraltet]") !== 0 ? veraltetMarke(n.zeit) : ""), detail(n), "<span class=\"nachricht-kopf-knoepfe\">" +
          pfeil(vor, "nachricht-vorher", "‹", "Vorherige Nachricht") +
          "<span class=\"nachricht-pos\" title=\"Nachricht im aktuellen Tab\">" + (i + 1) + "/" + l.length + "</span>" +
          pfeil(nach, "nachricht-weiter", "›", "Nächste Nachricht") +
          "<a class=\"knopf klein nachricht-sym\" id=\"nachricht-zurueck\" href=\"#nachrichten/" + kat + "\" title=\"Zurück zur Liste\" aria-label=\"Zurück zur Liste\">↩</a>" +
          "<button type=\"button\" class=\"knopf klein nachricht-sym\" id=\"nachricht-loeschen\" data-aktion=\"nachricht-loeschen\" data-id=\"" + esc(n.id) + "\" data-zurueck=\"" + kat + "\" title=\"Nachricht löschen\" aria-label=\"Nachricht löschen\">🗑</button></span>", " id=\"box-nachricht\"");
      }
      return tabs + det + h.box("Posteingang (" + l.length + ")", knoepfe + liste, "", " id=\"box-nachrichten\"");
    }
    return { seite: seite };
  };
  SS.ui.nachrichten.koordLink = koordLink;
  SS.ui.nachrichten.verlinke = verlinke;
  SS.ui.nachrichten.detail = detail;
  SS.ui.nachrichten.zeile = zeile;
  SS.ui.nachrichten.spionageHtml = spionageHtml;
  SS.ui.nachrichten.einschaetzungHtml = einschaetzungHtml;
  SS.ui.spionageRohstoffe = rohstoffe;
})(typeof globalThis !== "undefined" ? globalThis : this);
