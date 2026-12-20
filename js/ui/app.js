/*
 * Sternenspiel – Oberfläche (Kapitel 1: reine Seitenstruktur – 8 Menüseiten, Spielerprofile, Speichern).
 * Kopf mit Ressourcenleiste · linkes Menü (8 Punkte) · mittleres Inhaltsfeld.
 * Navigation über den Adress-Anker (#uebersicht, #weltraum/sektor/2, #weltraum/system/75) – funktioniert auch über file://.
 */
(function () {
  "use strict";

  var dauerHinweis = ""; // bleibt auf dem Startbildschirm stehen (z. B. Versions-Problem)

  // ---------- Notfall-Anzeige: jeder Fehler wird sichtbar gemeldet, statt dass Knöpfe still „tot“ sind ----------
  function zeigeStartFehler(html) {
    var el = document.getElementById("start-fehler");
    if (!el) return;
    el.hidden = false;
    el.innerHTML = html;
  }
  function neuLadenKnopf() {
    return " <button class=\"knopf klein\" type=\"button\" onclick=\"location.replace(location.pathname + '?neu=' + Date.now())\">Neu laden</button>";
  }
  window.addEventListener("error", function (e) {
    zeigeStartFehler("Unerwarteter Fehler: " + String((e && e.message) || e).replace(/</g, "&lt;") + "." + neuLadenKnopf());
  });

  var SS = window.SS;
  var benoetigt = ["BALANCE", "DATEN", "kern", "format"];
  var fehltModul = !SS || benoetigt.some(function (k) { return !SS[k]; }) || !SS.kern.profile || !SS.kern.zustand || !SS.kern.bau || !SS.kern.geologie || !SS.kern.forschung || !SS.kern.werft || !SS.kern.verteidigung || !SS.kern.kampf || !SS.DATEN.verteidigung || !SS.DATEN.schiffe || !(SS.ui && SS.ui.werft && SS.ui.verteidigung && SS.ui.flotte && SS.ui.weltraum && SS.ui.planetenkarte && SS.ui.symbole) || !SS.kern.flotte || !SS.DATEN.forschung || !SS.DATEN.gebaeudeGruppen || !SS.DATEN.weltraum || !SS.DATEN.menue;

  // ---------- Versionsprüfung (Schutz gegen gemischten Browser-Cache: neues HTML + alte Skripte oder umgekehrt) ----------
  var htmlVersion = document.documentElement.getAttribute("data-version");
  if (fehltModul || !SS.VERSION || htmlVersion !== SS.VERSION) {
    var schonVersucht = false;
    try { schonVersucht = sessionStorage.getItem("sternenspiel_neuladen") === String(SS && SS.VERSION); sessionStorage.setItem("sternenspiel_neuladen", String(SS && SS.VERSION)); } catch (e) { schonVersucht = true; }
    if (!schonVersucht) { location.replace(location.pathname + "?neu=" + Date.now() + location.hash); return; } // einmal automatisch frisch laden
    dauerHinweis = ("Die Seite und die Spieldateien passen nicht zusammen (Seite " + (htmlVersion || "alt") + ", Skripte " + ((SS && SS.VERSION) || "alt") +
      "). Bitte neu laden – ggf. mit Strg+F5." + neuLadenKnopf());
    zeigeStartFehler(dauerHinweis);
    if (fehltModul) return;
  } else {
    try { sessionStorage.removeItem("sternenspiel_neuladen"); } catch (e) { /* egal */ }
  }

  // 0.20.2 (Sandro pt59u): Versionsanzeige am Startbildschirm immer aus SS.VERSION
  (function () { var va = document.getElementById("version-anzeige"); if (va) va.textContent = SS.VERSION; })();

  var B = SS.BALANCE, D = SS.DATEN, W = SS.DATEN.weltraum, P = SS.kern.produktion, S = SS.kern.speicher, Z = SS.kern.zustand, PR = SS.kern.profile, F = SS.format;

  var zustand = null;        // aktueller Spielstand (null = nicht im Spiel)
  var aktivId = null;        // ID des aktiven Spielerprofils
  var tickTimer = null, autoTimer = null;
  var seite = { id: "uebersicht", teile: [] };
  var uiZustand = { fundLogOffen: false, gebaeudeTab: "produktion", karteAuswahl: null, karteScroll: {}, listeOffen: {} };   // reine Anzeige-Zustände (nicht gespeichert)

  function $(id) { return document.getElementById(id); }
  // 0.32.0 (Sandro pt117u): Google-Sicherung (js/kern/sync.js + js/ui/sync-ui.js); lokal bleibt alles wie bisher
  var syncUi = null;
  function SY() {
    return syncUi || (syncUi = SS.ui.sync({ speicher: speicher, jetzt: jetzt, esc: esc, meldung: meldung, wahlDialog: wahlDialog,
      vorSync: function () { if (zustand && aktivId) { try { PR.speichereProfil(speicher, aktivId, zustand, jetzt()); } catch (e) { /* voll */ } } },
      nachSync: function (r) {
        var neu = (r.runter || []).length + (r.lokalGeloescht || []).length;
        if (!zustand) {
          // 0.34.0 (Sandro t146u): nach der Google-Anmeldung den eigenen Spielstand automatisch laden (genau ein eigener Spieler)
          if (r.nachLogin) { var eig = spielbareProfile(); if (eig.length === 1) { ladeUndBetrete(eig[0].id); meldung("Spielstand von Google geladen – willkommen, " + eig[0].name + "!", "gut"); return; } }
          if (neu || r.nachLogin) { zeigeStart(); if (neu) meldung("Spielstände von Google übernommen (" + (r.runter || []).length + ").", "gut"); }
          return;
        }
        if ((r.lokalGeloescht || []).indexOf(aktivId) >= 0) { zeigeStart(); meldung("Dieser Spieler wurde auf einem anderen Gerät gelöscht.", "info"); return; }
        if ((r.runter || []).indexOf(aktivId) >= 0) { var id = aktivId; zustand = null; ladeUndBetrete(id); meldung("Neuerer Spielstand von Google geladen.", "gut"); }
      } }));
  }
  var fehlendeElemente = [];
  /** Ereignis sicher anhängen: fehlt ein Element (z. B. alte Seite im Cache), wird das gemeldet statt abzustürzen. */
  function an(id, typ, fn) {
    var el = $(id);
    if (!el) { fehlendeElemente.push(id); return; }
    el.addEventListener(typ, function (e) {
      try { fn.call(this, e); }
      catch (err) { meldung("Fehler: " + (err && err.message || err), "schlecht"); if (window.console) console.error(err); }
    });
  }
  function jetzt() { return Date.now(); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function icon(r, cls) { return "<img class=\"" + (cls || "rs-icon") + "\" src=\"" + r.icon + "\" alt=\"\" width=\"22\" height=\"22\">"; }
  /** 0.29.0: eigenes Planetenbild (planet.bild, klein = 128er Thumb). */
  function planetFoto(p, cls, klein) { var b = D.planetBildNachNr(p && p.bild); return "<img class=\"" + (cls || "") + "\" src=\"" + D.planetBildPfad(p && p.bild, klein !== false) + "\" alt=\"" + esc(b.name) + "\">"; }
  function planetBild(p, cls) { return "<img class=\"" + cls + "\" src=\"assets/planeten/" + p.typ.id + ".svg\" alt=\"" + esc(p.typ.name) + "\">"; }

  // Speicher: localStorage kann bei file:// in manchen Browsern gesperrt sein → Ersatz im Arbeitsspeicher
  var speicher = (function () {
    try { var k = "__ss_test__"; localStorage.setItem(k, "1"); localStorage.removeItem(k); return localStorage; }
    catch (e) {
      var m = {}; window.__speicherFluechtig = true;
      return { getItem: function (k) { return k in m ? m[k] : null; }, setItem: function (k, v) { m[k] = String(v); }, removeItem: function (k) { delete m[k]; } };
    }
  })();

  // ---------- Allgemein ----------
  function zeige(name) {
    ["start", "spiel"].forEach(function (n) { $("bildschirm-" + n).classList.toggle("aktiv", n === name); });
    window.scrollTo(0, 0);
  }

  function meldung(text, art) {
    var el = $("meldung");
    el.textContent = text;
    el.className = "meldung sichtbar" + (art ? " " + art : "");
    clearTimeout(meldung._t);
    meldung._t = setTimeout(function () { el.className = "meldung"; }, 2800);
  }

  /** 0.32.0: Dialog mit eigenen Wahl-Knöpfen (z. B. Sync-Konflikt). optionen: [{ id, text, primaer }] → Promise<id> */
  function wahlDialog(titel, html, optionen) {
    return new Promise(function (fertig) {
      $("dialog-titel").textContent = titel;
      $("dialog-text").innerHTML = html + "<div class=\"knopf-reihe dialog-wahl\">" + optionen.map(function (o) {
        return "<button type=\"button\" class=\"knopf" + (o.primaer ? " primaer" : "") + "\" data-wahl=\"" + esc(o.id) + "\">" + esc(o.text) + "</button>"; }).join("") + "</div>";
      $("dialog-ok").hidden = true; $("dialog-abbrechen").hidden = true; $("dialog-ok").parentNode.hidden = true;
      $("dialog").hidden = false;
      var erster = document.querySelector("#dialog-text [data-wahl]"); if (erster) erster.focus();
      $("dialog-text").onclick = function (e) {
        var b = e.target.closest && e.target.closest("[data-wahl]"); if (!b) return;
        $("dialog").hidden = true; $("dialog-ok").hidden = false; $("dialog-ok").parentNode.hidden = false; $("dialog-text").onclick = null;
        fertig(b.getAttribute("data-wahl"));
      };
    });
  }
  function dialog(titel, html, mitAbbrechen) {
    return new Promise(function (fertig) {
      $("dialog-titel").textContent = titel;
      $("dialog-text").innerHTML = html;
      $("dialog-abbrechen").hidden = !mitAbbrechen;
      $("dialog-ok").hidden = false; $("dialog-ok").parentNode.hidden = false;
      $("dialog").hidden = false;
      $("dialog-ok").focus();
      function schliesse(ok) {
        $("dialog").hidden = true;
        $("dialog-ok").onclick = $("dialog-abbrechen").onclick = $("dialog-text").onclick = null;
        fertig(ok);
      }
      $("dialog-text").onclick = function (e) { if (e.target.closest && e.target.closest("a[href^=\"#\"]")) schliesse(true); }; // 0.31.0: Link im Dialog (z. B. „Nachrichten“) schließt ihn
      $("dialog-ok").onclick = function () { schliesse(true); };
      $("dialog-abbrechen").onclick = function () { schliesse(false); };
    });
  }

  // ---------- Startbildschirm = Spielerauswahl ----------
  var startHinweise = [];
  /** 0.34.0: Konto dieses Geräts (letzte Google-Anmeldung) – Profile anderer Konten sind gesperrt (UX-Sperre, keine Kryptografie). */
  function geraeteKonto() { try { return SS.ui.sync ? SY().konto() : null; } catch (e) { return null; } }
  function gesperrt(p) { return !PR.gehoertZu(p, geraeteKonto()); }
  function spielbareProfile() { try { return PR.liste(speicher).profile.filter(function (p) { return !gesperrt(p); }); } catch (e) { return []; } }
  function zeigeStart() {
    stoppeSchleifen();
    zustand = null;
    aktivId = null;
    baueNeuWahl(); // 0.35.0
    schliesseMenue();
    schliesseInfo();
    aktualisiereMaster();
    try {
      var mig = PR.migriereEinzelstand(speicher, jetzt());
      if (mig.profil) startHinweise.push("Dein bisheriger Spielstand wurde als Spieler „" + esc(mig.profil.name) + "“ übernommen.");
      if (mig.fehler) startHinweise.push(esc(mig.fehler));
    } catch (e) { startHinweise.push("Alter Spielstand konnte nicht geprüft werden: " + esc(e.message || e)); }
    var r;
    try { r = PR.liste(speicher); } catch (e) { r = { profile: [], fehler: "Spielerliste nicht lesbar: " + (e.message || e) }; }
    if (r.fehler) startHinweise.push(esc(r.fehler));
    var el = $("profil-liste");
    if (!r.profile.length) {
      el.innerHTML = "<p class=\"hinweis\">Noch keine Spieler angelegt – erschaffe unten deinen ersten Spieler.</p>";
    } else {
      el.innerHTML = r.profile.map(function (p) {
        if (gesperrt(p)) return "<div class=\"profil gesperrt\" data-profil=\"" + esc(p.id) + "\" data-gesperrt=\"1\"><div class=\"profil-info\"><b>🔒 " + esc(p.name) + "</b>" +
          "<span class=\"hinweis\">Gehört zu einem anderen Google-Konto – nur mit dessen Anmeldung spielbar.</span></div>" +
          "<div class=\"profil-knoepfe\"><button class=\"knopf\" type=\"button\" data-aktion=\"entsperren\" data-id=\"" + esc(p.id) + "\">Mit Google anmelden</button></div></div>";
        return "<div class=\"profil\" data-profil=\"" + esc(p.id) + "\"><div class=\"profil-info\"><b>" + esc(p.name) + "</b>" +
          "<span>" + esc(p.planet) + " <span class=\"koord\">[" + esc(p.koordinaten) + "]</span></span>" +
          "<span class=\"hinweis\">Zuletzt gespielt: " + (p.zuletztGespielt ? F.uhrzeit(p.zuletztGespielt) : "–") + "</span></div>" +
          "<div class=\"profil-knoepfe\"><button class=\"knopf primaer\" type=\"button\" data-aktion=\"spielen\" data-id=\"" + esc(p.id) + "\">Spielen</button>" +
          "<button class=\"knopf klein gefahr\" type=\"button\" data-aktion=\"loeschen\" data-id=\"" + esc(p.id) + "\" aria-label=\"Spieler " + esc(p.name) + " löschen\">Löschen</button></div></div>";
      }).join("");
    }
    zeigeHinweise();
    zeige("start");
    var sb = $("sync-bereich"); if (sb && SS.ui.sync) { try { sb.innerHTML = SY().startHtml(); } catch (e) { sb.innerHTML = ""; } }
    // 0.34.0: gemerkten Spielernamen (Cookie + localStorage) vorausfüllen – nur wenn es den Spieler hier noch nicht gibt
    var en = $("eingabe-name"), gm = PR.gemerkterName(document, speicher);
    if (en && !en.value && gm && !r.profile.some(function (p) { return p.name.trim().toLowerCase() === gm.toLowerCase(); })) en.value = gm;
  }

  function zeigeHinweise() {
    var el = $("start-fehler");
    var alle = (dauerHinweis ? [dauerHinweis] : []).concat(startHinweise);
    if (!alle.length) { el.hidden = true; el.innerHTML = ""; return; }
    el.hidden = false;
    el.innerHTML = alle.map(function (t) { return "<p>" + t + "</p>"; }).join("");
    startHinweise = [];
  }

  /** 0.35.0 (Sandro t161u): Avatar- und Planetenwahl im Formular „Neuen Spieler erschaffen“ (Radio-Kacheln, Vorauswahl M1 / Planet 01). */
  function baueNeuWahl() {
    var av = $("neu-avatare"), pl = $("neu-planeten"); if (!av || !pl || av.querySelector("input")) return;
    var kachel = function (gruppe, wert, bild, gross, name, an) {
      return "<label class=\"wahl-kachel\" title=\"" + esc(name) + "\"><input type=\"radio\" name=\"" + gruppe + "\" value=\"" + wert + "\"" + (an ? " checked" : "") + ">" +
        "<img src=\"" + bild + "\" srcset=\"" + bild + " 1x, " + gross + " 2x\" alt=\"\" width=\"72\" height=\"72\" loading=\"lazy\"><span>" + esc(name) + "</span></label>";
    };
    av.insertAdjacentHTML("beforeend", "<div class=\"wahl-reihe\">" + D.avatare.map(function (a) { return kachel("neu-avatar", a.id, D.avatarPfad(a.id, true), D.avatarPfad(a.id), a.name, a.id === D.AVATAR_STANDARD); }).join("") + "</div>");
    pl.insertAdjacentHTML("beforeend", "<div class=\"wahl-reihe\">" + D.planetenbilder.map(function (b) { return kachel("neu-bild", b.nr, D.planetBildPfad(b.nr, true), D.planetBildPfad(b.nr, true), b.name, b.nr === 1); }).join("") + "</div>");
  }
  function neuWahl(gruppe) { var x = document.querySelector("#form-neu input[name=\"" + gruppe + "\"]:checked"); return x ? x.value : null; }
  function starteNeuesSpiel() {
    var gk = SS.ui.sync && SY().zustand() !== "lokal" ? geraeteKonto() : null; // 0.34.0: mit Google → Profil gleich an das Konto binden
    var r = PR.erstelle(speicher, { name: $("eingabe-name").value, planetName: $("eingabe-planet").value, jetzt: jetzt(), konto: gk, avatar: neuWahl("neu-avatar"), bild: Number(neuWahl("neu-bild")) });
    if (r.fehler) { startHinweise.push(esc(r.fehler)); zeigeHinweise(); meldung(r.fehler, "schlecht"); $("eingabe-name").focus(); return; }
    PR.merkeName(document, speicher, r.profil.name);
    $("eingabe-name").value = ""; $("eingabe-planet").value = "";
    zustand = r.zustand;
    aktivId = r.profil.id;
    if (SS.ui.sync) SY().geaendert();
    location.hash = "#uebersicht";
    betreteSpiel();
    meldung("Willkommen, " + zustand.name + ", auf " + zustand.heimat.name + " [" + W.koordinatenText(zustand.heimat) + "]!", "gut");
  }

  function loescheSpieler(id) {
    var p = PR.liste(speicher).profile.filter(function (x) { return x.id === id; })[0];
    if (!p) return;
    dialog("Spieler löschen?", "<p>Der Spieler <b>" + esc(p.name) + "</b> und sein gesamter Fortschritt werden <b>unwiderruflich gelöscht</b>.</p>", true).then(function (ok) {
      if (!ok) return;
      PR.loesche(speicher, id);
      if (SS.ui.sync) SY().geaendert(); // Löschen wird beim nächsten Abgleich in die Cloud übernommen
      zeigeStart();
      meldung("Spieler „" + p.name + "“ gelöscht.");
    });
  }

  function spielerWechseln() {
    speichern(true, true);
    clearTimeout(meldung._t);
    $("meldung").className = "meldung";
    zeigeStart();
  }

  // ---------- Spiel: Rahmen ----------
  function schlangenSignatur() {
    return (zustand.forschungsschlange || []).length + "|" + !!zustand.forschungsauftrag + "|" + zustand.planeten.map(function (p) { return (p.bauschlange || []).length + ":" + !!p.bauauftrag; }).join(",");
  }
  function betreteSpiel() {
    zeige("spiel");
    if (SS.ui.sync) SY().aktualisiere();
    baueRessourcenLeiste();
    baueMenue();
    kartenBilderPruefen();
    aktualisiereMaster();
    route();
    TU().spielstart(); // 0.35.0: Tutorial-Kapitel „Aufbau“ automatisch, solange nicht abgeschlossen
    aktualisiereLive();
    stoppeSchleifen();
    tickTimer = setInterval(function () {
      var vorher = schlangenSignatur();
      var r = P.tick(zustand, jetzt());
      var neu = meldeFertig(r.fertig); if (meldeFunde(r.funde)) neu = true;
      if (meldeMissionen(r.missionen)) neu = true; // 0.35.0
      TU().pruefeAuto(); // 0.35.0: „Flotte & Universum“, sobald das erste Schiff da ist
      if (schlangenSignatur() !== vorher) neu = true; // 0.22.0: Warteschlange hat einen Auftrag gestartet
      if (neu) { speichern(true, true); baueMenue(); if (seite && seite.id === "flotte" && sendeFormularBenutzt()) { baueFlottenLeiste(); aktualisiereLive(); } else route(true); } else aktualisiereLive();
    }, B.TICK_MS);
    autoTimer = setInterval(function () { speichern(true, true); }, B.AUTOSPEICHERN_MS);
  }

  function stoppeSchleifen() {
    clearInterval(tickTimer); clearInterval(autoTimer);
    tickTimer = autoTimer = null;
  }

  function passeKopfAn() {
    var h = document.querySelector("#bildschirm-spiel .kopf").offsetHeight;
    if (h) document.documentElement.style.setProperty("--kopf-hoehe", h + "px");
  }

  function baueRessourcenLeiste() {
    var liste = D.sichtbareRohstoffe(zustand); // Kunststoff T1–T3 und Antimaterie erst nach Freischaltung (Flag im Spielstand)
    var leiste = $("ressourcen-leiste");
    leiste.style.setProperty("--anzahl", liste.length);
    leiste.setAttribute("data-anzahl", liste.length);
    leiste.innerHTML = liste.map(function (r) {
      var strom = r.id === "strom"; // Strom = Bilanz: verfügbar / Bedarf (ANNAHME)
      return "<div class=\"rs\" title=\"" + r.name + (strom ? " (verfügbar / Bedarf)" : "") + "\" data-rohstoff=\"" + r.id + "\">" + icon(r) +
        "<span class=\"rs-text\"><span class=\"rs-name\">" + r.name + "</span><span class=\"rs-wert\" data-live=\"" + (strom ? "strom-kurz" : "bestand-kurz:" + r.id) + "\">0</span>" +
        "<span class=\"rs-rate\" data-live=\"" + (strom ? "strom-rate" : "rate-kurz:" + r.id) + "\"></span></span></div>";
    }).join("");
  }

  function baueMenue() {
    $("menue-liste").innerHTML = D.menue.map(function (m) {
      return "<li><a href=\"#" + m.id + "\" data-seite=\"" + m.id + "\" title=\"" + m.name + "\"><span class=\"hl-symbol\"><img class=\"hl-bild\" src=\"assets/menue/" + m.id + ".webp?v=" + SS.VERSION + "\" alt=\"\" width=\"30\" height=\"30\" onerror=\"this.parentNode.classList.add('ohne-bild')\">" + SS.ui.symbole.menue(m.id) +
        (m.id === "nachrichten" ? "<span class=\"menue-badge\" id=\"nachrichten-badge\" hidden></span>" : "") +
        (m.id === "missionen" ? "<span class=\"menue-badge mission-badge\" id=\"missionen-badge\" hidden>!</span>" : "") + "</span><span class=\"hl-text\">" + m.name + "</span></a></li>";
    }).join("");
    nachrichtenBadge();
    bauePlanetenListe();
    TU().anwenden(); // 0.35.0: ausgegraute / hervorgehobene Menüpunkte
  }
  /** 0.35.0: Badge „!“ am Menüpunkt Missionen, wenn eine Belohnung bereitliegt. */
  function missionenBadge() {
    var b = $("missionen-badge"); if (!b || !zustand) return;
    var bereit = SS.kern.missionen.bereit(zustand);
    b.hidden = !bereit; b.title = bereit ? "Belohnung bereit" : "";
  }
  function meldeMissionen(l) {
    if (!l || !l.length) return false;
    meldung(l[l.length - 1].text, "gut"); missionenBadge(); return true;
  }
  /** 0.35.0: Routen-Schlüssel für das Tutorial (z. B. "gebaeude/anlagen", "gebaeude/raumflughafen", "flotte/senden"). */
  function seitenSchluessel() {
    if (!seite) return "";
    if (seite.id === "gebaeude") return seite.teile[1] === "raumflughafen" ? "gebaeude/raumflughafen" : "gebaeude/" + gebaeudeTab();
    if (seite.id === "flotte" && seite.teile[0] === "senden") return "flotte/senden";
    return seite.id;
  }
  var tutorialUi = null;
  function TU() {
    return tutorialUi || (tutorialUi = SS.ui.tutorial({ zustand: function () { return zustand; }, speichern: function () { speichern(true); }, meldung: meldung, seitenSchluessel: seitenSchluessel }));
  }
  var missionenUi = null;
  function MI() { return missionenUi || (missionenUi = SS.ui.missionen({ esc: esc, box: box, kostenHtml: kostenHtml, zustand: function () { return zustand; }, breit: function () { return window.innerWidth >= 1024; } })); }
  /** 0.23.0: Ungelesen-Badge am Menüpunkt Nachrichten. */
  function nachrichtenBadge() {
    var b = $("nachrichten-badge"); if (!b || !zustand) return;
    var u = SS.kern.nachrichten.ungelesen(zustand);
    if (b.textContent !== String(u)) b.textContent = String(u);
    b.hidden = !u; b.title = u + " ungelesen";
  }
  /** 0.18.0 (Sandro t49u): Planetenliste links wie OGame – Heimat + Kolonien anklickbar, aktiver Planet markiert. */
  function bauePlanetenListe() {
    var h = aktivInfo(), pl = W.planet(h.system, h.planet), ak = hp();
    $("menue-planet").innerHTML = planetFoto(ak, "") + "<div><b>" + esc(h.name) + "</b><span>[" + W.koordinatenText(h) + "]</span><small>" + esc(zustand.name) + "</small></div>";
    var liste = $("planeten-liste"); if (!liste) return;
    liste.innerHTML = "<div class=\"planeten-kopf\">Planeten <span>" + zustand.planeten.length + "</span></div><ul>" + zustand.planeten.map(function (p, i) {
      var k = planetKoord(p), bild = W.planet(k.system, k.planet);
      return "<li><a href=\"#\" data-planet=\"" + esc(p.id) + "\" class=\"" + (p === ak ? "aktiv" : "") + "\"" + (p === ak ? " aria-current=\"true\"" : "") + ">" + planetFoto(p, "") +
        "<span><b>" + esc(i === 0 ? zustand.heimat.name : p.name || "Kolonie") + schildSymbol(p) + "</b><small>[" + W.koordinatenText(k) + "]" + (i === 0 ? " · Heimat" : "") + "</small></span></a></li>";
    }).join("") + "</ul>";
  }
  function schildSymbol(p) { return SS.kern.bergung.schildStatus(p, jetzt()).aktiv ? " <img class=\"schild-symbol\" src=\"assets/icons/schild.svg\" alt=\"Schild\" title=\"Angriffsschild aktiv\" width=\"14\" height=\"14\">" : ""; }
  /** 0.20.0 (Sandro t52u): Angriffsschild je eigenem Planeten in der Übersicht. */
  function schildBox() {
    var t = jetzt(), BG = SS.kern.bergung, S = B.SCHILD;
    return box("Angriffsschild", "<p class=\"hinweis\">Bonusgegenstand (vorerst frei): wehrt " + S.DAUER_H + " Std. lang jeden Angriff auf den Planeten ohne Kampf ab (keine Verluste, keine Beute). Kosten " + F.zahl(S.KOSTEN_ROHOEL) + " Rohöl, danach " + S.ABKLING_H + " Std. Abklingzeit. Ein eigener Angriff von diesem Planeten beendet den Schild. <span class=\"annahme-marke\">Annahme</span></p>" +
      "<ul class=\"schild-liste\" id=\"schild-liste\">" + zustand.planeten.map(function (p, i) {
        var st = BG.schildStatus(p, t), pr = BG.schildPruefe(zustand, p, t), k = planetKoord(p);
        return "<li data-planet=\"" + esc(p.id) + "\"" + (st.aktiv ? " class=\"aktiv\"" : "") + ">" + planetFoto(p, "") + "<span><b>" + esc(i === 0 ? zustand.heimat.name : p.name || "Kolonie") + schildSymbol(p) + "</b><small>[" + W.koordinatenText(k) + "] · " +
          (st.aktiv ? "aktiv noch " + F.dauer(st.rest) : st.abklingen ? "lädt nach: " + F.dauer(st.rest) : "aus") + "</small></span>" +
          (st.aktiv ? "" : "<button type=\"button\" class=\"knopf klein\" data-aktion=\"schild-an\" data-id=\"" + esc(p.id) + "\"" + (pr.ok ? "" : " disabled title=\"" + esc(pr.grund) + "\"") + ">🛡 Aktivieren" + (pr.kosten ? " (" + F.zahl(pr.kosten) + " Rohöl)" : "") + "</button>") + "</li>";
      }).join("") + "</ul>", "", " id=\"schild-box\"");
  }
  function planetKoord(p) { return SS.kern.flotte.herkunftKoord(zustand, p); }
  function aktivInfo() { var p = hp(), k = planetKoord(p); return { sektor: k.sektor, system: k.system, planet: k.planet, name: p === zustand.planeten[0] ? zustand.heimat.name : (p.name || "Kolonie") }; }
  function wechslePlanet(id) {
    if (!zustand.planeten.some(function (p) { return p.id === id; })) return;
    zustand.aktiverPlanet = id; speichern(true); bauePlanetenListe(); route(true);
  }

  function oeffneMenue() { $("menue").classList.add("offen"); $("menue-schleier").hidden = false; $("knopf-menue-auf").setAttribute("aria-expanded", "true"); }
  function schliesseMenue() { $("menue").classList.remove("offen"); $("menue-schleier").hidden = true; $("knopf-menue-auf").setAttribute("aria-expanded", "false"); }

  // ---------- Navigation ----------
  function route(scrollBehalten) {
    if (!zustand) return;
    var teile = location.hash.replace(/^#/, "").split("/").filter(Boolean);
    var alias = teile[0] && D.menueAlias && D.menueAlias[teile[0]]; // 0.25.0: #ressourcen / #anlagen → #gebaeude/…
    if (alias) { teile = alias.split("/").concat(teile.slice(1)); try { history.replaceState(null, "", location.pathname + location.search + "#" + teile.join("/")); } catch (e) { /* egal */ } }
    var id = teile[0] && D.menuePunkt(teile[0]) ? teile[0] : "uebersicht";
    seite = { id: id, teile: teile.slice(1) };
    if (id === "nachrichten" && seite.teile[1] && SS.kern.nachrichten.finde(zustand, seite.teile[1]) && !SS.kern.nachrichten.finde(zustand, seite.teile[1]).gelesen) { SS.kern.nachrichten.lesen(zustand, seite.teile[1]); speichern(true); }
    nachrichtenBadge(); missionenBadge();
    bauePlanetenListe(); // 0.18.0: neue Kolonien sofort sichtbar
    Array.prototype.forEach.call(document.querySelectorAll("#menue-liste a"), function (a) {
      var aktiv = a.getAttribute("data-seite") === id;
      a.classList.toggle("aktiv", aktiv);
      if (aktiv) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
    var m = D.menuePunkt(id);
    var retro = retroAktiv(id); // 0.37.0: Seiten mit Retro-Fassung im Retro-Rahmen, alle anderen als Grafik-Seite
    document.body.classList.toggle("retro-an", retro);
    var rk = $("retro-kopf"), rm = $("retro-menue");
    if (rk && rm) { rk.innerHTML = retro ? RU().kopf() : ""; rm.innerHTML = retro ? RU().menue(id, seite.teile[0]) : ""; }
    var html = retro ? retroSeite(id, m) :
      id === "uebersicht" ? seiteUebersicht() :
      id === "gebaeude" ? (seite.teile[1] === "raumflughafen" ? seiteRaumflughafen() : seiteGebaeude()) :
      id === "rohstoffe" ? seiteRohstoffe() :
      id === "forschung" ? seiteForschung() : id === "werft" ? WU().seite() : id === "verteidigung" ? VU().seite() : id === "flotte" ? FU().seite() : id === "weltraum" ? WRU().seite() : id === "rangliste" ? RLU().seite() : id === "nachrichten" ? NU().seite() : id === "missionen" ? MI().seite() : seitePlatzhalter(m);
    var y = window.scrollY, zu = {}, alteHuelle = document.querySelector("#inhalt .kp-huelle");
    if (alteHuelle) uiZustand.karteScroll[alteHuelle.getAttribute("data-tab")] = alteHuelle.scrollLeft;
    Array.prototype.forEach.call(document.querySelectorAll("#inhalt details[id]"), function (d) { zu[d.id] = !d.open; });
    schliesseInfo();
    var kopfInfo = !retro && ["gebaeude", "forschung", "werft", "verteidigung", "flotte"].indexOf(id) >= 0
      ? " <button class=\"info-knopf seiten-info\" id=\"seiten-info\" type=\"button\" data-info=\"seite:" + id + "\" aria-label=\"Info zu " + esc(m.name) + "\" title=\"Seiteninfo\">i</button>"
      : "";
    $("inhalt").innerHTML = "<h1 class=\"seiten-titel\">" + m.name + kopfInfo + "</h1>" + html;
    $("inhalt").setAttribute("data-seite", id);
    // 0.42.0 (Sandro pt200u): Gebäude bekommt auf PC einen sauberen Rahmen statt Vollbild-Szene; Vollbild bleibt für Übersicht & Weltraum (breit).
    document.body.classList.toggle("vollbild-karte", !retro && (id === "uebersicht" || (id === "weltraum" && weltraumBreit())));
    if (!retro && (id === "uebersicht" || id === "weltraum")) UE().nachRender($("inhalt")); // 0.31.0: Planetenleiste auch in der Galaxieansicht
    $("inhalt").setAttribute("data-unterseite", id === "gebaeude" ? (seite.teile[1] || gebaeudeTab()) : (seite.teile[0] || ""));
    karteScrollSetzen();
    document.title = (retro && seite.teile[0] === "einstellungen" ? "Einstellungen" : m.name) + " – Sternenspiel";
    if (!scrollBehalten) schliesseMenue();
    baueFlottenLeiste();
    Object.keys(zu).forEach(function (k) { var d = $(k); if (d && zu[k]) d.open = false; });
    if (id === "flotte") { flottenDeeplink(seite.teile); FU().aktualisiereSenden(document); }
    aktualisiereLive();
    window.scrollTo(0, scrollBehalten ? y : 0);
    if (id === "flotte" && seite.teile[0] === "senden" && !scrollBehalten && $("senden") && $("senden").scrollIntoView) $("senden").scrollIntoView();
    TU().besucht(seitenSchluessel()); // 0.35.0: Tutorial weiter / Kapitel beim ersten Besuch
  }

  // Werft-Seite (js/ui/seite-werft.js) – bekommt die gemeinsamen Helfer
  var werftUi = null;
  function WU() {
    return werftUi || (werftUi = SS.ui.werft({ esc: esc, box: box, kostenHtml: kostenHtml, infoKnopf: infoKnopf,
      zustand: function () { return zustand; }, hp: hp }));
  }
  var uebersichtUi = null;
  function UE() {
    return uebersichtUi || (uebersichtUi = SS.ui.uebersicht({ esc: esc, zustand: function () { return zustand; }, hp: hp, planetKoord: planetKoord, schildSymbol: schildSymbol,
      planetName: function (p) { return p === zustand.planeten[0] ? zustand.heimat.name : (p.name || "Kolonie"); } }));
  }
  // 0.37.0 (Sandro pt169u): Retro-Ansicht
  var retroUi = null;
  function RU() {
    return retroUi || (retroUi = SS.ui.retro({ esc: esc, zustand: function () { return zustand; }, hp: hp, planetKoord: planetKoord, schildSymbol: schildSymbol, ue: UE,
      planetName: function (p) { return p === zustand.planeten[0] ? zustand.heimat.name : (p.name || "Kolonie"); },
      sync: SS.ui.sync ? function () { return SY().panelHtml(false); } : null }));
  }
  function retroAktiv(id) { return SS.ui.ansicht.lesen() === "retro" && SS.ui.ansicht.hatRetro(id); }
  function ansichtSetzen(w) {
    w = SS.ui.ansicht.setzen(null, w);
    if (w === "retro" && seite && !SS.ui.ansicht.hatRetro(seite.id)) { location.hash = "#uebersicht"; }
    route(false);
    meldung(w === "retro" ? "Retro-Ansicht aktiv." : "Grafik-Ansicht aktiv.", "gut");
  }
  var flotteUi = null;
  function FU() {
    return flotteUi || (flotteUi = SS.ui.flotte({ esc: esc, box: box, zustand: function () { return zustand; }, hp: hp, teile: function () { return seite ? seite.teile : []; } }));
  }
  // 0.31.0 (Sandro t114u): Flottenleiste auf dem Handy standardmäßig eingeklappt (Chip „🚀 n Flotten ▸“), Zustand gemerkt
  var FLOTTENLEISTE_KEY = "sternenspiel-flottenleiste-offen";
  function flottenLeisteOffen() { try { return localStorage.getItem(FLOTTENLEISTE_KEY) === "1"; } catch (e) { return false; } }
  function baueFlottenLeiste() {
    var l = $("flotten-leiste"); if (!l || !zustand) return;
    l.innerHTML = FU().leiste();
    l.classList.toggle("zu", !flottenLeisteOffen());
    l.classList.toggle("leer", !(zustand.flotten || []).length);
  }
  function flottenLeisteUmschalten() {
    var offen = !flottenLeisteOffen();
    try { localStorage.setItem(FLOTTENLEISTE_KEY, offen ? "1" : "0"); } catch (e) { /* privat */ }
    baueFlottenLeiste();
    var b = document.querySelector("#flotten-leiste " + (offen ? ".leiste-zu" : ".leiste-chip")); if (b && b.focus) b.focus();
  }
  // Kapitel 6: Flotten-Aktionen
  /** Sendeformular im Flottenfenster angefasst? Dann beim Tick nicht neu aufbauen (Eingaben bleiben). */
  function sendeFormularBenutzt() {
    var k = $("send-koord"); if (k && k.value) return true;
    return Array.prototype.some.call(document.querySelectorAll("#inhalt input[data-send-menge], #inhalt input[data-send-ladung]"), function (i) { return Number(i.value) > 0; });
  }
  function sendeFeld(fn) { Array.prototype.forEach.call(document.querySelectorAll("#inhalt input[data-send-menge]"), fn); FU().aktualisiereSenden(document); }
  function sendMax(b) {
    var id = b.getAttribute("data-id"), inp = document.querySelector("#inhalt input[data-send-menge=\"" + id + "\"]"); if (!inp) return;
    var andere = 0; sendeFeld(function (i) { if (i !== inp) andere += Math.floor(Number(i.value) || 0); });
    inp.value = Math.max(0, Math.min(Number(inp.max), SS.kern.flotte.frei(zustand, hp()) - andere)); FU().aktualisiereSenden(document);
  }
  function sendAlle() {
    var rest = SS.kern.flotte.frei(zustand, hp());
    sendeFeld(function (i) { var n = Math.min(Number(i.max), rest); i.value = n; rest -= n; });
  }
  function sendFavorit() {
    var a = FU().formular(document);
    if (!a.ziel) { meldung("Erst gültige Koordinaten eingeben (S:SYS:P).", "schlecht"); return; }
    if (SS.kern.flotte.favoritHinzu(zustand, a.ziel)) { meldung("Favorit gespeichert: " + D.weltraum.koordinatenText(a.ziel), "gut"); speichern(true); var k = a.koordText, m = $("send-mission").value, werte = {};
      Array.prototype.forEach.call(document.querySelectorAll("#inhalt input[data-send-menge]"), function (i) { werte[i.getAttribute("data-send-menge")] = i.value; });
      route(true); $("send-koord").value = k; $("send-ziel").value = D.weltraum.koordinatenText(a.ziel); $("send-mission").value = m;
      Array.prototype.forEach.call(document.querySelectorAll("#inhalt input[data-send-menge]"), function (i) { i.value = werte[i.getAttribute("data-send-menge")] || 0; });
      FU().aktualisiereSenden(document);
    } else meldung("Schon als Favorit gespeichert.", "");
  }
  function sendLos() {
    P.tick(zustand, jetzt());
    var a = FU().formular(document), r = SS.kern.flotte.senden(zustand, hp(), a, jetzt());
    if (!r.ok) { meldung(r.grund, "schlecht"); FU().aktualisiereSenden(document); return; }
    meldung(F.zahl(r.anzahl) + " Schiffe unterwegs: " + r.mission.name + " → " + D.weltraum.koordinatenText(r.ziel) + (r.dauer ? " (Ankunft in " + F.dauer(r.dauer) + ")." : " (Master: Ankunft sofort)."), "gut");
    if (r.meldungen && r.meldungen.length) meldeFertig(r.meldungen);
    speichern(true); if (location.hash === "#flotte") route(false); else location.hash = "#flotte";
  }
  // 0.16.0 Weltraum (Sandro pt40u)
  var nachrichtenUi = null;
  function NU() { return nachrichtenUi || (nachrichtenUi = SS.ui.nachrichten({ esc: esc, box: box, zustand: function () { return zustand; }, teile: function () { return seite ? seite.teile : []; } })); }
  function nachrichtAktion(a, b) {
    var N = SS.kern.nachrichten, kat = b.getAttribute("data-kat") || null, n = 0;
    if (a === "nachricht-loeschen") { n = N.loesche(zustand, [b.getAttribute("data-id")]); if (b.getAttribute("data-zurueck")) { speichern(true); location.hash = "#nachrichten/" + b.getAttribute("data-zurueck"); return; } }
    else if (a === "nachrichten-gelesen") N.alleGelesen(zustand, kat);
    else if (a === "nachrichten-auswahl-loeschen") { var ids = Array.prototype.map.call(document.querySelectorAll(".nachricht-wahl:checked"), function (x) { return x.value; }); if (!ids.length) { meldung("Keine Nachricht markiert.", "info"); return; } n = N.loesche(zustand, ids); }
    else if (a === "nachrichten-gelesene-loeschen") n = N.loescheKat(zustand, kat, true);
    else if (a === "nachrichten-alle-loeschen") {
      dialog("Nachrichten löschen?", "<p>Alle Nachrichten " + (kat ? "der Kategorie <b>" + esc(N.katNachId(kat).name) + "</b>" : "") + " werden gelöscht.</p>", true).then(function (ok) {
        if (!ok) return; var m = N.loescheKat(zustand, kat, false); speichern(true); route(true); meldung(m + " Nachrichten gelöscht.", "gut"); });
      return;
    }
    speichern(true); route(true); if (n) meldung(n + (n === 1 ? " Nachricht" : " Nachrichten") + " gelöscht.", "gut");
  }
  var weltraumUi = null;
  var ranglisteUi; function RLU() { return ranglisteUi || (ranglisteUi = SS.ui.rangliste({ esc: esc, box: box, zustand: function () { return zustand; }, teile: function () { return seite ? seite.teile : []; } })); }
  function WRU() { return weltraumUi || (weltraumUi = SS.ui.weltraum({ esc: esc, box: box, zustand: function () { return zustand; }, hp: hp, teile: function () { return seite ? seite.teile : []; },
    // 0.31.0: Galaxieansicht „Hybrid 1“ ab WELTRAUM_BREIT (PC, aufgeklapptes Fold, Tablet) – schmale Handys behalten die Tabelle
    breit: function () { return !document.body.classList.contains("retro-an") && weltraumBreit(); }, /* 0.37.x: Retro = Systemtabelle */ hd: function () { return !!(KARTE.hdAktiv && KARTE.hdAktiv()); }, leiste: function () { return UE().leiste(Date.now()); }, rohstoffe: karteRohstoffe })); }
  var WELTRAUM_BREIT = "(min-width: 700px)"; // ANNAHME: Galaxy Z Fold 6 aufgeklappt = 707 CSS-px (hochkant), Pixel Fold 791, Tablets ≥ 768; Handys ≤ 430
  function weltraumBreit() { return !!(window.matchMedia && window.matchMedia(WELTRAUM_BREIT).matches); }
  /** #flotte/senden/<mission>/<S:SYS:P>[/hinweis]: Mission + Koordinaten vorausfüllen. */
  function flottenDeeplink(t) {
    if (t[0] !== "senden" || !t[1] || !SS.kern.flotte.missionNachId(t[1])) return;
    var m = $("send-mission"), k = $("send-koord"), sel = $("send-ziel");
    if (m) m.value = t[1];
    if (k && t[2]) { k.value = decodeURIComponent(t[2]); if (sel) { sel.value = k.value; if (sel.value !== k.value) sel.value = ""; } }
    // 0.20.0: Bergung – nur passende Sammler vorauswählen (max)
    var typ = t[1] === "sammeln" ? "wracksammler" : t[1] === "bodensammlung" ? "bodensammler" : null;
    if (typ) { Array.prototype.forEach.call(document.querySelectorAll("#inhalt input[data-send-menge]"), function (i) { i.value = i.getAttribute("data-send-menge") === typ ? (hp().schiffe[typ] || 0) : 0; }); FU().aktualisiereSenden(document); }
    if (t[3] === "keine-sonde" && $("send-grund")) meldung("Keine Spionagesonde verfügbar – Mission + Ziel sind vorausgefüllt.", "schlecht");
  }
  /** Spionage aus dem Weltraum: wie OGame sofort 1 Spionagesonde losschicken; sonst Flottenfenster mit Hinweis. */
  // 0.29.1 (Sandro pt109u): Spio-Knopf in der Weltraum-Ansicht schickt sofort 1 Sonde und BLEIBT auf der Seite
  // (kleiner Toast + Sonden-Symbol an der Zielzeile). Mehr Sonden bringen keine Zusatzinfos (0.30.0: Sicht nach Spionage-Differenz).
  function spionageSchnell(koord) {
    P.tick(zustand, jetzt());
    var ziel = D.weltraum.leseKoordinaten(koord), a = { schiffe: { spionagesonde: 1 }, ziel: ziel, mission: "spionieren", ladung: {} };
    var r = (hp().schiffe.spionagesonde || 0) > 0 ? SS.kern.flotte.senden(zustand, hp(), a, jetzt()) : { ok: false, grund: "keine-sonde" };
    if (!r.ok) {
      meldung(r.grund === "keine-sonde" ? "Keine Spionagesonde auf " + (hp().name || "diesem Planeten") + " – in der Werft bauen." : r.grund, "schlecht");
      return;
    }
    var bericht = (r.meldungen || []).filter(function (m) { return /^Spionagebericht/.test(m.text || ""); })[0];
    if (bericht) meldung(bericht.text, "gut"); // Master: Bericht sofort
    else meldung("Spionagesonde unterwegs → [" + koord + "]" + (r.dauer ? " · Ankunft in " + F.dauer(r.dauer) : "") + ".", "gut");
    speichern(true); baueMenue(); route(true);
  }
  var vertUi = null;
  function VU() {
    return vertUi || (vertUi = SS.ui.verteidigung({ esc: esc, box: box, kostenHtml: kostenHtml, infoKnopf: infoKnopf,
      zustand: function () { return zustand; }, hp: hp }));
  }
  function box(titel, inhalt, rechts, extra) {
    return "<section class=\"box\"" + (extra || "") + "><div class=\"box-kopf\"><span>" + titel + "</span>" + (rechts || "") + "</div><div class=\"box-inhalt\">" + inhalt + "</div></section>";
  }
  function brotkrumen(teile) {
    return "<nav class=\"brotkrumen\" aria-label=\"Pfad\">" + teile.map(function (t, i) {
      return (i ? "<span class=\"trenner\">›</span>" : "") + (t.href ? "<a href=\"" + t.href + "\">" + t.text + "</a>" : "<span>" + t.text + "</span>");
    }).join("") + "</nav>";
  }
  function hp() { var a = zustand.aktiverPlanet; return (a && zustand.planeten.filter(function (p) { return p.id === a; })[0]) || zustand.planeten[0]; }
  function rName(id) { var r = D.rohstoffNachId(id); return r ? r.name : id; }
  function zahlFein(n) { return n > 0 && n < 10 ? F.rate(Math.round(n * 100) / 100) : F.rate(n); }
  /** Kostenliste mit Icons; fehlende Mengen werden live rot markiert. */
  function kostenHtml(kosten) {
    return "<span class=\"kosten\">" + Object.keys(kosten).filter(function (id) { return kosten[id] > 0; }).map(function (id) {
      return "<span class=\"kosten-posten\" data-kosten=\"" + id + ":" + kosten[id] + "\" title=\"" + rName(id) + "\">" + icon(D.rohstoffNachId(id), "rs-icon klein") + F.zahl(kosten[id]) + "</span>";
    }).join("") + "</span>";
  }
  function bauKnopf(auftrag, text) {
    var attr = " data-aktion=\"bauen\" data-art=\"" + auftrag.art + "\"" + (auftrag.id ? " data-id=\"" + auftrag.id + "\"" : "") + (auftrag.buchstabe ? " data-buchstabe=\"" + auftrag.buchstabe + "\"" : "");
    return "<div class=\"bau-aktion\"><button class=\"knopf primaer\" type=\"button\"" + attr + ">" + text + "</button><span class=\"grund hinweis\"></span></div>";
  }
  function bauFortschritt(a) {
    return "<div class=\"bau-laufend\"><div class=\"bau-zeile\"><b>" + esc(a.name) + " → Stufe " + a.stufe + "</b><span data-live=\"bau-rest\"></span></div>" +
      "<div class=\"balken\"><div class=\"balken-fuellung\" data-live=\"bau-balken\"></div></div>" +
      "<div class=\"knopf-reihe\"><span class=\"hinweis\">Fertig: " + F.uhrzeit(a.ende) + "</span><button class=\"knopf klein gefahr\" type=\"button\" data-aktion=\"abbrechen\">Abbrechen</button></div></div>";
  }
  /** 0.42.0: Schlanke Warteschlangen-Anzeige – nur sichtbar, sobald bereits ein Auftrag läuft oder eingereiht ist. */
  function schlangeHtml(liste, max, aktion, grund, kennung, laeuft) {
    var frei = Math.max(0, max - liste.length);
    if (!liste.length) return laeuft ? "<p class=\"hinweis schlange-leer\" id=\"" + kennung + "\">Noch " + frei + " " + (frei === 1 ? "Platz" : "Plätze") + " in der Warteschlange frei</p>" : "";
    return "<div class=\"warteschlange\" id=\"" + kennung + "\"><div class=\"bau-zeile\"><b>Warteschlange</b><span class=\"hinweis\">" + liste.length + "/" + max + "</span></div>" +
      (grund ? "<p class=\"hinweis schlange-wartet\">⏳ " + esc(grund) + "</p>" : "") +
      "<ol class=\"schlange-liste\">" + liste.map(function (q, i) {
        return "<li data-schlange-index=\"" + i + "\"><span>" + esc(q.name) + " → Stufe " + q.stufe + "</span> " + kostenHtml(q.kosten) +
          " <button class=\"knopf klein gefahr\" type=\"button\" data-aktion=\"" + aktion + "\" data-index=\"" + i + "\" title=\"Aus der Warteschlange entfernen\">✕</button></li>";
      }).join("") + "</ol>" +
      (frei > 0 ? "<p class=\"hinweis schlange-leer\">Noch " + frei + " " + (frei === 1 ? "Platz" : "Plätze") + " in der Warteschlange frei</p>" : "") + "</div>";
  }
  function bauBox() {
    var p = hp(), a = p.bauauftrag, Bau = SS.kern.bau;
    return box("Bauauftrag", (a ? bauFortschritt(a) : "<p class=\"hinweis\">Kein laufender Bauauftrag</p>" + (seite && seite.id === "gebaeude" ? "" : "<a class=\"knopf klein\" href=\"#gebaeude\">Zu den Gebäuden</a>")) +
      schlangeHtml(Bau.schlangeAnsicht(zustand, p), Bau.schlangeMax(), "schlange-entfernen", Bau.schlangeWartegrund(zustand, p), "bauschlange", !!a), "", " id=\"bauauftrag-box\"");
  }
  function bauKnopfText(p, auftrag, n, standard) {
    var Bau = SS.kern.bau;
    if (!p.bauauftrag && !(p.bauschlange || []).length) return standard;
    return "Einreihen → Stufe " + Bau.geplanteStufe(p, auftrag);
  }

  // ---------- Seiten ----------
  function seiteUebersicht() {
    var h = aktivInfo();
    var planetBox = box(hp() === zustand.planeten[0] ? "Hauptplanet" : "Kolonie",
      "<div class=\"planet-karte\">" + planetFoto(hp(), "planet-bild") + "<dl class=\"werte\">" +
      "<dt>Planet</dt><dd id=\"uebersicht-planet\">" + esc(h.name) + schildSymbol(hp()) + "</dd>" +
      "<dt>Koordinaten</dt><dd><span class=\"koord\" id=\"uebersicht-koordinaten\" title=\"Sektor:System:Planet\">[" + W.koordinatenText(h) + "]</span></dd>" +
      "<dt>Sektor</dt><dd>" + W.sektor(h.sektor).name + "</dd>" +
      "<dt>System</dt><dd>" + h.system + "</dd>" +
      "<dt>Position</dt><dd>" + h.planet + " von " + B.WELTRAUM.PLANETEN_PRO_SYSTEM + "</dd>" +
      "</dl></div>");
    var kommandant = box("Kommandant",
      "<div class=\"punkte-gross\"><span>Punkte</span><b id=\"uebersicht-punkte\" data-live=\"punkte\"></b></div>" +
      "<dl class=\"werte\"><dt>Name</dt><dd>" + esc(zustand.name) + "</dd>" +
      "<dt>Universum</dt><dd>" + W.universum().name + "</dd>" +
      "<dt>Spiel seit</dt><dd>" + F.uhrzeit(zustand.erstelltAm) + "</dd>" +
      "<dt>Offline erhalten</dt><dd data-live=\"offline\"></dd></dl>");
    var spielstand = box("Spielstand",
      "<p class=\"hinweis\" data-live=\"speicherinfo\"></p><div class=\"knopf-reihe\">" +
      "<button class=\"knopf primaer\" data-aktion=\"speichern\">Speichern</button>" +
      "<button class=\"knopf\" data-aktion=\"laden\">Laden</button>" +
      "<button class=\"knopf\" data-aktion=\"wechseln\">Spieler wechseln</button>" +
      "<button class=\"knopf gefahr\" data-aktion=\"zuruecksetzen\">Zurücksetzen</button>" +
      "<button class=\"knopf gefahr\" data-aktion=\"neues-spiel-alles\">Neues Spiel (alles löschen)</button></div>" +
      "<p class=\"hinweis\">Zurücksetzen betrifft nur diesen Spieler. „Neues Spiel“ löscht alle Spieler in diesem Browser.</p>" +
      (SS.ui.sync ? "<h4 class=\"sync-titel\">Google-Sicherung</h4><div id=\"sync-spielstand\">" + SY().panelHtml(false) + "</div>" : ""), "", " id=\"spielstand-box\"");
    var rohoel = box("Rohölvorkommen",
      "<dl class=\"werte\"><dt>Vorkommen</dt><dd><b id=\"uebersicht-vorkommen\" data-live=\"vorkommen\"></b> Rohöl</dd>" +
      "<dt>Förderung</dt><dd data-live=\"foerderung\"></dd>" +
      "<dt>Reicht noch</dt><dd data-live=\"reichweite\"></dd>" +
      "<dt>Nächster Fund in</dt><dd data-live=\"geo-countdown\"></dd></dl>" +
      "<p class=\"hinweis\">Die Bohrstation fördert aus dem Vorkommen; die Geologiestation findet alle 24 Std. ein neues Feld.</p>", "", " id=\"rohoel-box\"");
    // 0.29.0 (Konzept A2): Planeten-Szene als Vollbild, darunter die bisherigen Kästen (Details, Schild, Spielstand)
    var szene = UE().szene({ hd: !!(KARTE.hdAktiv && KARTE.hdAktiv()), rohstoffe: karteRohstoffe() });
    var ueOffen = window.innerWidth >= 1024 ? " open" : "";
    return szene + "<details class=\"box ue-details-klapp\" id=\"ue-details\"" + ueOffen + "><summary class=\"box-kopf\"><span>Details &amp; Spielstand</span></summary><div class=\"box-inhalt\">" +
      planetBox + "<div class=\"zwei-spalten\">" + kommandant + bauBox() + "</div><div class=\"zwei-spalten\">" + forschungBox() + WU().auftragBox(false) + "</div><div class=\"zwei-spalten\">" + VU().auftragBox(false) + rohoel + "</div>" + schildBox() + spielstand +
      "</div></details>";
  }

  function leistungText(obj, vorzeichen) {
    var teile = Object.keys(obj).filter(function (id) { return obj[id] > 1e-9; }).map(function (id) { return vorzeichen + zahlFein(obj[id]) + " " + rName(id); });
    return teile.length ? teile.join(", ") : "–";
  }
  /** 0.25.0: Bausteine der früheren Seite „Ressourcen“ – seit 0.38.0 auf der Seite „Rohstoffe“. */
  function ressourcenTeile() {
    var rs = D.sichtbareRohstoffe(zustand).filter(function (r) { return r.id !== "strom"; });
    var zeilen = rs.map(function (r) {
      return "<tr data-rohstoff=\"" + r.id + "\"><td><span class=\"rs-zelle\">" + icon(r) + r.name + "</span></td>" +
        "<td class=\"z\" data-live=\"bestand:" + r.id + "\"></td><td class=\"z eng-weg\" data-live=\"prod:" + r.id + "\"></td>" +
        "<td class=\"z eng-weg\" data-live=\"verb:" + r.id + "\"></td><td class=\"z\" data-live=\"netto:" + r.id + "\"></td></tr>";
    }).join("");
    var rohstoffe = box("Rohstoffe – Produktion auf " + esc(aktivInfo().name) + " (eigenes Lager)",
      "<div class=\"tabelle-huelle\"><table class=\"tabelle\" id=\"rohstoff-tabelle\"><thead><tr><th>Rohstoff</th><th class=\"z\">Bestand</th><th class=\"z eng-weg\">Produktion/h</th><th class=\"z eng-weg\">Verbrauch/h</th><th class=\"z\">Netto/h</th></tr></thead>" +
      "<tbody>" + zeilen + "</tbody></table></div>" +
      "<p class=\"hinweis\">Lager unbegrenzt (keine Speichergebäude). Grundproduktion Hauptplanet: Metall " + B.GRUNDPRODUKTION_HAUPTPLANET.metall * B.WIRTSCHAFT.PRODUKTION_FAKTOR + ", Silizium " + B.GRUNDPRODUKTION_HAUPTPLANET.silizium * B.WIRTSCHAFT.PRODUKTION_FAKTOR + " pro Std. <span class=\"annahme-marke\">Annahme</span></p>" +
      "<p class=\"hinweis\">Rohölvorkommen des Planeten: <b data-live=\"vorkommen\"></b> · Förderung <span data-live=\"foerderung\"></span></p>");
    var energie = box("Energiebilanz",
      "<dl class=\"werte\"><dt>Erzeugung</dt><dd data-live=\"strom-erzeugung\"></dd><dt>Bedarf</dt><dd data-live=\"strom-bedarf\"></dd>" +
      "<dt>Bilanz</dt><dd data-live=\"strom-bilanz\"></dd><dt>Produktionsfaktor</dt><dd data-live=\"strom-faktor\"></dd>" +
      "<dt>Energie-Technologie</dt><dd id=\"energie-technik\">Stufe " + FO.stufe(zustand, "energie") + " · +" + F.zahl(FO.bonus(zustand, "energie")) + " % Stromerzeugung</dd></dl>" +
      "<div class=\"balken\"><div class=\"balken-fuellung\" data-live=\"strom-balken\"></div></div>" +
      "<p class=\"hinweis\">Strom wird nicht gelagert: Reicht die Erzeugung nicht, drosseln alle Verbraucher anteilig.</p>",
      "", " id=\"energie-box\"");
    var reglerSel = function (id, wert) {
      var o = ""; for (var v = 100; v >= 0; v -= 10) o += "<option value=\"" + v + "\"" + (v === wert ? " selected" : "") + ">" + v + " %</option>";
      return "<select class=\"eingabe regler\" data-regler=\"" + id + "\" aria-label=\"Produktionsregler\">" + o + "</select>";
    };
    var p = hp(), reihen = "<tr><td>Grundproduktion</td><td class=\"z\">–</td><td>–</td><td data-live=\"ge:grund\"></td><td>–</td><td class=\"z\">–</td><td class=\"z eng-weg\">100 %</td></tr>";
    D.gebaeude.forEach(function (d) {
      if (!(d.regler && (p.gebaeude[d.id] || 0) > 0)) return;
      reihen += "<tr data-gebaeude=\"" + d.id + "\"><td>" + d.name + "</td><td class=\"z\">" + p.gebaeude[d.id] + "</td><td>" + reglerSel(d.id, p.regler[d.id]) + "</td>" +
        "<td data-live=\"ge:" + d.id + "\"></td><td data-live=\"gv:" + d.id + "\"></td><td class=\"z\" data-live=\"gs:" + d.id + "\"></td><td class=\"z eng-weg\" data-live=\"gf:" + d.id + "\"></td></tr>";
    });
    reihen += "<tr data-gebaeude=\"solarsatellit\"><td>Solarsatelliten</td><td class=\"z\">" + p.solarsatelliten + "</td><td>" + reglerSel("solarsatellit", p.regler.solarsatellit) + "</td><td>–</td><td>–</td><td class=\"z\" data-live=\"gs:solarsatellit\"></td><td class=\"z eng-weg\">–</td></tr>";
    var gebaeude = box("Produktion je Gebäude",
      "<div class=\"tabelle-huelle\"><table class=\"tabelle\" id=\"gebaeude-tabelle\"><thead><tr><th>Gebäude</th><th class=\"z\">Stufe</th><th>Regler</th><th>Ertrag/h</th><th>Verbrauch/h</th><th class=\"z\">Strom</th><th class=\"z eng-weg\">Faktor</th></tr></thead><tbody>" + reihen + "</tbody></table></div>" +
      "<p class=\"hinweis\">Regler senken Ertrag und Verbrauch eines Gebäudes (z. B. Ölverbrennung drosseln, um Rohöl zu sparen). Fehlen einem Kunststoffwerk Rohstoffe, drosselt es selbst – Bestände werden nie negativ.</p>");
    return { rohstoffe: rohstoffe, energie: energie, gebaeude: gebaeude };
  }

  /** Werte eines Gebäudes bei Stufe n (100 % Leistung) als Text. */
  function wirkungText(d, n) {
    var T = [], wa = P.wachstum;
    if (d.erzeugt) T.push("+" + zahlFein(wa(d.erzeugt.basis, n)) + " " + rName(d.erzeugt.rohstoff) + "/h");
    if (d.werk) {
      var e = wa(d.werk.basis, n);
      T.push("+" + zahlFein(e) + " " + rName(d.werk.ausgabe) + "/h");
      T.push("−" + Object.keys(d.werk.input).map(function (id) { return zahlFein(d.werk.input[id] * e) + " " + rName(id); }).join(", −") + "/h");
    }
    if (d.stromErzeugt) T.push("+" + zahlFein(wa(d.stromErzeugt, n) * FO.energieFaktor(zustand)) + " Strom");
    if (d.verbrauch) T.push("−" + zahlFein(wa(d.verbrauch.rohoel, n)) + " Rohöl/h");
    if (d.stromBedarf) T.push("−" + zahlFein(wa(d.stromBedarf, n)) + " Strom");
    if (d.fund) { if (n > 0) { var fb = SS.kern.geologie.fundBereich(n); T.push("Fund " + F.zahl(fb[0]) + "–" + F.zahl(fb[1]) + " Rohöl / 24 Std."); } else T.push("keine Funde"); }
    if (d.forschungszeit) T.push("Forschungszeit ×" + F.rate(Math.round(100 / (1 + n)) / 100));
    if (d.id === "raumflughafen") T.push(n > 0 ? "Startplätze verfügbar" : "keine Startplätze");
    if (d.id === "werft" || d.id === "verteidigungswerft") T.push("Bauzeit ÷ (1 + Stufe)");
    return T.join(" · ") || "–";
  }

  /** „ / 1“ bei begrenzten Gebäuden, sonst nichts (keine Obergrenze, FEST 0.8.0). */
  function maxText(max) { return isFinite(max) ? " / " + max : ""; }
  function infoKnopf(art, id, name) {
    return "<button class=\"info-knopf\" type=\"button\" data-info=\"" + art + ":" + id + "\" aria-label=\"Info zu " + esc(name) + "\" title=\"Info\">i</button>";
  }
  function fundLog(p) {
    var f = p.geologie.funde.slice().sort(function (x, y) { return y.zeit - x.zeit; }); // neuester oben
    var zeilen = f.map(function (x) {
      return "<tr><td>" + F.uhrzeit(x.zeit) + (x.test ? " <span class=\"master-marke\">Test</span>" : "") + "</td><td class=\"z\">" + x.stufe + "</td><td class=\"z\">+" + F.zahl(x.menge) + "</td></tr>";
    }).join("");
    return "<details class=\"fund-log\" id=\"fund-log\"" + (uiZustand.fundLogOffen ? " open" : "") + "><summary>Fund-Log (" + f.length + (f.length === 1 ? " Fund" : " Funde") + ")</summary>" +
      "<p class=\"hinweis\">Nächster Fund in: <b data-live=\"geo-countdown\"></b></p>" +
      (f.length ? "<div class=\"tabelle-huelle\"><table class=\"tabelle\"><thead><tr><th>Datum / Uhrzeit</th><th class=\"z\">Stufe</th><th class=\"z\">Menge</th></tr></thead><tbody>" + zeilen + "</tbody></table></div>"
        : "<p class=\"hinweis\">Noch keine Funde.</p>") + "</details>";
  }
  function anlageKachel(d) {
    var p = hp(), n = p.gebaeude[d.id] || 0, max = D.maxStufe(d), a = p.bauauftrag, Bau = SS.kern.bau, zl = Bau.ziel(zustand, p, { art: "gebaeude", id: d.id });
    var laeuft = a && a.art === "gebaeude" && a.id === d.id, master = Bau.istMaster(zustand), sperre = Bau.gebaeudeSperre(zustand, d);
    var extra = "";
    if (d.id === "geologiestation") {
      extra = "<p class=\"extra\">Rohölvorkommen: <b data-live=\"vorkommen\"></b> · nächster Fund in <b data-live=\"geo-countdown\"></b></p>" + fundLog(p) +
        (master ? "<div class=\"knopf-reihe\"><button class=\"knopf klein master-aktion\" type=\"button\" data-aktion=\"fund-test\"" + (n > 0 ? "" : " disabled title=\"Zuerst die Geologiestation bauen\"") + ">Fund sofort auslösen</button></div>" : "");
    }
    if (d.id === "raumflughafen") extra = "<p class=\"extra\">Startplätze: <b>" + p.startplaetze.filter(function (s) { return s.stufe > 0; }).length + "/" + B.STARTPLAETZE.MAX_ANZAHL + "</b> gebaut · Kapazität <b data-live=\"kapazitaet\"></b> Schiffe</p><a class=\"knopf klein\" href=\"#gebaeude/anlagen/raumflughafen\" id=\"knopf-startplaetze\">Startplätze verwalten</a>";
    if (d.id === "bohrstation") extra = "<p class=\"extra\">Vorkommen: <b data-live=\"vorkommen\"></b> · reicht noch <span data-live=\"reichweite\"></span></p>";
    var unten = n >= max ? "<p class=\"hinweis max\">Höchststufe erreicht.</p>" :
      "<dl class=\"anlage-werte\"><dt>Kosten Stufe " + zl.stufe + "</dt><dd>" + kostenHtml(zl.kosten) + (master ? " <span class=\"master-marke\">kostenlos</span>" : "") + "</dd>" +
      "<dt>Bauzeit</dt><dd>" + (master ? "sofort <span class=\"master-marke\">Master</span>" : F.dauer(zl.bauzeit)) + "</dd></dl>" +
      (laeuft ? bauFortschritt(a) : "") + (Bau.geplanteStufe(p, { art: "gebaeude", id: d.id }) > max ? "" : bauKnopf({ art: "gebaeude", id: d.id }, bauKnopfText(p, { art: "gebaeude", id: d.id }, n, master ? "Sofort " + (n === 0 ? "bauen" : "auf " + zl.stufe) : (n === 0 ? "Bauen" : "Ausbauen auf " + zl.stufe))));
    return "<article class=\"anlage" + (laeuft ? " im-bau" : "") + (n === 0 ? " stufe-0" : "") + (sperre ? " gesperrt" : "") + "\" data-gebaeude=\"" + d.id + "\">" +
      "<div class=\"anlage-kopf\"><img class=\"anlage-bild\" src=\"" + d.bild + "\" alt=\"\" width=\"72\" height=\"72\"><div class=\"anlage-titel\"><h3>" + d.name + " " + infoKnopf("gebaeude", d.id, d.name) + "</h3><span class=\"stufe\">Stufe <b>" + n + "</b>" + maxText(max) + "</span>" +
      (sperre ? "<span class=\"sperr-marke\">🔒 Gesperrt</span>" : "") + "</div></div>" +
      extra + unten + "</article>";
  }
  function satellitKachel() {
    var s = D.solarsatellit, p = hp(), e = zahlFein(B.SOLARSATELLIT_ENERGIE * FO.energieFaktor(zustand));
    return "<article class=\"anlage\" data-gebaeude=\"solarsatellit\"><div class=\"anlage-kopf\"><img class=\"anlage-bild\" src=\"" + s.bild + "\" alt=\"\" width=\"72\" height=\"72\"><div><h3>" + s.name + "</h3><span class=\"stufe\">Anzahl <b>" + p.solarsatelliten + "</b></span></div></div>" +
      "<p class=\"beschreibung\">" + esc(s.beschreibung) + "</p>" +
      "<dl class=\"anlage-werte\"><dt>Energie je Satellit</dt><dd>" + e + " Strom <span class=\"annahme-marke\">Annahme</span></dd><dt>Gesamt</dt><dd data-live=\"gs:solarsatellit\"></dd><dt>Regler</dt><dd>" + p.regler.solarsatellit + " % (Menü „Rohstoffe“, Tabelle „Produktion je Gebäude“)</dd></dl>" +
      "<p class=\"hinweis\">Gebaut wird in der <a href=\"#werft\">Werft</a> (Stufe 1, je Satellit 2.000 Silizium + 500 Rohöl).</p></article>";
  }
  // ---------- 0.25.0 Gebäude: Planetenkarte mit Sub-Tabs Produktion | Anlagen (Sandro pt85u, Konzept STE-1) ----------
  var KARTE = SS.ui.planetenkarte;
  var PFEIL_SVG = "<svg viewBox=\"0 0 16 16\" width=\"14\" height=\"14\" aria-hidden=\"true\"><path d=\"M3 8.5l5-4.5 5 4.5M3 13l5-4.5 5 4.5\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>";
  var HAMMER_SVG = "<svg viewBox=\"0 0 24 24\" width=\"20\" height=\"20\" aria-hidden=\"true\"><path d=\"M13.5 4.5l6 6-2.2 2.2-2.1-2.1-8.7 8.7a1.6 1.6 0 0 1-2.3-2.3l8.7-8.7-1.6-1.6z\" fill=\"#e6edf5\"/><path d=\"M12 3l3.6-.4 4.8 4.8-1.2 1.2\" fill=\"none\" stroke=\"#e6edf5\" stroke-width=\"1.6\" stroke-linejoin=\"round\"/></svg>";
  /** 0.26.0: Laden die Bitmap-Sprites nicht (z. B. Datei fehlt), zeichnet die Karte wieder die SVG-Ersatzgrafik. */
  function kartenBilderPruefen() {
    if (typeof Image === "undefined" || KARTE.nurSvg) return;
    var probe = new Image();
    probe.onerror = function () { KARTE.nurSvg = true; if (seite && seite.id === "gebaeude") route(true); };
    probe.src = KARTE.bilder()[0];
  }
  function gebaeudeTab() {
    var t = seite && seite.id === "gebaeude" ? seite.teile[0] : null;
    if (t === "produktion" || t === "anlagen") uiZustand.gebaeudeTab = t;
    return uiZustand.gebaeudeTab || "produktion";
  }
  /** Restzeit kompakt wie im Konzept (hh:mm:ss, ab 100 Std. in Tagen). */
  function uhr(ms) {
    var s = Math.max(0, Math.ceil(ms / 1000));
    if (!isFinite(s)) return "∞";
    var h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60;
    if (h >= 100) return Math.floor(h / 24) + " T. " + (h % 24) + " Std.";
    return (h < 10 ? "0" : "") + h + ":" + (m < 10 ? "0" : "") + m + ":" + (x < 10 ? "0" : "") + x;
  }
  function karteInfo(tab) {
    var p = hp(), Bau = SS.kern.bau, a = p.bauauftrag, info = { stufen: {}, gesperrt: {}, imBau: {} };
    KARTE.ids(tab).forEach(function (id) { var d = D.gebaeudeNachId(id); info.stufen[id] = p.gebaeude[id] || 0; if (d && Bau.gebaeudeSperre(zustand, d)) info.gesperrt[id] = true; if (a && a.art === "gebaeude" && a.id === id) info.imBau[id] = true; });
    var liste = p.startplaetze || [], naechster = liste.filter(function (s) { return s.stufe === 0; })[0];
    info.startplaetze = { liste: liste, naechster: naechster ? naechster.buchstabe : null, naechsterFrei: naechster ? Bau.startplatzStatus(zustand, p, naechster.buchstabe).frei : false };
    return info;
  }
  /** Laufender Auftrag / Warteschlangen-Position eines Kartenplatzes (Raumflughafen: auch Startplätze). */
  function karteAuftrag(p, id) {
    var passt = function (q) { return q.art === "gebaeude" ? q.id === id : id === "raumflughafen"; };
    var a = p.bauauftrag, qi = -1;
    (p.bauschlange || []).forEach(function (q, i) { if (qi < 0 && passt(q)) qi = i; });
    return { aktiv: !!(a && passt(a)), index: qi };
  }
  function karteSchild(pl) {
    var p = hp(), d = D.gebaeudeNachId(pl.id), n = p.gebaeude[pl.id] || 0, sperre = SS.kern.bau.gebaeudeSperre(zustand, d);
    var stufe = n === 0 ? (sperre ? "🔒 gesperrt" : "nicht gebaut") : "Stufe " + n;
    if (pl.id === "raumflughafen" && n > 0) stufe = "Startplätze " + p.startplaetze.filter(function (s) { return s.stufe > 0; }).length + "/" + B.STARTPLAETZE.MAX_ANZAHL;
    var h = "<button type=\"button\" class=\"kp-schild" + (n === 0 ? " leer" : "") + (pl.x > 84 ? " rand-rechts" : pl.x < 14 ? " rand-links" : "") + "\" data-plot=\"" + pl.id + "\" style=\"left:" + pl.x.toFixed(2) + "%;top:" + pl.schildY.toFixed(2) + "%\" aria-label=\"" + esc(d.name) + " – " + esc(stufe) + "\">" +
      "<span class=\"kp-name\">" + esc(d.name) + "</span><span class=\"kp-unter\"><span class=\"kp-pfeil\" title=\"Ausbau leistbar\">" + PFEIL_SVG + "</span>" + (n === 0 ? (sperre ? "<span class=\"kp-schloss\" title=\"gesperrt\">🔒</span>" : "") : "<span class=\"kp-stufe\">" + esc(stufe) + "</span>") + "</span></button>";
    var au = karteAuftrag(p, pl.id);
    if (au.aktiv || au.index >= 0) {
      h += "<span class=\"kp-hammer" + (au.aktiv ? " aktiv" : " wartet") + "\" data-plot=\"" + pl.id + "\" style=\"left:" + pl.x.toFixed(2) + "%;top:" + pl.mitteY.toFixed(2) + "%\" title=\"" + (au.aktiv ? "Wird gebaut" : "In der Warteschlange (Platz " + (au.index + 1) + ") – geschätzte Restzeit") + "\">" +
        "<span class=\"kp-hammer-kreis\">" + HAMMER_SVG + "</span><span class=\"kp-uhr\" data-live=\"" + (au.aktiv ? "bau-uhr" : "schlange-uhr:" + au.index) + "\"></span></span>";
    }
    return h;
  }
  function karteExtra(d, p) {
    var n = p.gebaeude[d.id] || 0, master = SS.kern.bau.istMaster(zustand), h = "";
    var zeile = function (t) { h += "<p class=\"kp-zeile\">" + t + "</p>"; };
    if (d.regler && n > 0) zeile("Jetzt: <b data-live=\"ge:" + d.id + "\"></b>" + (d.stromBedarf || d.stromErzeugt ? " · Strom <b data-live=\"gs:" + d.id + "\"></b>" : "") + " · Regler " + p.regler[d.id] + " %");
    if (d.id === "bohrstation") zeile("Vorkommen: <b data-live=\"vorkommen\"></b> · reicht noch <span data-live=\"reichweite\"></span>");
    if (d.id === "solarfarm") zeile("Solarsatelliten: <b>" + F.zahl(p.solarsatelliten) + "</b> (Bau in der <a href=\"#werft\">Werft</a>)");
    if (d.id === "geologiestation") {
      zeile("Rohölvorkommen: <b data-live=\"vorkommen\"></b> · nächster Fund in <b data-live=\"geo-countdown\"></b>");
      zeile("Funde bisher: <b>" + p.geologie.funde.length + "</b> · <a href=\"#gebaeude/anlagen\" data-aktion=\"liste-zeigen\" data-ziel=\"fund-log\">Fund-Log anzeigen</a>");
      if (master) h += "<div class=\"knopf-reihe\"><button class=\"knopf klein master-aktion\" type=\"button\" data-aktion=\"fund-test\"" + (n > 0 ? "" : " disabled title=\"Zuerst die Geologiestation bauen\"") + ">Fund sofort auslösen</button></div>";
    }
    if (d.id === "forschungseinrichtung") zeile("<a href=\"#forschung\">Zur Forschung →</a>");
    if (d.id === "werft") zeile("<a href=\"#werft\">Zur Werft →</a> (Schiffe, Solarsatelliten)");
    if (d.id === "verteidigungswerft") zeile("<a href=\"#verteidigung\">Zur Verteidigung →</a>");
    if (d.id === "raumflughafen" && n > 0) h += karteStartplaetze(p);
    var sperre = SS.kern.bau.gebaeudeSperre(zustand, d);
    if (sperre) zeile("<span class=\"sperr-marke\">🔒 " + esc(sperre) + "</span>");
    return h;
  }
  /** Raumflughafen-Popup: gebaute Startplätze + nächster Buchstabe, je mit Ausbau-Knopf; volle Verwaltung auf eigener Seite. */
  function karteStartplaetze(p) {
    var Bau = SS.kern.bau, K = B.STARTPLAETZE, gebaut = p.startplaetze.filter(function (s) { return s.stufe > 0; }), naechster = p.startplaetze.filter(function (s) { return s.stufe === 0; })[0];
    var zeigen = gebaut.slice(-4).concat(naechster ? [naechster] : []);
    var h = "<p class=\"kp-zeile\">Startplätze: <b>" + gebaut.length + "/" + K.MAX_ANZAHL + "</b> · Kapazität <b data-live=\"kapazitaet\"></b> Schiffe</p><ul class=\"kp-startplaetze\">";
    zeigen.forEach(function (sp) {
      var st = Bau.startplatzStatus(zustand, p, sp.buchstabe), au = { art: "startplatz", buchstabe: sp.buchstabe }, ziel = Bau.geplanteStufe(p, au);
      h += "<li data-buchstabe=\"" + sp.buchstabe + "\"><b class=\"buchstabe\">" + sp.buchstabe + "</b><span>Stufe " + sp.stufe + "/" + K.STUFE_MAX + "<small> · " + F.kurz(Bau.kapazitaetBuchstabe(sp.buchstabe, sp.stufe)) + " Schiffe</small></span>";
      if (sp.stufe === 0 && !st.frei) h += "<span class=\"hinweis\">🔒 " + esc(st.grund) + "</span>";
      else if (ziel <= K.STUFE_MAX) h += "<button class=\"knopf klein primaer\" type=\"button\" data-aktion=\"bauen\" data-art=\"startplatz\" data-buchstabe=\"" + sp.buchstabe + "\">" + (sp.stufe === 0 ? "Bauen" : "→ " + ziel) + "</button>";
      else h += "<span class=\"hinweis\">max.</span>";
      h += "</li>";
    });
    return h + "</ul><a class=\"knopf klein\" href=\"#gebaeude/anlagen/raumflughafen\" id=\"kp-startplaetze\">Startplätze verwalten</a>";
  }
  function kartePopupSchlange(p) {
    var Bau = SS.kern.bau, a = p.bauauftrag, v = Bau.schlangeAnsicht(zustand, p), grund = Bau.schlangeWartegrund(zustand, p);
    var h = "<div class=\"kp-abschnitt\">Warteschlange <span>" + v.length + "/" + Bau.schlangeMax() + "</span></div>";
    if (!a && !v.length) return h + "<p class=\"hinweis kp-leer\">Leer – Aufträge kannst du auch ohne genug Rohstoffe einreihen.</p>";
    h += "<ol class=\"kp-schlange\">" + (a ? "<li class=\"aktiv\"><span>" + esc(a.name) + " → Stufe " + a.stufe + "</span><b data-live=\"bau-uhr\"></b></li>" : "") +
      v.map(function (q, i) { return "<li><span>" + (i + 1) + ". " + esc(q.name) + " → Stufe " + q.stufe + "</span><button class=\"kp-weg\" type=\"button\" data-aktion=\"schlange-entfernen\" data-index=\"" + i + "\" title=\"Aus der Warteschlange entfernen\" aria-label=\"Aus der Warteschlange entfernen\">✕</button></li>"; }).join("") + "</ol>";
    return h + (grund ? "<p class=\"hinweis\">⏳ " + esc(grund) + "</p>" : "");
  }
  function kartePopup(id) {
    var p = hp(), d = D.gebaeudeNachId(id), Bau = SS.kern.bau, n = p.gebaeude[id] || 0, max = D.maxStufe(d), master = Bau.istMaster(zustand);
    var st = Bau.geplanteStufe(p, { art: "gebaeude", id: id });
    var h = "<div class=\"kp-popup\" role=\"dialog\" aria-label=\"" + esc(d.name) + "\" id=\"karte-popup\" data-gebaeude=\"" + id + "\">" +
      "<button type=\"button\" class=\"kp-zu\" data-aktion=\"karte-zu\" aria-label=\"Schließen\">×</button>" +
      "<div class=\"kp-kopf\"><img src=\"" + d.bild + "\" alt=\"\" width=\"38\" height=\"38\"><div><h3>" + esc(d.name) + " " + infoKnopf("gebaeude", id, d.name) + "</h3><div class=\"kp-stufe-gross\">Stufe <b>" + n + "</b>" + maxText(max) + "</div></div></div>" +
      "<p class=\"kp-effekt\">" + (n > 0 ? "<span>Effekt:</span> " + wirkungText(d, n) : esc(d.beschreibung)) + "</p>" + karteExtra(d, p);
    if (st > max) h += "<p class=\"hinweis max\">Höchststufe erreicht" + (n < max ? " (inkl. Warteschlange)" : "") + ".</p>";
    else {
      var k = Bau.gebaeudeKosten(d, st), bz = master ? 0 : Bau.bauzeitMs(k, zustand);
      h += "<div class=\"kp-abschnitt\">" + (st === n + 1 ? "Nächste Stufe " + st : "Stufe " + st + " <small>(nach der Warteschlange)</small>") + "</div>" +
        "<p class=\"kp-wirkung-neu\">" + wirkungText(d, st) + "</p><ul class=\"kp-kosten\">" +
        Object.keys(k).filter(function (r) { return k[r] > 0; }).map(function (r) { var ro = D.rohstoffNachId(r); return "<li data-kosten=\"" + r + ":" + k[r] + "\">" + icon(ro, "rs-icon klein") + "<span>" + ro.name + "</span><b>" + F.zahl(k[r]) + "</b></li>"; }).join("") + "</ul>" +
        "<p class=\"kp-bauzeit\">Bauzeit: <b>" + (master ? "sofort <span class=\"master-marke\">Master</span>" : uhr(bz)) + "</b></p>" +
        "<div class=\"bau-aktion kp-knoepfe\"><button class=\"knopf primaer\" type=\"button\" data-aktion=\"bauen\" data-modus=\"sofort\" data-art=\"gebaeude\" data-id=\"" + id + "\">" + (n === 0 ? "Bauen" : "Ausbauen") + "</button>" +
        "<button class=\"knopf\" type=\"button\" data-aktion=\"bauen\" data-modus=\"einreihen\" data-art=\"gebaeude\" data-id=\"" + id + "\">Einreihen</button><span class=\"grund hinweis\"></span></div>";
    }
    return h + kartePopupSchlange(p) + "</div>";
  }
  /** Klassische Kachel-Liste (alle Details, Fund-Log, Master-Test) unter der Karte – zuklappbar. */
  /** 0.27.0: Kästchen oben links wie im Konzept („Heimat 1:50:7“) – aufklappbar zur Planetenwahl. */
  function karteHeimat() {
    var info = aktivInfo(), ak = hp();
    var liste = zustand.planeten.map(function (p, i) {
      var k = planetKoord(p);
      return "<li><a href=\"#\" data-planet=\"" + esc(p.id) + "\" class=\"" + (p === ak ? "aktiv" : "") + "\">" + esc(i === 0 ? zustand.heimat.name : p.name || "Kolonie") + " <small>" + W.koordinatenText(k) + (i === 0 ? " · Heimat" : "") + "</small></a></li>";
    }).join("");
    return "<details class=\"kp-heimat\" id=\"kp-heimat\"><summary title=\"Planet wählen\"><b>" + esc(info.name) + "</b><span>" + esc(W.koordinatenText(info)) + "</span></summary>" +
      "<ul class=\"kp-planeten\">" + liste + "</ul><div class=\"kp-heimat-fuss\"><a href=\"#flotte\">Flotten</a><a href=\"#uebersicht\">Übersicht / Speichern</a></div></details>";
  }
  /** 0.27.0: Rohstoff-Kästchen oben rechts auf der Karte (wie Konzept); live über data-live. */
  function karteRohstoffe() {
    var sicht = D.sichtbareRohstoffe(zustand).map(function (r) { return r.id; });
    // wie im Konzept: Metall, Silizium, Rohöl, Strom, Kunststoff (T1 groß, T2/T3 klein daneben, sobald sichtbar); Antimaterie nur wenn freigeschaltet
    var ids = ["metall", "silizium", "rohoel", "strom", "kunststoff_t1"].concat(sicht.indexOf("antimaterie") >= 0 ? ["antimaterie"] : []);
    var kt = ["kunststoff_t2", "kunststoff_t3"].filter(function (x) { return sicht.indexOf(x) >= 0; });
    return "<ul class=\"kp-rohstoffe\" aria-label=\"Rohstoffe\">" + ids.map(function (id) {
      var r = D.rohstoffNachId(id), strom = id === "strom", kunst = id === "kunststoff_t1";
      var wert = "<b data-live=\"" + (strom ? "strom-kurz" : "bestand-kurz:" + id) + "\">0</b>";
      if (kunst && kt.length) wert = "<span class=\"kp-rs-mehr\">" + kt.map(function (x) { return "<small title=\"" + esc(D.rohstoffNachId(x).name) + "\" class=\"" + x + "\" data-live=\"bestand-kurz:" + x + "\">0</small>"; }).join("") + wert + "</span>";
      return "<li data-rohstoff=\"" + id + "\" title=\"" + esc(kunst ? "Kunststoff T1" + (kt.length ? " / T2 / T3" : "") : r.name) + (strom ? " (verfügbar / Bedarf)" : "") + "\">" + icon(r, "kp-rs-icon") + "<span class=\"kp-rs-name\">" + esc(kunst ? "Kunststoff" : r.name) + "</span>" + wert + "</li>";
    }).join("") + "</ul>";
  }
  function gebaeudeListe(tab) {
    var ids = KARTE.ids(tab);
    var kacheln = D.gebaeude.filter(function (d) { return ids.indexOf(d.id) >= 0; }).map(anlageKachel).join("") + (tab === "produktion" ? satellitKachel() : "");
    return "<details class=\"box gebaeude-liste\" id=\"gebaeude-liste-" + tab + "\"" + (uiZustand.listeOffen[tab] === false ? "" : " open") + "><summary class=\"box-kopf\"><span>Gebäudeliste " + (tab === "produktion" ? "Produktion" : "Anlagen") +
      " – alle Details" + (tab === "anlagen" ? " &amp; Fund-Log" : " &amp; Solarsatelliten") + "</span></summary><div class=\"box-inhalt\"><div class=\"anlagen-raster\">" + kacheln + "</div></div></details>";
  }
  /** Kasten „Planet“ (Reiter Anlagen): Punkte, Strom, Rohölvorkommen, nächster Fund, Startplätze. */
  function planetBox(p) {
    return box("Planet",
      "<dl class=\"werte\"><dt>Punkte</dt><dd data-live=\"punkte\"></dd><dt>Strom</dt><dd data-live=\"strom-bilanz\"></dd><dt>Produktionsfaktor</dt><dd data-live=\"strom-faktor\"></dd>" +
      "<dt>Rohölvorkommen</dt><dd data-live=\"vorkommen\"></dd><dt>Nächster Fund in</dt><dd data-live=\"geo-countdown\"></dd>" +
      "<dt>Startplätze</dt><dd>" + p.startplaetze.filter(function (s) { return s.stufe > 0; }).length + "/" + B.STARTPLAETZE.MAX_ANZAHL + " · Kapazität <span data-live=\"kapazitaet\"></span></dd></dl>" +
      "<p class=\"hinweis\">1 Punkt je 1.000 verbaute Rohstoffe. <span class=\"annahme-marke\">Annahme</span></p>");
  }
  /** 0.38.0 (Sandro pt170u): Rohstoff-Verwaltung – Rohstoff-Tabelle des aktiven Planeten, Energiebilanz, „Produktion je Gebäude“ mit Reglern. */
  function seiteRohstoffe() {
    var r = ressourcenTeile();
    return r.rohstoffe + r.energie + r.gebaeude;
  }
  /** 0.42.0: Handy-Gebäudeansicht (Kombi B+A): nahtloses Quadrat-Bild + Stufen-Badges + 2-spaltige Glaskarten (keine doppelte Liste). */
  function gebaeudeMobilKarte(d) {
    var p = hp(), n = p.gebaeude[d.id] || 0, max = D.maxStufe(d), a = p.bauauftrag, Bau = SS.kern.bau, zl = Bau.ziel(zustand, p, { art: "gebaeude", id: d.id });
    var laeuft = a && a.art === "gebaeude" && a.id === d.id, master = Bau.istMaster(zustand), sperre = Bau.gebaeudeSperre(zustand, d);
    var kopf = "<div class=\"gb-k-kopf\"><button type=\"button\" class=\"wh-name-knopf\" data-aktion=\"gb-mobil-fokus\" data-id=\"" + d.id + "\">" + esc(d.name) + "</button>" + infoKnopf("gebaeude", d.id, d.name) + "</div>";
    if (sperre && !master) {
      return "<article class=\"wh-karte gb-karte gesperrt\" data-gb-id=\"" + d.id + "\">" + kopf +
        "<span class=\"gb-stufe\">🔒 Gesperrt</span><span class=\"wh-zeit wh-fehlt\">" + esc(sperre) + "</span></article>";
    }
    var stufeText = n >= max ? "St. " + n + " (Max)" : "St. " + n + " → St. " + zl.stufe;
    var rfLink = d.id === "raumflughafen" && n > 0 ? "<a class=\"knopf klein gb-startplaetze\" href=\"#gebaeude/anlagen/raumflughafen\">Startplätze ›</a>" : "";
    var aktion = n >= max ? (rfLink || "<span class=\"wh-gebaut\">✔ Höchststufe</span>") :
      "<span class=\"wh-kosten\">" + kostenHtml(zl.kosten) + (master ? " <span class=\"master-marke\">kostenlos</span>" : "") + "</span>" +
      "<span class=\"wh-zeit\">" + (master ? "sofort" : F.dauer(zl.bauzeit)) + "</span>" +
      (Bau.geplanteStufe(p, { art: "gebaeude", id: d.id }) > max ? "" :
        "<div class=\"bau-aktion gb-k-aktion\"><button class=\"knopf primaer klein\" type=\"button\" data-aktion=\"bauen\" data-art=\"gebaeude\" data-id=\"" + d.id + "\">" +
        bauKnopfText(p, { art: "gebaeude", id: d.id }, n, n === 0 ? "Bauen" : "Ausbauen") + "</button><span class=\"grund hinweis\"></span></div>") + rfLink;
    return "<article class=\"wh-karte gb-karte" + (laeuft ? " im-bau" : "") + "\" data-gb-id=\"" + d.id + "\">" + kopf +
      "<span class=\"gb-stufe\">" + stufeText + "</span>" + aktion + "</article>";
  }
  function gebaeudeMobil(tab) {
    var M = D.gebaeudeMobil && D.gebaeudeMobil[tab];
    if (!M) return "";
    var p = hp(), Bau = SS.kern.bau, master = Bau.istMaster(zustand);
    var tabs = "<nav class=\"gebaeude-tabs gb-mobil-tabs\" aria-label=\"Gebäude-Bereich\">" +
      "<a href=\"#gebaeude/produktion\" data-tab=\"produktion\" class=\"" + (tab === "produktion" ? "aktiv" : "") + "\"" + (tab === "produktion" ? " aria-current=\"page\"" : "") + ">Produktion (8)</a>" +
      "<a href=\"#gebaeude/anlagen\" data-tab=\"anlagen\" class=\"" + (tab === "anlagen" ? "aktiv" : "") + "\"" + (tab === "anlagen" ? " aria-current=\"page\"" : "") + ">Anlagen (5)</a></nav>";
    var buehne = "", karten = "";
    M.reihe.forEach(function (id) {
      var d = D.gebaeudeNachId(id), l = M.lage[id]; if (!d || !l) return;
      var n = p.gebaeude[id] || 0, sperre = !master && !!Bau.gebaeudeSperre(zustand, d), au = karteAuftrag(p, id);
      buehne += "<button type=\"button\" class=\"wh-klick gb-klick\" data-aktion=\"gb-mobil-fokus\" data-id=\"" + id + "\" aria-label=\"" + esc(d.name) + "\" style=\"left:" + l.hit[0] + "%;top:" + l.hit[1] + "%;width:" + l.hit[2] + "%;height:" + l.hit[3] + "%\"></button>" +
        "<span class=\"wh-anzahl gb-badge" + (sperre ? " gesperrt" : "") + (au.aktiv ? " im-bau" : "") + "\" data-gb-badge=\"" + id + "\" style=\"left:" + l.cx + "%;top:" + l.oben + "%\">" +
        (sperre ? "🔒" : "<b>St. " + n + "</b>") + "</span>";
      karten += gebaeudeMobilKarte(d);
    });
    return "<section class=\"gb-mobil\" id=\"gebaeude-mobil\" data-tab=\"" + tab + "\">" + tabs +
      "<div class=\"box werft-hangar gb-mobil-box\"><div class=\"wh-buehne gb-buehne\"><img class=\"wh-bild\" src=\"" + M.bild + "\" alt=\"" + esc(M.name) + "\" width=\"1024\" height=\"1024\" decoding=\"async\">" + buehne + "</div>" +
      "<div class=\"gb-karten\">" + karten + "</div></div></section>";
  }
  function seiteGebaeude() {
    var tab = gebaeudeTab();
    var auswahl = uiZustand.karteAuswahl && KARTE.tabVon(uiZustand.karteAuswahl) === tab ? uiZustand.karteAuswahl : null;
    var sz = KARTE.szene(tab, karteInfo(tab)), gewaehlt = null;
    sz.plaetze.forEach(function (pl) { if (pl.id === auswahl) gewaehlt = pl; });
    var seiteKl = gewaehlt ? (gewaehlt.x > 50 ? " popup-links" : " popup-rechts") : "";
    var tabs = "<nav class=\"gebaeude-tabs\" aria-label=\"Gebäude-Bereich\">" + ["produktion", "anlagen"].map(function (t) {
      return "<a href=\"#gebaeude/" + t + "\" data-tab=\"" + t + "\" class=\"" + (t === tab ? "aktiv" : "") + "\"" + (t === tab ? " aria-current=\"page\"" : "") + ">" + (t === "produktion" ? "Produktion" : "Anlagen") + "</a>";
    }).join("") + "</nav>";
    var karte = "<section class=\"box kp-rahmen\" id=\"planetenkarte-rahmen\">" + tabs + "<div class=\"kp-karte kp-" + tab + seiteKl + "\" id=\"planetenkarte\" data-tab=\"" + tab + "\">" +
      "<div class=\"kp-huelle\" data-tab=\"" + tab + "\"><div class=\"kp-buehne\">" + sz.svg + "<div class=\"kp-ebene\">" + sz.plaetze.map(karteSchild).join("") + "</div></div></div>" +
      (gewaehlt ? kartePopup(auswahl) : "") + "</div></section>";
    return "<div class=\"gb-desktop\">" + karte + gebaeudeListe(tab) + "</div>" + gebaeudeMobil(tab) + bauBox();
  }
  /** Horizontale Kartenposition (Handy) nach dem Neuaufbau wiederherstellen bzw. zum gewählten Gebäude scrollen. */
  function karteScrollSetzen(zentriereId) {
    var h = document.querySelector("#inhalt .kp-huelle"); if (!h) return;
    var tab = h.getAttribute("data-tab"), buehne = h.firstElementChild, breite = buehne ? buehne.offsetWidth : 0;
    if (breite <= h.clientWidth + 2) return;
    var pl = zentriereId && KARTE.LAYOUT[tab].filter(function (x) { return x.id === zentriereId; })[0];
    if (pl) h.scrollLeft = Math.max(0, pl.cx / KARTE.BREITE * breite - h.clientWidth / 2);
    else h.scrollLeft = uiZustand.karteScroll[tab] != null ? uiZustand.karteScroll[tab] : (breite - h.clientWidth) / 2;
  }
  function karteWaehle(id) {
    if (!D.gebaeudeNachId(id)) return;
    uiZustand.karteAuswahl = uiZustand.karteAuswahl === id ? null : id;
    route(true);
    if (uiZustand.karteAuswahl) {
      karteScrollSetzen(id);
      var pop = $("karte-popup"); // Handy: Popup steht unter der Karte → sichtbar machen
      if (pop && getComputedStyle(pop).position !== "absolute" && pop.scrollIntoView) pop.scrollIntoView({ block: "nearest" });
    }
  }
  /** Live: grüner Pfeil, wenn die nächste (geplante) Stufe mit den aktuellen Rohstoffen bezahlbar ist. */
  function karteLive() {
    var schilder = document.querySelectorAll("#inhalt .kp-schild[data-plot]"); if (!schilder.length) return;
    var p = hp(), Bau = SS.kern.bau, master = Bau.istMaster(zustand);
    var bezahlbar = function (k) { return master || !Object.keys(Bau.fehlend(zustand, k, p)).length; };
    Array.prototype.forEach.call(schilder, function (el) {
      var id = el.getAttribute("data-plot"), d = D.gebaeudeNachId(id), ok = false; if (!d) return;
      if (!Bau.gebaeudeSperre(zustand, d)) {
        var st = Bau.geplanteStufe(p, { art: "gebaeude", id: id });
        if (st <= D.maxStufe(d)) ok = bezahlbar(Bau.gebaeudeKosten(d, st));
        else if (id === "raumflughafen") ok = p.startplaetze.some(function (sp) {
          var au = { art: "startplatz", buchstabe: sp.buchstabe }, z = Bau.geplanteStufe(p, au);
          return z <= B.STARTPLAETZE.STUFE_MAX && (sp.stufe > 0 || Bau.startplatzStatus(zustand, p, sp.buchstabe).frei) && bezahlbar(Bau.startplatzKosten(sp.buchstabe, z));
        });
      }
      if (el.classList.contains("leistbar") !== ok) el.classList.toggle("leistbar", ok);
    });
  }

  function seiteRaumflughafen() {
    var p = hp(), K = B.STARTPLAETZE, Bau = SS.kern.bau, a = p.bauauftrag, master = Bau.istMaster(zustand);
    var kopf = brotkrumen([{ text: "Gebäude", href: "#gebaeude/anlagen" }, { text: "Anlagen", href: "#gebaeude/anlagen" }, { text: "Raumflughafen" }]);
    if (!(p.gebaeude.raumflughafen > 0)) {
      return kopf + box("Raumflughafen", "<p>Der Raumflughafen ist noch nicht errichtet. Erst danach können Startplätze gebaut werden.</p>") +
        "<div class=\"anlagen-raster einzeln\">" + anlageKachel(D.gebaeudeNachId("raumflughafen")) + "</div>";
    }
    var regeln = D.startplatzRegeln.map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("");
    var naechster = p.startplaetze.filter(function (sp) { return sp.stufe === 0; })[0];
    var naechsterText = naechster ? (function () { var st = Bau.startplatzStatus(zustand, p, naechster.buchstabe); return "Startplatz " + naechster.buchstabe + ": " + (st.frei ? "baubar" : esc(st.grund)); })() : "alle Startplätze gebaut";
    var info = box("Übersicht",
      "<div class=\"punkte-gross\"><span>Gesamtkapazität</span><b id=\"gesamtkapazitaet\" data-live=\"kapazitaet\"></b><small>Schiffe gleichzeitig</small></div>" +
      "<dl class=\"werte\"><dt>Gebaut</dt><dd>" + p.startplaetze.filter(function (s) { return s.stufe > 0; }).length + " / " + K.MAX_ANZAHL + "</dd>" +
      "<dt>Punkte</dt><dd data-live=\"punkte\"></dd><dt>Als Nächstes</dt><dd>" + naechsterText + "</dd></dl>" +
      "<details class=\"regeln-box\"><summary>Regeln</summary><ul class=\"regeln\">" + regeln + "</ul></details>", "", " id=\"startplaetze-info\"");
    var karten = p.startplaetze.map(function (sp) {
      var st = Bau.startplatzStatus(zustand, p, sp.buchstabe), zl = Bau.ziel(zustand, p, { art: "startplatz", buchstabe: sp.buchstabe });
      var laeuft = a && a.art === "startplatz" && a.buchstabe === sp.buchstabe, kap = Bau.kapazitaetBuchstabe(sp.buchstabe, sp.stufe);
      var inhalt;
      if (!st.frei && sp.stufe === 0) inhalt = "<p class=\"gesperrt\">🔒 " + esc(st.grund) + "</p>";
      else if (sp.stufe >= K.STUFE_MAX) inhalt = "<p class=\"hinweis max\">Höchststufe · " + F.zahl(kap) + " Schiffe</p>";
      else inhalt = "<dl class=\"anlage-werte\"><dt>Kosten</dt><dd>" + kostenHtml(zl.kosten) + "</dd><dt>Bauzeit</dt><dd>" + (master ? "sofort" : F.dauer(zl.bauzeit)) + "</dd>" +
        "<dt>Kapazität</dt><dd>" + F.zahl(kap) + " → " + F.zahl(Bau.kapazitaetBuchstabe(sp.buchstabe, zl.stufe)) + "</dd></dl>" +
        (laeuft ? bauFortschritt(a) : "") + (Bau.geplanteStufe(p, { art: "startplatz", buchstabe: sp.buchstabe }) > K.STUFE_MAX ? "" : bauKnopf({ art: "startplatz", buchstabe: sp.buchstabe }, bauKnopfText(p, { art: "startplatz", buchstabe: sp.buchstabe }, sp.stufe, (master ? "Sofort auf " : sp.stufe === 0 ? "Bauen → " : "Ausbauen → ") + zl.stufe)));
      return "<article class=\"startplatz-karte" + (st.frei ? " frei" : " gesperrt") + (sp.stufe > 0 ? " gebaut" : "") + "\" data-buchstabe=\"" + sp.buchstabe + "\">" +
        "<div class=\"startplatz-kopf\"><b class=\"buchstabe\">" + sp.buchstabe + "</b><span>Stufe <b>" + sp.stufe + "</b>/" + K.STUFE_MAX + "</span>" + infoKnopf("startplatz", sp.buchstabe, "Startplatz " + sp.buchstabe) + "</div>" + inhalt + "</article>";
    }).join("");
    return kopf + info + box("Startplätze A–Z", "<div class=\"startplatz-raster\">" + karten + "</div>", "", " id=\"startplatz-liste\"") + bauBox(); // 0.38.0: Bauauftrag ganz unten
  }

  // ---------- Forschung (Kapitel 3) ----------
  var FO = SS.kern.forschung;
  function forschungFortschritt(a) {
    return "<div class=\"bau-laufend\"><div class=\"bau-zeile\"><b>" + esc(a.name) + " → Stufe " + a.stufe + "</b><span data-live=\"forschung-rest\"></span></div>" +
      "<div class=\"balken\"><div class=\"balken-fuellung forschung\" data-live=\"forschung-balken\"></div></div>" +
      "<div class=\"knopf-reihe\"><span class=\"hinweis\">Fertig: " + F.uhrzeit(a.ende) + "</span><button class=\"knopf klein gefahr\" type=\"button\" data-aktion=\"forschung-abbrechen\">Abbrechen</button></div></div>";
  }
  function forschungBox() {
    var a = zustand.forschungsauftrag, ohne = !(hp().gebaeude.forschungseinrichtung > 0);
    return box("Forschung", (a ? forschungFortschritt(a) :
      "<p class=\"hinweis\">" + (ohne ? "Noch keine Forschungseinrichtung – zuerst unter Gebäude › Anlagen bauen." : "Keine aktuelle Forschung") + "</p>" +
      (seite && seite.id === "forschung" ? "" : "<a class=\"knopf klein\" href=\"" + (ohne ? "#gebaeude/anlagen" : "#forschung") + "\">" + (ohne ? "Forschungseinrichtung bauen" : "Zur Forschung") + "</a>")) +
      schlangeHtml(FO.schlangeAnsicht(zustand), FO.schlangeMax(), "fschlange-entfernen", FO.schlangeWartegrund(zustand), "forschungsschlange", !!a), "", " id=\"forschung-box\"");
  }
  function vorListe(f) {
    var vs = FO.voraussetzungen(zustand, f);
    if (!vs.length) return "<p class=\"vor-liste\"><span class=\"vor ok\">keine Voraussetzungen</span></p>";
    return "<p class=\"vor-liste\"><span class=\"vor-titel\">Voraussetzungen:</span> " + vs.map(function (gr) {
      return "<span class=\"vor-gruppe\">" + gr.alternativen.map(function (x) {
        return "<span class=\"vor " + (x.ok ? "ok" : "fehlt") + "\" title=\"aktuell Stufe " + x.ist + "\">" + (x.ok ? "✔ " : "✘ ") + esc(x.name) + " " + x.stufe + "</span>";
      }).join(" <em>oder</em> ") + "</span>";
    }).join(" ") + "</p>";
  }
  function wirkungZeile(f, n) {
    var w = FO.wirkung(f.id, n);
    return esc(w.text) + (f.wirkung.aktiv ? " <span class=\"wirkt-marke\">wirkt jetzt</span>" : " <span class=\"spaeter-marke\">ab späterem Kapitel</span>");
  }
  function forschungKachel(f) {
    var n = FO.stufe(zustand, f.id), a = zustand.forschungsauftrag, laeuft = a && a.id === f.id, master = FO.istMaster(zustand), zl = FO.ziel(zustand, f.id);
    var vorOk = FO.voraussetzungenOk(zustand, f);
    var fehlt = !vorOk ? FO.voraussetzungen(zustand, f).filter(function (gr) { return !gr.ok; }).map(function (gr) {
      return gr.alternativen.map(function (x) { return esc(x.name) + " " + x.stufe; }).join(" oder ");
    }) : [];
    return "<article class=\"anlage forschung-kachel" + (laeuft ? " im-bau" : "") + (n === 0 ? " stufe-0" : "") + (!vorOk ? " gesperrt" : "") + "\" data-forschung=\"" + f.id + "\">" +
      "<div class=\"anlage-kopf\"><img class=\"anlage-bild\" src=\"" + f.bild + "\" alt=\"\" width=\"72\" height=\"72\"><div class=\"anlage-titel\"><h3>" + f.name + " " + infoKnopf("forschung", f.id, f.name) + "</h3><span class=\"stufe\">Stufe <b>" + n + "</b></span>" +
      (!vorOk ? "<span class=\"sperr-marke\">🔒 " + (master ? "(Master) " : "") + "fehlt: " + fehlt.join(", ") + "</span>" : "") + "</div></div>" +
      "<dl class=\"anlage-werte\"><dt>Kosten Stufe " + zl.stufe + "</dt><dd>" + kostenHtml(zl.kosten) + (master ? " <span class=\"master-marke\">kostenlos</span>" : "") + "</dd>" +
      "<dt>Dauer</dt><dd>" + (master ? "sofort <span class=\"master-marke\">Master</span>" : F.dauer(zl.dauer)) + "</dd></dl>" +
      (laeuft ? forschungFortschritt(a) : "") + "<div class=\"bau-aktion\"><button class=\"knopf primaer\" type=\"button\" data-aktion=\"forschen\" data-id=\"" + f.id + "\">" +
      (a || (zustand.forschungsschlange || []).length ? "Einreihen → Stufe " + FO.geplanteStufe(zustand, f.id) : (master ? "Sofort erforschen → " : "Forschen → Stufe ") + zl.stufe) + "</button><span class=\"grund hinweis\"></span></div>" +
      "</article>";
  }
  function seiteForschung() {
    var p = hp(), stE = p.gebaeude.forschungseinrichtung || 0, master = FO.istMaster(zustand);
    var einrichtung = box("Forschungseinrichtung", stE > 0 ?
      "<dl class=\"werte\"><dt>Stufe</dt><dd id=\"forschung-einrichtung-stufe\">" + stE + "</dd><dt>Forschungszeit</dt><dd>÷ " + (1 + FO.einrichtungStufe(zustand)) + " (1 + Stufe)</dd>" +
      "<dt>Erforschte Stufen</dt><dd>" + D.forschungIds.reduce(function (s, id) { return s + FO.stufe(zustand, id); }, 0) + "</dd><dt>Punkte</dt><dd data-live=\"punkte\"></dd></dl>" +
      "<p class=\"hinweis\">Roboterforschung verkürzt Bauzeiten, nicht die Forschung. Während einer Forschung kann die Einrichtung nicht ausgebaut werden.</p>"
      : "<p class=\"forschung-fehlt\" id=\"forschung-hinweis\"><b>Forschungseinrichtung bauen</b> – alle Forschungen finden in der Forschungseinrichtung statt (Stufe 1 nötig).</p>" +
      "<a class=\"knopf primaer\" href=\"#gebaeude/anlagen\" id=\"knopf-zur-einrichtung\">Zu den Anlagen</a>", "", " id=\"einrichtung-box\"");
    var ausgeblendet = 0;
    var gruppen = D.forschungGruppen.map(function (gr) {
      var liste = D.forschung.filter(function (f) { return f.gruppe === gr.id; });
      var sicht = liste.filter(function (f) { return FO.sichtbar(zustand, f); });
      ausgeblendet += liste.length - sicht.length;
      if (!sicht.length) return "";
      return box(gr.name, "<div class=\"anlagen-raster\">" + sicht.map(forschungKachel).join("") + "</div>", "<span class=\"box-zahl\">" + sicht.length + "/" + liste.length + "</span>", " data-gruppe=\"" + gr.id + "\"");
    }).join("");
    var hinweis = ausgeblendet ? "<p class=\"hinweis\" id=\"forschung-ausgeblendet\">" + ausgeblendet + " weitere Forschung" + (ausgeblendet === 1 ? " ist" : "en sind") + " noch ausgeblendet – sie erscheinen, sobald mindestens eine ihrer Voraussetzungen erfüllt ist. <span class=\"annahme-marke\">Annahme</span></p>"
      : (master ? "<p class=\"hinweis\">Master: alle Forschungen sichtbar, Voraussetzungen werden ignoriert.</p>" : "");
    return hinweis + (stE > 0 ? "" : einrichtung) + gruppen + forschungBox();
  }

  // ---------- 0.37.x Retro-Ansicht: Seiten im Retro-Rahmen ----------
  /** Übersicht/Einstellungen eigene Retro-Tabellen; alle anderen umgestellten Seiten = dieselben Bausteine (gleiche IDs, Knöpfe,
   *  data-aktion, Tutorial-Ziele) im Retro-Stil (.retro-skin), Gebäude als Liste statt Planetenkarte, Weltraum als Systemtabelle. */
  function retroSeite(id, m) {
    if (id === "uebersicht") return seite.teile[0] === "einstellungen" ? RU().einstellungen() : RU().uebersicht();
    var titel = m.name, inner;
    if (id === "gebaeude") { if (seite.teile[1] === "raumflughafen") { titel = "Raumflughafen – Startplätze"; inner = retroGebaeudeTabs("startplaetze") + seiteRaumflughafen(); } else inner = seiteGebaeudeRetro(); }
    else inner = id === "rohstoffe" ? seiteRohstoffe() : id === "forschung" ? seiteForschung() : id === "werft" ? WU().seite({ liste: true }) : id === "verteidigung" ? VU().seite({ liste: true }) : id === "flotte" ? FU().seite() :
      id === "weltraum" ? WRU().seite() : id === "rangliste" ? RLU().seite() : id === "nachrichten" ? NU().seite() : id === "missionen" ? MI().seite() : seitePlatzhalter(m);
    return "<div class=\"retro-seite retro-skin\" id=\"retro-" + id + "\"><table class=\"rt rt-titel\"><tr><th>" + esc(titel) + "</th></tr></table>" + inner + "</div>";
  }
  /** Reiter-Rahmen der Retro-Gebäudeseite: Produktion | Anlagen | Startplätze – auf allen drei Reitern identisch (aktiv = tab). */
  function retroGebaeudeTabs(aktiv) {
    return "<nav class=\"gebaeude-tabs retro-tabs\" aria-label=\"Gebäude-Bereich\">" + ["produktion", "anlagen"].map(function (t) {
      return "<a href=\"#gebaeude/" + t + "\" data-tab=\"" + t + "\" class=\"" + (t === aktiv ? "aktiv" : "") + "\"" + (t === aktiv ? " aria-current=\"page\"" : "") + ">" + (t === "produktion" ? "Produktion" : "Anlagen") + "</a>";
    }).join("") + "<a href=\"#gebaeude/anlagen/raumflughafen\" data-retro=\"startplaetze\" class=\"" + (aktiv === "startplaetze" ? "aktiv" : "") + "\"" + (aktiv === "startplaetze" ? " aria-current=\"page\"" : "") + ">Startplätze</a></nav>";
  }
  /** Gebäude in Retro: Reiter Produktion | Anlagen (+ Startplätze), Bauauftrag/Warteschlange, Tabellen, alle Gebäude als Liste. */
  function seiteGebaeudeRetro() {
    var tab = gebaeudeTab(), p = hp(), ids = KARTE.ids(tab);
    var tabs = retroGebaeudeTabs(tab);
    var liste = "<div class=\"retro-liste\" id=\"gebaeude-liste-" + tab + "\">" + D.gebaeude.filter(function (d) { return ids.indexOf(d.id) >= 0; }).map(anlageKachel).join("") + (tab === "produktion" ? satellitKachel() : "") + "</div>";
    // 0.38.0: Reiter → Gebäudeliste → (Planet) → Bauauftrag/Warteschlange ganz unten; Rohstoff-Tabellen siehe Seite „Rohstoffe“
    return tabs + liste + (tab === "produktion" ? "" : planetBox(p)) + bauBox();
  }

  // Alle übrigen Menüseiten: nur Titel + neutraler Platzhalter (Inhalt kommt in eigenen Kapiteln)
  function seitePlatzhalter(m) {
    return box(m.name, "<div class=\"platzhalter\"><p class=\"gross\">" + esc(D.PLATZHALTER_TEXT) + "</p></div>");
  }


  // ---------- Info-Fenster (ⓘ) wie bei OGame: Beschreibung + Tabelle der nächsten Stufen ----------
  var info = { knopf: null, angeheftet: false, zu: null };
  var INFO_STUFEN = 5; // aktuelle + nächste 5 Stufen
  function kostenKurz(k) {
    return "<span class=\"kosten-kurz\">" + Object.keys(k).filter(function (id) { return k[id] > 0; }).map(function (id) {
      return "<span title=\"" + rName(id) + "\">" + icon(D.rohstoffNachId(id), "rs-icon mini") + F.kurz(k[id]) + "</span>";
    }).join(" ") + "</span>";
  }
  function diffText(neu, alt, einheit) {
    var d = neu - alt;
    return Math.abs(d) < 1e-9 ? "–" : "<span class=\"" + (d > 0 ? "plus" : "negativ") + "\">" + (d > 0 ? "+" : "−") + zahlFein(Math.abs(d)) + (einheit || "") + "</span>";
  }
  function infoGebaeude(d) {
    var p = hp(), n = p.gebaeude[d.id] || 0, max = D.maxStufe(d), wa = P.wachstum, Bau = SS.kern.bau, master = Bau.istMaster(zustand);
    var spalten = [], werte = [];
    // Spalten je Gebäudetyp: [Titel, Funktion(stufe) → Zahl | Text, Einheit für Differenz]
    if (d.erzeugt) spalten.push({ t: "Ertrag/h", f: function (s) { return wa(d.erzeugt.basis, s); }, diff: "/h" });
    if (d.werk) {
      spalten.push({ t: rName(d.werk.ausgabe) + "/h", f: function (s) { return wa(d.werk.basis, s); }, diff: "/h" });
      spalten.push({ t: "Verbrauch/h", f: function (s) { var e = wa(d.werk.basis, s); return Object.keys(d.werk.input).map(function (id) { return F.kurz(d.werk.input[id] * e) + " " + rName(id); }).join(", ") || "–"; } });
    }
    if (d.stromErzeugt) spalten.push({ t: "Strom", f: function (s) { return wa(d.stromErzeugt, s) * FO.energieFaktor(zustand); }, diff: "" });
    if (d.verbrauch) spalten.push({ t: "Rohöl/h", f: function (s) { return -wa(d.verbrauch.rohoel, s); }, diff: "/h" });
    if (d.stromBedarf) spalten.push({ t: "Strombedarf", f: function (s) { return -wa(d.stromBedarf, s); }, diff: "" });
    if (d.fund) spalten.push({ t: "Fundgröße / 24 Std.", f: function (s) { if (!s) return "–"; var b = SS.kern.geologie.fundBereich(s); return F.zahl(b[0]) + "–" + F.zahl(b[1]); } });
    if (d.forschungszeit) spalten.push({ t: "Forschungszeit", f: function (s) { return "×" + F.rate(Math.round(100 / (1 + s)) / 100); } });
    var kopf = "<tr><th class=\"z\">Stufe</th>" + spalten.map(function (c) { return "<th class=\"z\">" + c.t + "</th>" + (c.diff != null ? "<th class=\"z\">Diff.</th>" : ""); }).join("") + "<th>Kosten</th><th class=\"z\">Bauzeit</th></tr>";
    for (var s = n; s <= Math.min(max, n + INFO_STUFEN); s++) werte.push(s);
    var zeilen = werte.map(function (st) {
      var k = st > 0 ? Bau.gebaeudeKosten(d, st) : null;
      return "<tr" + (st === n ? " class=\"aktuell\"" : "") + "><td class=\"z\">" + st + (st === n ? " <small>aktuell</small>" : "") + "</td>" + spalten.map(function (c) {
        var v = c.f(st), txt = typeof v === "number" ? (v < 0 ? "−" : "") + zahlFein(Math.abs(v)) : v;
        return "<td class=\"z\">" + txt + "</td>" + (c.diff != null ? "<td class=\"z\">" + (st === n ? "–" : diffText(c.f(st), c.f(n), c.diff)) + "</td>" : "");
      }).join("") + "<td>" + (st === n || !k ? "–" : kostenKurz(k)) + "</td><td class=\"z\">" + (st === n || !k ? "–" : master ? "sofort" : F.dauer(Bau.bauzeitMs(k, zustand))) + "</td></tr>";
    }).join("");
    var hinweis = "Werte bei 100 % Leistung und ausreichend Strom; Differenz zur aktuellen Stufe.";
    if (d.fund) hinweis = "Fundgröße zufällig im Bereich der Stufe; Stufe 1–2 fest, ab Stufe 3 je Stufe ×1,25 (Annahme).";
    var sperre = Bau.gebaeudeSperre(zustand, d);
    return { titel: d.name + " · Stufe " + n + maxText(max), text: d.info || d.beschreibung, extra: sperre ? "<p class=\"gesperrt\">🔒 " + esc(sperre) + "</p>" : "", kopf: kopf, zeilen: zeilen, hinweis: hinweis, bild: d.bild };
  }
  function infoStartplatz(b) {
    var p = hp(), Bau = SS.kern.bau, K = B.STARTPLAETZE, n = Bau.startplatzStufe(p, b), master = Bau.istMaster(zustand);
    var gesamt = Bau.kapazitaet(p), alt = Bau.kapazitaetBuchstabe(b, n), st = Bau.startplatzStatus(zustand, p, b);
    var kopf = "<tr><th class=\"z\">Stufe</th><th class=\"z\">Kapazität " + b + "</th><th class=\"z\">Diff.</th><th class=\"z\">Gesamt</th><th>Kosten</th><th class=\"z\">Bauzeit</th></tr>";
    var zeilen = "";
    for (var s = n; s <= Math.min(K.STUFE_MAX, n + INFO_STUFEN); s++) {
      var kap = Bau.kapazitaetBuchstabe(b, s), k = s > 0 ? Bau.startplatzKosten(b, s) : null;
      zeilen += "<tr" + (s === n ? " class=\"aktuell\"" : "") + "><td class=\"z\">" + s + (s === n ? " <small>aktuell</small>" : "") + "</td><td class=\"z\">" + F.zahl(kap) + "</td><td class=\"z\">" + (s === n ? "–" : diffText(kap, alt, "")) +
        "</td><td class=\"z\">" + F.zahl(gesamt - alt + kap) + "</td><td>" + (s === n || !k ? "–" : kostenKurz(k)) + "</td><td class=\"z\">" + (s === n || !k ? "–" : master ? "sofort" : F.dauer(Bau.startplatzBauzeitMs(k, zustand))) + "</td></tr>";
    }
    var i = D.startplatzBuchstaben.indexOf(b);
    var vor = "Voraussetzung: " + (i > 0 ? D.startplatzBuchstaben[i - 1] + " Stufe " + K.VORGAENGER_STUFE + " und " : "") + F.zahl(K.FREISCHALT_PUNKTE[i]) + " Punkte" + (st.frei ? " ✔" : " – " + esc(st.grund || "") + (master ? " (Master ignoriert die Sperre)" : ""));
    return { titel: "Startplatz " + b + " · Stufe " + n + " / " + K.STUFE_MAX, text: "Kapazität = Anzahl Schiffe, die gleichzeitig vom Planeten starten können (Größe egal). Je Stufe +" + F.zahl(K.KAPAZITAET_JE_STUFE[i]) + " Schiffe.",
      extra: "<p class=\"hinweis\">" + vor + "</p>", kopf: kopf, zeilen: zeilen, hinweis: "Gesamt = Kapazität aller Startplätze des Planeten nach diesem Ausbau.", bild: D.gebaeudeNachId("raumflughafen").bild };
  }
  function infoForschung(f) {
    var n = FO.stufe(zustand, f.id), master = FO.istMaster(zustand), w0 = FO.wirkung(f.id, n).wert, zeilen = "";
    var kopf = "<tr><th class=\"z\">Stufe</th><th>Wirkung</th><th class=\"z\">Diff.</th><th>Kosten</th><th class=\"z\">Dauer</th></tr>";
    for (var s = n; s <= n + INFO_STUFEN; s++) {
      var w = FO.wirkung(f.id, s), k = s > 0 ? FO.kosten(f, s) : null, d = w.wert - w0, diff;
      if (s === n || Math.abs(d) < 1e-12) diff = "–";
      else if (f.wirkung.typ === "bauzeit") diff = "<span class=\"plus\">÷ " + (Math.round(w0 / w.wert * 100) / 100).toLocaleString("de-DE") + "</span>";
      else diff = "<span class=\"plus\">+" + F.zahl(d) + (f.wirkung.typ === "prozent" ? " %" : "") + "</span>";
      zeilen += "<tr" + (s === n ? " class=\"aktuell\"" : "") + "><td class=\"z\">" + s + (s === n ? " <small>aktuell</small>" : "") + "</td><td>" + esc(w.text) + "</td><td class=\"z\">" + diff + "</td><td>" +
        (s === n || !k ? "–" : kostenKurz(k)) + "</td><td class=\"z\">" + (s === n || !k ? "–" : master ? "sofort" : F.dauer(FO.dauerMs(zustand, k))) + "</td></tr>";
    }
    var vs = FO.voraussetzungen(zustand, f);
    var vor = vs.length ? "Voraussetzungen: " + vs.map(function (gr) { return gr.alternativen.map(function (x) { return (x.ok ? "✔ " : "✘ ") + esc(x.name) + " " + x.stufe; }).join(" oder "); }).join(", ") : "Keine Voraussetzungen.";
    return { titel: f.name + " · Stufe " + n, text: f.info, extra: "<p class=\"hinweis\">" + vor + (f.wirkung.aktiv ? " · <b>wirkt jetzt</b>" : " · Wirkung wird in einem späteren Kapitel angewendet") + "</p>",
      kopf: kopf, zeilen: zeilen, hinweis: "Dauer mit Forschungseinrichtung Stufe " + (hp().gebaeude.forschungseinrichtung || 0) + " (Zeit ÷ (1 + Stufe)); Roboterforschung wirkt nicht auf Forschung.", bild: f.bild };
  }
  function infoSeiteGebaeude() {
    var p = hp(), u = P.uebersicht(zustand, p), nf = SS.kern.geologie.naechsterFund(p);
    var zeilen = "<tr><td>Punkte</td><td class=\"z\">" + F.zahl(zustand.punkte) + "</td></tr>" +
      "<tr><td>Strom (Erzeugung / Bedarf)</td><td class=\"z\">" + F.zahl(u.strom.erzeugung) + " / " + F.zahl(u.strom.bedarf) + " (" + Math.round(u.strom.faktor * 100) + " %)</td></tr>" +
      "<tr><td>Rohölvorkommen</td><td class=\"z\">" + F.zahl(p.rohoelVorkommen) + "</td></tr>" +
      "<tr><td>Nächster Geologie-Fund</td><td class=\"z\">" + (nf != null ? F.dauer(Math.max(0, nf - jetzt())) : "–") + "</td></tr>" +
      "<tr><td>Startplätze</td><td class=\"z\">" + p.startplaetze.filter(function (s) { return s.stufe > 0; }).length + " / " + B.STARTPLAETZE.MAX_ANZAHL + " (Kap. " + F.zahl(SS.kern.bau.kapazitaet(p)) + ")</td></tr>" +
      "<tr><td>Solarsatelliten</td><td class=\"z\">" + F.zahl(p.solarsatelliten || 0) + " (Bau in der Werft)</td></tr>";
    return { titel: "Gebäude & Planet · " + esc(aktivInfo().name),
      text: "Pro Planet läuft immer ein Bauauftrag gleichzeitig. Bis zu " + SS.kern.bau.schlangeMax() + " weitere Aufträge können in die Warteschlange eingereiht werden (auch ohne genug Rohstoffe).",
      extra: "<p class=\"hinweis\">1 Punkt je 1.000 verbaute Rohstoffe. Solarsatelliten liefern Strom und werden in der <a href=\"#werft\">Werft</a> gebaut.</p>",
      kopf: "<tr><th>Kennzahl</th><th class=\"z\">Wert</th></tr>", zeilen: zeilen,
      hinweis: "Tippe das ⓘ an einem Gebäude für Stufen-Tabellen, Kosten und genaue Erträge.", bild: "assets/menue/gebaeude.webp" };
  }
  function infoSeiteForschung() {
    var p = hp(), stE = p.gebaeude.forschungseinrichtung || 0;
    var zeilen = "<tr><td>Forschungseinrichtung</td><td class=\"z\">Stufe " + stE + "</td></tr>" +
      "<tr><td>Forschungszeit-Faktor</td><td class=\"z\">÷ " + (1 + FO.einrichtungStufe(zustand)) + " (1 + Stufe)</td></tr>" +
      "<tr><td>Erforschte Stufen</td><td class=\"z\">" + D.forschungIds.reduce(function (s, id) { return s + FO.stufe(zustand, id); }, 0) + "</td></tr>" +
      "<tr><td>Warteschlange</td><td class=\"z\">max. " + FO.schlangeMax() + " Plätze</td></tr>";
    return { titel: "Forschungseinrichtung · Stufe " + stE,
      text: "Es läuft immer genau eine Forschung gleichzeitig – unabhängig vom Bauauftrag. Während einer laufenden Forschung kann die Forschungseinrichtung nicht ausgebaut werden.",
      extra: "<p class=\"hinweis\">Roboterforschung verkürzt Bauzeiten von Gebäuden, Schiffen und Verteidigung, nicht jedoch die Forschungsdauer.</p>",
      kopf: "<tr><th>Kennzahl</th><th class=\"z\">Wert</th></tr>", zeilen: zeilen,
      hinweis: "Tippe das ⓘ an einer Forschung für Wirkungen, Stufen-Tabellen und Voraussetzungen.", bild: D.gebaeudeNachId("forschungseinrichtung").bild };
  }
  function infoSeite(id) {
    if (id === "gebaeude") return infoSeiteGebaeude();
    if (id === "forschung") return infoSeiteForschung();
    if (id === "werft") return WU().seiteInfo();
    if (id === "verteidigung") return VU().seiteInfo();
    if (id === "flotte") return FU().seiteInfo();
    return null;
  }
  function zeigeInfo(knopf, angeheftet) {
    var teile = (knopf.getAttribute("data-info") || "").split(":"), art = teile[0], id = teile[1], d;
    var inh = art === "seite" ? infoSeite(id) : art === "startplatz" ? infoStartplatz(id) : art === "forschung" ? (D.forschungNachId(id) ? infoForschung(D.forschungNachId(id)) : null) :
      art === "schiff" ? (D.schiffNachId(id) ? WU().info(D.schiffNachId(id)) : null) : art === "verteidigung" ? (D.verteidigungNachId(id) ? VU().info(D.verteidigungNachId(id)) : null) : (d = D.gebaeudeNachId(id)) ? infoGebaeude(d) : null;
    if (!inh || !zustand) return;
    var f = $("infofenster");
    f.innerHTML = "<div class=\"info-kopf\"><img src=\"" + inh.bild + "\" alt=\"\" width=\"40\" height=\"40\"><h3>" + esc(inh.titel) + "</h3>" +
      "<button class=\"info-zu\" type=\"button\" data-aktion=\"info-zu\" aria-label=\"Schließen\">×</button></div>" +
      "<p class=\"info-text\">" + esc(inh.text) + "</p>" + inh.extra +
      "<div class=\"info-tabelle\"><table class=\"tabelle eng\"><thead>" + inh.kopf + "</thead><tbody>" + inh.zeilen + "</tbody></table></div>" +
      "<p class=\"hinweis\">" + inh.hinweis + "</p>";
    f.classList.toggle("angeheftet", !!angeheftet);
    f.hidden = false;
    if (info.knopf) info.knopf.classList.remove("offen");
    info.knopf = knopf; info.angeheftet = !!angeheftet;
    knopf.classList.add("offen");
    positioniereInfo();
  }
  function positioniereInfo() {
    var f = $("infofenster"), k = info.knopf;
    if (!k || f.hidden) return;
    if (!document.body.contains(k)) { schliesseInfo(); return; }
    var vw = document.documentElement.clientWidth, vh = window.innerHeight, rand = 8;
    f.style.maxWidth = (vw - 2 * rand) + "px";
    f.style.maxHeight = (vh - 2 * rand) + "px";
    f.style.left = "0px"; f.style.top = "0px";
    var r = k.getBoundingClientRect(), w = f.offsetWidth, h = f.offsetHeight;
    var links = Math.min(Math.max(rand, r.left + r.width / 2 - w / 2), vw - w - rand);
    var oben = r.bottom + 6;
    if (oben + h > vh - rand) oben = r.top - h - 6;          // passt nicht darunter → darüber
    if (oben < rand) { // weder darunter noch darüber → seitlich neben den Knopf, damit er frei bleibt
      oben = Math.max(rand, Math.min(vh - h - rand, r.top + r.height / 2 - h / 2));
      if (r.left - w - 6 >= rand) links = r.left - w - 6; else if (r.right + 6 + w <= vw - rand) links = r.right + 6;
    }
    f.style.left = Math.round(links) + "px"; f.style.top = Math.round(oben) + "px";
  }
  function schliesseInfo() {
    var f = $("infofenster");
    if (!f) return;
    clearTimeout(info.zu);
    f.hidden = true;
    if (info.knopf) info.knopf.classList.remove("offen");
    info.knopf = null; info.angeheftet = false;
  }

  // ---------- Live-Werte (jeder Tick) ----------
  function aktualisiereLive() {
    nachrichtenBadge();
    if (!zustand) return;
    var u = P.uebersicht(zustand, hp()), p = hp(), a = p.bauauftrag, fa = zustand.forschungsauftrag, t = jetzt(), Bau = SS.kern.bau;
    var vz = function (n) { return (n > 1e-9 ? "+" : n < -1e-9 ? "−" : "") + zahlFein(Math.abs(n)); };
    Array.prototype.forEach.call(document.querySelectorAll("#bildschirm-spiel [data-live]"), function (el) {
      var k = el.getAttribute("data-live").split(":"), art = k[0], id = k[1];
      var wert = id ? SS.kern.bau.lager(zustand, p)[id] : 0, gi = id && u.gebaeude[id];
      var text;
      if (art.indexOf("vert-") === 0) { var vl = VU().live(el, art, id, t); if (vl === null || vl === undefined) return; if (el.textContent !== vl) el.textContent = vl; return; }
      if (art.indexOf("flug-") === 0) { var fl = FU().live(el, art, id, t); if (fl === null || fl === undefined) return; if (el.textContent !== fl) el.textContent = fl; return; }
      if (art.indexOf("ue-") === 0) { var ul = UE().live(el, art, id, t); if (ul === null || ul === undefined) return; if (el.textContent !== ul) el.textContent = ul; return; }
      if (art.indexOf("werft-") === 0) { var wl = WU().live(el, art, id, t); if (wl === null || wl === undefined) return; if (el.textContent !== wl) el.textContent = wl; return; }
      switch (art) {
        case "bestand-kurz": text = F.kurz(wert); break;
        case "rate-kurz": text = Math.abs(u.netto[id]) > 1e-9 ? vz(u.netto[id]) + "/h" : "–"; el.classList.toggle("negativ", u.netto[id] < -1e-9); break;
        case "strom-kurz": text = F.kurz(u.strom.erzeugung) + " / " + F.kurz(u.strom.bedarf); var rsEl = el.closest(".rs, [data-rohstoff]"); if (rsEl) rsEl.classList.toggle("mangel", u.strom.bilanz < -1e-9); break;
        case "strom-rate": text = u.strom.faktor < 1 ? "Faktor " + Math.round(u.strom.faktor * 100) + " %" : "Bilanz " + vz(u.strom.bilanz); el.classList.toggle("negativ", u.strom.faktor < 1); break;
        case "bestand": text = wert > 0 && wert < 10 ? F.rate(Math.floor(wert * 100) / 100) : F.zahl(wert); break;
        case "prod": text = zahlFein(u.produktion[id]); break;
        case "verb": text = zahlFein(u.verbrauch[id]); break;
        case "netto": text = vz(u.netto[id]); el.classList.toggle("negativ", u.netto[id] < -1e-9); break;
        case "strom-erzeugung": text = F.zahl(u.strom.erzeugung); break;
        case "strom-bedarf": text = F.zahl(u.strom.bedarf); break;
        case "strom-bilanz": text = vz(u.strom.bilanz) + " (" + F.zahl(u.strom.erzeugung) + " / " + F.zahl(u.strom.bedarf) + ")"; el.classList.toggle("negativ", u.strom.bilanz < -1e-9); break;
        case "strom-faktor": text = Math.round(u.strom.faktor * 100) + " %"; el.classList.toggle("negativ", u.strom.faktor < 1); break;
        case "strom-balken": el.style.width = Math.round(u.strom.faktor * 100) + "%"; el.classList.toggle("mangel", u.strom.faktor < 1); return;
        case "ge": text = id === "grund" ? leistungText(p.istHauptplanet ? B.GRUNDPRODUKTION_HAUPTPLANET : {}, "+") : (gi ? leistungText(gi.erzeugt, "+") : "–"); break;
        case "gv": text = gi ? leistungText(gi.verbraucht, "−") : "–"; break;
        case "gs": text = id === "solarsatellit" ? vz(u.satelliten.strom) : (gi && gi.strom ? vz(gi.strom) : "–"); break;
        case "gf": text = gi ? Math.round(gi.faktor * 100) + " %" : "–"; break;
        case "punkte": text = F.zahl(zustand.punkte); break;
        case "retro-bestand": text = wert >= 1e9 ? F.kurz(wert) : F.zahl(wert); break; // 0.37.0
        case "retro-uhr": text = SS.ui.ansicht.serverzeit(t); break;
        case "kapazitaet": text = F.zahl(Bau.kapazitaet(p)); break;
        case "vorkommen": text = F.zahl(p.rohoelVorkommen); el.classList.toggle("negativ", p.rohoelVorkommen <= 0); break;
        case "foerderung": text = (u.foerderung > 0 ? "+" + zahlFein(u.foerderung) : "0") + " Rohöl/h" + (p.gebaeude.bohrstation > 0 ? "" : " (keine Bohrstation)") + (p.rohoelVorkommen <= 0 && p.gebaeude.bohrstation > 0 ? " – Vorkommen leer" : ""); break;
        case "reichweite": text = u.foerderung > 1e-9 ? "≈ " + F.dauer(p.rohoelVorkommen / u.foerderung * P.MS_PRO_STUNDE) : "–"; break;
        case "geo-countdown":
          var nf = SS.kern.geologie.naechsterFund(p);
          text = nf != null ? F.dauer(Math.max(0, nf - t)) : "– (Geologiestation bauen)"; break;
        case "bau-rest": text = a ? "noch " + F.dauer(Math.max(0, a.ende - t)) : ""; break;
        case "bau-uhr": text = a ? uhr(a.ende - t) : ""; break;
        case "schlange-uhr": text = "≈ " + uhr(schlangeRest(p, Number(id), t)); break;
        case "forschung-rest": text = fa ? "noch " + F.dauer(Math.max(0, fa.ende - t)) : ""; break;
        case "forschung-balken": el.style.width = fa ? Math.min(100, Math.max(0, (t - fa.start) / Math.max(1, fa.ende - fa.start) * 100)).toFixed(1) + "%" : "0%"; return;
        case "bau-balken": el.style.width = a ? Math.min(100, Math.max(0, (t - a.start) / (a.ende - a.start) * 100)).toFixed(1) + "%" : "0%"; return;
        case "offline": text = F.dauer(zustand.statistik.offlineMsGesamt); break;
        case "speicherinfo":
          text = (zustand.zeit.zuletztGespeichert ? "Zuletzt gespeichert: " + F.uhrzeit(zustand.zeit.zuletztGespeichert) : "Noch nicht gespeichert") +
            " · Autospeichern alle " + Math.round(B.AUTOSPEICHERN_MS / 1000) + " s" + (window.__speicherFluechtig ? " · ACHTUNG: Browser erlaubt kein dauerhaftes Speichern" : "");
          break;
        default: return;
      }
      if (el.textContent !== text) el.textContent = text;
    });
    // Kosten rot markieren, Bau-Knöpfe mit Grund (de)aktivieren
    Array.prototype.forEach.call(document.querySelectorAll("#inhalt [data-kosten]"), function (el) {
      var k = el.getAttribute("data-kosten").split(":");
      el.classList.toggle("fehlt", !Bau.istMaster(zustand) && (SS.kern.bau.lager(zustand, hp())[k[0]] || 0) + 1e-9 < Number(k[1]));
    });
    Array.prototype.forEach.call(document.querySelectorAll("#inhalt button[data-aktion=\"bauen\"]"), function (b) {
      var au = auftragAus(b), pr = Bau.pruefe(zustand, p, au), modus = b.getAttribute("data-modus");
      if (modus === "sofort") { // 0.25.0 Karten-Popup: „Ausbauen“ nur, wenn der Bau sofort startet
        var sofort = pr.ok && !(p.bauschlange || []).length;
        if (b.disabled !== !sofort) b.disabled = !sofort;
        b.title = sofort ? "" : (pr.ok ? "Warteschlange ist nicht leer – bitte einreihen." : pr.grund);
        return;
      }
      if (!pr.ok) { var e = Bau.pruefeEinreihen(zustand, p, au); pr = e.ok ? { ok: true, grund: (p.bauauftrag || (p.bauschlange || []).length ? "" : (pr.fehlend ? "Wird eingereiht – startet, sobald die Rohstoffe reichen. " : "Wird eingereiht – startet, sobald möglich. ") + pr.grund) } : e; }
      if (b.disabled !== !pr.ok) b.disabled = !pr.ok;
      var g = b.parentNode.querySelector(".grund");
      if (g && g.textContent !== pr.grund) g.textContent = pr.grund;
    });
    forschKnoepfe();
    werftKnoepfe();
    defKnoepfe();
    karteLive();
  }
  /** Geschätzte Restzeit bis Eintrag i der Bau-Warteschlange fertig ist (ohne Wartezeit auf Rohstoffe). */
  function schlangeRest(p, i, t) {
    var Bau = SS.kern.bau, a = p.bauauftrag, rest = a ? Math.max(0, a.ende - t) : 0;
    if (Bau.istMaster(zustand)) return rest;
    Bau.schlangeAnsicht(zustand, p).slice(0, i + 1).forEach(function (q) { rest += q.art === "startplatz" ? Bau.startplatzBauzeitMs(q.kosten, zustand) : Bau.bauzeitMs(q.kosten, zustand); });
    return rest;
  }
  function mengeFuer(id) {
    var inp = document.querySelector("#inhalt input[data-menge=\"" + id + "\"]");
    return inp ? Math.floor(Number(inp.value)) : 1;
  }
  function werftKnoepfe() {
    Array.prototype.forEach.call(document.querySelectorAll("#inhalt button[data-aktion=\"schiff-bauen\"]"), function (b) {
      var id = b.getAttribute("data-id"), pr = SS.kern.werft.pruefe(zustand, hp(), id, mengeFuer(id));
      if (b.disabled !== !pr.ok) b.disabled = !pr.ok;
      var wk = b.closest(".wh-karte"), g = wk ? wk.querySelector(".grund") : b.parentNode.querySelector(".grund"); // 0.40.0: Hangar-Glaskarte
      if (g && g.textContent !== pr.grund) g.textContent = pr.grund;
      if (wk) { var ti = pr.ok ? "" : pr.grund; if (b.title !== ti) b.title = ti; }
      var n = document.querySelector("[data-schiff-anzahl=\"" + id + "\"]"), an = F.zahl(SS.kern.werft.anzahl(hp(), id));
      if (n && n.textContent !== an) n.textContent = an;
      var k = document.querySelector("article[data-schiff=\"" + id + "\"] img.schiff-bild"), sd = SS.DATEN.schiffNachId(id);
      if (k && sd) { var src = SS.DATEN.schiffBild(sd, SS.kern.werft.anzahl(hp(), id)); if (k.getAttribute("src") !== src) k.setAttribute("src", src); }
    });
  }
  function defMenge(id) {
    var inp = document.querySelector("#inhalt input[data-def-menge=\"" + id + "\"]");
    return inp ? Math.floor(Number(inp.value)) : 1;
  }
  function defKnoepfe() {
    var VT = SS.kern.verteidigung;
    Array.prototype.forEach.call(document.querySelectorAll("#inhalt button[data-aktion=\"def-bauen\"]"), function (b) {
      var id = b.getAttribute("data-id"), pr = VT.pruefe(zustand, hp(), id, defMenge(id));
      if (b.disabled !== !pr.ok) b.disabled = !pr.ok;
      var wk = b.closest(".wh-karte"), g = wk ? wk.querySelector(".grund") : b.parentNode.querySelector(".grund");
      if (g && g.textContent !== pr.grund) g.textContent = pr.grund;
      if (wk) { var ti = pr.ok ? "" : pr.grund; if (b.title !== ti) b.title = ti; }
      var n = document.querySelector("[data-def-anzahl=\"" + id + "\"]"), an = F.zahl(VT.anzahl(hp(), id));
      if (n && n.textContent !== an) n.textContent = an;
    });
  }
  function defHangarKosten(id) {
    var k = document.querySelector("#inhalt [data-def-kosten-fuer=\"" + id + "\"]"), d = D.verteidigungNachId(id);
    if (!k || !d) return;
    var m = Math.max(1, defMenge(id) || 1), ko = {};
    Object.keys(d.kosten).forEach(function (r) { ko[r] = d.kosten[r] * m; });
    k.innerHTML = kostenHtml(ko) + (SS.kern.verteidigung.istMaster(zustand) ? " <span class=\"master-marke\">kostenlos</span>" : "");
  }
  function defHangarMarkiere(id, klasse) {
    Array.prototype.forEach.call(document.querySelectorAll("#inhalt [data-hangar-def]"), function (el) { el.classList.toggle(klasse, el.getAttribute("data-hangar-def") === id); });
  }
  function defHangarFokus(id) {
    var inp = document.querySelector("#inhalt .wh-karte input[data-def-menge=\"" + id + "\"]");
    defHangarMarkiere(id, "aktiv");
    if (!inp) {
      var karte = document.querySelector("#inhalt .wh-karte[data-hangar-def=\"" + id + "\"]");
      if (karte) {
        var schmal0 = window.matchMedia && window.matchMedia("(max-width: 1023px)").matches;
        var kopf0 = document.querySelector("header.kopf"), leiste0 = $("hauptleiste"), r0 = karte.getBoundingClientRect();
        var oben0 = kopf0 ? Math.max(0, kopf0.getBoundingClientRect().bottom) + 8 : 8, unten0 = (leiste0 && leiste0.offsetHeight ? leiste0.getBoundingClientRect().top : window.innerHeight) - 8;
        if (r0.top < oben0 || r0.bottom > unten0) window.scrollBy({ top: r0.top - (oben0 + unten0) / 2 + r0.height / 2, behavior: schmal0 ? "smooth" : "auto" });
      }
      return;
    }
    var schmal = window.matchMedia && window.matchMedia("(max-width: 1023px)").matches;
    inp.focus({ preventScroll: true });
    try { inp.select(); } catch (e) { /* number-Felder ohne select() */ }
    var kopf = document.querySelector("header.kopf"), leiste = $("hauptleiste"), r = inp.getBoundingClientRect();
    var oben = kopf ? Math.max(0, kopf.getBoundingClientRect().bottom) + 8 : 8, unten = (leiste && leiste.offsetHeight ? leiste.getBoundingClientRect().top : window.innerHeight) - 8;
    if (r.top < oben || r.bottom > unten) window.scrollBy({ top: r.top - (oben + unten) / 2 + r.height / 2, behavior: schmal ? "smooth" : "auto" });
  }
  function defBauen(b) {
    var id = b.getAttribute("data-id"), menge = defMenge(id);
    P.tick(zustand, jetzt());
    var r = SS.kern.verteidigung.starte(zustand, hp(), id, menge, jetzt());
    if (!r.ok) { meldung(r.grund, "schlecht"); aktualisiereLive(); return; }
    meldung(r.sofort ? "Master: " + F.zahl(menge) + "× " + r.auftrag.name + " sofort gebaut." : F.zahl(menge) + "× " + r.auftrag.name + " in Auftrag gegeben.", "gut");
    speichern(true); route(true);
  }
  function defMax(b) {
    var id = b.getAttribute("data-id"), d = D.verteidigungNachId(id), inp = document.querySelector("#inhalt input[data-def-menge=\"" + id + "\"]"), VT = SS.kern.verteidigung;
    if (!d || !inp) return;
    var n = VT.istMaster(zustand) ? (d.max ? VT.frei(hp(), d) : 1000) : VT.maxBezahlbar(zustand, hp(), d);
    inp.value = Math.max(1, Math.min(n, isFinite(VT.frei(hp(), d)) ? VT.frei(hp(), d) : n));
    defKnoepfe(); defHangarKosten(id);
  }
  function defAbbrechen(b) {
    var i = Number(b.getAttribute("data-index")), a = (hp().verteidigungsauftraege || [])[i];
    if (!a) return;
    dialog("Verteidigungs-Auftrag abbrechen?", "<p><b>" + F.zahl(a.menge) + "× " + esc(a.name) + "</b>: fertige Anlagen bleiben, für die übrigen bekommst du die Rohstoffe voll zurück.</p>", true).then(function (ok) {
      if (!ok) return;
      P.tick(zustand, jetzt());
      var r = SS.kern.verteidigung.abbrechen(zustand, hp(), i, jetzt());
      if (r) meldung("Abgebrochen: " + r.name + " (" + F.zahl(r.erstattet) + " Anlagen erstattet).", "gut");
      speichern(true); route(true);
    });
  }
  function simStart() {
    var aus = $("sim-ausgabe");
    if (!aus) return;
    P.tick(zustand, jetzt());
    aus.innerHTML = VU().simuliere($("sim-schiff").value, $("sim-anzahl").value, $("sim-bergung").checked);
  }
  function schiffBauen(b) {
    var id = b.getAttribute("data-id"), menge = mengeFuer(id);
    P.tick(zustand, jetzt());
    var r = SS.kern.werft.starte(zustand, hp(), id, menge, jetzt());
    if (!r.ok) { meldung(r.grund, "schlecht"); aktualisiereLive(); return; }
    meldung(r.sofort ? "Master: " + F.zahl(menge) + "× " + r.auftrag.name + " sofort gebaut." : F.zahl(menge) + "× " + r.auftrag.name + " in Auftrag gegeben.", "gut");
    speichern(true); route(true);
  }
  /** 0.40.0: Hangar – Kostenvorschau = Kosten je Stück × Menge. */
  function hangarKosten(id) {
    var k = document.querySelector("#inhalt [data-kosten-fuer=\"" + id + "\"]"), s = D.schiffNachId(id);
    if (!k || !s) return;
    var m = Math.max(1, mengeFuer(id) || 1), ko = {};
    Object.keys(s.kosten).forEach(function (r) { ko[r] = s.kosten[r] * m; });
    k.innerHTML = kostenHtml(ko) + (SS.kern.werft.istMaster(zustand) ? " <span class=\"master-marke\">kostenlos</span>" : "");
  }
  /** 0.40.0: Hangar – gewähltes Schiff markieren (Lichtkegel, Plakette, Karte). */
  function hangarMarkiere(id, klasse) {
    Array.prototype.forEach.call(document.querySelectorAll("#inhalt [data-hangar-schiff]"), function (el) { el.classList.toggle(klasse, el.getAttribute("data-hangar-schiff") === id); });
  }
  function hangarFokus(id) {
    var inp = document.querySelector("#inhalt .wh-karte input[data-menge=\"" + id + "\"]");
    hangarMarkiere(id, "aktiv");
    if (!inp) return;
    var schmal = window.matchMedia && window.matchMedia("(max-width: 1023px)").matches;
    inp.focus({ preventScroll: true });
    try { inp.select(); } catch (e) { /* number-Felder ohne select() */ }
    // Feld nicht unter der festen Kopfzeile bzw. der Menüleiste unten verstecken
    var kopf = document.querySelector("header.kopf"), leiste = $("hauptleiste"), r = inp.getBoundingClientRect();
    var oben = kopf ? Math.max(0, kopf.getBoundingClientRect().bottom) + 8 : 8, unten = (leiste && leiste.offsetHeight ? leiste.getBoundingClientRect().top : window.innerHeight) - 8;
    if (r.top < oben || r.bottom > unten) window.scrollBy({ top: r.top - (oben + unten) / 2 + r.height / 2, behavior: schmal ? "smooth" : "auto" });
  }
  function schiffMax(b) {
    var id = b.getAttribute("data-id"), s = D.schiffNachId(id), inp = document.querySelector("#inhalt input[data-menge=\"" + id + "\"]");
    if (!s || !inp) return;
    inp.value = SS.kern.werft.istMaster(zustand) ? 1000 : Math.max(1, SS.kern.werft.maxBezahlbar(zustand, s, hp()));
    werftKnoepfe(); hangarKosten(id);
  }
  function werftAbbrechen(b) {
    var i = Number(b.getAttribute("data-index")), a = (hp().werftauftraege || [])[i];
    if (!a) return;
    dialog("Werft-Auftrag abbrechen?", "<p><b>" + F.zahl(a.menge) + "× " + esc(a.name) + "</b>: bereits fertige Einheiten bleiben, für alle übrigen bekommst du die Rohstoffe voll zurück.</p>", true).then(function (ok) {
      if (!ok) return;
      P.tick(zustand, jetzt());
      var r = SS.kern.werft.abbrechen(zustand, hp(), i, jetzt());
      if (r) meldung("Abgebrochen: " + r.name + " (" + F.zahl(r.erstattet) + " Einheiten erstattet).", "gut");
      speichern(true); route(true);
    });
  }
  /**
   * 0.31.0 (Sandro t116u): „Willkommen zurück“ stark gekürzt – je eine Zeile Gebäude / Forschung (Namen + Stufe),
   * Schiffe/Verteidigung nur als Anzahl, und ob es Kämpfe gab. Details stehen in den Nachrichten.
   */
  function abwesenheitHtml(off, seit) {
    var gruppe = function (art) {
      var m = {}, rf = [];
      off.fertig.forEach(function (a) { if (a.art !== art) return; if (!(a.name in m)) rf.push(a.name); m[a.name] = Math.max(m[a.name] || 0, a.stufe || 0); });
      var teile = rf.map(function (n) { return esc(n) + (m[n] ? " " + m[n] : ""); });
      return teile.length > 4 ? teile.slice(0, 4).join(", ") + " +" + (teile.length - 4) + " weitere" : teile.join(", ");
    };
    var menge = function (art) { return off.fertig.reduce(function (s, a) { return s + (a.art === art ? (a.menge || 0) : 0); }, 0); };
    var geb = gruppe("gebaeude"), fo = gruppe("forschung"), sch = menge("schiff"), vt = menge("verteidigung");
    var kaempfe = (zustand.nachrichten || []).filter(function (n) { return n.kat === "kampf" && (n.zeit || 0) >= seit; }).length;
    var zeile = function (sym, titel, text) { return "<li><span class=\"ab-sym\" aria-hidden=\"true\">" + sym + "</span><b>" + titel + ":</b> <span>" + text + "</span></li>"; };
    var funde = (off.funde || []).length;
    return "<p class=\"ab-weg\">Du warst <b>" + F.dauer(off.abwesendMs) + "</b> weg." + (off.gekappt ? " <small>(Produktion höchstens " + B.OFFLINE_MAX_STUNDEN + " Std.)</small>" : "") + "</p>" +
      "<ul class=\"abwesenheit\" id=\"abwesenheit\">" +
      zeile("🏗", "Gebäude", geb || "nichts fertig") +
      zeile("🔬", "Forschung", fo || "nichts fertig") +
      (sch || vt ? zeile("🚀", "Werft", [sch ? F.zahl(sch) + " Schiffe" : "", vt ? F.zahl(vt) + " Verteidigung" : ""].filter(Boolean).join(" · ")) : "") +
      (funde ? zeile("🛢", "Rohöl", funde + (funde === 1 ? " Rohölfeld" : " Rohölfelder") + " entdeckt") : "") +
      zeile("⚔", "Angriffe", kaempfe ? kaempfe + (kaempfe === 1 ? " Kampfbericht" : " Kampfberichte") : "keine") +
      "</ul><p class=\"hinweis ab-hinweis\">Details stehen in den <a href=\"#nachrichten\">Nachrichten</a>.</p>";
  }
  function fertigText(a) {
    if (a.art === "flotte") return a.text;
    return a.art === "schiff" || a.art === "verteidigung" ? F.zahl(a.menge) + "× " + a.name : a.name + " Stufe " + a.stufe;
  }
  function forschKnoepfe() {
    Array.prototype.forEach.call(document.querySelectorAll("#inhalt button[data-aktion=\"forschen\"]"), function (b) {
      var id = b.getAttribute("data-id"), pr = FO.pruefe(zustand, id, hp());
      if (!pr.ok) { var e = FO.pruefeEinreihen(zustand, id, hp()); pr = e.ok ? { ok: true, grund: (zustand.forschungsauftrag || (zustand.forschungsschlange || []).length ? "" : (pr.fehlend ? "Wird eingereiht – startet, sobald die Rohstoffe reichen. " : "Wird eingereiht – startet, sobald möglich. ") + pr.grund) } : e; }
      if (b.disabled !== !pr.ok) b.disabled = !pr.ok;
      var g = b.parentNode.querySelector(".grund");
      if (g && g.textContent !== pr.grund) g.textContent = pr.grund;
    });
  }
  function auftragAus(b) {
    return { art: b.getAttribute("data-art"), id: b.getAttribute("data-id"), buchstabe: b.getAttribute("data-buchstabe") };
  }

  function bauen(b) {
    var p = hp();
    meldeFertig(P.tick(zustand, jetzt()).fertig);
    var r = SS.kern.bau.beauftragen(zustand, p, auftragAus(b), jetzt());
    if (!r.ok) { meldung(r.grund, "schlecht"); aktualisiereLive(); return; }
    speichern(true);
    baueMenue();
    route(true);
    if (r.eingereiht) meldung("In Warteschlange (Platz " + r.platz + "/" + SS.kern.bau.schlangeMax() + "): Stufe " + r.stufe + (r.gestartet && r.gestartet.length ? " – nächster Auftrag gestartet" : ""), "gut");
    else if (r.sofort) meldung("Sofort fertig (Master): " + r.auftrag.name + " Stufe " + r.auftrag.stufe, "gut");
    else meldung("Bau gestartet: " + r.auftrag.name + " → Stufe " + r.auftrag.stufe + " (" + F.dauer(r.auftrag.ende - r.auftrag.start) + ")", "gut");
  }
  function bauAbbrechen() {
    var a = hp().bauauftrag;
    if (!a) return;
    dialog("Bauauftrag abbrechen?", "<p><b>" + esc(a.name) + " → Stufe " + a.stufe + "</b> wird abgebrochen. Du bekommst alle Rohstoffe zurück.</p>", true).then(function (ok) {
      if (!ok) return;
      P.tick(zustand, jetzt());
      SS.kern.bau.abbrechen(zustand, hp());
      speichern(true); route(true);
      meldung("Bauauftrag abgebrochen – Rohstoffe erstattet.");
    });
  }
  function forschen(b) {
    meldeFertig(P.tick(zustand, jetzt()).fertig);
    var r = FO.beauftragen(zustand, b.getAttribute("data-id"), jetzt(), hp());
    if (!r.ok) { meldung(r.grund, "schlecht"); aktualisiereLive(); return; }
    speichern(true);
    route(true);
    if (r.eingereiht) meldung("Forschung eingereiht (Platz " + r.platz + "/" + FO.schlangeMax() + "): Stufe " + r.stufe, "gut");
    else if (r.sofort) meldung("Sofort erforscht (Master): " + r.auftrag.name + " Stufe " + r.auftrag.stufe, "gut");
    else meldung("Forschung gestartet: " + r.auftrag.name + " → Stufe " + r.auftrag.stufe + " (" + F.dauer(r.auftrag.ende - r.auftrag.start) + ")", "gut");
  }
  function forschungAbbrechen() {
    var a = zustand.forschungsauftrag;
    if (!a) return;
    dialog("Forschung abbrechen?", "<p><b>" + esc(a.name) + " → Stufe " + a.stufe + "</b> wird abgebrochen. Du bekommst alle Rohstoffe zurück.</p>", true).then(function (ok) {
      if (!ok) return;
      P.tick(zustand, jetzt());
      FO.abbrechen(zustand);
      speichern(true); route(true);
      meldung("Forschung abgebrochen – Rohstoffe erstattet.");
    });
  }
  function meldeFunde(liste) {
    if (!liste || !liste.length) return false;
    var summe = liste.reduce(function (s, f) { return s + f.menge; }, 0);
    meldung("Geologie: " + (liste.length === 1 ? "neues Rohölfeld" : liste.length + " Rohölfelder") + " entdeckt (+" + F.zahl(summe) + " Rohöl)", "gut");
    return true;
  }

  // ---------- Master-Modus (Testmodus, je Profil gespeichert) ----------
  function aktualisiereMaster() {
    var an = !!(zustand && SS.kern.bau.istMaster(zustand));
    document.body.classList.toggle("master-an", an);
    $("knopf-master").setAttribute("aria-pressed", an ? "true" : "false");
    $("knopf-master").querySelector(".master-zustand").textContent = an ? "an" : "aus";
    $("master-hinweis").hidden = !an;
    passeKopfAn();
  }
  function masterUmschalten(an) {
    if (!zustand) return;
    meldeFertig(P.tick(zustand, jetzt()).fertig);
    var fertig = SS.kern.bau.masterSetzen(zustand, an, jetzt());
    speichern(true);
    aktualisiereMaster();
    baueMenue();
    route(true);
    meldung(an ? "MASTER aktiv – Bau-/Forschungszeiten, Kosten und Sperren werden ignoriert." + (fertig.length ? " Laufender Auftrag sofort fertig." : "") : "Master-Modus ausgeschaltet.", an ? "gut" : "");
  }
  function fundTest() {
    meldeFertig(P.tick(zustand, jetzt()).fertig);
    if (!SS.kern.bau.istMaster(zustand)) { meldung("Nur im Master-Modus.", "schlecht"); return; }
    var r = SS.kern.geologie.fundAusloesen(hp(), jetzt());
    if (!r.ok) { meldung(r.grund, "schlecht"); return; }
    speichern(true); route(true);
    meldung("Test-Fund: +" + F.zahl(r.fund.menge) + " Rohöl (Stufe " + r.fund.stufe + ")", "gut");
  }

  /** 0.35.0: Missions-Belohnung abholen + Abschlussmeldung. */
  function missionAbholen(id) {
    P.tick(zustand, jetzt());
    var r = SS.kern.missionen.abholen(zustand, id, jetzt(), hp());
    if (!r.ok) { meldung(r.grund, "schlecht"); return; }
    speichern(true); baueRessourcenLeiste(); route(true);
    dialog("Mission abgeschlossen: " + esc(r.mission.titel), "<p class=\"mi-dank\">Belohnung erhalten: <b>" + esc(SS.kern.missionen.belohnungText(r.belohnung)) + "</b></p>" +
      (r.naechste ? "<p>Nächste Mission: <b>" + esc(r.naechste.titel) + "</b> – " + esc(r.naechste.text) + "</p>" : "<p>Das war die letzte Mission – stark!</p>"), false);
  }
  /** 0.35.0 (Sandro t157u): Stift am Planetenbild → eines der 10 Planetenbilder wählen (gilt überall, wo das Bild erscheint). */
  function planetBildWahl() {
    var p = hp();
    var html = "<p class=\"hinweis\">Wähle ein Bild für <b>" + esc(p === zustand.planeten[0] ? zustand.heimat.name : (p.name || "Kolonie")) + "</b>.</p><div class=\"planetbild-wahl\">" +
      D.planetenbilder.map(function (b) {
        return "<button type=\"button\" class=\"pb-wahl" + (b.nr === p.bild ? " aktiv" : "") + "\" data-wahl=\"" + b.nr + "\" title=\"" + esc(b.name) + "\"" + (b.nr === p.bild ? " aria-pressed=\"true\"" : "") + ">" +
          "<img src=\"" + D.planetBildPfad(b.nr, true) + "\" alt=\"\" width=\"96\" height=\"96\"><span>" + esc(b.name) + "</span></button>";
      }).join("") + "</div>";
    wahlDialog("Planetenbild ändern", html, [{ id: "abbrechen", text: "Abbrechen" }]).then(function (w) {
      var nr = Number(w); if (!(nr >= 1 && nr <= D.planetenbilder.length)) return;
      p.bild = nr; speichern(true); bauePlanetenListe(); route(true); meldung("Planetenbild geändert.", "gut");
    });
  }
  /** 0.35.0 (Sandro t160u): Stift am Porträt → einen der 8 Avatare wählen (beliebig oft, je Spieler im Spielstand → Google-Sicherung). */
  function avatarWahl() {
    var html = "<p class=\"hinweis\">Wähle dein Porträt als Kommandant.</p><div class=\"planetbild-wahl avatar-wahl\">" +
      D.avatare.map(function (a) {
        var an = a.id === zustand.avatar;
        return "<button type=\"button\" class=\"pb-wahl av-wahl" + (an ? " aktiv" : "") + "\" data-wahl=\"" + a.id + "\" title=\"" + esc(a.name) + "\"" + (an ? " aria-pressed=\"true\"" : "") + ">" +
          "<img src=\"" + D.avatarPfad(a.id, true) + "\" srcset=\"" + D.avatarPfad(a.id, true) + " 1x, " + D.avatarPfad(a.id) + " 2x\" alt=\"\" width=\"96\" height=\"96\"><span>" + esc(a.name) + "</span></button>";
      }).join("") + "</div>";
    wahlDialog("Avatar ändern", html, [{ id: "abbrechen", text: "Abbrechen" }]).then(function (w) {
      if (!D.avatarNachId(w)) return;
      zustand.avatar = w; speichern(true); route(true); meldung("Avatar geändert: " + D.avatarNachId(w).name + ".", "gut");
    });
  }
  function meldeFertig(liste) {
    if (!liste || !liste.length) return false;
    var a = liste[liste.length - 1];
    meldung(a.art === "flotte" ? a.text : "Fertig: " + fertigText(a), "gut");
    return true;
  }

  // ---------- Spielstand (immer nur der aktive Spieler) ----------
  /** auto = true: Hintergrund-Speichern (Autospeichern, Tab versteckt, Bau fertig) – zählt für den Google-Abgleich
   *  nicht als „weitergespielt“, damit ein offener, untätiger Tab keinen Konflikt auslöst (0.32.0). */
  function speichern(still, auto) {
    if (!zustand || !aktivId) return;
    try {
      zustand.zeit = zustand.zeit || {};
      if (!auto || !zustand.zeit.syncStand) zustand.zeit.syncStand = jetzt(); // Stand der letzten Spieler-Aktion
      PR.speichereProfil(speicher, aktivId, zustand, jetzt());
      if (SS.ui.sync && !auto) SY().geaendert(); // 0.32.0: gesammelt zu Google hochladen
      aktualisiereLive();
      if (!still) meldung("Spielstand gespeichert.", "gut");
    } catch (e) {
      meldung("Speichern fehlgeschlagen: " + e.message, "schlecht");
    }
  }

  function ladeUndBetrete(id) {
    var r, pm = PR.liste(speicher).profile.filter(function (x) { return x.id === id; })[0];
    if (pm && gesperrt(pm)) { startHinweise.push("Der Spieler „" + esc(pm.name) + "“ gehört zu einem anderen Google-Konto. Melde dich mit diesem Konto an, um ihn zu spielen."); zeigeStart(); return; }
    if (pm) PR.merkeName(document, speicher, pm.name);
    try { r = PR.ladeProfil(speicher, id); } catch (e) { r = { zustand: null, fehler: e.message || String(e) }; }
    if (!r.zustand) {
      startHinweise.push("Spieler konnte nicht geladen werden: " + esc(r.fehler || "unbekannter Fehler") + " – du kannst ihn löschen oder einen neuen Spieler erschaffen.");
      zeigeStart();
      return;
    }
    zustand = r.zustand;
    aktivId = id;
    var seitTick = (zustand.zeit && zustand.zeit.letzterTick) || 0;
    var off = P.offlineFortschritt(zustand, jetzt());
    if (location.hash !== "#uebersicht") location.hash = "#uebersicht";
    betreteSpiel();
    if (off.angerechnetMs >= 60000 || off.fertig.length || (off.funde && off.funde.length)) {
      dialog("Willkommen zurück, " + esc(zustand.name) + "!", abwesenheitHtml(off, seitTick), false);
    } else {
      meldung("Spieler „" + zustand.name + "“ geladen.", "gut");
    }
    speichern(true, true);
  }

  function zuruecksetzen() {
    if (!aktivId) return;
    var name = zustand.name;
    dialog("Spielstand zurücksetzen?", "<p>Der Fortschritt von <b>" + esc(name) + "</b> wird <b>unwiderruflich gelöscht</b>. Name und Hauptplanet bleiben, andere Spieler sind nicht betroffen.</p>", true).then(function (ok) {
      if (!ok) return;
      var id = aktivId;
      stoppeSchleifen();
      var r = PR.zuruecksetzen(speicher, id, jetzt());
      if (r.fehler) { meldung(r.fehler, "schlecht"); return; }
      zustand = r.zustand;
      aktivId = id;
      betreteSpiel();
      meldung("Spielstand von „" + name + "“ zurückgesetzt.");
    });
  }

  /** 0.20.1 (Sandro pt57u): „Neues Spiel“ – löscht ALLE Sternenspiel-Daten in diesem Browser (alle Spieler, Master, KI-Welt) und lädt neu. */
  function alleSternenspielSchluessel() {
    var l = [];
    try { for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k && k.indexOf("sternenspiel") === 0) l.push(k); } } catch (e) { /* flüchtiger Speicher */ }
    return l;
  }
  function neuesSpielAllesLoeschen() {
    dialog("Neues Spiel – alles löschen?", "<p><b>Alle</b> Spieler und Spielstände in diesem Browser werden <b>unwiderruflich gelöscht</b>. Danach beginnst du komplett von vorn.</p>", true).then(function (ok) {
      if (!ok) return;
      stoppeSchleifen(); zustand = null; aktivId = null;
      alleSternenspielSchluessel().forEach(function (k) { try { localStorage.removeItem(k); } catch (e) { /* egal */ } });
      location.replace(location.pathname + "?neu=" + Date.now());
    });
  }
  window.SS.ui = window.SS.ui || {}; window.SS.ui.alleSternenspielSchluessel = alleSternenspielSchluessel;

  // ---------- Ereignisse ----------
  an("form-neu", "submit", function (e) { e.preventDefault(); starteNeuesSpiel(); });
  an("sync-bereich", "click", function (e) {
    var b = e.target.closest("[data-sync], [data-aktion]"); if (!b || b.disabled) return;
    SY().aktion(b.getAttribute("data-sync") || b.getAttribute("data-aktion"));
  });
  an("sync-status", "click", function () { location.hash = "#uebersicht"; route(); var p = $("sync-spielstand"); if (p && p.scrollIntoView) p.scrollIntoView({ block: "center" }); });
  an("profil-liste", "click", function (e) {
    var b = e.target.closest("[data-aktion]");
    if (!b) return;
    var id = b.getAttribute("data-id");
    if (b.getAttribute("data-aktion") === "spielen") ladeUndBetrete(id);
    else if (b.getAttribute("data-aktion") === "loeschen") loescheSpieler(id);
    else if (b.getAttribute("data-aktion") === "entsperren") SY().aktion("sync-wechseln");
  });
  // 0.37.0: Retro-Rahmen – Planetenwahl, Menü (Speichern, Spieler wechseln, Ansicht), Tutorial-Sperren
  an("retro-kopf", "change", function (e) { if (e.target && e.target.id === "retro-planet") wechslePlanet(e.target.value); });
  if ($("retro-menue")) $("retro-menue").addEventListener("click", function (e) { TU().klickSperre(e); }, true);
  an("retro-menue", "click", function (e) {
    var b = e.target.closest("[data-aktion]"), l = e.target.closest("a[data-seite], a[data-retro]");
    if (l && l.getAttribute("href") === location.hash) { e.preventDefault(); route(); return; }
    if (!b) return;
    e.preventDefault();
    var a = b.getAttribute("data-aktion");
    if (a === "speichern") speichern(false); else if (a === "wechseln") spielerWechseln(); else if (a === "ansicht") ansichtSetzen(b.getAttribute("data-wert"));
  });
  an("knopf-menue-auf", "click", function () { if ($("menue").classList.contains("offen")) schliesseMenue(); else oeffneMenue(); });
  an("menue-schleier", "click", schliesseMenue);
  $("menue-liste").addEventListener("click", function (e) { TU().klickSperre(e); }, true); // 0.35.0: ausgegraute Menüpunkte sperren
  an("menue-liste", "click", function (e) {
    var a = e.target.closest("a[data-seite]");
    if (a && a.getAttribute("href") === location.hash) route(); // gleiche Seite erneut gewählt → Menü trotzdem schließen
  });
  // 0.27.0: Schilder leerer Plätze nur beim Zeigen auf den Platz einblenden (Konzept: leere Pads ohne Beschriftung)
  an("inhalt", "mouseover", function (e) {
    var g = e.target.closest && e.target.closest("g.kp-platz[data-plot]"), alt = document.querySelector("#inhalt .kp-schild.zeigen");
    var neu = g && document.querySelector('#inhalt .kp-schild[data-plot="' + g.getAttribute("data-plot") + '"]');
    if (alt && alt !== neu) alt.classList.remove("zeigen");
    if (neu) neu.classList.add("zeigen");
  });
  an("planeten-liste", "click", function (e) {
    var a = e.target.closest("a[data-planet]"); if (!a) return;
    e.preventDefault(); wechslePlanet(a.getAttribute("data-planet")); schliesseMenue();
  });
  an("knopf-schnellspeichern", "click", function () { speichern(false); });
  an("knopf-neues-spiel-alles", "click", neuesSpielAllesLoeschen);
  an("knopf-spieler-wechseln", "click", spielerWechseln);
  an("inhalt", "click", function (e) {
    var b = e.target.closest("[data-aktion]");
    var plot = !b && e.target.closest("[data-plot]");
    var kpPlanet = e.target.closest(".kp-heimat a[data-planet], .ue-szene a[data-planet], .retro-seite a[data-planet]");
    var gxPos = e.target.closest("#gx-szene [data-gx-pos]"); // 0.31.0: Auswahl Liste ↔ Orbit (Links/Knöpfe in der Zeile funktionieren weiter)
    if (gxPos && !e.target.closest("a, button, select, input")) WRU().waehle(Number(gxPos.getAttribute("data-gx-pos")), $("inhalt"));
    if (kpPlanet) { e.preventDefault(); wechslePlanet(kpPlanet.getAttribute("data-planet")); return; }
    if (plot) { e.preventDefault(); karteWaehle(plot.getAttribute("data-plot")); return; }
    if (!b && uiZustand.karteAuswahl && e.target.closest(".kp-buehne")) { uiZustand.karteAuswahl = null; route(true); return; }
    if (!b) return;
    var a = b.getAttribute("data-aktion");
    if (a === "ansicht") { e.preventDefault(); ansichtSetzen(b.getAttribute("data-wert")); return; } // 0.37.0
    if (a === "retro-master") { masterUmschalten(!!b.checked); return; }
    if (b.tagName === "A" && (a === "avatar" || a === "planetbild")) e.preventDefault();
    if (a === "karte-zu") { uiZustand.karteAuswahl = null; route(true); return; }
    if (a === "ue-details") { var dt = $("ue-details"); if (dt) { if (dt.tagName === "DETAILS") dt.open = true; if (dt.scrollIntoView) dt.scrollIntoView({ behavior: "smooth", block: "start" }); } return; }
    if (a === "ue-vorher" || a === "ue-weiter") { var nb = UE().nachbar(a === "ue-vorher" ? -1 : 1); if (nb) wechslePlanet(nb); return; }
    if (a === "liste-zeigen") {
      e.preventDefault(); var tabL = gebaeudeTab(); uiZustand.listeOffen[tabL] = true; if (b.getAttribute("data-ziel") === "fund-log") uiZustand.fundLogOffen = true; route(true);
      var listeEl = $("gebaeude-liste-" + tabL); if (listeEl) listeEl.open = true; // route() schließt zuvor geschlossene <details> wieder
      if (b.getAttribute("data-ziel") === "fund-log" && $("fund-log")) $("fund-log").open = true;
      var zielEl = $(b.getAttribute("data-ziel")) || listeEl; if (zielEl && zielEl.scrollIntoView) zielEl.scrollIntoView({ block: "start" }); return;
    }
    if (/^sync-/.test(a)) { SY().aktion(a); return; }
    if (a === "gx-filter") { WRU().filter(b.getAttribute("data-filter"), $("inhalt")); return; }
    if (a === "wr-spionage") { e.preventDefault(); spionageSchnell(b.getAttribute("data-koord")); return; }
    if (/^nachricht/.test(a)) { e.preventDefault(); nachrichtAktion(a, b); return; }
    if (a === "mission-abholen") { missionAbholen(b.getAttribute("data-id")); return; }
    if (a === "tutorial-start") { TU().starte(b.getAttribute("data-kapitel") || "start"); return; }
    if (a === "planetbild") { planetBildWahl(); return; }
    if (a === "avatar") { avatarWahl(); return; }
    if (a === "speichern") speichern(false);
    else if (a === "wechseln") spielerWechseln();
    else if (a === "neues-spiel-alles") neuesSpielAllesLoeschen();
    else if (a === "zuruecksetzen") zuruecksetzen();
    else if (a === "bauen") bauen(b);
    else if (a === "abbrechen") bauAbbrechen();
    else if (a === "schlange-entfernen") { P.tick(zustand, jetzt()); SS.kern.bau.ausSchlangeEntfernen(zustand, hp(), Number(b.getAttribute("data-index"))); speichern(true); route(true); meldung("Aus der Bau-Warteschlange entfernt."); }
    else if (a === "fschlange-entfernen") { P.tick(zustand, jetzt()); FO.ausSchlangeEntfernen(zustand, Number(b.getAttribute("data-index"))); speichern(true); route(true); meldung("Aus der Forschungs-Warteschlange entfernt."); }
    else if (a === "fund-test") fundTest();
    else if (a === "forschen") forschen(b);
    else if (a === "forschung-abbrechen") forschungAbbrechen();
    else if (a === "schiff-bauen") schiffBauen(b);
    else if (a === "hangar-fokus") hangarFokus(b.getAttribute("data-id"));
    else if (a === "hangar-tier" || a === "werft-ansicht") {
      if (b.disabled) return;
      zustand.einstellungen = zustand.einstellungen || {};
      zustand.einstellungen[a === "hangar-tier" ? "werftHangar" : "werftAnsicht"] = b.getAttribute(a === "hangar-tier" ? "data-tier" : "data-wert");
      speichern(true); route(true);
      var neu = document.querySelector("#inhalt [data-aktion=\"" + a + "\"].aktiv"); if (neu) neu.focus({ preventScroll: true });
    }
    else if (a === "schiff-max") schiffMax(b);
    else if (a === "werft-abbrechen") werftAbbrechen(b);
    else if (a === "def-bauen") defBauen(b);
    else if (a === "vert-hangar-fokus") defHangarFokus(b.getAttribute("data-id"));
    else if (a === "vert-hangar-tier" || a === "vert-ansicht") {
      if (b.disabled) return;
      zustand.einstellungen = zustand.einstellungen || {};
      zustand.einstellungen[a === "vert-hangar-tier" ? "vertHangar" : "vertAnsicht"] = b.getAttribute(a === "vert-hangar-tier" ? "data-tier" : "data-wert");
      speichern(true); route(true);
      var neuV = document.querySelector("#inhalt [data-aktion=\"" + a + "\"].aktiv"); if (neuV) neuV.focus({ preventScroll: true });
    }
    else if (a === "def-max") defMax(b);
    else if (a === "def-abbrechen") defAbbrechen(b);
    else if (a === "sim-start") simStart();
    else if (a === "gb-mobil-fokus") {
      var gid = b.getAttribute("data-id"), gk = document.querySelector("#gebaeude-mobil .gb-karte[data-gb-id=\"" + gid + "\"]");
      Array.prototype.forEach.call(document.querySelectorAll("#gebaeude-mobil .gb-karte.aktiv"), function (el) { el.classList.remove("aktiv"); });
      if (gk) { gk.classList.add("aktiv"); if (gk.scrollIntoView) gk.scrollIntoView({ behavior: "smooth", block: "nearest" }); }
    }
    else if (a === "send-filter") FU().setzeSchiffFilter(b.getAttribute("data-kat"), document);
    else if (a === "send-max") sendMax(b);
    else if (a === "send-alle") sendAlle();
    else if (a === "send-keine") { Array.prototype.forEach.call(document.querySelectorAll("#inhalt input[data-send-ladung]"), function (i) { i.value = 0; }); sendeFeld(function (i) { i.value = 0; }); }
    else if (a === "send-favorit") sendFavorit();
    else if (a === "send-mission-wahl") { $("send-mission").value = b.getAttribute("data-mission"); if (b.getAttribute("data-mission") === "expedition") setzeExpeditionsraum(false); FU().aktualisiereSenden(document); }
    else if (a === "send-planet") { $("send-koord").value = b.getAttribute("data-koord"); $("send-ziel").value = b.getAttribute("data-koord"); if ($("send-mission").value !== "transportieren") $("send-mission").value = "stationieren"; FU().aktualisiereSenden(document); }
    else if (a === "send-expeditionsraum") { setzeExpeditionsraum(true); FU().aktualisiereSenden(document); }
    else if (a === "send-los") sendLos();
    else if (a === "flotte-rueckruf") { P.tick(zustand, jetzt()); var rr = SS.kern.bergung.rueckruf(zustand, b.getAttribute("data-id"), jetzt()); meldung(rr.ok ? "Flotte zurückgerufen – " + F.zahl(rr.erstattung) + " Rohöl erstattet, Rückkehr in " + F.dauer(rr.rueckkehr - jetzt()) + "." : rr.grund, rr.ok ? "gut" : "schlecht"); speichern(true); route(true); }
    else if (a === "schild-an") { var sp = zustand.planeten.filter(function (x) { return x.id === b.getAttribute("data-id"); })[0], sr = sp && SS.kern.bergung.schildAktivieren(zustand, sp, jetzt()); meldung(sr && sr.ok ? "Angriffsschild aktiv (" + B.SCHILD.DAUER_H + " Std.)." : (sr ? sr.grund : "Planet fehlt"), sr && sr.ok ? "gut" : "schlecht"); speichern(true); bauePlanetenListe(); route(true); }
    else if (a === "testphase-laden") {
      dialog("Testphase laden?", "<p>Master-Modus wird aktiviert. Flotte, Verteidigung und Flüge des Hauptplaneten werden durch den Test-Seed ersetzt; Testkolonie und zwei Testgegner werden angelegt.</p>", true)
        .then(function (ok) { if (!ok) return; SS.kern.testphase.legeTestphaseAn(zustand, jetzt()); speichern(true); baueMenue(); route(true); meldung("Testphase geladen – Master aktiv", "gut"); });
    }
    else if (a === "laden") {
      dialog("Letzten Spielstand laden?", "<p>Nicht gespeicherter Fortschritt seit dem letzten Speichern geht verloren (Offline-Produktion wird dabei angerechnet).</p>", true)
        .then(function (ok) { if (ok) { var id = aktivId; stoppeSchleifen(); ladeUndBetrete(id); } });
    }
  });
  // 0.40.0: Hangar – Feld fokussiert → Schiff markieren; Maus über Schiff/Karte → leicht hervorheben
  an("inhalt", "focusin", function (e) {
    var k = e.target && e.target.closest && e.target.closest(".wh-karte");
    if (!k) return;
    var sid = k.getAttribute("data-hangar-schiff"), did = k.getAttribute("data-hangar-def");
    if (sid) hangarMarkiere(sid, "aktiv");
    if (did) defHangarMarkiere(did, "aktiv");
  });
  an("inhalt", "mouseover", function (e) {
    if ($("werft-hangar")) { var el = e.target && e.target.closest && e.target.closest("#werft-hangar [data-hangar-schiff]"); hangarMarkiere(el ? el.getAttribute("data-hangar-schiff") : "", "hover"); }
    if ($("vert-hangar")) { var del = e.target && e.target.closest && e.target.closest("#vert-hangar [data-hangar-def]"); defHangarMarkiere(del ? del.getAttribute("data-hangar-def") : "", "hover"); }
  });
  an("inhalt", "input", function (e) {
    if (e.target.matches && e.target.matches("input[data-menge]") && zustand) { werftKnoepfe(); hangarKosten(e.target.getAttribute("data-menge")); }
    if (e.target.matches && e.target.matches("input[data-def-menge]") && zustand) { defKnoepfe(); defHangarKosten(e.target.getAttribute("data-def-menge")); }
    if (e.target.matches && e.target.matches("input[data-send-menge], input[data-send-ladung], #send-koord") && zustand) FU().aktualisiereSenden(document);
  });
  /** 0.15.1: Expeditionsraum (Position 13 im System des aktuellen Planeten) ins Koordinatenfeld; erzwingen = auch wenn schon etwas drinsteht. */
  function setzeExpeditionsraum(erzwingen) {
    var k = $("send-koord"), m = $("send-mission"); if (!k) return;
    if (!erzwingen && SS.kern.expedition.leseZiel(k.value)) return;
    var h = SS.kern.flotte.herkunftKoord(zustand, hp());
    k.value = h.sektor + ":" + h.system + ":" + SS.BALANCE.EXPEDITION.POSITION; if (m) m.value = "expedition";
  }
  an("inhalt", "change", function (e) {
    var filterAktion = e.target && e.target.getAttribute && e.target.getAttribute("data-aktion");
    if (zustand && (filterAktion === "werft-filter" || filterAktion === "vert-filter")) {
      var feld = filterAktion === "werft-filter" ? "werftNurBaubar" : "vertNurBaubar";
      zustand.einstellungen = zustand.einstellungen || {};
      zustand.einstellungen[feld] = !!e.target.checked;
      speichern(true); route(true); return;
    }
    if (zustand && e.target.id === "flotte-preset") { SS.kern.flotte.setzePreset(hp(), e.target.value); speichern(true); route(true); return; }
    if (zustand && e.target.id === "wr-sektor") { var sk = D.weltraum.sektor(parseInt(e.target.value, 10)); if (sk) location.hash = "#weltraum/system/" + sk.systemVon; return; }
    if (zustand && e.target.id === "wr-system") { var n = parseInt(e.target.value, 10); if (D.weltraum.system(n)) location.hash = "#weltraum/system/" + n; return; }
    if (zustand && e.target.id === "send-ziel") { if (e.target.value) $("send-koord").value = e.target.value; FU().aktualisiereSenden(document); return; }
    if (zustand && e.target.id === "send-mission" && e.target.value === "expedition") setzeExpeditionsraum(false); // 0.15.1: Ziel vorausfüllen
    if (zustand && (e.target.id === "send-mission" || e.target.id === "send-halten")) { FU().aktualisiereSenden(document); return; }
    var sel = e.target.closest("select[data-regler]");
    if (!sel || !zustand) return;
    P.tick(zustand, jetzt());
    hp().regler[sel.getAttribute("data-regler")] = Math.max(0, Math.min(100, parseInt(sel.value, 10) || 0));
    speichern(true);
    aktualisiereLive();
  });
  an("knopf-master", "click", function () { masterUmschalten(!(zustand && SS.kern.bau.istMaster(zustand))); });
  an("knopf-master-aus", "click", function () { masterUmschalten(false); });
  if ($("inhalt")) $("inhalt").addEventListener("toggle", function (e) {
    var t = e.target, id = t && t.id;
    if (!t || !id) return;
    if (id === "fund-log") uiZustand.fundLogOffen = t.open;
    if (/^gebaeude-liste-/.test(id)) uiZustand.listeOffen[id.slice(15)] = t.open;
    if (zustand && /^werft-gruppe-/.test(id)) {
      zustand.einstellungen = zustand.einstellungen || {};
      zustand.einstellungen.werftGruppenZu = zustand.einstellungen.werftGruppenZu || {};
      zustand.einstellungen.werftGruppenZu[id.slice("werft-gruppe-".length)] = !t.open;
      speichern(true);
    }
    if (zustand && /^vert-gruppe-/.test(id)) {
      zustand.einstellungen = zustand.einstellungen || {};
      zustand.einstellungen.vertGruppenZu = zustand.einstellungen.vertGruppenZu || {};
      zustand.einstellungen.vertGruppenZu[id.slice("vert-gruppe-".length)] = !t.open;
      speichern(true);
    }
  }, true); // toggle steigt nicht auf → Capture
  // Info-Fenster: Hover (Maus) bzw. Antippen/Klick (angeheftet, schließbar)
  var hoverGeraet = window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  document.addEventListener("mouseover", function (e) {
    if (!hoverGeraet || info.angeheftet) return;
    var k = e.target.closest && e.target.closest(".info-knopf");
    if (k) { clearTimeout(info.zu); if (info.knopf !== k) zeigeInfo(k, false); }
    else if (info.knopf && !(e.target.closest && e.target.closest("#infofenster"))) { clearTimeout(info.zu); info.zu = setTimeout(schliesseInfo, 180); }
  });
  document.addEventListener("click", function (e) {
    var k = e.target.closest && e.target.closest(".info-knopf");
    if (k) { e.preventDefault(); if (info.angeheftet && info.knopf === k) schliesseInfo(); else zeigeInfo(k, true); return; }
    if (e.target.closest && e.target.closest("[data-aktion=\"info-zu\"]")) { schliesseInfo(); return; }
    if (info.angeheftet && !(e.target.closest && e.target.closest("#infofenster"))) schliesseInfo();
  });
  window.addEventListener("scroll", function () { if (info.knopf && !info.angeheftet) schliesseInfo(); else if (info.knopf) positioniereInfo(); }, { passive: true });
  an("flotten-leiste", "click", function (e) { if (e.target.closest("[data-aktion=\"flotten-leiste\"]")) { e.preventDefault(); flottenLeisteUmschalten(); } });
  window.addEventListener("hashchange", function () { schliesseInfo(); route(); });
  // 0.31.0 (Sandro t115u): offene Nachricht – ← / → blättern, auf dem Handy wischen
  function nachrichtBlaettern(r) { var a = $(r < 0 ? "nachricht-vorher" : "nachricht-weiter"); if (a && a.tagName === "A") { location.hash = a.getAttribute("href"); return true; } return false; }
  document.addEventListener("keydown", function (e) {
    if ((e.key !== "ArrowLeft" && e.key !== "ArrowRight") || e.ctrlKey || e.altKey || e.metaKey || !seite || seite.id !== "nachrichten" || !$("box-nachricht")) return;
    var tag = e.target && e.target.tagName; if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || !$("dialog").hidden) return;
    if (nachrichtBlaettern(e.key === "ArrowLeft" ? -1 : 1)) e.preventDefault();
  });
  var wisch = null;
  an("inhalt", "touchstart", function (e) { var b = e.target.closest && e.target.closest("#box-nachricht"); wisch = b && e.touches.length === 1 && !e.target.closest(".tabelle-huelle, table, pre") ? { x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now() } : null; });
  an("inhalt", "touchend", function (e) {
    if (!wisch || !e.changedTouches || !e.changedTouches.length) return;
    var dx = e.changedTouches[0].clientX - wisch.x, dy = e.changedTouches[0].clientY - wisch.y, dt = Date.now() - wisch.t; wisch = null;
    if (Math.abs(dx) > 70 && Math.abs(dy) < Math.abs(dx) * 0.5 && dt < 800) nachrichtBlaettern(dx > 0 ? -1 : 1);
  });
  // 0.31.0: Weltraum wechselt zwischen Galaxieansicht (breit) und Tabelle (schmal), z. B. beim Auf-/Zuklappen eines Fold
  if (window.matchMedia) { var wrMq = window.matchMedia(WELTRAUM_BREIT), wrWechsel = function () { if (seite && seite.id === "weltraum" && zustand) route(true); };
    if (wrMq.addEventListener) wrMq.addEventListener("change", wrWechsel); else if (wrMq.addListener) wrMq.addListener(wrWechsel); }
  document.addEventListener("keydown", function (e) { // 0.31.0: Planet im Orbit per Tastatur wählen
    if ((e.key !== "Enter" && e.key !== " ") || !e.target || !e.target.closest) return;
    var el = e.target.closest("#gx-szene .gx-pl[data-gx-pos], #gx-szene .gx-expo[data-gx-pos]"); if (!el) return;
    e.preventDefault(); WRU().waehle(Number(el.getAttribute("data-gx-pos")), $("inhalt"));
  });
  window.addEventListener("resize", function () { passeKopfAn(); if (info.knopf) positioniereInfo(); hdPruefen(); });
  // 0.28.1: HD-Bilder der Gebäude-Szene nachladen bzw. abschalten, wenn sich Fenstergröße/Zoom ändert
  var hdZeit = null;
  function hdPruefen() {
    clearTimeout(hdZeit);
    hdZeit = setTimeout(function () {
      var sz = document.querySelector("#inhalt .kp-szene");
      if (sz && KARTE.hdAktiv && KARTE.hdAktiv() !== sz.classList.contains("kp-hd")) route(true);
      var ue = document.querySelector("#inhalt .ue-szene"); // 0.29.0: HD-Raumhintergrund der Übersicht
      if (ue && KARTE.hdAktiv && KARTE.hdAktiv() !== ue.classList.contains("ue-hd")) route(true);
    }, 300);
  }
  // 0.29.0 (Konzept A2): Q / E = vorheriger / nächster Planet (nicht in Eingabefeldern, nicht mit Strg/Alt/Meta, nicht bei offenem Dialog)
  document.addEventListener("keydown", function (e) {
    var k = (e.key || "").toLowerCase();
    if ((k !== "q" && k !== "e") || e.ctrlKey || e.altKey || e.metaKey || e.repeat || !zustand) return;
    var ziel = e.target, tag = ziel && ziel.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || (ziel && ziel.isContentEditable)) return;
    if (!$("dialog").hidden || !$("bildschirm-spiel") || $("bildschirm-spiel").hidden) return;
    var nb = UE().nachbar(k === "q" ? -1 : 1); if (!nb) return;
    e.preventDefault(); wechslePlanet(nb);
  });
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    if (!$("dialog").hidden) $(!$("dialog-abbrechen").hidden ? "dialog-abbrechen" : "dialog-ok").click();
    else if (!$("infofenster").hidden) schliesseInfo();
    else if (uiZustand.karteAuswahl && seite && seite.id === "gebaeude") { uiZustand.karteAuswahl = null; route(true); }
    else schliesseMenue();
  });
  // Beim Verlassen/Verstecken des Tabs speichern (Offline-Fortschritt rechnet ab diesem Zeitpunkt)
  document.addEventListener("visibilitychange", function () { if (document.hidden) { speichern(true, true); if (SS.ui.sync) SY().sofort(); } });
  window.addEventListener("pagehide", function () { speichern(true, true); if (SS.ui.sync) SY().sofort(); });

  SS.app = { get zustand() { return zustand; }, get aktivId() { return aktivId; }, speichern: speichern, route: route, zeigeStart: zeigeStart, sync: function () { return SY(); } }; // für Konsole/Playtest
  if (fehlendeElemente.length) {
    dauerHinweis += "Die Seite ist unvollständig (fehlt: " + fehlendeElemente.join(", ") + ") – vermutlich eine alte Fassung im Browser-Zwischenspeicher." + neuLadenKnopf();
  }
  try { zeigeStart(); }
  catch (e) { zeigeStartFehler("Start fehlgeschlagen: " + String(e && e.message || e).replace(/</g, "&lt;") + neuLadenKnopf()); if (window.console) console.error(e); }
})();
