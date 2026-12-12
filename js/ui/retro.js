/*
 * Sternenspiel – Retro-Ansicht (0.37.0, Sandro pt169u): umschaltbare, schlichte Tabellen-Ansicht im Stil früher Browser-Weltraumspiele
 * (dunkelblauer Raum, Textmenü links in drei Blöcken, Kopf mit Planetenbild/Planetenwahl/Rohstoffen, blau-graue Tabellen, kleine Arial,
 * grüne Aktions-Links). Eigene Grafiken/Logo, keine fremden Assets. Konzept: sternenspiel-konzept/retro/.
 *
 * SS.ui.ansicht  – Einstellung „Grafik-Ansicht“ (standard) / „Retro-Ansicht“ (retro), je Gerät in localStorage (Schlüssel KEY),
 *                  NICHT im Spielstand → Google-Sicherung bleibt unberührt. Standard = "standard".
 *                  RETRO_SEITEN: Seiten, die schon eine Retro-Fassung haben (Stufe 1: Übersicht + Einstellungen). Andere Seiten zeigen
 *                  bis zu ihrer Umstellung die normale Grafik-Seite (statt des Retro-Rahmens).
 * SS.ui.retro(h) – baut Kopf, Menü und Retro-Seiten (HTML). DOM-frei beim Laden (Node-Tests).
 *                  h = { esc, zustand, hp, planetKoord, planetName, ue (Übersicht-UI: auftraege), sync (Google-Panel-HTML oder null) }
 */
(function (g) {
  "use strict";
  var SS = (g.SS = g.SS || {});
  SS.ui = SS.ui || {};

  var KEY = "sternenspiel-ansicht";
  var RETRO_SEITEN = { uebersicht: true, gebaeude: true, rohstoffe: true, forschung: true, werft: true, verteidigung: true, flotte: true, weltraum: true, nachrichten: true, missionen: true, rangliste: true };
  function lesen(store) {
    try { var s = store || g.localStorage; return s && s.getItem(KEY) === "retro" ? "retro" : "standard"; } catch (e) { return "standard"; }
  }
  function setzen(store, wert) {
    var w = wert === "retro" ? "retro" : "standard";
    try { var s = store || g.localStorage; if (s) s.setItem(KEY, w); } catch (e) { /* privat: gilt nur für diese Sitzung */ }
    return w;
  }
  /** Hat diese Seite (Routen-Id) schon eine Retro-Fassung? */
  function hatRetro(id) { return !!RETRO_SEITEN[id]; }
  SS.ui.ansicht = { KEY: KEY, RETRO_SEITEN: RETRO_SEITEN, lesen: lesen, setzen: setzen, hatRetro: hatRetro };

  /** Umschalter (beide Layouts): zwei Knöpfe, data-aktion="ansicht" data-wert="standard|retro". */
  function schalter(aktiv, cls) {
    return "<div class=\"ansicht-schalter" + (cls ? " " + cls : "") + "\" role=\"group\" aria-label=\"Ansicht\">" +
      [["standard", "Grafik-Ansicht"], ["retro", "Retro-Ansicht"]].map(function (x) {
        return "<button type=\"button\" class=\"as-knopf" + (aktiv === x[0] ? " aktiv" : "") + "\" data-aktion=\"ansicht\" data-wert=\"" + x[0] + "\" aria-pressed=\"" + (aktiv === x[0]) + "\">" + x[1] + "</button>";
      }).join("") + "</div>";
  }
  SS.ui.ansicht.schalter = schalter;

  var TAGE = ["So.", "Mo.", "Di.", "Mi.", "Do.", "Fr.", "Sa."];
  function zwei(n) { return (n < 10 ? "0" : "") + n; }
  /** Serverzeit wie früher: „Sa. 12.12.2026 20:58:41“ (Ortszeit des Geräts). */
  function serverzeit(t) { var d = new Date(t); return TAGE[d.getDay()] + " " + zwei(d.getDate()) + "." + zwei(d.getMonth() + 1) + "." + d.getFullYear() + " " + zwei(d.getHours()) + ":" + zwei(d.getMinutes()) + ":" + zwei(d.getSeconds()); }
  function uhr(ms) { var x = Math.ceil(Math.max(0, ms) / 1000), hh = Math.floor(x / 3600), mm = Math.floor(x % 3600 / 60), ss = x % 60; return hh + ":" + zwei(mm) + ":" + zwei(ss); }
  SS.ui.ansicht.serverzeit = serverzeit;
  SS.ui.ansicht.uhr = uhr;

  SS.ui.retro = function (h) {
    var D = SS.DATEN, F = SS.format, esc = h.esc;
    function z() { return h.zustand(); }
    function W() { return D.weltraum; }
    function name(p) { return h.planetName(p); }
    function koord(p) { return W().koordinatenText(h.planetKoord(p)); }
    var MISSION_NAME = function (id) { var m = SS.kern.flotte.missionNachId(id); return m ? m.name : id; };

    // ---------- Rahmen ----------
    function rohstoffIds() {
      var sicht = D.sichtbareRohstoffe(z()).map(function (r) { return r.id; });
      return ["metall", "silizium", "rohoel", "strom", "kunststoff_t1"].concat(["kunststoff_t2", "kunststoff_t3", "antimaterie"].filter(function (x) { return sicht.indexOf(x) >= 0; }));
    }
    function kopf() {
      var zz = z(), ak = h.hp(), master = SS.kern.bau.istMaster(zz);
      var opts = zz.planeten.map(function (p, i) {
        return "<option value=\"" + esc(p.id) + "\"" + (p === ak ? " selected" : "") + ">" + esc(name(p)) + " [" + koord(p) + "]" + (i === 0 ? " ★" : "") + "</option>";
      }).join("");
      var res = rohstoffIds().map(function (id) {
        var r = D.rohstoffNachId(id), strom = id === "strom", kl = id.indexOf("kunststoff") === 0 ? "kunst" : id;
        return "<div class=\"r\" data-rohstoff=\"" + id + "\" title=\"" + esc(r.name) + (strom ? " (verfügbar / Bedarf)" : "") + "\"><img src=\"" + r.icon + "\" alt=\"\" width=\"40\" height=\"30\">" +
          "<span class=\"n\">" + esc(r.name) + "</span><span class=\"w " + kl + "\" data-live=\"" + (strom ? "strom-kurz" : "retro-bestand:" + id) + "\">0</span></div>";
      }).join("");
      return "<div class=\"rk-oben\"><div class=\"rk-universum\">Sternenspiel <span>(v " + esc(SS.VERSION) + ")</span></div>" +
        "<img class=\"rk-planet\" src=\"" + D.planetBildPfad(ak.bild, true) + "\" alt=\"\" width=\"46\" height=\"46\">" +
        "<label class=\"rk-wahl\"><span class=\"nur-sr\">Planet wählen</span><select id=\"retro-planet\" aria-label=\"Planet wählen\">" + opts + "</select></label>" +
        (master ? "<a class=\"rk-master\" href=\"#uebersicht/einstellungen\" title=\"Master-Modus (Testmodus) aktiv\">MASTER an</a>" : "") + "</div>" +
        "<div class=\"rk-res\" id=\"retro-res\" aria-label=\"Rohstoffe\">" + res + "</div>";
    }
    function menue(seiteId, unter) {
      var zz = z(), N = SS.kern.nachrichten, u = N ? N.ungelesen(zz) : 0, bereit = SS.kern.missionen && SS.kern.missionen.bereit(zz);
      var link = function (id, text, extra, cls) {
        var akt = seiteId === id && !(id === "uebersicht" && unter === "einstellungen");
        return "<a href=\"#" + id + "\" data-seite=\"" + id + "\" class=\"" + (akt ? "aktiv" : "") + (cls ? " " + cls : "") + "\"" + (akt ? " aria-current=\"page\"" : "") + ">" + text + (extra || "") + "</a>";
      };
      var name1 = function (id) { return D.menuePunkt(id).name; };
      return "<div class=\"rm-logo\"><a href=\"#uebersicht\"><img src=\"assets/logo.svg\" alt=\"Sternenspiel\" width=\"140\" height=\"28\"></a></div>" +
        "<div class=\"rm-blk\">" + ["uebersicht", "gebaeude", "rohstoffe", "forschung", "werft", "verteidigung", "flotte", "weltraum"].map(function (id) { return link(id, name1(id)); }).join("") + "</div>" +
        "<div class=\"rm-blk\">" + link("rangliste", name1("rangliste")) + link("nachrichten", name1("nachrichten"), u ? " <span class=\"rm-zahl\">(" + u + ")</span>" : "") +
          link("missionen", name1("missionen"), "", bereit ? "gruen" : "") + "</div>" +
        "<div class=\"rm-blk\"><a href=\"#uebersicht/einstellungen\" class=\"" + (seiteId === "uebersicht" && unter === "einstellungen" ? "aktiv" : "") + "\" data-retro=\"einstellungen\">Einstellungen</a>" +
          "<a href=\"#\" data-aktion=\"speichern\">Speichern</a><a href=\"#\" data-aktion=\"wechseln\">Spieler wechseln</a></div>" +
        "<div class=\"rm-ansicht\">Ansicht: <b>Retro</b> · <a href=\"#\" data-aktion=\"ansicht\" data-wert=\"standard\">zur Grafik-Ansicht</a></div>";
    }

    // ---------- Übersicht ----------
    function ereignisse(t) {
      var zz = z(), an = SS.kern.zustand.eingehendeAngriffe ? SS.kern.zustand.eingehendeAngriffe(zz, t) : [];
      var fl = (zz.flotten || []).slice().sort(function (a, b) { return SS.kern.flotte.status(a, t).rest - SS.kern.flotte.status(b, t).rest; });
      var zeilen = an.map(function (a) {
        var p = zz.planeten.filter(function (x) { return x.id === a.planet; })[0];
        return "<tr><td colspan=\"4\" class=\"c rot\">Angriff: " + esc(a.von || "Unbekannt") + " · " + F.zahl(a.anzahl || 0) + " Schiffe → " + esc(p ? name(p) : "?") + (p ? " [" + koord(p) + "]" : "") +
          " · Ankunft in <span class=\"zeit\" data-live=\"ue-angriff:" + esc(a.id) + "\">" + uhr(a.ankunft - t) + "</span></td></tr>";
      }).concat(fl.map(function (f) {
        var st = SS.kern.flotte.status(f, t), eins = f.anzahl === 1, richtung = f.phase === "rueck" ? (eins ? " kehrt von " : " kehren von ") : f.phase === "halten" ? (eins ? " hält bei " : " halten bei ") : (eins ? " fliegt zu " : " fliegen zu ");
        return "<tr><td colspan=\"4\" class=\"c ereignis" + (f.phase === "rueck" ? " rueck" : "") + "\" data-flotte=\"" + esc(f.id) + "\">" + esc(MISSION_NAME(f.mission)) + ": " + F.zahl(f.anzahl || 0) + (f.anzahl === 1 ? " Schiff" : " Schiffe") + richtung +
          (f.zielName ? esc(f.zielName) + " " : "") + "[" + W().koordinatenText(f.ziel) + "]" + (f.phase === "rueck" ? " zurück" : "") +
          " · " + (f.phase === "halten" ? "noch " : "Ankunft in ") + "<span class=\"zeit\" data-live=\"flug-rest:" + esc(f.id) + "\">" + uhr(st.rest) + "</span></td></tr>";
      }));
      return zeilen.length ? zeilen.join("") : "<tr><td colspan=\"4\" class=\"c grau\">Keine Flottenbewegungen. <a href=\"#flotte/senden\" class=\"gruen\">Flotte senden</a></td></tr>";
    }
    function kolonien(t) {
      var zz = z(), ak = h.hp(), heim = ak === zz.planeten[0], bild = D.planetBildNachNr(ak.bild);
      var Ko = SS.kern.kolonie, frei = Ko ? Math.max(0, Ko.maxKolonien(zz) - Ko.kolonien(zz)) : 0;
      var zellen = zz.planeten.filter(function (p) { return p !== ak; }).map(function (p) {
        var i = zz.planeten.indexOf(p);
        return "<td class=\"kol\"><a href=\"#\" data-planet=\"" + esc(p.id) + "\" title=\"Zu " + esc(name(p)) + " wechseln\"><img src=\"" + D.planetBildPfad(p.bild, true) + "\" alt=\"\" width=\"96\" height=\"96\"><br>" + esc(name(p)) + (i === 0 ? " ★" : "") + "</a><br><span class=\"grau\">[" + koord(p) + "]</span></td>";
      });
      if (frei > 0) zellen.push("<td class=\"kol\"><span class=\"grau\">frei (" + frei + ")</span><br><br><a href=\"#flotte/senden/kolonisieren\" class=\"gruen\">Kolonie<br>gründen</a></td>");
      while (zellen.length < 8 || zellen.length % 2) zellen.push("<td class=\"kol leer\"><span class=\"grau\">–</span></td>");
      var reihen = zellen.length / 2, html = "";
      for (var r = 0; r < reihen; r++) {
        html += "<tr>" + (r === 0 ? "<td rowspan=\"" + reihen + "\" class=\"k kol-titel\">Kolonien</td><td rowspan=\"" + reihen + "\" class=\"gross\"><div class=\"grau\">" + (heim ? "Heimatplanet" : "Kolonie") + "</div>" +
          "<img class=\"pl\" src=\"" + D.planetBildPfad(ak.bild) + "\" alt=\"" + esc(bild.name) + "\" width=\"200\" height=\"200\"><div class=\"grau\">" + esc(bild.name) + "</div></td>" : "") + zellen[2 * r] + zellen[2 * r + 1] + "</tr>";
      }
      return html;
    }
    function auftraegeText() {
      var l = h.ue().auftraege(h.hp()), ART = { bau: "Bau", forschung: "Forschung", werft: "Werft", vert: "Verteidigung" }, ZIEL = { bau: "#gebaeude", forschung: "#forschung", werft: "#werft", vert: "#verteidigung" };
      if (!l.length) return "keine · <a href=\"#gebaeude\" class=\"gruen\">Gebäude</a> · <a href=\"#forschung\" class=\"gruen\">Forschung</a> · <a href=\"#werft\" class=\"gruen\">Werft</a>";
      return l.map(function (x) { return "<a href=\"" + ZIEL[x.art] + "\" data-auftrag=\"" + x.art + "\">" + ART[x.art] + ": " + esc(x.name) + "</a> (<span class=\"zeit\" data-live=\"ue-rest:" + x.art + "\"></span>)"; }).join(" · ");
    }
    function schildZeile(t) {
      var p = h.hp(), BG = SS.kern.bergung; if (!BG) return "";
      var st = BG.schildStatus(p, t), pr = BG.schildPruefe(z(), p, t), S = SS.BALANCE.SCHILD;
      var text = st.aktiv ? "<span class=\"gruen\">aktiv</span> · noch " + F.dauer(st.rest) : st.abklingen ? "lädt nach: " + F.dauer(st.rest) : "aus";
      var knopf = st.aktiv ? "" : " · <button type=\"button\" class=\"rk-knopf\" data-aktion=\"schild-an\" data-id=\"" + esc(p.id) + "\"" + (pr.ok ? "" : " disabled title=\"" + esc(pr.grund || "") + "\"") + ">Aktivieren" + (pr.kosten ? " (" + F.zahl(pr.kosten) + " Rohöl)" : "") + "</button>";
      return "<tr><td class=\"c\">Angriffsschild</td><td colspan=\"3\" title=\"Wehrt " + S.DAUER_H + " Std. lang jeden Angriff ab, danach " + S.ABKLING_H + " Std. Abklingzeit\">" + text + knopf + "</td></tr>";
    }
    function uebersicht() {
      var zz = z(), t = Date.now(), p = h.hp(), k = h.planetKoord(p), bild = D.planetBildNachNr(p.bild), sek = W().sektor(k.sektor);
      var N = SS.kern.nachrichten, u = N ? N.ungelesen(zz) : 0, letzte = (zz.nachrichten || [])[0];
      var rl = SS.kern.rangliste ? SS.kern.rangliste.liste(zz, "gesamt", t) : [], ich = rl.filter(function (e) { return e.eigen; })[0];
      return "<div class=\"retro-seite\" id=\"retro-uebersicht\"><table class=\"rt ue\">" +
        "<tr><th colspan=\"4\">Planet „" + esc(name(p)) + "“ (" + esc(zz.name || "") + ")" + h.schildSymbol(p) + "</th></tr>" +
        "<tr><td colspan=\"2\" class=\"c\">Serverzeit</td><td colspan=\"2\" class=\"c zeit\" data-live=\"retro-uhr\">" + serverzeit(t) + "</td></tr>" +
        "<tr><td colspan=\"4\" class=\"k\">Ereignisse</td></tr>" + ereignisse(t) +
        kolonien(t) +
        "<tr><td class=\"c\">Planetentyp</td><td colspan=\"3\">" + esc(bild.name) + " · " + esc(sek ? sek.name : "Sektor " + k.sektor) + " · System " + k.system + " · Position " + k.planet + "</td></tr>" +
        "<tr><td class=\"c\">Rohölvorkommen</td><td colspan=\"3\"><span data-live=\"vorkommen\"></span> · Förderung <span data-live=\"foerderung\"></span></td></tr>" +
        "<tr><td class=\"c\">Laufende Aufträge</td><td colspan=\"3\" id=\"retro-auftraege\">" + auftraegeText() + "</td></tr>" +
        "<tr><td class=\"c\">Nachrichten</td><td colspan=\"3\">" + (u ? "<a href=\"#nachrichten\" class=\"gruen\">" + u + (u === 1 ? " neue Nachricht" : " neue Nachrichten") + "</a>" : "<a href=\"#nachrichten\">keine neuen</a>") +
          (letzte ? " · <a href=\"#nachrichten/" + esc(letzte.kat) + "/" + esc(letzte.id) + "\">" + esc(letzte.titel) + "</a>" : "") + "</td></tr>" +
        "<tr><td class=\"c\">Punkte</td><td colspan=\"3\"><a href=\"#rangliste\"><span data-live=\"punkte\"></span> (Platz " + (ich ? ich.platz : "–") + " von " + (rl.length || 1) + ")</a></td></tr>" +
        schildZeile(t) +
        "</table>" + schalter("retro", "retro-schalter") + "<div class=\"rt-fuss\">Sternenspiel · Retro-Ansicht · <a href=\"#uebersicht/einstellungen\">Einstellungen &amp; Spielstand</a></div></div>";
    }

    // ---------- Einstellungen (Retro-Unterseite der Übersicht) ----------
    function einstellungen() {
      var zz = z(), master = SS.kern.bau.istMaster(zz), av = D.avatarNachId(zz.avatar) || D.avatare[0], p = h.hp();
      var gespeichert = zz.zeit && zz.zeit.zuletztGespeichert;
      return "<div class=\"retro-seite\" id=\"retro-einstellungen\"><table class=\"rt\">" +
        "<tr><th colspan=\"3\">Einstellungen</th></tr>" +
        "<tr><td class=\"b\">Ansicht</td><td>" + schalter("retro", "retro-schalter klein") + "</td><td class=\"grau\">Retro-Ansicht: schlichte Tabellen, wenig Grafik. Die Wahl gilt für dieses Gerät.</td></tr>" +
        "<tr><td class=\"b\">Spielername</td><td>" + esc(zz.name || "") + "</td><td class=\"grau\">–</td></tr>" +
        "<tr><td class=\"b\">Avatar</td><td><img class=\"rt-avatar\" src=\"" + D.avatarPfad(av.id, true) + "\" alt=\"\" width=\"40\" height=\"40\"> " + esc(av.name) + "</td><td><a href=\"#\" class=\"gruen\" data-aktion=\"avatar\">ändern</a></td></tr>" +
        "<tr><td class=\"b\">Planetenbild</td><td><img class=\"rt-avatar\" src=\"" + D.planetBildPfad(p.bild, true) + "\" alt=\"\" width=\"40\" height=\"40\"> " + esc(name(p)) + "</td><td><a href=\"#\" class=\"gruen\" data-aktion=\"planetbild\">ändern</a></td></tr>" +
        "<tr><td class=\"b\">Master-Modus (Testmodus)</td><td><label><input type=\"checkbox\" data-aktion=\"retro-master\"" + (master ? " checked" : "") + "> MASTER " + (master ? "an" : "aus") + "</label></td><td class=\"grau\">keine Bau-/Forschungszeiten, keine Kosten, keine Sperren</td></tr>" +
        "</table><table class=\"rt\" id=\"spielstand-box\">" +
        "<tr><th colspan=\"2\">Spielstand</th></tr>" +
        "<tr><td colspan=\"2\" class=\"grau\" data-live=\"speicherinfo\">" + (gespeichert ? "Zuletzt gespeichert: " + F.uhrzeit(gespeichert) : "Noch nicht gespeichert") + "</td></tr>" +
        "<tr><td colspan=\"2\" class=\"c\"><button type=\"button\" class=\"rk-knopf\" data-aktion=\"speichern\">Speichern</button> <button type=\"button\" class=\"rk-knopf\" data-aktion=\"laden\">Laden</button> " +
          "<button type=\"button\" class=\"rk-knopf\" data-aktion=\"wechseln\">Spieler wechseln</button> <button type=\"button\" class=\"rk-knopf\" data-aktion=\"zuruecksetzen\">Zurücksetzen</button> " +
          "<button type=\"button\" class=\"rk-knopf\" data-aktion=\"neues-spiel-alles\">Neues Spiel (alles löschen)</button></td></tr>" +
        "<tr><td colspan=\"2\" class=\"c grau\">Zurücksetzen betrifft nur diesen Spieler. „Neues Spiel“ löscht alle Spieler in diesem Browser.</td></tr>" +
        (h.sync ? "<tr><td class=\"b c\">Google-Sicherung</td><td><div id=\"sync-spielstand\" class=\"rt-sync\">" + h.sync() + "</div></td></tr>" : "") +
        "</table><div class=\"rt-fuss\"><a href=\"#uebersicht\">← zur Übersicht</a></div></div>";
    }

    return { kopf: kopf, menue: menue, uebersicht: uebersicht, einstellungen: einstellungen };
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
