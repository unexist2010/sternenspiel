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
 *  - 0.34.0 (Sandro t146u FEST): GEMEINSAMES UNIVERSUM – NPC-Identitäten (ID, Name, Art, Koordinate, relativer Faktor) kommen aus der
 *    festen Saat SS.BALANCE.UNIVERSUM und sind bei allen Spielern gleich (rund um die Universums-Mitte, System 50 bleibt frei).
 *    Stärke weiter je Spieler (Punkte + Flottenkraft). Eigene Planeten/Testgegner verdrängen NPCs auf gleicher Koordinate.
 *    Alte Stände (zufällige KI je Spielstand) werden einmalig umgestellt (universumPruefen).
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
    // 0.39.0 (Sandro pt172u): Söldner – 3 am Welt-Tag 0, danach alle SOELDNER_ALLE_TAGE Welt-Tage einer, höchstens SOELDNER_MAX; 4–14 Systeme von der Mitte
    SOELDNER_START: 3, SOELDNER_ALLE_TAGE: 12, SOELDNER_MAX: 8, SOELDNER_ABSTAND: [4, 14],
    NACHWUCHS: { siedler: 0.15, pirat: 0.35, rivale: 0.25, soeldner: 0.2 } // Anteil des Defizits, der pro Tag nachwächst
  };
  var MIX = { // Aufteilung des Militärwerts (Rohstoff-Äquivalent); Siedler: Verteidigung + nur zivile Schiffe (0.30.0)
    siedler: { def: 1, schiffe: 0, zivil: 1, defListe: ["raketenbatterie", "laserturm", "pulslaser", "schildkuppel"], kampf: [], ziv: ["kleiner_frachter", "mittlerer_frachter", "grosser_frachter"] },
    pirat: { def: 0.15, schiffe: 0.85, zivil: 0.1, defListe: ["raketenbatterie", "laserturm"], kampf: ["kleine_drohne", "mittlere_drohne", "korvette", "fregatte"], ziv: ["kleiner_frachter"] },
    rivale: { def: 0.45, schiffe: 0.55, zivil: 0.3, defListe: ["raketenbatterie", "laserturm", "pulslaser", "ionengeschuetz"], kampf: ["kleine_drohne", "korvette", "fregatte", "zerstoerer"], ziv: ["kleiner_frachter", "mittlerer_frachter"] },
    // 0.39.0: Söldner – starke Verteidigung (50 %) + schwere Kampfschiffe, kaum Zivilschiffe
    soeldner: { def: 0.5, schiffe: 0.5, zivil: 0.05, defListe: ["raketenbatterie", "laserturm", "pulslaser", "ionengeschuetz", "schildkuppel"], kampf: ["korvette", "fregatte", "zerstoerer", "kreuzer"], ziv: ["mittlerer_frachter", "grosser_frachter"] }
  };
  var NAMEN = { siedler: "Siedlung", pirat: "Piratennest", rivale: "Rivale", soeldner: "Söldnerlager" };
  /** 0.39.0: Anzeigename + Farbe je KI-Art (Weltraum, Spionagebericht, Rangliste). */
  var ART_NAME = { siedler: "Siedler", pirat: "Pirat", rivale: "Rivale", soeldner: "Söldner" };
  var ART_FARBE = { siedler: "#8fe08f", pirat: "#ff7a5a", rivale: "#c9a6ff", soeldner: "#ffd24a" };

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
  function flottenkraftRoh(z) {
    if (!z) return { fk: 0, anzahl: 0 };
    var D = SS.DATEN, WF = SS.kern.werft, leer = { forschung: {} }, anzahl = {}, fk = 0, n = 0;
    var add = function (l) { Object.keys(l || {}).forEach(function (id) { anzahl[id] = (anzahl[id] || 0) + (Number(l[id]) || 0); }); };
    (z.planeten || []).forEach(function (p) { add(p.schiffe); });
    (z.flotten || []).forEach(function (f) { add(f.schiffe); });
    Object.keys(anzahl).forEach(function (id) {
      var s = D.schiffNachId(id); if (!s || s.gruppe !== "kampf" || !(anzahl[id] > 0)) return;
      var tf = 1;
      if (WF && WF.werte) { var w = WF.werte(z, s), g0 = WF.werte(leer, s);
        var fa = g0.angriff > 0 ? w.angriff / g0.angriff : 1, fh = (g0.schild + g0.huelle) > 0 ? (w.schild + w.huelle) / (g0.schild + g0.huelle) : 1;
        tf = Math.sqrt(fa * fh); }
      fk += anzahl[id] * kosten(s) * tf; n += anzahl[id];
    });
    return { fk: fk, anzahl: n };
  }
  /** Größte Startbahn-Kapazität (Σ Startplätze A–Z) eines einzelnen eigenen Planeten = so viele Schiffe starten gleichzeitig. */
  function startKapazitaet(z) {
    var BA = SS.kern.bau, m = 0;
    (z && z.planeten || []).forEach(function (p) { m = Math.max(m, BA && BA.kapazitaet ? BA.kapazitaet(p) : 0); });
    return m;
  }
  /**
   * 0.36.0 (Sandro pt167u, FEST): wirksame Flottenkraft = Ø-Wert je Kampfschiff × min(Anzahl Kampfschiffe, Startbahn-Kapazität des Planeten
   * mit der größten Kapazität). Gemischte Flotten zählen mit dem gewichteten Durchschnitt; ist die Kapazität größer als die Flotte,
   * zählt die echte Flotte (keine Hochrechnung). 5.000 Schlachtschiffe bei 50 Startplätzen = 50 Schlachtschiffe Gegenwert.
   */
  function flottenkraft(z) {
    var r = flottenkraftRoh(z);
    if (!(r.anzahl > 0)) return 0;
    return Math.round(r.fk / r.anzahl * Math.min(r.anzahl, startKapazitaet(z)));
  }
  function kampfForschungIds() {
    var ids = { waffen: 1, schild: 1, panzerung: 1 };
    (SS.DATEN.waffentypen || []).forEach(function (w) { if (w.forschung) ids[w.forschung] = 1; });
    return Object.keys(ids);
  }
  /** 0.30.0: Forschungs-Versatz einer KI zur Spieler-Stufe (siehe BALANCE.KI_STAERKE). */
  function forschungsVersatz(n) {
    var S = SS.BALANCE.KI_STAERKE, f = n.ki.faktor, v = -2;
    if (n.ki.art === "soeldner") return 1; // 0.39.0: Elite – immer eine Stufe über dir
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
    var q = n.ki.art === "soeldner" ? lerp(S.SOELDNER_FK, (f - 0.9) / 0.2) : n.ki.art === "rivale" ? lerp(S.RIVALE_FK, (f - 0.9) / 0.2) : lerp(S.PIRAT_FK, (f - 0.35) / 0.55);
    var cap = (n.ki.art === "soeldner" ? S.SOELDNER_MAX_PUNKTE_ANTEIL : S.MAX_PUNKTE_ANTEIL) * pkt * J, wert = Math.min(q * fk0, cap), m = MIX[n.ki.art];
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

  function heimSystem(z) { return z.planeten && z.planeten.length ? SS.kern.flotte.herkunftKoord(z, z.planeten[0]).system : (SS.BALANCE.WELTRAUM.START_SYSTEM || 50); }
  /** 0.21.0: nahe KI stärker, weiter weg eher schwächer – aber durchmischt (FERN_MIX bleibt ungedämpft). 0.34.0: Abstand zur Universums-Mitte. */
  function abstandsFaktor(r, d) {
    if (!(d > K.NAH_ABSTAND) || r() < K.FERN_MIX) return 1;
    return Math.max(K.FERN_MIN, 1 - (d - K.NAH_ABSTAND) * K.FERN_ABZUG_JE_SYSTEM);
  }
  function npcs(z, art) { return ((z.ki && z.ki.npc) || []).filter(function (x) { return x.ki && (!art || x.ki.art === art); }); }

  // ---------- 0.34.0 (Sandro t146u FEST): gemeinsames Universum ----------
  // Identitäten (ID, Name, Art, Koordinate, relativer Faktor, Welt-Tag) hängen NUR von BALANCE.UNIVERSUM.SAAT ab → bei allen Spielern gleich.
  // Pro Spieler lebt nur der Zustand (Schiffe, Verteidigung, Lager, Trümmer) – und die Stärke aus SEINEN Punkten + SEINER Flottenkraft.
  // Welt-Tag w = z.ki.spieltag − z.ki.start (nur aktive Tage zählen, 0.20.1). Eigene Planeten/Testgegner verdrängen NPCs auf gleicher Koordinate.
  var UV = function () { return SS.BALANCE.UNIVERSUM || { SAAT: 0x53544e31, VERSION: 1, ID_PRAEFIX: "u1-" }; };
  var MAX_WELT_TAGE = 3650, uCache = null;
  function uMitte() { return SS.BALANCE.WELTRAUM.START_SYSTEM || 50; }
  var kSchl = function (k) { return k.sektor + ":" + k.system + ":" + k.planet; };
  /** Freie Position im Universum (≤50 % Belegung je System ohne Rivalen, keine Nachbarposition belegt) rund um die Mitte; die Mitte selbst bleibt frei. */
  function uPosition(c, r, opt) {
    opt = opt || {};
    var B = SS.BALANCE.WELTRAUM, mitte = uMitte(), streu = opt.streu || (K.STREU_START + c.liste.length * K.STREU_JE_NPC);
    for (var v = 0; v < 60; v++) {
      var sys;
      if (opt.systeme) { if (!opt.systeme.length) return null; sys = opt.systeme[Math.floor(r() * opt.systeme.length)]; }
      else { var x = r(), d = 1 + Math.floor(x * x * streu + v / 6); sys = mitte + (r() < 0.5 ? -d : d);
        if (sys < 1 || sys > B.SYSTEME_GESAMT) sys = mitte * 2 - sys; }
      if (sys < 1 || sys > B.SYSTEME_GESAMT) continue;
      var hier = c.proSystem[sys] || [];
      if (hier.filter(function (u) { return u.art !== "rivale"; }).length + 1 > Math.floor(B.PLANETEN_PRO_SYSTEM * K.BELEGUNG_MAX)) continue;
      var pos = 1 + Math.floor(r() * B.PLANETEN_PRO_SYSTEM);
      if (hier.some(function (u) { return Math.abs(u.planet - pos) <= 1; })) continue;
      return { sektor: W().sektorVonSystem(sys), system: sys, planet: pos, abstand: Math.abs(sys - mitte) };
    }
    return null;
  }
  function uNeu(c, r, art, tag, k) {
    c.zaehler += 1; c.art[art] = (c.art[art] || 0) + 1;
    var basis = art === "pirat" ? Math.min(wuerfleFaktor(r), 0.9) : wuerfleFaktor(r);
    var u = { id: UV().ID_PRAEFIX + c.zaehler, name: NAMEN[art] + " " + c.zaehler, art: art, sektor: k.sektor, system: k.system, planet: k.planet, tag: tag,
      faktor: Math.max(0.05, basis * (art === "rivale" ? 1 : abstandsFaktor(r, k.abstand))) };
    Object.freeze(u); c.liste.push(u); (c.proSystem[k.system] = c.proSystem[k.system] || []).push(u);
    return u;
  }
  /** Ein Welt-Tag des Universums: Tag 0 = 5 Rivalen (1–2 nah der Mitte, Rest in Sektor 1) + Start-Siedler/Piraten; danach 2–5 neue je Tag. */
  function uTag(c, d) {
    var U = UV(), i, k;
    if (d === 0) {
      var r = zufall(U.SAAT), m = uMitte(), P = W().SYSTEME_PRO_SEKTOR || 60, sek = W().sektorVonSystem(m), nah = [], fern = [];
      for (var s = (sek - 1) * P + 1; s <= sek * P; s++) { var ab = Math.abs(s - m); if (ab) (ab <= K.RIVALEN_NAH_ABSTAND ? nah : fern).push(s); }
      var nahZahl = 1 + Math.floor(r() * K.RIVALEN_NAH_MAX);
      for (i = 0; i < K.RIVALEN; i++) { k = uPosition(c, r, { systeme: i < nahZahl ? nah : fern }); if (k) uNeu(c, r, "rivale", 0, k); }
      for (i = 0; i < K.START_SIEDLER; i++) { k = uPosition(c, r); if (k) uNeu(c, r, "siedler", 0, k); }
      for (i = 0; i < K.START_PIRATEN; i++) { k = uPosition(c, r); if (k) uNeu(c, r, "pirat", 0, k); }
      return;
    }
    if (c.liste.length >= K.NPC_MAX) return;
    var rt = zufall((U.SAAT + d * 9973) >>> 0), neu = K.NEU_PRO_TAG_MIN + Math.floor(rt() * (K.NEU_PRO_TAG_MAX - K.NEU_PRO_TAG_MIN + 1));
    for (i = 0; i < neu && c.liste.length < K.NPC_MAX; i++) {
      var pir = c.art.pirat || 0, sie = c.art.siedler || 0;
      var art = (pir < Math.max(1, Math.floor((sie + 1) * K.PIRATEN_ANTEIL)) && rt() < 0.3) ? "pirat" : "siedler";
      k = uPosition(c, rt); if (k) uNeu(c, rt, art, d, k);
    }
  }
  /** Alle NPC-Identitäten des gemeinsamen Universums bis Welt-Tag bisTag (rein, deterministisch, zwischengespeichert). */
  function universum(bisTag) {
    var U = UV(); bisTag = Math.max(0, Math.min(MAX_WELT_TAGE, Math.floor(Number(bisTag) || 0)));
    if (!uCache || uCache.saat !== U.SAAT || uCache.version !== U.VERSION) uCache = { saat: U.SAAT, version: U.VERSION, tage: -1, liste: [], proSystem: {}, zaehler: 0, art: {} };
    while (uCache.tage < bisTag) { uCache.tage += 1; uTag(uCache, uCache.tage); }
    return uCache.liste.filter(function (u) { return u.tag <= bisTag; });
  }
  /**
   * 0.39.0 (Sandro pt172u): Söldner-Lager im gemeinsamen Universum. Eigene Zufallsfolge + eigene IDs (u1-s1 …) → die bisherigen NPC-IDs/Orte
   * bleiben unverändert (UV.VERSION bleibt 1). Positionen: SOELDNER_ABSTAND Systeme von der Mitte, nie auf/neben einem Planeten des fertigen
   * Universums (bis Welt-Tag MAX) und nie zwei im selben System. Welt-Tag 0: SOELDNER_START, danach alle SOELDNER_ALLE_TAGE Tage einer (max. SOELDNER_MAX).
   * Stärke-Faktor 0,9–1,1 (wie Rivalen) → Söldner liegen in ihrer Spanne SOELDNER_FK.
   */
  var sCache = null;
  function soeldnerAlle() {
    var U = UV();
    if (sCache && sCache.saat === U.SAAT && sCache.version === U.VERSION) return sCache.liste;
    var fest = universum(MAX_WELT_TAGE), B = SS.BALANCE.WELTRAUM, r = zufall((U.SAAT ^ 0x534f4c44) >>> 0), mitte = uMitte(), liste = [], A = K.SOELDNER_ABSTAND;
    var tage = []; for (var i = 0; i < K.SOELDNER_MAX; i++) tage.push(i < K.SOELDNER_START ? 0 : (i - K.SOELDNER_START + 1) * K.SOELDNER_ALLE_TAGE);
    tage.forEach(function (tag, idx) {
      for (var v = 0; v < 400; v++) {
        var d = A[0] + Math.floor(r() * (A[1] - A[0] + 1) + v / 20), sys = mitte + (r() < 0.5 ? -d : d), pos = 1 + Math.floor(r() * B.PLANETEN_PRO_SYSTEM);
        if (sys < 1 || sys > B.SYSTEME_GESAMT) continue;
        var belegt = fest.concat(liste).some(function (u) { return u.system === sys && (Math.abs(u.planet - pos) <= 1 || u.art === "soeldner"); });
        if (belegt) continue;
        var u = { id: U.ID_PRAEFIX + "s" + (idx + 1), name: NAMEN.soeldner + " " + (idx + 1), art: "soeldner", sektor: W().sektorVonSystem(sys), system: sys, planet: pos, tag: tag, faktor: 0.9 + r() * 0.2 };
        liste.push(Object.freeze(u)); return;
      }
    });
    sCache = { saat: U.SAAT, version: U.VERSION, liste: liste };
    return liste;
  }
  function soeldner(bisTag) { return soeldnerAlle().filter(function (u) { return u.tag <= bisTag; }); }
  function weltTag(z, tag) { var st = z && z.ki && isFinite(z.ki.start) ? z.ki.start : tag; return Math.max(0, Math.floor(tag - st)); }
  /** Koordinaten, die NPCs für diesen Spieler verdrängen: eigene Planeten (Heimat + Kolonien) und Testgegner. */
  function verdraengt(z) {
    var s = {}; SS.kern.flotte.eigenePlaneten(z).concat((z.gegner || []).filter(function (x) { return !x.ki; })).forEach(function (k) { s[kSchl(k)] = 1; });
    return s;
  }
  function npcAus(z, u, seit, tag, fk) {
    var n = { id: u.id, name: u.name, sektor: u.sektor, system: u.system, planet: u.planet,
      schiffe: {}, verteidigung: {}, rohstoffe: {}, solarsatelliten: 0, truemmer: { orbit: { metall: 0, silizium: 0 }, boden: { metall: 0, silizium: 0 } },
      ki: { art: u.art, faktor: u.faktor, seit: seit, tfSeit: null } };
    var soll = sollVon(z, n, tag, fk);
    // Neue Planeten starten bei 40 % ihres Solls (leichtes Early Game)
    n.schiffe = naehere({}, soll.schiffe, 0.4); n.verteidigung = naehere({}, soll.verteidigung, 0.4); n.rohstoffe = soll.rohstoffe;
    return n;
  }
  /** Spieler-NPC-Liste an das Universum (bis Spieltag tag) angleichen: Zustand je ID bleibt, neue IDs kommen dazu, Fremdes fällt weg. Idempotent. */
  function abgleichUniversum(z, tag, fk) {
    var start = isFinite(z.ki.start) ? z.ki.start : tag, wt = weltTag(z, tag), ids = universum(wt).concat(soeldner(wt)), sperre = verdraengt(z), alt = {}, neu = [];
    npcs(z).forEach(function (n) { alt[n.id] = n; });
    if (fk === undefined) fk = flottenkraft(z);
    ids.forEach(function (u) {
      if (sperre[kSchl(u)]) return; // Spielerplanet verdrängt den NPC
      var n = alt[u.id];
      if (n) { n.name = u.name; n.sektor = u.sektor; n.system = u.system; n.planet = u.planet; n.ki.art = u.art; n.ki.faktor = u.faktor; n.ki.seit = start + u.tag; }
      else n = npcAus(z, u, start + u.tag, tag, fk);
      neu.push(n);
    });
    z.ki.npc = neu; z.ki.zaehler = ids.length;
    return neu;
  }
  /**
   * 0.34.0: einmalige, idempotente Umstellung alter Stände (zufällige KI je Spielstand) auf das gemeinsame Universum.
   * Heimat/Kolonien bleiben. Alte NPCs → durch das Universum ersetzt. Flüge (hin/halten) zu weggefallenen NPC-Koordinaten werden
   * zurückgerufen (volles Rohöl zurück, Ladung kommt mit). Spionageberichte alter NPCs bleiben, aber als „veraltet“ markiert.
   */
  function universumPruefen(z, jetzt) {
    if (!z || !z.ki || typeof z.ki !== "object" || !z.planeten || !z.planeten.length) return null;
    if (z.ki.uv === UV().VERSION) return null;
    if (!isFinite(z.ki.spieltag)) z.ki.spieltag = isFinite(z.ki.letzterTag) ? z.ki.letzterTag : tagVon(jetzt);
    if (!isFinite(z.ki.start)) z.ki.start = z.ki.spieltag;
    var altIds = {}, bleibt = {}, wegKoord = {}, zurueck = 0, erstattet = 0, veraltet = 0;
    npcs(z).forEach(function (n) { altIds[n.id] = n; });
    z.ki.saat = UV().SAAT;
    abgleichUniversum(z, z.ki.spieltag).forEach(function (n) { bleibt[n.id] = 1; });
    var weg = Object.keys(altIds).filter(function (id) { return !bleibt[id]; });
    weg.forEach(function (id) { wegKoord[kSchl(altIds[id])] = altIds[id]; });
    (z.flotten || []).forEach(function (f) {
      if (!f.ziel || !(f.phase === "hin" || f.phase === "halten") || !wegKoord[kSchl(f.ziel)]) return;
      var t = f.phase === "hin" ? Math.min(jetzt, f.ankunft) : jetzt, geflogen = f.phase === "hin" ? Math.max(0, t - f.abflug) : Math.max(0, f.ankunft - f.abflug);
      if (f.phase === "halten") f.haltEnde = t;
      f.phase = "rueck"; f.rueckkehr = t + geflogen; f.zurueckgerufen = true;
      var e = Math.max(0, Math.floor(f.rohoel || 0)), hl = SS.kern.bau.lager(z, (z.planeten || []).filter(function (x) { return x.id === f.herkunft; })[0]); hl.rohoel = (hl.rohoel || 0) + e;
      f.bericht = "Ziel „" + wegKoord[kSchl(f.ziel)].name + "“ gibt es im gemeinsamen Universum nicht mehr – zurückgerufen, Rohöl erstattet: " + e;
      zurueck += 1; erstattet += e;
    });
    var alt = function (b) { return b && b.gegner && !bleibt[b.gegner] && (altIds[b.gegner] || /^ki-/.test(String(b.gegner))); };
    if (alt(z.letzterSpionagebericht)) { z.letzterSpionagebericht.veraltet = true; veraltet += 1; }
    (z.nachrichten || []).forEach(function (n) {
      if (!n || n.kat !== "spionage" || !alt(n.daten)) return;
      n.daten.veraltet = true; veraltet += 1;
      if (String(n.titel).indexOf("[veraltet]") !== 0) n.titel = "[veraltet] " + n.titel;
    });
    z.ki.uv = UV().VERSION;
    var info = { ersetzt: weg.length, neu: npcs(z).length, zurueckgerufen: zurueck, erstattet: erstattet, veraltet: veraltet };
    z.ki.uvInfo = info;
    if (weg.length && SS.kern.nachrichten) SS.kern.nachrichten.neu(z, { kat: "spieler", zeit: jetzt, titel: "Gemeinsames Universum",
      text: "Alle Spieler teilen jetzt dasselbe Universum (gleiche Siedler, Piraten und Rivalen an gleichen Orten; Stärke weiter nach deinen Punkten). " +
        weg.length + " alte KI-Planeten wurden ersetzt" + (zurueck ? ", " + zurueck + " Flotte(n) zurückgerufen (" + erstattet + " Rohöl erstattet)" : "") +
        (veraltet ? ", " + veraltet + " Spionagebericht(e) als veraltet markiert" : "") + ". Deine Planeten bleiben, wo sie sind." });
    return info;
  }

  function initialisiere(z, jetzt) {
    var tag = tagVon(jetzt);
    z.ki = { saat: UV().SAAT, uv: UV().VERSION, letzterTag: tag, spieltag: tag, zaehler: 0, start: tag, npc: [] };
    abgleichUniversum(z, tag);
    z.ki.v = 8; z.ki.fk = flottenkraft(z);
  }
  /** 0.21.1: Systeme im Sektor der Universums-Mitte nah (≤ RIVALEN_NAH_ABSTAND) / fern. */
  function sektorSysteme(z, nah) {
    var heim = uMitte(), P = W().SYSTEME_PRO_SEKTOR || 60, sek = W().sektorVonSystem(heim), out = [];
    for (var s = (sek - 1) * P + 1; s <= sek * P; s++) { var d = Math.abs(s - heim); if (d && (nah ? d <= K.RIVALEN_NAH_ABSTAND : d > K.RIVALEN_NAH_ABSTAND)) out.push(s); }
    return out;
  }

  function heimSektor(z) { return SS.kern.flotte.herkunftKoord(z, z.planeten[0]).sektor; }

  /** Ein Tag Welt-Simulation. */
  /** Ein Wachstumsschritt zum Soll (Nachwuchs-Rate der Art; Rohstoffe 30 % des Defizits). Nie nach unten. */
  function wachse(z, n, tag, fk) {
    var soll = sollVon(z, n, tag, fk), rate = K.NACHWUCHS[n.ki.art];
    n.schiffe = naehere(n.schiffe, soll.schiffe, rate); n.verteidigung = naehere(n.verteidigung, soll.verteidigung, rate);
    ["metall", "silizium", "rohoel"].forEach(function (id) { var a = n.rohstoffe[id] || 0, b = soll.rohstoffe[id]; n.rohstoffe[id] = a < b ? a + Math.ceil((b - a) * 0.3) : a; });
  }

  // ---------- 0.36.0 (Sandro pt167u, FEST): 6-Stunden-Sperre nach Spionage ----------
  /** Dauer der Sperre = Gültigkeit eines Spionageberichts (danach „veraltet“). */
  function sperreMs() { return (SS.BALANCE.SPIONAGE.SPERRE_STUNDEN || 6) * 3600000; }
  function gesperrt(n, jetzt) { return !!(n && n.ki && n.ki.sperre && isFinite(jetzt) && jetzt < n.ki.sperre.bis); }
  /** Abgelaufene Sperren lösen und das übersprungene Wachstum nachholen (je übersprungenem Welt-Tag ein Wachstumsschritt). */
  function sperreLoesen(z, jetzt) {
    if (!z.ki) return;
    var fk = null;
    npcs(z).forEach(function (n) {
      var s = n.ki.sperre; if (!s || jetzt < s.bis) return;
      if (fk === null) fk = flottenkraft(z);
      var tag = spielTag(z, jetzt), nachholen = n.ki.art === "rivale" && !aktiv(n, tag) ? 0 : Math.max(0, Math.min(3, Math.floor(s.verpasst || 0)));
      for (var i = 0; i < nachholen; i++) wachse(z, n, tag, fk);
      delete n.ki.sperre;
    });
  }
  /** Spionage-Moment: KI-Planet für 6 Stunden einfrieren (ein laufender Bann wird NICHT verlängert). Liefert die Sperre. */
  function sperreSetzen(z, n, jetzt) {
    if (!z || !z.ki || !n || !n.ki) return null;
    if (n.ki.sperre && jetzt >= n.ki.sperre.bis) sperreLoesen(z, jetzt);
    if (!n.ki.sperre) n.ki.sperre = { seit: jetzt, bis: jetzt + sperreMs(), punkte: punkte(z, n, spielTag(z, jetzt)), verpasst: 0 };
    return n.ki.sperre;
  }
  /** Spionagebericht älter als die Sperrzeit → „veraltet“ (nur Anzeige). */
  function berichtVeraltet(b, jetzt) { return !!(b && isFinite(b.zeit) && isFinite(jetzt) && jetzt - b.zeit >= sperreMs()); }

  function simuliereTag(z, tag, meld, jetzt) {
    var r = zufall(z.ki.saat + tag * 9973), alle = npcs(z), fk = flottenkraft(z);
    // 1) Wachstum zum Soll (gesperrte KI-Planeten – 6 h nach Spionage – wachsen nicht; der Schritt wird nachgeholt)
    alle.forEach(function (n) {
      if (n.ki.art === "rivale" && !aktiv(n, tag)) return;
      if (gesperrt(n, jetzt)) { n.ki.sperre.verpasst = (n.ki.sperre.verpasst || 0) + 1; return; }
      wachse(z, n, tag, fk);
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
    // 4) 0.34.0: neue Planeten kommen aus dem gemeinsamen Universum (gleiche Saat für alle, 2–5 je Welt-Tag)
    abgleichUniversum(z, tag, fk);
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

  /** 0.39.0 (Sandro pt172u): Söldner ins Universum aufnehmen und Militär von Piraten/Rivalen/Söldnern auf das neue, höhere Soll ANHEBEN (nie senken, Lager unverändert). */
  function hebeAufSoll(z, tag) {
    var fk = flottenkraft(z); abgleichUniversum(z, tag, fk);
    npcs(z).forEach(function (n) {
      if (n.ki.art === "siedler") return;
      var soll = sollVon(z, n, tag, fk);
      ["schiffe", "verteidigung"].forEach(function (t) { Object.keys(soll[t]).forEach(function (id) { if ((n[t][id] || 0) < soll[t][id]) n[t][id] = soll[t][id]; }); });
    });
    z.ki.fk = fk;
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
    if (!isFinite(z.ki.start)) z.ki.start = z.ki.spieltag;
    var migriert = !!universumPruefen(z, jetzt); // 0.34.0: gemeinsames Universum (ersetzt auch die Rivalen-Umverteilung 0.21.1)
    if (!(z.ki.v >= 2)) z.ki.v = 2;
    if (!(z.ki.v >= 4)) { kappeAufSoll(z, z.ki.spieltag, true); z.ki.v = 4; migriert = true; } // Migration 0.30.0 (ersetzt 0.29.1/v3): Militär nach Flottenkraft, Lager gedeckelt
    if (!(z.ki.v >= 5)) { startWache(z); z.ki.v = 5; migriert = true; } // Migration 0.31.0: Piraten/Rivalen bekommen sofort ihre Start-Wache
    if (!(z.ki.v >= 6)) { kappeSiedlerLager(z, z.ki.spieltag); z.ki.v = 6; migriert = true; } // Migration 0.33.0: Siedler-Lager auf das neue (1.000 + 150 × P^0,8) Soll kappen, einmalig
    if (!(z.ki.v >= 7)) { kappeAufSoll(z, z.ki.spieltag); z.ki.v = 7; migriert = true; } // Migration 0.36.0: Flottenkraft nach Startbahn-Kapazität → Militär einmalig auf das neue (niedrigere) Soll kappen, nie erhöhen
    if (!(z.ki.v >= 8)) { hebeAufSoll(z, z.ki.spieltag); z.ki.v = 8; migriert = true; } // Migration 0.39.0: Söldner ergänzen, Piraten/Rivalen/Söldner einmalig auf das neue (höhere) Soll anheben, nie senken
    sperreLoesen(z, jetzt); // 0.36.0: abgelaufene Spionage-Sperren lösen + Wachstum nachholen
    if (!migriert) { var fkJetzt = flottenkraft(z); if (fkJetzt < (z.ki.fk || 0) * 0.9) kappeAufSoll(z, z.ki.spieltag); else if (fkJetzt > (z.ki.fk || 0)) z.ki.fk = fkJetzt; } // Flotte verloren → KI sofort mit runter
    var heute = tagVon(jetzt), meld = [];
    if (heute <= z.ki.letzterTag) return meld;
    z.ki.spieltag += 1;
    simuliereTag(z, z.ki.spieltag, meld, jetzt);
    z.ki.letzterTag = heute;
    return meld;
  }

  /** Spionage-Drift: täglich leicht ± (deterministisch je Planet+Tag), max. ±DRIFT. */
  function driftFaktor(z, n, jetzt) {
    if (gesperrt(n, jetzt)) jetzt = n.ki.sperre.seit; // 0.36.0: während der 6-h-Sperre bleibt der Drift wie im Spionage-Moment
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
      sperre: x.sperre && typeof x.sperre === "object" && isFinite(x.sperre.bis) ? { seit: Number(x.sperre.seit) || 0, bis: Number(x.sperre.bis), punkte: Number(x.sperre.punkte) || 0, verpasst: Math.max(0, Math.floor(Number(x.sperre.verpasst) || 0)) } : undefined,
      tfSeit: x.tfSeit === null || x.tfSeit === undefined ? null : Math.floor(Number(x.tfSeit) || 0),
      forschung: x.forschung && typeof x.forschung === "object" ? Object.keys(x.forschung).reduce(function (o, k) { var v = Math.floor(Number(x.forschung[k]) || 0); if (v > 0) o[k] = v; return o; }, {}) : undefined };
  }

  SS.kern.ki = { K: K, TAG: TAG, tick: tick, initialisiere: initialisiere, simuliereTag: simuliereTag, punkte: function (z, n, jetzt) { return gesperrt(n, jetzt) ? n.ki.sperre.punkte : punkte(z, n, spielTag(z, jetzt)); },
    flottenkraftRoh: flottenkraftRoh, startKapazitaet: startKapazitaet, sperreSetzen: sperreSetzen, sperreLoesen: sperreLoesen, gesperrt: gesperrt, sperreMs: sperreMs, berichtVeraltet: berichtVeraltet,
    aktiv: function (n, jetzt, z) { return aktiv(n, spielTag(z, jetzt)); }, spielTag: spielTag, zielBestand: zielBestand, sektorSysteme: sektorSysteme, universum: universum, soeldner: soeldner, soeldnerAlle: soeldnerAlle, hebeAufSoll: hebeAufSoll, ART_NAME: ART_NAME, ART_FARBE: ART_FARBE, abgleichUniversum: abgleichUniversum, universumPruefen: universumPruefen, weltTag: weltTag, UV: UV, abstandsFaktor: abstandsFaktor, heimSystem: heimSystem, npcs: npcs,
    driftFaktor: driftFaktor, drift: drift, flottenkraft: flottenkraft, npcForschung: npcForschung, forschungsVersatz: forschungsVersatz, militaerWert: militaerWert, lager: lager, sollVon: sollVon, billigsteVerteidigung: billigsteVerteidigung, startWache: startWache, kappeAufSoll: kappeAufSoll, kappeSiedlerLager: kappeSiedlerLager, MIX: MIX, tfAlterTage: tfAlterTage, bereinigeKi: bereinigeKi, wuerfleFaktor: wuerfleFaktor, zufall: zufall, NAMEN: NAMEN };
})(typeof globalThis !== "undefined" ? globalThis : this);
