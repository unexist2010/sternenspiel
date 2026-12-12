/*
 * Sternenspiel – Missionen (0.35.0, Sandro t157u). DOM-frei.
 * Zustand im Spielstand: z.missionen = { v: 1, status: { <id>: "abgeholt" | "uebersprungen" }, gemeldet: { <id>: zeit } }.
 * Kette: aktiv ist immer die erste Mission ohne Status. Ziele werden live aus dem Spielstand gelesen (keine Zähler nötig).
 * Bestehende Spieler (Spielstand ohne z.missionen): einmalig beim Laden werden alle Missionen, deren Ziele schon erfüllt sind,
 *   als „uebersprungen“ markiert (✓ ohne Belohnung) – sonst bekäme ein weiter Spieler mit einem Klick alle Pakete (ENTSCHEIDUNG, dokumentiert).
 */
(function (g) {
  "use strict";
  var SS = (g.SS = g.SS || {});
  SS.kern = SS.kern || {};
  var D = function () { return SS.DATEN; };
  var RS = ["metall", "silizium", "rohoel", "kunststoff_t1", "kunststoff_t2", "kunststoff_t3"];

  function neu() { return { v: 1, status: {}, gemeldet: {} }; }
  function sicher(z) {
    var m = z.missionen;
    if (!m || typeof m !== "object") m = z.missionen = neu();
    if (!m.status || typeof m.status !== "object") m.status = {};
    if (!m.gemeldet || typeof m.gemeldet !== "object") m.gemeldet = {};
    Object.keys(m.status).forEach(function (id) { if (!D().missionNachId(id) || (m.status[id] !== "abgeholt" && m.status[id] !== "uebersprungen")) delete m.status[id]; });
    return m;
  }
  var summe = function (o, id) { return (o && Number(o[id])) || 0; };
  function maxGebaeude(z, id) { return (z.planeten || []).reduce(function (s, p) { return Math.max(s, summe(p.gebaeude, id)); }, 0); }
  function anzahlSchiffe(z, id) {
    var n = (z.planeten || []).reduce(function (s, p) { return s + (id === "solarsatellit" ? Number(p.solarsatelliten) || 0 : summe(p.schiffe, id)); }, 0);
    return n + (z.flotten || []).reduce(function (s, f) { return s + summe(f.schiffe, id); }, 0);
  }
  /** Irgendein Raumschiff (ohne Solarsatelliten) auf einem Planeten oder unterwegs – schaltet Tutorial Teil 2 frei. */
  function hatSchiffe(z) {
    var n = function (o) { return Object.keys(o || {}).some(function (id) { return id !== "solarsatellit" && Number(o[id]) > 0; }); };
    return (z.planeten || []).some(function (p) { return n(p.schiffe); }) || (z.flotten || []).some(function (f) { return n(f.schiffe); });
  }
  function anzahlVert(z, id) { return (z.planeten || []).reduce(function (s, p) { return s + summe(p.verteidigung, id); }, 0); }
  function hatSpionage(z) { return !!z.letzterSpionagebericht || (z.nachrichten || []).some(function (n) { return n && n.kat === "spionage"; }); }
  function hatExpedition(z) { return (z.flotten || []).some(function (f) { return f.mission === "expedition"; }) || (z.nachrichten || []).some(function (n) { return n && n.kat === "expedition"; }); }
  function startplatz(z, b) { var BA = SS.kern.bau; return (z.planeten || []).reduce(function (s, p) { return Math.max(s, BA.startplatzStufe(p, b) || 0); }, 0); }
  function name(art, id) {
    var d = art === "gebaeude" ? D().gebaeudeNachId(id) : art === "forschung" ? D().forschungNachId(id) : art === "schiff" ? (id === "solarsatellit" ? { name: "Solarsatellit" } : D().schiffNachId(id)) : D().verteidigungNachId(id);
    return d ? d.name : id;
  }
  /** Stand eines Ziels: { text, ist, soll, ok } */
  function zielStand(z, x) {
    var ist, soll = 1, text;
    if (x.typ === "gebaeude") { ist = maxGebaeude(z, x.id); soll = x.stufe; text = name("gebaeude", x.id) + " Stufe " + x.stufe; }
    else if (x.typ === "forschung") { ist = summe(z.forschung, x.id); soll = x.stufe; text = name("forschung", x.id) + " Stufe " + x.stufe; }
    else if (x.typ === "forschungStart") { ist = summe(z.forschung, x.id) > 0 || (z.forschungsauftrag && z.forschungsauftrag.id === x.id) ? 1 : 0; text = "Forschung „" + name("forschung", x.id) + "“ starten"; }
    else if (x.typ === "schiff") { ist = anzahlSchiffe(z, x.id); soll = x.anzahl; text = (x.anzahl > 1 ? x.anzahl + "× " : "") + name("schiff", x.id) + " bauen"; }
    else if (x.typ === "verteidigung") { ist = anzahlVert(z, x.id); soll = x.anzahl; text = (x.anzahl > 1 ? x.anzahl + "× " : "") + name("verteidigung", x.id) + " bauen"; }
    else if (x.typ === "startplatz") { ist = startplatz(z, x.buchstabe); soll = x.stufe; text = "Startplatz " + x.buchstabe + " Stufe " + x.stufe; }
    else if (x.typ === "spionage") { ist = hatSpionage(z) ? 1 : 0; text = "Einen fremden Planeten ausspionieren"; }
    else if (x.typ === "expedition") { ist = hatExpedition(z) ? 1 : 0; text = "Eine Expedition starten"; }
    else if (x.typ === "planeten") { ist = (z.planeten || []).length; soll = x.anzahl; text = "Eine Kolonie gründen (" + x.anzahl + " Planeten)"; }
    else { ist = 0; text = x.typ; }
    return { text: text, ist: Math.min(ist, soll), soll: soll, ok: ist >= soll };
  }
  function erfuellt(z, m) { return m.ziele.every(function (x) { return zielStand(z, x).ok; }); }
  function aktuelle(z) { var st = sicher(z).status; return D().missionen.filter(function (m) { return !st[m.id]; })[0] || null; }
  /** Liste aller Missionen mit Zustand: abgeholt | uebersprungen | bereit (aktiv + erfüllt) | aktiv | gesperrt */
  function liste(z) {
    var st = sicher(z).status, akt = aktuelle(z);
    return D().missionen.map(function (m, i) {
      var zs = m.ziele.map(function (x) { return zielStand(z, x); }), ok = zs.every(function (x) { return x.ok; });
      var zustand = st[m.id] || (akt && akt.id === m.id ? (ok ? "bereit" : "aktiv") : "gesperrt");
      return { nr: i + 1, mission: m, zustand: zustand, ziele: zs, erfuellt: ok };
    });
  }
  /** 0.35.1: Belohnung (Rohstoffe + Einheiten) geht auf den Planeten p (Standard: Hauptplanet) – dessen eigenes Lager. */
  function abholen(z, id, jetzt, planet) {
    var m = D().missionNachId(id), akt = aktuelle(z);
    if (!m) return { ok: false, grund: "Mission unbekannt." };
    if (sicher(z).status[id]) return { ok: false, grund: "Belohnung schon abgeholt." };
    if (!akt || akt.id !== id) return { ok: false, grund: "Erst die vorherigen Missionen abschließen." };
    if (!erfuellt(z, m)) return { ok: false, grund: "Noch nicht alle Ziele erfüllt." };
    var b = m.belohnung, hp = planet || z.planeten[0], lg = SS.kern.bau.lager(z, hp);
    RS.forEach(function (r) { if (b[r]) lg[r] = (lg[r] || 0) + b[r]; });
    if (b.schiffe) { hp.schiffe = hp.schiffe || {}; Object.keys(b.schiffe).forEach(function (id) { hp.schiffe[id] = (hp.schiffe[id] || 0) + b.schiffe[id]; }); }
    if (b.verteidigung) { hp.verteidigung = hp.verteidigung || {}; Object.keys(b.verteidigung).forEach(function (id) { hp.verteidigung[id] = (hp.verteidigung[id] || 0) + b.verteidigung[id]; }); }
    z.missionen.status[id] = "abgeholt";
    var naechste = aktuelle(z);
    return { ok: true, mission: m, belohnung: m.belohnung, naechste: naechste, meldungen: pruefe(z, jetzt) };
  }
  /** Meldet (einmal je Mission) die aktive Mission, sobald alle Ziele erfüllt sind → Nachricht + Rückgabe für die UI. */
  function pruefe(z, jetzt) {
    if (!z || !z.planeten || !z.planeten.length || !z.missionen) return []; // ohne z.missionen: erst migriere() (Bestand abhaken), nie hier anlegen
    var mz = sicher(z), akt = aktuelle(z), out = [];
    if (akt && !mz.gemeldet[akt.id] && erfuellt(z, akt)) {
      mz.gemeldet[akt.id] = jetzt;
      out.push({ id: akt.id, titel: akt.titel, text: "Mission „" + akt.titel + "“ erfüllt – Belohnung im Menü „Missionen“ abholen." });
      if (SS.kern.nachrichten) SS.kern.nachrichten.neu(z, { kat: "spieler", zeit: jetzt, titel: "Mission erfüllt: " + akt.titel,
        text: "Alle Ziele erfüllt. Belohnung: " + belohnungText(akt.belohnung) + " – unter „Missionen“ abholen." });
    }
    return out;
  }
  /** Nur Rohstoffe der Belohnung (für Kosten-Anzeige). */
  function belohnungRohstoffe(b) { var o = {}; RS.forEach(function (r) { if (b[r]) o[r] = b[r]; }); return o; }
  /** Einheiten der Belohnung als Text, z. B. „1× Kleine Drohne“. */
  function belohnungEinheiten(b) {
    var l = [];
    Object.keys(b.schiffe || {}).forEach(function (id) { l.push(b.schiffe[id] + "× " + name("schiff", id)); });
    Object.keys(b.verteidigung || {}).forEach(function (id) { l.push(b.verteidigung[id] + "× " + name("verteidigung", id)); });
    return l;
  }
  function belohnungText(b) {
    var zahl = function (n) { return SS.format ? SS.format.zahl(n) : String(n); };
    return RS.filter(function (r) { return b[r]; }).map(function (r) { var d = D().rohstoffNachId ? D().rohstoffNachId(r) : null; return zahl(b[r]) + " " + (d ? d.name : r); })
      .concat(belohnungEinheiten(b)).join(", ");
  }
  /** Einmalig für Spielstände ohne Missionen (bestehende Spieler): schon erfüllte Missionen ohne Belohnung abhaken. */
  function fuerBestand(z) {
    var mz = sicher(z), n = 0;
    D().missionen.forEach(function (m) { if (!mz.status[m.id] && erfuellt(z, m)) { mz.status[m.id] = "uebersprungen"; mz.gemeldet[m.id] = 1; n += 1; } });
    return n;
  }
  function bereit(z) { var a = aktuelle(z); return !!(a && erfuellt(z, a)); }

  SS.kern.missionen = { neu: neu, sicher: sicher, zielStand: zielStand, erfuellt: erfuellt, aktuelle: aktuelle, liste: liste, abholen: abholen,
    hatSchiffe: hatSchiffe, pruefe: pruefe, fuerBestand: fuerBestand, bereit: bereit, belohnungText: belohnungText, belohnungRohstoffe: belohnungRohstoffe, belohnungEinheiten: belohnungEinheiten, ROHSTOFFE: RS };
})(typeof globalThis !== "undefined" ? globalThis : this);
