/*
 * Sternenspiel – Oberfläche des Kapitel-Tutorials (0.35.0, Sandro t157u/t158u/t159u). Logik/Zustand: js/kern/tutorial.js.
 * Pop-up über der Menüleiste, hervorgehobener nächster Menüpunkt (Klick = weiter), ausgegraute Menüpunkte (Kapitel „Aufbau“: noch nicht
 * erklärte; immer: Forschung ohne Forschungseinrichtung, Werft ohne Werft – Klick zeigt den Hinweis),
 * „Schritt überspringen“, ✕ (für diese Sitzung schließen), am Ende zwei Knöpfe: nochmal anzeigen / nicht mehr anzeigen.
 * DOM wird erst bei Aufrufen benutzt (Laden in Node-Tests ok). h = { zustand, speichern, meldung, seitenSchluessel }
 */
(function (g) {
  "use strict";
  var SS = (g.SS = g.SS || {});
  SS.ui = SS.ui || {};
  SS.ui.tutorial = function (h) {
    var T = function () { return SS.kern.tutorial; };
    var gesehen = {};
    function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;" }[c]; }); }
    function $(id) { return document.getElementById(id); }
    function z() { return h.zustand(); }
    function testAus() { try { return localStorage.getItem("sternenspiel-tutorial-aus") === "1"; } catch (e) { return false; } } // nur für alte Playtests

    function popup() {
      var p = $("tut-popup");
      if (!p) { p = document.createElement("div"); p.id = "tut-popup"; p.className = "tut-popup"; p.setAttribute("role", "dialog"); p.setAttribute("aria-live", "polite"); document.body.appendChild(p); p.addEventListener("click", klickPopup); }
      return p;
    }
    function aufraeumen() {
      Array.prototype.forEach.call(document.querySelectorAll(".tut-aus, .tut-ziel, .tut-fokus"), function (el) {
        el.classList.remove("tut-aus", "tut-ziel", "tut-fokus"); el.removeAttribute("aria-disabled");
        if (el.hasAttribute("data-tut-href")) { el.setAttribute("href", el.getAttribute("data-tut-href")); el.removeAttribute("data-tut-href"); }
      });
    }
    // 0.37.0: Retro-Ansicht – Ziele im Retro-Menü bzw. in der Retro-Rohstoffleiste statt in der (dort versteckten) Symbolleiste
    function retro() { return document.body.classList.contains("retro-an"); }
    function menueSel() { return retro() ? "#retro-menue" : "#menue-liste"; }
    function fokusSel(f) { return retro() ? f.replace("#menue-liste", "#retro-menue").replace("#ressourcen-leiste", "#retro-res") : f; }
    function zielElement(s, n) {
      if (!n || n.seite === s.seite) return null;
      if (n.tab && h.seitenSchluessel().indexOf("gebaeude/") === 0) { var tab = document.querySelector(".gebaeude-tabs a[data-tab=\"" + n.tab + "\"]"); if (tab) return tab; }
      return document.querySelector(menueSel() + " a[data-seite=\"" + n.menue + "\"]");
    }
    /** Nach jedem route()/baueMenue(): Markierungen + Pop-up neu setzen. */
    function anwenden() {
      if (typeof document === "undefined") return;
      aufraeumen();
      var zz = z(); if (!zz) return;
      var s = T().schritt(zz), p = $("tut-popup");
      document.body.classList.toggle("tutorial-an", !!s);
      var sp = testAus() ? {} : T().sperren(zz);
      Array.prototype.forEach.call(document.querySelectorAll("#menue-liste a[data-seite], #retro-menue a[data-seite]"), function (a) {
        var g = sp[a.getAttribute("data-seite")];
        if (g) { a.classList.add("tut-aus"); a.setAttribute("aria-disabled", "true"); a.setAttribute("data-tut-grund", g); } else a.removeAttribute("data-tut-grund");
      });
      if (!s) { if (p) p.hidden = true; return; }
      var n = T().naechster(zz), ziel = zielElement(s, n);
      if (ziel) {
        ziel.classList.add("tut-ziel"); ziel.classList.remove("tut-aus"); ziel.removeAttribute("aria-disabled");
        if (ziel.closest("#menue-liste, #retro-menue")) { ziel.setAttribute("data-tut-href", ziel.getAttribute("href")); ziel.setAttribute("href", "#" + (n.hash || n.seite)); }
        if (ziel.scrollIntoView) try { ziel.scrollIntoView({ block: "nearest", inline: "center" }); } catch (x) { /* alt */ }
      }
      var imMenue = s.fokus && s.fokus.indexOf("#menue-liste") === 0;
      var f = s.fokus && (imMenue || h.seitenSchluessel() === s.seite) ? document.querySelector(fokusSel(s.fokus)) : null;
      if (f) { f.classList.add("tut-fokus"); if (f.scrollIntoView) try { f.scrollIntoView({ block: "nearest", inline: "center" }); } catch (x) { /* alt */ } } // 0.38.0: auch Seiten-Ziele (z. B. Kasten ganz unten) ins Bild
      zeigePopup(zz, s, n);
    }
    function zeigePopup(zz, s, n) {
      var p = popup(), l = T().schritte(zz), i = zz.tutorial.schritt, letzter = T().letzter(zz), teil = T().aktiv(zz);
      var knoepfe = letzter ?
        "<p class=\"tut-hinweis\">Du kannst das Tutorial jederzeit unter „Missionen“ erneut abspielen.</p><div class=\"tut-knoepfe tut-ende\">" +
          "<button type=\"button\" class=\"knopf\" data-tut=\"nochmal\">Beim nächsten Spielstart nochmal anzeigen</button>" +
          "<button type=\"button\" class=\"knopf primaer\" data-tut=\"fertig\">Tutorial beim nächsten Spielstart nicht mehr anzeigen</button></div>" :
        "<div class=\"tut-knoepfe\"><button type=\"button\" class=\"knopf primaer\" data-tut=\"weiter\">" + (n && n.seite !== s.seite ? "Schritt überspringen ›" : "Weiter ›") + "</button></div>";
      p.innerHTML = "<div class=\"tut-kopf\"><span>" + "Tutorial · " + esc(T().NAMEN[teil]) + " · Schritt " + (i + 1) + " von " + l.length + "</span>" +
        "<button type=\"button\" class=\"tut-zu\" data-tut=\"zu\" title=\"Tutorial für jetzt schließen (kommt beim nächsten Spielstart wieder)\" aria-label=\"Tutorial schließen\">✕</button></div>" +
        "<b class=\"tut-titel\">" + esc(s.titel) + "</b><p class=\"tut-text\">" + esc(s.text) + "</p>" +
        "<div class=\"tut-punkte\" aria-hidden=\"true\">" + l.map(function (x, k) { return "<i class=\"" + (k < i ? "war" : k === i ? "jetzt" : "") + "\"></i>"; }).join("") + "</div>" + knoepfe;
      p.setAttribute("data-kapitel", teil); p.setAttribute("data-schritt", String(i));
      p.hidden = false;
      var leiste = $("hauptleiste"); p.style.bottom = retro() ? "12px" : ((leiste && leiste.offsetHeight) || 64) + 10 + "px";
    }
    function geheZu(seite) { if (location.hash !== "#" + seite) location.hash = "#" + seite; else anwenden(); }
    function klickPopup(e) {
      var b = e.target.closest && e.target.closest("[data-tut]"); if (!b) return;
      var a = b.getAttribute("data-tut"), zz = z();
      if (a === "weiter") { T().weiter(zz); h.speichern(); var s = T().schritt(zz); if (s && h.seitenSchluessel() !== s.seite) geheZu(s.hash || s.seite); else anwenden(); }
      else if (a === "zu") { T().schliesse(zz); h.speichern(); anwenden(); h.meldung("Tutorial geschlossen – es erscheint beim nächsten Spielstart wieder (oder unter „Missionen“)."); danach(); }
      else if (a === "nochmal" || a === "fertig") { T().beende(zz, a === "nochmal"); h.speichern(); anwenden(); h.meldung(a === "nochmal" ? "Alles klar – das Tutorial erscheint beim nächsten Spielstart wieder." : "Tutorial abgeschlossen. Neu abspielen: Menüpunkt „Missionen“.", "gut"); danach(); }
    }
    /** Nach dem Ende eines Kapitels: ggf. gleich das nächste fällige (z. B. Flotte & Universum). */
    function danach() { setTimeout(pruefeAuto, 600); }
    function starte(k, hier) { var zz = z(); T().starte(zz, k); gesehen[k] = true; h.speichern(); var s = T().schritt(zz); if (hier || h.seitenSchluessel() === s.seite) anwenden(); else geheZu(s.hash || s.seite); }
    /** Menüklick auf ausgegrauten Punkt sperren (capture). */
    function klickSperre(e) {
      var a = e.target.closest && e.target.closest("#menue-liste a.tut-aus, #retro-menue a.tut-aus");
      if (a) { e.preventDefault(); e.stopPropagation(); h.meldung(a.getAttribute("data-tut-grund") || "Dieser Bereich wird im Tutorial noch erklärt."); }
    }
    /** route(): Seite besucht → evtl. nächster Schritt, oder Kapitel „Forschung“ / „Werft“ beim ersten Besuch. */
    function besucht(seite) {
      var zz = z(); if (!zz) return;
      if (T().laeuft(zz)) { if (T().besucht(zz, seite)) h.speichern(); return anwenden(); }
      var k = testAus() ? null : T().beimBesuch(zz, seite, gesehen);
      if (k) return starte(k, true);
      anwenden();
    }
    /** Spielstart: Sitzung neu; „Aufbau“ (bzw. „Flotte & Universum“) automatisch, wenn nicht abgeschlossen. */
    function spielstart() {
      gesehen = {};
      var zz = z(); T().sicher(zz);
      if (testAus()) { zz.tutorial.aktiv = null; return anwenden(); }
      zz.tutorial.aktiv = null;
      pruefeAuto();
    }
    /** Auch im Tick: „Flotte & Universum“ öffnet sich, sobald das erste Schiff da ist. */
    function pruefeAuto() {
      var zz = z(); if (!zz || testAus() || T().laeuft(zz)) return;
      var dlg = $("dialog"); if (dlg && !dlg.hidden) { setTimeout(pruefeAuto, 800); return; }
      var k = T().automatisch(zz, gesehen); if (k) starte(k); else anwenden();
    }
    return { anwenden: anwenden, besucht: besucht, spielstart: spielstart, pruefeAuto: pruefeAuto, starte: function (k) { starte(k, false); }, klickSperre: klickSperre };
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
