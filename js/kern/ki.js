/*
 * Sternenspiel – KI-Grundlage (0.20.0/0.20.1, Sandro t53–t55u).
 * NPC-Planeten leben in z.ki.npc (gleiches Format wie z.gegner) mit Zusatzfeld ki = { art, faktor, seit, tfSeit }; Alpha/Beta (ohne ki) bleiben.
 * FEST:
 *  - Arten: siedler (viel Verteidigung/„Minen“, Schiffe meist zivil, wachsen langsam nach, viele Rohstoffe = lukrativ),
 *    pirat (wenige Planeten, Kampfschiffe; „überfallen“ Siedler → nur Orbit-Trümmer am Siedler sichtbar, kein Bericht/Flug),
 *    rivale (5 im Universum, anfangs inaktiv, ab RIVALEN_AKTIV_TAGE aktiv; greifen den Spieler NIE an).
 *  - Stärke folgt den Spielerpunkten (Sandro pt55u): max. +10 %; ≈10 % stärker, ≈15 % gleich/leicht schwächer, Rest deutlich schwächer.
 *  - Trümmerfelder an KI-Planeten wachsen bei weiteren Überfällen und verschwinden nach max. 7 Tagen.
 *  - ≤5 neue Planeten/Tag; ≤50 % Belegung je System (Siedler+Piraten); keine direkten Nachbarpositionen (nicht in Reihe).
 *  - 0.20.1 (Sandro pt57u FEST): Die KI-Welt lebt NUR an Tagen, an denen der Spieler aktiv spielt. Pro aktivem Kalendertag
 *    (= Tick bei geöffnetem/geladenem Spiel) wird genau EIN Welt-Tag simuliert (Wachstum, Überfälle, TF-Alter, neue Planeten,
 *    Rivalen-Countdown). Offline-Tage werden NICHT nachgezogen – die Welt steht still. Alle KI-Tagesangaben (seit, tfSeit)
 *    zählen in Spieltagen (z.ki.spieltag). Minen-Offline-Produktion ist davon unberührt.
 *  - Kein Diplo/Allianz, keine KI-Expedition, kein KI-Koloniekrieg, keine Angriffe auf den Spieler.
 *  - 0.21.1 (Sandro pt62u FEST): Beim Start sofort START_SIEDLER Siedler + START_PIRATEN Piraten rund ums Heimatsystem.
 *    Rivalen bleiben bei 5 (keine neuen), verteilt über ganz Sektor 1 – nur 1–2 davon im Umkreis ≤ RIVALEN_NAH_ABSTAND Systeme.
 *    Pro Spieltag kommen weiter nur Siedler/Piraten langsam dazu. Alte Stände: Rivalen werden einmalig so umverteilt.
 *  - 0.21.0 (Sandro pt61u FEST): KI siedelt rund um das Heimatsystem (auf+ab), nahe zuerst, fern eher schwächer (durchmischt).
 * ANNAHME: KI siedelt nicht in Systemen mit eigenen Planeten oder Testgegnern (leichtes Early Game, Testphase unverändert).
 */
(function (g) {
  "use strict";
  var SS = (g.SS = g.SS || {});
  SS.kern = SS.kern || {};
  var TAG = 86400000;
  var K = {
    NEU_PRO_TAG_MAX: 5, NEU_PRO_TAG_MIN: 2, BELEGUNG_MAX: 0.5, RIVALEN: 5, RIVALEN_AKTIV_TAGE: 14, RIVALE_INAKTIV_FAKTOR: 0.5,
    PIRATEN_ANTEIL: 0.1, PIRAT_UEBERFALL_CHANCE: 0.35, TF_MAX_TAGE: 7, NPC_MAX: 400,
    MAX_UEBER_SPIELER: 1.10, DRIFT: 0.05, MIN_PUNKTE: 20,
    STREU_START: 2, STREU_JE_NPC: 1 / 6, NAH_ABSTAND: 5, FERN_ABZUG_JE_SYSTEM: 0.02, FERN_MIN: 0.45, FERN_MIX: 0.3, RIVALEN_STREU: 12, RIVALEN_NAH_MAX: 2, RIVALEN_NAH_ABSTAND: 6, START_SIEDLER: 4, START_PIRATEN: 2,
    NACHWUCHS: { siedler: 0.15, pirat: 0.35, rivale: 0.25 } // Anteil des Defizits, der pro Tag nachwächst
  };
  var MIX = { // Aufteilung des Militärwerts (Rohstoff-Äquivalent); Siedler: Verteidigung + nur zivile Schiffe (0.30.0)
    siedler: { def: 1, schiffe: 0, zivil: 1, defListe: ["raketenbatterie", "laserturm", "maschinennest", "pulslaser", "schildkuppel"], kampf: [], ziv: ["kleiner_frachter", "mittlerer_frachter", "grosser_frachter"] },
    pirat: { def: 0.15, schiffe: 0.85, zivil: 0.1, defListe: ["raketenbatterie", "laserturm"], kampf: ["kleine_drohne", "mittlere_drohne", "korvette", "fregatte"], ziv: ["kleiner_frachter"] },
    rivale: { def: 0.45, schiffe: 0.55, zivil: 0.3, defListe: ["raketenbatterie", "laserturm", "pulslaser", "ionengeschuetz"], kampf: ["kleine_drohne", "korvette", "fregatte", "zerstoerer"], ziv: ["kleiner_frachter", "mittlerer_frachter"] }
  };
  var NAMEN = { siedler: "Siedlung", pirat: "Piratennest", rivale: "Rivale" };

  function zufall(saat) { var a = saat >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  var tagVon = function (ms) { return Math.floor(ms / TAG); };
  var gleich = function (a, b) { return a.sektor === b.sektor && a.system === b.system && a.planet === b.planet; };
  var W = function () { return SS.DATEN.weltraum; };
  function kosten(d) { var c = d.kosten || {}; return (c.metall || 0) + (c.silizium || 0) + (c.rohoel || 0); }

  /** Faktor relativ zu Spielerpunkten (Verteilung FEST pt55u). */
  function wuerfleFaktor(r) {
    var x = r();
    if (x < 0.10) return 1.0 + r() * (K.MAX_UEBER_SPIELER - 1.0);
    if (x < 0.25) return 0.9 + r() * 0.1;
    return 0.35 + r() * 0.55;
  }
  function effFaktor(n, tag) {
    var f = Math.min(K.MAX_UEBER_SPIELER, n.ki.faktor);
    if (n.ki.art === "rivale" && !aktiv(n, tag)) f *= K.RIVALE_INAKTIV_FAKTOR;
    return f;
  }
  function aktiv(n, tag) { return n.ki.art !== "rivale" || tag - n.ki.seit >= K.RIVALEN_AKTIV_TAGE; }
  function punkte(z, n, tag) { return Math.round(Math.max(K.MIN_PUNKTE * n.ki.faktor, (z.punkte || 0) * effFaktor(n, tag))); }

  /**
   * 0.30.0 (Sandro pt111u): Flottenkraft des Spielers = Σ Kampfschiffe (alle Planeten + unterwegs) × Rohstoffwert × Forschungsfaktor.
   * Forschungsfaktor = √(Angriff-Faktor × (Schild+Hülle)-Faktor) – Waffen/Schild/Panzerung/Waffentyp-Forschung zählen mit.
   * Verteidigung und Gebäude zählen NICHT (Sandro: KI richtet sich nach der Flotte).
   */
  function flottenkraft(z) {
    if (!z) return 0;
    var D = SS.DATEN, WF = SS.kern.werft, leer = { forschung: {} }, anzahl = {}, fk = 0;
    var add = function (l) { Object.keys(l || {}).forEach(function (id) { anzahl[id] = (anzahl[id] || 0) + (Number(l[id]) || 0); }); };
    (z.planeten || []).forEach(function (p) { add(p.schiffe); });
    (z.flotten || []).forEach(function (f) { add(f.schiffe); });
    Object.keys(anzahl).forEach(function (id) {
      var s = D.schiffNachId(id); if (!s || s.gruppe !== "kampf" || !(anzahl[id] > 0)) return;
      var tf = 1;
      if (WF && WF.werte) { var w = WF.werte(z, s), g0 = WF.werte(leer, s);
        var fa = g0.angriff > 0 ? w.angriff / g0.angriff : 1, fh = (g0.schild + g0.huelle) > 0 ? (w.schild + w.huelle) / (g0.schild + g0.huelle) : 1;
        tf = Math.sqrt(fa * fh); }
      fk += anzahl[id] * kosten(s) * tf;
    });
    return Math.round(fk);
  }
  function kampfForschungIds() {
    var ids = { waffen: 1, schild: 1, panzerung: 1 };
    (SS.DATEN.waffentypen || []).forEach(function (w) { if (w.forschung) ids[w.forschung] = 1; });
    return Object.keys(ids);
  }
  /** 0.30.0: Forschungs-Versatz einer KI zur Spieler-Stufe (siehe BALANCE.KI_STAERKE). */
  function forschungsVersatz(n) {
    var S = SS.BALANCE.KI_STAERKE, f = n.ki.faktor, v = -2;
    if (n.ki.art === "rivale") return f >= 1.0 ? 1 : 0;
    for (var i = 0; i < S.FORSCHUNG_STUFEN.length; i++) if (f >= S.FORSCHUNG_STUFEN[i][0]) { v = S.FORSCHUNG_STUFEN[i][1]; break; }
    return v + (n.ki.art === "siedler" ? S.SIEDLER_FORSCHUNG : 0);
  }
  /** 0.30.0: Forschung einer KI (Kampf + Spionage), abgeleitet aus der Spieler-Forschung. Siedler: Spionage 0. Testgegner ohne ki: {}. */
  function npcForschung(z, n) {
    if (!n || !n.ki) return {};
    if (n.ki.forschung && typeof n.ki.forschung === "object") return JSON.parse(JSON.stringify(n.ki.forschung)); // feste Forschung (Tests / später echte Spieler)
    var fz = (z && z.forschung) || {}, v = forschungsVersatz(n), out = {};
    // nur Techniken, die der Spieler selbst schon erforscht hat (KI „erfindet“ nichts Neues)
    kampfForschungIds().concat(["spionage"]).forEach(function (id) { var sp = Number(fz[id]) || 0, st = sp > 0 ? Math.max(0, sp + v) : 0; if (st > 0) out[id] = st; });
    if (n.ki.art === "siedler") delete out.spionage;
    return out;
  }
  var lerp = function (ab, t) { t = Math.max(0, Math.min(1, t)); return ab[0] + (ab[1] - ab[0]) * t; };
  /** 0.30.0: Militärwert (Rohstoff-Äquivalent) einer KI aus ihren Punkten und der Flottenkraft fk des Spielers. */
  function militaerWert(n, pkt, fk, inaktiv) {
    var S = SS.BALANCE.KI_STAERKE, J = SS.BALANCE.PUNKTE.JE_ROHSTOFFE, f = n.ki.faktor, fk0 = Math.max(0, fk || 0);
    var rampe = Math.max(0, Math.min(1, (pkt - S.START_PUNKTE) / Math.max(1, S.RAMPE_PUNKTE - S.START_PUNKTE)));
    if (n.ki.art === "siedler") return { def: Math.min(S.SIEDLER_DEF_ANTEIL * pkt * J * rampe, S.SIEDLER_DEF_FK * fk0), zivil: S.SIEDLER_ZIVIL_ANTEIL * pkt * J * rampe, kampf: 0 };
    var q = n.ki.art === "rivale" ? lerp(S.RIVALE_FK, (f - 0.9) / 0.2) : lerp(S.PIRAT_FK, (f - 0.35) / 0.55);
    var cap = S.MAX_PUNKTE_ANTEIL * pkt * J, wert = Math.min(q * fk0, cap), m = MIX[n.ki.art];
    if (n.ki.art === "rivale" && inaktiv) wert *= K.RIVALE_INAKTIV_FAKTOR;
    return { def: wert * m.def, zivil: wert * m.schiffe * m.zivil, kampf: wert * m.schiffe * (1 - m.zivil) };
  }
  /** Budget gleichmäßig verteilen, Rest gierig auffüllen (damit auch kleine Budgets Einheiten ergeben). */
  function fuell(liste, budget, nach) {
    var out = {}, defs = liste.map(function (id) { return { id: id, d: nach(id) }; }).filter(function (x) { return x.d; });
    if (!defs.length || !(budget > 0)) return out;
    var je = budget / defs.length, rest = budget;
    defs.forEach(function (x) { var c = Math.max(1, kosten(x.d)), a = Math.floor(je / c); if (a > 0) { out[x.id] = a; rest -= a * c; } });
    for (var guard = 0; guard < 1000; guard++) { var hat = false;
      defs.forEach(function (x) { var c = Math.max(1, kosten(x.d)); if (c <= rest) { out[x.id] = (out[x.id] || 0) + 1; rest -= c; hat = true; } });
      if (!hat) break; }
    return out;
  }
  /** 0.31.0: billigste Verteidigungsanlage einer Liste (bei Gleichstand die erste). */
  function billigsteVerteidigung(liste) {
    var best = null, bk = Infinity;
    (liste || []).forEach(function (id) { var d = SS.DATEN.verteidigungNachId(id); if (d && kosten(d) < bk) { bk = kosten(d); best = id; } });
    return best;
  }
  /** 0.30.0: Lager (Beute-Basis) je KI-Punkt, gedeckelt (BALANCE.KI_LAGER). */
  function lager(n, pkt) {
    var L = SS.BALANCE.KI_LAGER, art = n.ki.art;
    return Math.floor((L.MIN[art] || 0) + (L.JE_PUNKT[art] || 0) * Math.pow(Math.max(0, pkt), L.EXPONENT || 1));
  }
  /** Zielbestand: Militär aus Flottenkraft fk des Spielers (militaerWert), Lager aus Punkten (lager). */
  function zielBestand(n, pkt, fk, inaktiv) {
    var D = SS.DATEN, m = MIX[n.ki.art], mw = militaerWert(n, pkt, fk, inaktiv);
    var sch = fuell(m.ziv, mw.zivil, D.schiffNachId), kampf = fuell(m.kampf, mw.kampf, D.schiffNachId);
    Object.keys(kampf).forEach(function (id) { sch[id] = (sch[id] || 0) + kampf[id]; });
    var r = lager(n, pkt), vt = fuell(m.defListe, mw.def, D.verteidigungNachId);
    var wache = (SS.BALANCE.KI_STAERKE.START_WACHE || {})[n.ki.art] || 0, bw = billigsteVerteidigung(m.defListe);
    if (wache > 0 && bw && !((vt[bw] || 0) >= wache)) vt[bw] = wache; // 0.31.0: Start-Wache
    return { schiffe: sch, verteidigung: vt,
      rohstoffe: { metall: Math.floor(r * 0.5), silizium: Math.floor(r * 0.33), rohoel: Math.floor(r * 0.17) } };
  }
  /** Soll einer KI am Spieltag tag (fk optional vorberechnet). */
  function sollVon(z, n, tag, fk) { return zielBestand(n, punkte(z, n, tag), fk === undefined ? flottenkraft(z) : fk, n.ki.art === "rivale" && !aktiv(n, tag)); }
  function naehere(ist, soll, rate) {
    var out = {};
    Object.keys(soll).concat(Object.keys(ist || {})).forEach(function (id) {
      var a = (ist && ist[id]) || 0, b = soll[id] || 0, n = a < b ? a + Math.ceil((b - a) * rate) : b; // über Soll → sofort auf Soll
      if (n > 0) out[id] = n;
    });
    return out;
  }

  function besetzt(z) {
    var l = (z.gegner || []).concat(z.ki.npc || []).map(function (x) { return { sektor: x.sektor, system: x.system, planet: x.planet, ki: x.ki }; });
    return l.concat(SS.kern.flotte.eigenePlaneten(z));
  }
  function gesperrteSysteme(z) {
    var s = {}; SS.kern.flotte.eigenePlaneten(z).forEach(function (e) { s[e.system] = 1; });
    (z.gegner || []).forEach(function (x) { if (!x.ki) s[x.system] = 1; }); return s;
  }
  /**
   * Freie Position nach FEST-Regeln (≤50 % KI-Belegung, keine Nachbarposition belegt). null wenn nichts frei.
   * 0.21.0 (Sandro pt61u): KI füllt sich RUND UM das Heimatsystem des Spielers auf (aufwärts UND abwärts, auch über Sektorgrenzen).
   * Abstand d = 1 + ⌊r² · Streu⌋, Streu = STREU_START + Anzahl KI · STREU_JE_NPC (wächst mit der Welt) → nahe Systeme zuerst.
   * opt.streu überschreibt die Streuung (Rivalen). Rückgabe enthält abstand (Systeme zum Heimatsystem).
   */
  function suchePosition(z, r, opt) {
    opt = opt && typeof opt === "object" ? opt : {};
    var B = SS.BALANCE.WELTRAUM, sperre = gesperrteSysteme(z), alle = besetzt(z), heim = heimSystem(z);
    var anzahl = ((z.ki && z.ki.npc) || []).length, streu = opt.streu || (K.STREU_START + anzahl * K.STREU_JE_NPC);
    for (var v = 0; v < 60; v++) {
      var sys;
      if (opt.systeme) { if (!opt.systeme.length) return null; sys = opt.systeme[Math.floor(r() * opt.systeme.length)]; }
      else { var x = r(), d = 1 + Math.floor(x * x * streu + v / 6); sys = heim + (r() < 0.5 ? -d : d); // bei Fehlversuchen langsam weiter raus
        if (sys < 1 || sys > B.SYSTEME_GESAMT) sys = heim * 2 - sys; } // am Rand spiegeln
      if (sys < 1 || sys > B.SYSTEME_GESAMT || sperre[sys]) continue;
      var hier = alle.filter(function (x) { return x.system === sys; });
      var kiZahl = hier.filter(function (x) { return x.ki && x.ki.art !== "rivale"; }).length;
      if (kiZahl + 1 > Math.floor(B.PLANETEN_PRO_SYSTEM * K.BELEGUNG_MAX)) continue;
      var pos = 1 + Math.floor(r() * B.PLANETEN_PRO_SYSTEM);
      if (hier.some(function (x) { return Math.abs(x.planet - pos) <= 1; })) continue;
      return { sektor: W().sektorVonSystem(sys), system: sys, planet: pos, abstand: Math.abs(sys - heim) };
    }
    return null;
  }
  function heimSystem(z) { return z.planeten && z.planeten.length ? SS.kern.flotte.herkunftKoord(z, z.planeten[0]).system : (SS.BALANCE.WELTRAUM.START_SYSTEM || 50); }
  /** 0.21.0: nahe KI wächst mit dem Spieler, weiter weg eher schwächer – aber durchmischt (FERN_MIX bleibt ungedämpft). */
  function abstandsFaktor(r, d) {
    if (!(d > K.NAH_ABSTAND) || r() < K.FERN_MIX) return 1;
    return Math.max(K.FERN_MIN, 1 - (d - K.NAH_ABSTAND) * K.FERN_ABZUG_JE_SYSTEM);
  }
  function neuerNpc(z, r, art, tag, k) {
    z.ki.zaehler = (z.ki.zaehler || 0) + 1;
    var n = { id: "ki-" + z.ki.zaehler, name: NAMEN[art] + " " + z.ki.zaehler, sektor: k.sektor, system: k.system, planet: k.planet,
      schiffe: {}, verteidigung: {}, rohstoffe: {}, solarsatelliten: 0, truemmer: { orbit: { metall: 0, silizium: 0 }, boden: { metall: 0, silizium: 0 } },
      ki: { art: art, faktor: Math.max(0.05, (art === "pirat" ? Math.min(wuerfleFaktor(r), 0.9) : wuerfleFaktor(r)) * (art === "rivale" ? 1 : abstandsFaktor(r, k.abstand))), seit: tag, tfSeit: null } };
    var soll = sollVon(z, n, tag);
    // Neue Planeten starten bei 40 % ihres Solls (leichtes Early Game)
    n.schiffe = naehere({}, soll.schiffe, 0.4); n.verteidigung = naehere({}, soll.verteidigung, 0.4); n.rohstoffe = soll.rohstoffe;
    z.ki.npc.push(n); return n;
  }
  function npcs(z, art) { return ((z.ki && z.ki.npc) || []).filter(function (x) { return x.ki && (!art || x.ki.art === art); }); }

  function initialisiere(z, jetzt) {
    var tag = tagVon(jetzt);
    z.ki = { saat: (Math.floor(jetzt) ^ 0x5eed) >>> 0, letzterTag: tag, spieltag: tag, zaehler: 0, start: tag, npc: [] };
    var r = zufall(z.ki.saat);
    verteileRivalen(z, r, tag);
    startBesiedlung(z, r, tag);
    z.ki.v = 6; z.ki.fk = flottenkraft(z);
  }
  /** 0.21.1: Systeme in Sektor 1 (bzw. Heimatsektor) nah (≤ RIVALEN_NAH_ABSTAND) / fern. */
  function sektorSysteme(z, nah) {
    var heim = heimSystem(z), P = W().SYSTEME_PRO_SEKTOR || 60, sek = W().sektorVonSystem(heim), out = [];
    for (var s = (sek - 1) * P + 1; s <= sek * P; s++) { var d = Math.abs(s - heim); if (d && (nah ? d <= K.RIVALEN_NAH_ABSTAND : d > K.RIVALEN_NAH_ABSTAND)) out.push(s); }
    return out;
  }
  /** 0.21.1 (pt62u): 5 Rivalen über ganz Sektor 1, davon 1–2 nah am Spieler. Bestehende Rivalen werden verschoben. */
  function verteileRivalen(z, r, tag) {
    var alt = npcs(z, "rivale"), nahZahl = 1 + Math.floor(r() * K.RIVALEN_NAH_MAX), nah = sektorSysteme(z, true), fern = sektorSysteme(z, false);
    z.ki.npc = z.ki.npc.filter(function (n) { return !(n.ki && n.ki.art === "rivale"); });
    for (var i = 0; i < K.RIVALEN; i++) {
      var k = suchePosition(z, r, { systeme: i < nahZahl ? nah : fern }); if (!k) continue;
      var o = alt[i];
      if (o) { o.sektor = k.sektor; o.system = k.system; o.planet = k.planet; z.ki.npc.push(o); } else neuerNpc(z, r, "rivale", tag, k);
    }
  }
  /** 0.21.1 (pt62u): erste Siedler + ein paar Piraten direkt zum Start. */
  function startBesiedlung(z, r, tag) {
    var i, k;
    for (i = npcs(z, "siedler").length; i < K.START_SIEDLER; i++) { k = suchePosition(z, r); if (k) neuerNpc(z, r, "siedler", tag, k); }
    for (i = npcs(z, "pirat").length; i < K.START_PIRATEN; i++) { k = suchePosition(z, r); if (k) neuerNpc(z, r, "pirat", tag, k); }
  }

  function heimSektor(z) { return SS.kern.flotte.herkunftKoord(z, z.planeten[0]).sektor; }

  /** Ein Tag Welt-Simulation. */
  function simuliereTag(z, tag, meld) {
    var r = zufall(z.ki.saat + tag * 9973), alle = npcs(z), fk = flottenkraft(z);
    // 1) Wachstum zum Soll
    alle.forEach(function (n) {
      if (n.ki.art === "rivale" && !aktiv(n, tag)) return;
      var soll = sollVon(z, n, tag, fk), rate = K.NACHWUCHS[n.ki.art];
      n.schiffe = naehere(n.schiffe, soll.schiffe, rate); n.verteidigung = naehere(n.verteidigung, soll.verteidigung, rate);
      ["metall", "silizium", "rohoel"].forEach(function (id) { var a = n.rohstoffe[id] || 0, b = soll.rohstoffe[id]; n.rohstoffe[id] = a < b ? a + Math.ceil((b - a) * 0.3) : a; });
    });
    // 2) Trümmer-Alter: nach TF_MAX_TAGE weg
    alle.forEach(function (n) {
      var o = n.truemmer.orbit, hat = o.metall + o.silizium > 0;
      if (!hat) { n.ki.tfSeit = null; return; }
      if (n.ki.tfSeit === null || n.ki.tfSeit === undefined) n.ki.tfSeit = tag;
      if (tag - n.ki.tfSeit >= K.TF_MAX_TAGE) { o.metall = 0; o.silizium = 0; n.ki.tfSeit = null; }
    });
    // 3) Piraten-Überfälle auf Siedler (nur Orbit-TF, kein Bericht)
    var siedler = npcs(z, "siedler");
    if (siedler.length) npcs(z, "pirat").forEach(function (p) {
      if (r() >= K.PIRAT_UEBERFALL_CHANCE) return;
      var nah = siedler.filter(function (s) { return s.sektor === p.sektor; }), ziel = (nah.length ? nah : siedler)[Math.floor(r() * (nah.length || siedler.length))];
      var verlust = 0;
      ["schiffe", "verteidigung"].forEach(function (t) { Object.keys(ziel[t]).forEach(function (id) {
        var d = t === "schiffe" ? SS.DATEN.schiffNachId(id) : SS.DATEN.verteidigungNachId(id), weg = Math.floor(ziel[t][id] * (0.05 + r() * 0.1));
        if (weg > 0 && d) { ziel[t][id] -= weg; verlust += weg * kosten(d); if (!ziel[t][id]) delete ziel[t][id]; } }); });
      var tf = Math.max(2000, Math.floor(verlust * 0.3)); // ANNAHME: 30 % als Orbit-Trümmer, mind. 2.000
      ziel.truemmer.orbit.metall += Math.floor(tf * 0.6); ziel.truemmer.orbit.silizium += Math.floor(tf * 0.4);
      if (ziel.ki.tfSeit === null || ziel.ki.tfSeit === undefined) ziel.ki.tfSeit = tag; // wächst, Alter läuft ab erstem TF
    });
    // 4) Neue Planeten (≤5/Tag)
    if (npcs(z).length < K.NPC_MAX) {
      var neu = K.NEU_PRO_TAG_MIN + Math.floor(r() * (K.NEU_PRO_TAG_MAX - K.NEU_PRO_TAG_MIN + 1));
      for (var i = 0; i < neu; i++) {
        var pir = npcs(z, "pirat").length, sie = npcs(z, "siedler").length;
        var art = (pir < Math.max(1, Math.floor((sie + 1) * K.PIRATEN_ANTEIL)) && r() < 0.3) ? "pirat" : "siedler";
        var k = suchePosition(z, r);
        if (k) neuerNpc(z, r, art, tag, k);
      }
    }
    // 5) Rivale wird aktiv → Meldung
    npcs(z, "rivale").forEach(function (n) { if (tag - n.ki.seit === K.RIVALEN_AKTIV_TAGE && meld) meld.push({ art: "ki", text: n.name + " ist aktiv geworden." }); });
  }

  /** 0.29.1: Flotte/Verteidigung aller KI-Planeten auf das aktuelle Soll kappen (nur nach unten; Rohstoffe bleiben). */
  /** 0.31.0: fehlende Start-Wache (billigste Verteidigung) bei Piraten/Rivalen sofort ergänzen. */
  function startWache(z) {
    var W0 = SS.BALANCE.KI_STAERKE.START_WACHE || {};
    npcs(z).forEach(function (n) {
      var w = W0[n.ki.art] || 0, id = w > 0 ? billigsteVerteidigung(MIX[n.ki.art].defListe) : null;
      if (id && !((n.verteidigung[id] || 0) >= w)) n.verteidigung[id] = w;
    });
  }
  /** Militär (und mit lagerAuch: Lager) sofort auf das Soll kappen – nie erhöhen. */
  function kappeAufSoll(z, tag, lagerAuch) {
    var fk = flottenkraft(z);
    npcs(z).forEach(function (n) {
      var soll = sollVon(z, n, tag, fk);
      n.schiffe = naehere(n.schiffe, soll.schiffe, 0); n.verteidigung = naehere(n.verteidigung, soll.verteidigung, 0);
      if (lagerAuch) ["metall", "silizium", "rohoel"].forEach(function (id) { if ((n.rohstoffe[id] || 0) > soll.rohstoffe[id]) n.rohstoffe[id] = soll.rohstoffe[id]; });
    });
    if (z.ki) z.ki.fk = fk;
  }

  /** 0.33.0 (Sandro pt123u): Siedler-Lager einmalig auf das neue Soll kappen (nie erhöhen). Piraten/Rivalen und Militär bleiben unverändert. */
  function kappeSiedlerLager(z, tag) {
    var fk = flottenkraft(z);
    npcs(z, "siedler").forEach(function (n) {
      var soll = sollVon(z, n, tag, fk);
      ["metall", "silizium", "rohoel"].forEach(function (id) { if ((n.rohstoffe[id] || 0) > soll.rohstoffe[id]) n.rohstoffe[id] = soll.rohstoffe[id]; });
    });
  }

  /** Aktueller Spieltag (zählt nur aktive Tage). Ohne z/ältere Stände: Kalendertag. */
  function spielTag(z, jetzt) { return z && z.ki && isFinite(z.ki.spieltag) ? z.ki.spieltag : tagVon(jetzt); }

  /** Tick-Hook (0.20.1): neuer Kalendertag mit Aktivität → genau EIN Welt-Tag. Offline-Tage werden nicht nachgezogen. */
  function tick(z, jetzt) {
    if (!z || !z.planeten || !z.planeten.length) return [];
    if (!z.ki || typeof z.ki !== "object" || !isFinite(z.ki.letzterTag)) initialisiere(z, jetzt);
    if (!isFinite(z.ki.spieltag)) z.ki.spieltag = z.ki.letzterTag; // Migration 0.20.0 → Spieltage stetig weiterzählen
    if (!(z.ki.v >= 2)) { var rm = zufall(z.ki.saat ^ 0x2121); verteileRivalen(z, rm, z.ki.spieltag); startBesiedlung(z, rm, z.ki.spieltag); z.ki.v = 2; } // Migration 0.21.1
    var migriert = false;
    if (!(z.ki.v >= 4)) { kappeAufSoll(z, z.ki.spieltag, true); z.ki.v = 4; migriert = true; } // Migration 0.30.0 (ersetzt 0.29.1/v3): Militär nach Flottenkraft, Lager gedeckelt
    if (!(z.ki.v >= 5)) { startWache(z); z.ki.v = 5; migriert = true; } // Migration 0.31.0: Piraten/Rivalen bekommen sofort ihre Start-Wache
    if (!(z.ki.v >= 6)) { kappeSiedlerLager(z, z.ki.spieltag); z.ki.v = 6; migriert = true; } // Migration 0.33.0: Siedler-Lager auf das neue (1.000 + 150 × P^0,8) Soll kappen, einmalig
    if (!migriert) { var fkJetzt = flottenkraft(z); if (fkJetzt < (z.ki.fk || 0) * 0.9) kappeAufSoll(z, z.ki.spieltag); else if (fkJetzt > (z.ki.fk || 0)) z.ki.fk = fkJetzt; } // Flotte verloren → KI sofort mit runter
    var heute = tagVon(jetzt), meld = [];
    if (heute <= z.ki.letzterTag) return meld;
    z.ki.spieltag += 1;
    simuliereTag(z, z.ki.spieltag, meld);
    z.ki.letzterTag = heute;
    return meld;
  }

  /** Spionage-Drift: täglich leicht ± (deterministisch je Planet+Tag), max. ±DRIFT. */
  function driftFaktor(z, n, jetzt) {
    var h = 0, s = String(n.id); for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
    var r = zufall(((z.ki && z.ki.saat) || 1) ^ h ^ (tagVon(jetzt) * 2654435761));
    return 1 + (r() * 2 - 1) * K.DRIFT;
  }
  function drift(z, n, liste, jetzt) {
    var f = driftFaktor(z, n, jetzt), out = {};
    Object.keys(liste || {}).forEach(function (id) { var v = Math.max(0, Math.round(liste[id] * f)); if (v > 0 || liste[id] > 0) out[id] = Math.max(liste[id] > 0 ? 1 : 0, v); });
    return out;
  }
  function tfAlterTage(n, jetzt, z) { return n.ki && n.ki.tfSeit !== null && n.ki.tfSeit !== undefined ? spielTag(z, jetzt) - n.ki.tfSeit : null; }
  function bereinigeKi(x) {
    if (!x || typeof x !== "object" || !MIX[x.art]) return undefined;
    return { art: x.art, faktor: Math.max(0.05, Math.min(K.MAX_UEBER_SPIELER, Number(x.faktor) || 0.5)), seit: Math.floor(Number(x.seit) || 0),
      tfSeit: x.tfSeit === null || x.tfSeit === undefined ? null : Math.floor(Number(x.tfSeit) || 0),
      forschung: x.forschung && typeof x.forschung === "object" ? Object.keys(x.forschung).reduce(function (o, k) { var v = Math.floor(Number(x.forschung[k]) || 0); if (v > 0) o[k] = v; return o; }, {}) : undefined };
  }

  SS.kern.ki = { K: K, TAG: TAG, tick: tick, initialisiere: initialisiere, simuliereTag: simuliereTag, punkte: function (z, n, jetzt) { return punkte(z, n, spielTag(z, jetzt)); },
    aktiv: function (n, jetzt, z) { return aktiv(n, spielTag(z, jetzt)); }, spielTag: spielTag, zielBestand: zielBestand, suchePosition: suchePosition, sektorSysteme: sektorSysteme, abstandsFaktor: abstandsFaktor, heimSystem: heimSystem, npcs: npcs,
    driftFaktor: driftFaktor, drift: drift, flottenkraft: flottenkraft, npcForschung: npcForschung, forschungsVersatz: forschungsVersatz, militaerWert: militaerWert, lager: lager, sollVon: sollVon, billigsteVerteidigung: billigsteVerteidigung, startWache: startWache, kappeAufSoll: kappeAufSoll, kappeSiedlerLager: kappeSiedlerLager, MIX: MIX, tfAlterTage: tfAlterTage, bereinigeKi: bereinigeKi, wuerfleFaktor: wuerfleFaktor, zufall: zufall, NAMEN: NAMEN };
})(typeof globalThis !== "undefined" ? globalThis : this);
