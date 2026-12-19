/*
 * Sternenspiel – Seite „Missionen“ (0.35.0, Sandro t157u). Fortschritt je Ziel, Abholen-Knopf, Abschluss-Meldung über app.js.
 * DOM-frei beim Laden: SS.ui.missionen(h).seite() liefert HTML. h = { esc, box, kostenHtml, zustand }.
 */
(function (g) {
  "use strict";
  var SS = (g.SS = g.SS || {});
  SS.ui = SS.ui || {};
  SS.ui.missionen = function (h) {
    var M = function () { return SS.kern.missionen; };
    var F = function () { return SS.format; };
    var esc = h.esc;
    var ZUSTAND = { abgeholt: ["fertig", "✓ Abgeholt"], uebersprungen: ["fertig", "✓ Bereits erfüllt"], bereit: ["bereit", "Belohnung bereit"], aktiv: ["aktiv", "Aktiv"], gesperrt: ["gesperrt", "Gesperrt"] };
    function ziele(e) {
      return "<ul class=\"mi-ziele\">" + e.ziele.map(function (x) {
        var zahl = x.soll > 1 ? " <span class=\"mi-zahl\">" + F().zahl(x.ist) + " / " + F().zahl(x.soll) + "</span>" : "";
        return "<li class=\"" + (x.ok ? "ok" : "") + "\"><span class=\"mi-haken\" aria-hidden=\"true\">" + (x.ok ? "✓" : "○") + "</span>" + esc(x.text) + zahl + "</li>";
      }).join("") + "</ul>";
    }
    function karte(e, gross) {
      var m = e.mission, zs = ZUSTAND[e.zustand], offen = e.zustand === "aktiv" || e.zustand === "bereit";
      var knopf = e.zustand === "bereit" ? "<button type=\"button\" class=\"knopf primaer\" data-aktion=\"mission-abholen\" data-id=\"" + m.id + "\">Belohnung abholen</button>" :
        e.zustand === "aktiv" ? "<button type=\"button\" class=\"knopf\" disabled title=\"Erst alle Ziele erfüllen\">Belohnung abholen</button>" : "";
      return "<li class=\"mi-karte mi-" + zs[0] + (gross ? " mi-gross" : "") + "\" data-mission=\"" + m.id + "\" data-zustand=\"" + e.zustand + "\">" +
        "<div class=\"mi-kopf\"><span class=\"mi-nr\">" + e.nr + "</span><b>" + esc(m.titel) + "</b><span class=\"mi-status\">" + zs[1] + "</span></div>" +
        (offen || gross ? "<p class=\"mi-text\">" + esc(m.text) + "</p>" : "") +
        (e.zustand === "gesperrt" ? "" : ziele(e)) +
        "<div class=\"mi-fuss\"><span class=\"mi-belohnung\">Belohnung: " + h.kostenHtml(M().belohnungRohstoffe(m.belohnung)) +
          M().belohnungEinheiten(m.belohnung).map(function (t) { return " <span class=\"mi-einheit\">+ " + esc(t) + "</span>"; }).join("") + "</span>" + knopf + "</div></li>";
    }
    function seite() {
      var z = h.zustand(), l = M().liste(z), akt = l.filter(function (e) { return e.zustand === "aktiv" || e.zustand === "bereit"; })[0];
      var fertig = l.filter(function (e) { return e.zustand === "abgeholt" || e.zustand === "uebersprungen"; }).length;
      var kopf = "<div class=\"mi-uebersicht\"><div class=\"mi-fortschritt\"><span>" + fertig + " von " + l.length + " Missionen</span><div class=\"balken\"><div style=\"width:" + (fertig / l.length * 100).toFixed(1) + "%\"></div></div></div></div>";
      var T = SS.kern.tutorial; T.sicher(z);
      var FREI_TEXT = { forschung: "ab Forschungseinrichtung Stufe 1", werft: "ab Werft + erstem baubaren Schiff", universum: "ab deinem ersten Raumschiff" };
      var offenAttr = (h.breit && !h.breit()) ? "" : " open";
      var tutorialInhalt = "<p class=\"hinweis\">Das Tutorial kannst du hier jederzeit erneut abspielen. Neue Kapitel öffnen sich mit deinem Fortschritt.</p><ul class=\"tut-kapitel\">" +
        T.REIHENFOLGE.map(function (k, i) {
          var frei = T.frei(z, k), st = z.tutorial.k[k];
          return "<li data-kapitel=\"" + k + "\" class=\"" + (frei ? "frei" : "gesperrt") + "\"><span class=\"tk-nr\">" + (i + 1) + "</span><span class=\"tk-name\"><b>" + esc(T.NAMEN[k]) + "</b><small>" +
            (frei ? (st === "fertig" ? "✓ abgeschlossen" : k === "forschung" || k === "werft" ? "erscheint beim ersten Besuch der Seite" : "erscheint beim nächsten Spielstart") : "🔒 " + FREI_TEXT[k]) + " · " + T.kapitel()[k].length + " Schritte</small></span>" +
            "<button type=\"button\" class=\"knopf klein\" data-aktion=\"tutorial-start\" data-kapitel=\"" + k + "\"" + (frei ? "" : " disabled") + ">▶ Abspielen</button></li>";
        }).join("") + "</ul>";
      var tutorial = "<details class=\"box mi-klapp\" id=\"tutorial-box\"" + offenAttr + "><summary class=\"box-kopf\"><span>Tutorial</span><span class=\"box-zahl\">" + T.REIHENFOLGE.length + "</span></summary><div class=\"box-inhalt\">" + tutorialInhalt + "</div></details>";
      var aktuell = akt ? "<ul class=\"mi-liste\">" + karte(akt, true) + "</ul>" : "<p class=\"mi-alle\">🎉 Alle Missionen erfüllt – das Reich steht. Weitere Missionen folgen.</p>";
      var alleInhalt = "<p class=\"hinweis\">Die Missionen bauen aufeinander auf – immer ist genau eine aktiv. Jede Belohnung ist ein kleines Rohstoffpaket.</p><ol class=\"mi-liste\">" +
        l.map(function (e) { return karte(e, false); }).join("") + "</ol>";
      var alle = "<details class=\"box mi-klapp\" id=\"mission-liste\"" + offenAttr + "><summary class=\"box-kopf\"><span>Alle Missionen</span><span class=\"box-zahl\">" + fertig + "/" + l.length + "</span></summary><div class=\"box-inhalt\">" + alleInhalt + "</div></details>";
      return "<div class=\"missionen-seite\">" + kopf + h.box("Aktuelle Mission", aktuell, "", " id=\"mission-aktuell\"") + tutorial + alle + "</div>";
    }
    return { seite: seite };
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
