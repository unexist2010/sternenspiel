/*
 * Sternenspiel – Google-Sicherung, Oberfläche + Anmeldung (0.32.0, Sandro pt117u).
 * Anmeldung über Google Identity Services (Token-Client, nur Browser, kein eigener Server):
 *   Scope https://www.googleapis.com/auth/drive.appdata (+ openid email profile für die Kontoanzeige).
 * Google Play Games Services gibt es für Web-Spiele nicht sinnvoll (nur Android/PC-Apps) → Google-Konto + Drive-App-Ordner.
 * Das GIS-Skript wird NUR geladen, wenn eine Client-ID eingetragen ist UND der Spieler „Mit Google anmelden“ wählt.
 * Ohne Client-ID (js/config.js) zeigt der Knopf „noch nicht eingerichtet“ – lokal läuft alles wie bisher.
 */
(function (g) {
  "use strict";
  var SS = (g.SS = g.SS || {});
  SS.ui = SS.ui || {};
  var SCOPES = "https://www.googleapis.com/auth/drive.appdata openid email profile";
  var TEXT = { lokal: "Nur lokal", verbinden: "Nicht verbunden", sync: "Gleiche ab …", ok: "Synchronisiert", ausstehend: "Änderungen warten", offline: "Offline – später hochladen",
    fehler: "Fehler", konflikt: "Konflikt", anmelden: "Anmeldung abgelaufen" };
  var SYMBOL = { lokal: "💾", verbinden: "☁", sync: "⟳", ok: "☁✓", ausstehend: "☁…", offline: "☁✕", fehler: "⚠", konflikt: "⚠", anmelden: "☁!" };

  SS.ui.sync = function (h) {
    var K = SS.kern.sync, C = function () { return SS.CONFIG || {}; };
    var token = null, tokenBis = 0, gisLaden = null, anzeige = null, timer = null, letzterFehler = "";
    var motor = K.motor({ speicher: h.speicher, jetzt: h.jetzt, geraet: geraet(), online: function () { return !g.navigator || g.navigator.onLine !== false; },
      drive: K.drive(function (u, o) { return g.fetch(u, o); }, function () { return token && Date.now() < tokenBis ? token : null; }) });
    function geraet() { var ua = (g.navigator && g.navigator.userAgent) || ""; return /Android/.test(ua) ? "Android" : /iPhone|iPad/.test(ua) ? "iOS" : /Windows/.test(ua) ? "Windows" : /Mac/.test(ua) ? "Mac" : /Linux/.test(ua) ? "Linux" : "Browser"; }
    function eingerichtet() { return !!String(C().GOOGLE_CLIENT_ID || "").trim(); }
    function st() { return K.ladeStatus(h.speicher); }
    function google() { return st().modus === "google"; }
    function verbunden() { return !!(token && Date.now() < tokenBis); }
    function zustand() {
      if (!google()) return "lokal";
      if (anzeige === "sync" || anzeige === "konflikt" || anzeige === "fehler") return anzeige;
      if (!verbunden()) return st().konto ? (anzeige === "anmelden" ? "anmelden" : "verbinden") : "verbinden";
      if (anzeige === "offline") return "offline";
      return st().ausstehend ? "ausstehend" : "ok";
    }
    function zeit(ts, sek) { return ts ? new Date(ts).toLocaleString("de-AT", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", second: sek ? "2-digit" : undefined }) : "–"; }
    function chipHtml() {
      var z = zustand(), s = st(), t = TEXT[z] + (z === "ok" && s.letzterSync ? " " + new Date(s.letzterSync).toLocaleTimeString("de-AT", { hour: "2-digit", minute: "2-digit" }) : "");
      return "<span class=\"sync-chip sync-" + z + "\" data-sync-zustand=\"" + z + "\" title=\"" + h.esc(t + (letzterFehler && (z === "fehler" || z === "offline") ? " – " + letzterFehler : "")) + "\">" +
        "<span aria-hidden=\"true\">" + SYMBOL[z] + "</span> " + h.esc(t) + "</span>";
    }
    function kontoText() { var k = st().konto; return k ? h.esc(k.name ? k.name + " (" + k.email + ")" : k.email || "Google-Konto") : ""; }
    /** Kasten auf dem Startbildschirm: Wahl „Lokal spielen“ / „Mit Google anmelden“ + Status. */
    var lokalGewaehlt = false, nachLogin = false;
    function profilZahl() { try { return SS.kern.profile.liste(h.speicher).profile.length; } catch (e) { return 0; } }
    /** 0.34.0 (Sandro t146u): Kein Spieler + keine Google-Verknüpfung → groß „einmal mit Google anmelden“, lokal nur als kleine Alternative. */
    function heldNoetig() { return eingerichtet() && !google() && !st().konto && !lokalGewaehlt && profilZahl() === 0; }
    function heldHtml() {
      return "<div class=\"sync-held\" id=\"sync-held\"><h2 class=\"neu-titel\">Willkommen im Sternenspiel</h2>" +
        "<p>Melde dich <b>einmal</b> mit deinem Google-Konto an – dein Spielstand wird dann automatisch über Google Drive geladen und gesichert. Handy und PC spielen denselben Stand.</p>" +
        "<button type=\"button\" class=\"knopf primaer gross sync-held-knopf\" data-sync=\"google\" id=\"sync-google\"><span class=\"g-logo\" aria-hidden=\"true\">G</span> Mit Google anmelden</button>" +
        "<p class=\"hinweis\">Das Spiel sieht nur seine eigene Sicherungsdatei, nicht dein restliches Drive. Spielstände anderer Google-Konten bleiben gesperrt.</p>" +
        "<p class=\"sync-lokal-alt\"><button type=\"button\" class=\"link-knopf\" data-sync=\"lokal-start\" id=\"sync-lokal\">oder lokal spielen (nur auf diesem Gerät)</button></p></div>";
    }
    function startHtml() {
      var gm = google(), ein = eingerichtet();
      if (heldNoetig()) return heldHtml();
      var html = "<h2 class=\"neu-titel\">Spielstand speichern</h2><div class=\"sync-optionen\" role=\"group\" aria-label=\"Speicherort wählen\">" +
        "<button type=\"button\" class=\"sync-option" + (!gm ? " aktiv" : "") + "\" data-sync=\"lokal\" id=\"sync-lokal\" aria-pressed=\"" + !gm + "\"><b>💾 Lokal spielen</b><span>Nur in diesem Browser auf diesem Gerät</span></button>" +
        "<button type=\"button\" class=\"sync-option" + (gm ? " aktiv" : "") + (ein ? "" : " aus") + "\" data-sync=\"google\" id=\"sync-google\" aria-pressed=\"" + gm + "\"" + (ein ? "" : " disabled aria-disabled=\"true\"") + ">" +
        "<b><span class=\"g-logo\" aria-hidden=\"true\">G</span> Mit Google anmelden</b><span>" + (ein ? "Sicherung in deinem Google Drive – Handy und PC spielen denselben Stand" : "noch nicht eingerichtet") + "</span></button></div>";
      if (gm) html += panelHtml(true);
      else if (!ein) html += "<p class=\"hinweis sync-hinweis\" id=\"sync-nicht-eingerichtet\">Google-Sicherung ist noch nicht eingerichtet (Client-ID fehlt) – du spielst lokal.</p>";
      return html;
    }
    /** Status + Knöpfe (Startbildschirm und Spielstand-Kasten). */
    function panelHtml(start) {
      var z = zustand(), s = st();
      if (!google()) return "<div class=\"sync-panel\" id=\"sync-panel\"><p>" + chipHtml() + " Spielstände liegen nur in diesem Browser.</p>" +
        (eingerichtet() ? "<div class=\"knopf-reihe\"><button type=\"button\" class=\"knopf\" data-aktion=\"sync-anmelden\">Mit Google anmelden</button></div>" : "<p class=\"hinweis\">Google-Sicherung: noch nicht eingerichtet.</p>") + "</div>";
      var knoepfe = verbunden()
        ? "<button type=\"button\" class=\"knopf\" data-aktion=\"sync-jetzt\">Jetzt abgleichen</button><button type=\"button\" class=\"knopf\" data-aktion=\"sync-wechseln\">Konto wechseln</button><button type=\"button\" class=\"knopf\" data-aktion=\"sync-abmelden\">Abmelden</button>"
        : "<button type=\"button\" class=\"knopf primaer\" data-aktion=\"sync-anmelden\">☁ Mit Google verbinden</button><button type=\"button\" class=\"knopf\" data-aktion=\"sync-abmelden\">Lokal weiterspielen</button>";
      return "<div class=\"sync-panel\" id=\"sync-panel\"><p>" + chipHtml() + (s.konto ? " <span class=\"sync-konto\">" + kontoText() + "</span>" : "") + "</p>" +
        "<p class=\"hinweis\">Letzter Abgleich: " + zeit(s.letzterSync) + (s.ausstehend ? " · Änderungen warten auf das Hochladen" : "") + (start && !verbunden() ? " · Einmal pro Sitzung verbinden, dann gleicht das Spiel automatisch ab." : "") + "</p>" +
        "<div class=\"knopf-reihe\">" + knoepfe + "</div></div>";
    }
    function aktualisiere() {
      if (!g.document) return;
      var b = g.document.getElementById("sync-bereich"); if (b && !g.document.getElementById("bildschirm-start").hidden) b.innerHTML = startHtml();
      var m = g.document.getElementById("sync-status"); if (m) m.innerHTML = chipHtml();
      var p = g.document.getElementById("sync-spielstand"); if (p) p.innerHTML = panelHtml(false);
    }
    // ---------- Google Identity Services ----------
    function ladeGis() {
      if (g.google && g.google.accounts && g.google.accounts.oauth2) return Promise.resolve();
      if (gisLaden) return gisLaden;
      gisLaden = new Promise(function (ok, nein) {
        var s = g.document.createElement("script"); s.src = "https://accounts.google.com/gsi/client"; s.async = true;
        s.onload = function () { ok(); }; s.onerror = function () { gisLaden = null; nein(new Error("Google-Anmeldung konnte nicht geladen werden (offline?)")); };
        g.document.head.appendChild(s);
      });
      return gisLaden;
    }
    function holeToken(prompt) {
      return ladeGis().then(function () {
        return new Promise(function (ok, nein) {
          var k = st().konto;
          var c = g.google.accounts.oauth2.initTokenClient({ client_id: String(C().GOOGLE_CLIENT_ID).trim(), scope: SCOPES, prompt: prompt, login_hint: k && k.email ? k.email : undefined,
            callback: function (r) {
              if (!r || r.error) { nein(new Error((r && (r.error_description || r.error)) || "Anmeldung fehlgeschlagen")); return; }
              if (g.google.accounts.oauth2.hasGrantedAllScopes && !g.google.accounts.oauth2.hasGrantedAllScopes(r, "https://www.googleapis.com/auth/drive.appdata")) { nein(new Error("Ohne Zugriff auf den App-Ordner in Google Drive geht die Sicherung nicht.")); return; }
              token = r.access_token; tokenBis = Date.now() + (Number(r.expires_in) || 3600) * 1000 - 60000; ok(token);
            },
            error_callback: function (e) { nein(new Error(e && e.type === "popup_closed" ? "Anmeldung abgebrochen." : e && e.type === "popup_failed_to_open" ? "Das Anmeldefenster wurde blockiert – Pop-ups erlauben." : "Anmeldung fehlgeschlagen.")); } });
          c.requestAccessToken();
        });
      });
    }
    function holeKonto() {
      return g.fetch("https://www.googleapis.com/oauth2/v3/userinfo", { headers: { Authorization: "Bearer " + token } }).then(function (r) { return r.ok ? r.json() : null; })
        .then(function (j) { return j ? { sub: j.sub ? String(j.sub) : "", email: j.email || "", name: j.name || "" } : null; }, function () { return null; });
    }
    function anmelden(wechseln) {
      if (!eingerichtet()) { h.meldung("Google-Sicherung ist noch nicht eingerichtet.", "info"); return Promise.resolve(); }
      anzeige = "sync"; aktualisiere();
      return holeToken(wechseln || !st().konto ? "select_account" : "").then(holeKonto).then(function (konto) {
        var s = st(), PR = SS.kern.profile, alt = s.konto;
        if (konto && alt && !PR.gehoertZu({ konto: PR.kontoId(alt) }, konto) && !PR.gehoertZu({ konto: PR.kontoId(konto) }, alt)) { s.basis = {}; s.dateiId = null; s.letzterSync = 0; } // anderes Konto → neue Cloud-Datei, nichts löschen
        nachLogin = true;
        s.modus = "google"; s.konto = konto || s.konto || { email: "", name: "" }; K.schreibeStatus(h.speicher, s);
        anzeige = null;
        return synchronisiere();
      }).catch(function (e) { anzeige = null; letzterFehler = e.message; h.meldung(e.message, "schlecht"); aktualisiere(); });
    }
    function abmelden() {
      if (token && g.google && g.google.accounts && g.google.accounts.oauth2) { try { g.google.accounts.oauth2.revoke(token, function () {}); } catch (e) { /* egal */ } }
      token = null; tokenBis = 0; anzeige = null;
      var s = st(); s.modus = "lokal"; K.schreibeStatus(h.speicher, s); // Basis/Konto bleiben für eine spätere Wiederanmeldung
      aktualisiere(); h.meldung("Abgemeldet – du spielst lokal weiter. Deine Spielstände bleiben in diesem Browser.", "info");
    }
    // ---------- Abgleich ----------
    function konfliktDialog(r) {
      var ent = {}, kette = Promise.resolve();
      r.konflikte.forEach(function (k) {
        kette = kette.then(function () {
          var zeile = function (titel, x) { return "<div class=\"sync-seite\"><b>" + titel + "</b><span>Gespeichert: " + zeit(x && x.ts, true) + "</span><span>Punkte: " + (x ? (SS.format ? SS.format.zahl(x.punkte) : x.punkte) : "–") + "</span></div>"; };
          return h.wahlDialog("Spielstand-Konflikt: " + h.esc(k.name), "<p>Der Spieler <b>" + h.esc(k.name) + "</b> wurde auf diesem Gerät <b>und</b> auf einem anderen Gerät" + (r.geraet ? " (" + h.esc(r.geraet) + ")" : "") + " weitergespielt. Welcher Stand soll gelten? Der andere wird überschrieben (eine Sicherung bleibt im Browser).</p>" +
            "<div class=\"sync-vergleich\">" + zeile("Dieses Gerät", k.lokal) + zeile("Google Drive", k.remote) + "</div>",
            [{ id: "lokal", text: "Dieses Gerät behalten", primaer: (k.lokal && k.remote ? k.lokal.ts >= k.remote.ts : true) }, { id: "remote", text: "Google-Stand laden", primaer: !!(k.lokal && k.remote && k.remote.ts > k.lokal.ts) }])
            .then(function (w) { ent[k.id] = w === "remote" ? "remote" : w === "lokal" ? "lokal" : null; });
        });
      });
      return kette.then(function () {
        if (Object.keys(ent).some(function (id) { return !ent[id]; })) { anzeige = "konflikt"; aktualisiere(); return { status: "konflikt" }; }
        return synchronisiere({ entscheidungen: ent });
      });
    }
    function synchronisiere(opt) {
      clearTimeout(timer); timer = null;
      if (!google()) return Promise.resolve({ status: "lokal" });
      if (!verbunden()) { var s0 = st(); s0.ausstehend = true; K.schreibeStatus(h.speicher, s0); aktualisiere(); return Promise.resolve({ status: "verbinden" }); }
      if (h.vorSync) h.vorSync();
      anzeige = "sync"; aktualisiere();
      return motor.synchronisiere(opt).then(function (r) {
        anzeige = null; letzterFehler = r.fehler || "";
        if (r.status === "konflikt") { anzeige = "konflikt"; aktualisiere(); return konfliktDialog(r); }
        if (r.status === "anmelden") { token = null; anzeige = "anmelden"; h.meldung("Google-Anmeldung abgelaufen – bitte neu verbinden. Bis dahin wird lokal gespeichert.", "info"); }
        else if (r.status === "offline") anzeige = "offline";
        else if (r.status === "fehler") { anzeige = "fehler"; h.meldung("Google-Sicherung: " + r.fehler, "schlecht"); }
        aktualisiere();
        if (r.status === "ok") { r.nachLogin = nachLogin; nachLogin = false; if (h.nachSync) h.nachSync(r); }
        return r;
      });
    }
    /** Nach jedem lokalen Speichern: gesammelt hochladen (höchstens alle SYNC_INTERVALL_MS). */
    function geaendert() {
      if (!google()) return;
      var s = st(); if (!s.ausstehend) { s.ausstehend = true; K.schreibeStatus(h.speicher, s); }
      if (!timer && verbunden()) timer = setTimeout(function () { timer = null; synchronisiere(); }, Number(C().SYNC_INTERVALL_MS) || 45000);
      aktualisiere();
    }
    function sofort() { if (google() && verbunden() && st().ausstehend) synchronisiere(); }
    function aktion(a) {
      if (a === "sync-anmelden") return anmelden(false);
      if (a === "sync-wechseln") { token = null; tokenBis = 0; return anmelden(true); }
      if (a === "sync-abmelden") return abmelden();
      if (a === "sync-jetzt") return synchronisiere();
      if (a === "lokal") { if (google()) abmelden(); else aktualisiere(); return; }
      if (a === "lokal-start") { lokalGewaehlt = true; aktualisiere(); var e = g.document && g.document.getElementById("eingabe-name"); if (e) e.focus(); return; }
      if (a === "google") { if (!eingerichtet()) { h.meldung("Google-Sicherung ist noch nicht eingerichtet.", "info"); return; } return anmelden(false); }
    }
    if (g.addEventListener) g.addEventListener("online", function () { anzeige = anzeige === "offline" ? null : anzeige; sofort(); aktualisiere(); });
    return { startHtml: startHtml, panelHtml: panelHtml, chipHtml: chipHtml, aktualisiere: aktualisiere, geaendert: geaendert, sofort: sofort, synchronisiere: synchronisiere,
      aktion: aktion, eingerichtet: eingerichtet, zustand: zustand, SCOPES: SCOPES, konto: function () { return st().konto; }, heldNoetig: heldNoetig };
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
