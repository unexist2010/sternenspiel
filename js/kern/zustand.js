/*
 * Sternenspiel – Spielstand (Datenmodell).
 * Der Spielstand ist ein reines JSON-Objekt (speicherbar in localStorage).
 * Felder für spätere Kapitel sind bereits angelegt (leer), damit Anlagen, Forschung,
 * Schiffe, Startplätze/Flotten, Kampf und KI-Ereignisse ohne Formatbruch andocken können.
 *
 * Versionen: v1 Startplatz-Wahl A–Z · v2 + Heimatplanet/Freischaltungen ·
 *            v3 automatischer Start auf einem Hauptplaneten, Startplätze = Flotten-Startplattformen (A–J) ·
 *            v4 Kapitel 2: planeten[] mit Gebäuden, Bauauftrag, Reglern, Solarsatelliten, Rohölfeldern und Startplätzen ·
 *            v5 (0.7.0): Rohölvorkommen + Geologie-Log statt Rohölfeldern, Startplätze A–Z (Stufe ≤ 10), Master-Modus,
 *               Sperr-Flags Kunststoffwerk T2/T3, Hangar (vorbereitet) ·
 *            v6 (0.8.0): T2/T3-Freischaltung über Punkte, keine Gebäude-Obergrenze, Forschung (Stufen + Forschungsauftrag) ·
 *            v11 (0.14.1): z.gegner (Test-Gegner), z.letzterKampfbericht/letzterSpionagebericht, Planet-Koordinaten weiterer Planeten
 *            v7 (0.9.0): Werft – planet.schiffe {id: Anzahl} + planet.werftauftraege (Warteschlange)
 *            v13 (0.29.0): planet.bild (1–10) + planet.hintergrund (1–4) – zufällig zugeteilt, alte Planeten beim Laden
 */
(function (g) {
  "use strict";
  var SS = (g.SS = g.SS || {});
  SS.kern = SS.kern || {};

  function rohstoffMap(quelle) {
    var m = {};
    SS.DATEN.rohstoffIds.forEach(function (id) { m[id] = Number(quelle && quelle[id]) || 0; });
    return m;
  }

  function neueForschung(alt) {
    var f = {};
    SS.DATEN.forschungIds.forEach(function (id) { f[id] = Math.max(0, Math.floor(Number(alt && alt[id]) || 0)); });
    if (alt && alt.graviton && !alt.emp) f.emp = Math.max(0, Math.floor(Number(alt.graviton) || 0)); // 0.17.0: Graviton → EMP
    return f;
  }
  function forschungsauftragBereinigen(a) {
    return a && typeof a === "object" && SS.DATEN.forschungNachId(a.id) && isFinite(a.start) && isFinite(a.ende) && isFinite(a.stufe) && a.kosten && typeof a.kosten === "object" ? a : null;
  }

  /** Hauptplanet auf zufälliger Koordinate (ANNAHME). */
  /** 0.34.0: FNV-1a (32 Bit) – stabiler Hash für die Heimat-Koordinate. */
  function hash32(text) { var h = 0x811c9dc5, s = String(text); for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h >>> 0; }
  /**
   * 0.34.0 (Sandro t146u FEST): Jeder Spieler bekommt einen EIGENEN Startplaneten – deterministisch aus schluessel
   * (Google-Konto bzw. Spielername + Profil-ID), Sektor 1, System START_SYSTEM ± HEIM_STREU (44–56), nie auf einer NPC-Position
   * des gemeinsamen Universums (Welt-Tag 0) und nie auf der Universums-Mitte. Später entstehende NPCs auf dem Platz werden verdrängt.
   * Ohne schluessel (Altstände, defekte Heimat): wie bisher 1:50:(zufällig 1–12).
   */
  function heimKoordinate(schluessel) {
    var W = SS.DATEN.weltraum, B = SS.BALANCE.WELTRAUM, mitte = B.START_SYSTEM || 50, streu = B.HEIM_STREU || 6, n = B.PLANETEN_PRO_SYSTEM, belegt = {};
    if (SS.kern.ki && SS.kern.ki.universum) SS.kern.ki.universum(0).forEach(function (u) { belegt[u.system + ":" + u.planet] = 1; });
    for (var v = 0; v < 200; v++) {
      var h = hash32(String(schluessel) + (v ? "#" + v : "")), sys = mitte - streu + (h % (2 * streu + 1)), pl = 1 + ((h >>> 12) % n);
      if (sys === mitte || belegt[sys + ":" + pl]) continue;
      return { sektor: W.sektorVonSystem(sys), system: sys, planet: pl };
    }
    return { sektor: W.sektorVonSystem(mitte), system: mitte, planet: 1 + (hash32(schluessel) % n) };
  }
  function hauptplanet(wunschname, zufallFn, schluessel) {
    var W = SS.DATEN.weltraum, k;
    if (schluessel !== undefined && schluessel !== null && String(schluessel) !== "") k = heimKoordinate(schluessel);
    else { // 0.21.0: 1:50:(1–12)
      var r = typeof zufallFn === "function" ? zufallFn : Math.random, sys = SS.BALANCE.WELTRAUM.START_SYSTEM || 50;
      k = { sektor: W.sektorVonSystem(sys), system: sys, planet: 1 + Math.floor(r() * SS.BALANCE.WELTRAUM.PLANETEN_PRO_SYSTEM) };
    }
    var name = String(wunschname || "").trim().slice(0, 24) || W.planet(k.system, k.planet).name;
    return { sektor: k.sektor, system: k.system, planet: k.planet, name: name };
  }

  /** Planet-Datensatz. Rohölvorkommen: Hauptplanet 1.000.000, andere Planeten 0 (FEST, 0.7.0). */
  function neuerPlanet(istHauptplanet) {
    var geb = {}, regler = { solarsatellit: 100 }, G = SS.BALANCE.GEOLOGIE;
    SS.DATEN.gebaeude.forEach(function (d) { geb[d.id] = 0; if (d.regler) regler[d.id] = 100; });
    return {
      id: istHauptplanet ? "hp" : "p" + Date.now(),
      istHauptplanet: !!istHauptplanet,
      rohoelVorkommen: istHauptplanet ? G.START_VORKOMMEN_HAUPTPLANET : G.START_VORKOMMEN_ANDERE, // bekanntes Rohöl (Bohrstation fördert daraus)
      geologie: SS.kern.geologie.neu(), // { naechsterFund, funde: [{zeit, stufe, menge}], zufall }
      flotte: { preset: SS.BALANCE.FLOTTE.STANDARD_PRESET }, // Kapitel 6: Startbahn-Preset (Hangar = Rest, wird berechnet)
      hangar: { schiffe: {} },    // VORBEREITET (Flotten-Kapitel): Schiffe, die nicht auf die Startplätze passen – sicher bei Angriffen
      gebaeude: geb,
      regler: regler,             // Produktionsregler 0–100 % (Schritte à 10)
      solarsatelliten: 0,         // Bau in der Werft (Kapitel 4)
      schiffe: {},                // Kapitel 4: Bestand je Schiffstyp (ohne Solarsatelliten)
      werftauftraege: [],         // Kapitel 4: Werft-Warteschlange (nacheinander)
      verteidigung: {},           // Kapitel 5: Bestand je Verteidigungsanlage (inkl. Orbitalverteidigungsplattform)
      verteidigungsauftraege: [], // Kapitel 5: Warteschlange der Verteidigungswerft
      truemmer: { orbit: { metall: 0, silizium: 0 }, boden: { metall: 0, silizium: 0 } }, // Kapitel 5: Trümmerfeld (Wracksammler) / Schrott (Bodensammler)
      rohstoffe: rohstoffMap(istHauptplanet ? SS.BALANCE.STARTBESTAND : SS.BALANCE.STARTBESTAND_KOLONIE), // 0.35.1 (t162u): EIGENES Lager je Planet – immer ein frisches Objekt
      bauauftrag: null,           // ein Auftrag gleichzeitig (OGame)
      bauschlange: [],            // 0.22.0: Warteschlange (max. 10), Start erst mit Rohstoffen
      startplaetze: SS.DATEN.startplaetzeAnfang()
    };
  }

  /**
   * 0.29.0 (Sandro pt106u/pt107u): Planetenbild + Raumhintergrund zuteilen, falls noch nicht vorhanden.
   * Bild: zufällig aus den noch nicht benutzten der 10 (danach aus allen 10); Hintergrund unabhängig zufällig (1–4).
   * Gilt auch für den Heimatplaneten. Bereits zugeteilte Werte bleiben unverändert.
   */
  function bildZuteilen(z, p, zufallFn) {
    if (!p) return p;
    var r = typeof zufallFn === "function" ? zufallFn : Math.random, N = SS.BALANCE.PLANETENBILDER || 10, H = SS.BALANCE.RAUMHINTERGRUENDE || 4;
    var gueltig = function (v, max) { return Math.floor(v) === v && v >= 1 && v <= max; };
    if (!gueltig(p.bild, N)) {
      var benutzt = ((z && z.planeten) || []).filter(function (q) { return q && q !== p && gueltig(q.bild, N); }).map(function (q) { return q.bild; });
      var alle = [], frei = [];
      for (var i = 1; i <= N; i++) { alle.push(i); if (benutzt.indexOf(i) < 0) frei.push(i); }
      var pool = frei.length ? frei : alle;
      p.bild = pool[Math.min(pool.length - 1, Math.floor(r() * pool.length))];
    }
    if (!gueltig(p.hintergrund, H)) p.hintergrund = 1 + Math.min(H - 1, Math.floor(r() * H));
    return p;
  }

  /**
   * 0.29.0: Haken für die Angriffswarnung der Übersicht (Konzept A2). z.eingehendeAngriffe = [{ id, planet: Planet-ID, von, anzahl, ankunft }].
   * Bisher füllt das nur die Testphase/Playtests – spätere KI-Angriffe tragen sich hier ein. Liefert die noch ausstehenden (ankunft > jetzt).
   */
  function eingehendeAngriffe(z, jetzt) {
    var t = jetzt || Date.now(), ids = {};
    (z.planeten || []).forEach(function (p) { ids[p.id] = true; });
    return (Array.isArray(z.eingehendeAngriffe) ? z.eingehendeAngriffe : []).filter(function (a) { return a && ids[a.planet] && isFinite(a.ankunft) && a.ankunft > t; })
      .sort(function (a, b) { return a.ankunft - b.ankunft; });
  }

  function planetBereinigen(p, istHaupt) {
    var neu = neuerPlanet(istHaupt);
    if (!p || typeof p !== "object") return neu;
    neu.id = typeof p.id === "string" ? p.id : neu.id;
    neu.rohstoffe = p.rohstoffe && typeof p.rohstoffe === "object" ? rohstoffMap(p.rohstoffe) : null; // null = Altformat → lagerMigration()
    if (Math.floor(p.bild) === p.bild && p.bild >= 1 && p.bild <= (SS.BALANCE.PLANETENBILDER || 10)) neu.bild = p.bild; // v13
    if (Math.floor(p.hintergrund) === p.hintergrund && p.hintergrund >= 1 && p.hintergrund <= (SS.BALANCE.RAUMHINTERGRUENDE || 4)) neu.hintergrund = p.hintergrund;
    if (isFinite(Number(p.rohoelVorkommen)) && p.rohoelVorkommen != null) neu.rohoelVorkommen = Math.max(0, Number(p.rohoelVorkommen));
    var geo = p.geologie;
    if (geo && typeof geo === "object") {
      neu.geologie.naechsterFund = isFinite(Number(geo.naechsterFund)) && geo.naechsterFund != null ? Number(geo.naechsterFund) : null;
      neu.geologie.funde = (Array.isArray(geo.funde) ? geo.funde : []).filter(function (f) { return f && isFinite(f.zeit) && isFinite(f.menge); })
        .slice(-SS.BALANCE.GEOLOGIE.LOG_MAX);
      if (isFinite(Number(geo.zufall)) && geo.zufall != null) neu.geologie.zufall = Number(geo.zufall) >>> 0;
    }
    if (p.flotte && SS.kern.flotte && SS.kern.flotte.presetNachId(p.flotte.preset)) neu.flotte = { preset: p.flotte.preset };
    if (p.hangar && typeof p.hangar === "object" && p.hangar.schiffe && typeof p.hangar.schiffe === "object") neu.hangar = { schiffe: p.hangar.schiffe };
    SS.DATEN.gebaeude.forEach(function (d) {
      var st = Math.floor(Number(p.gebaeude && p.gebaeude[d.id]) || 0);
      neu.gebaeude[d.id] = Math.max(0, Math.min(SS.DATEN.maxStufe(d), st));
    });
    Object.keys(neu.regler).forEach(function (k) {
      var v = Number(p.regler && p.regler[k]);
      if (isFinite(v)) neu.regler[k] = Math.max(0, Math.min(100, Math.round(v / 10) * 10));
    });
    neu.solarsatelliten = Math.max(0, Math.floor(Number(p.solarsatelliten) || 0));
    // v7: Schiffsbestand nur für bekannte Schiffe (Solarsatelliten zählen getrennt), Werft-Aufträge nur gültige
    SS.DATEN.schiffIds.forEach(function (id) {
      var n = Math.floor(Number(p.schiffe && p.schiffe[id]) || 0);
      if (id !== "solarsatellit" && n > 0) neu.schiffe[id] = n;
    });
    neu.werftauftraege = (Array.isArray(p.werftauftraege) ? p.werftauftraege : []).filter(function (w) {
      return w && SS.DATEN.schiffNachId(w.id) && isFinite(w.start) && isFinite(w.ende) && w.stueckMs > 0 && w.menge >= 1 && w.stueckKosten;
    }).map(function (w) {
      return { art: "schiff", id: w.id, name: SS.DATEN.schiffNachId(w.id).name, menge: Math.floor(w.menge), fertig: Math.max(0, Math.min(Math.floor(w.menge), Math.floor(Number(w.fertig) || 0))),
        stueckMs: Number(w.stueckMs), stueckKosten: w.stueckKosten, start: Number(w.start), ende: Number(w.ende) };
    });
    // v9: Verteidigung
    SS.DATEN.verteidigungIds.forEach(function (id) {
      var n = Math.floor(Number(p.verteidigung && p.verteidigung[id]) || 0);
      if (n > 0) neu.verteidigung[id] = n;
    });
    neu.verteidigungsauftraege = (Array.isArray(p.verteidigungsauftraege) ? p.verteidigungsauftraege : []).filter(function (w) {
      return w && SS.DATEN.verteidigungNachId(w.id) && isFinite(w.start) && isFinite(w.ende) && w.stueckMs > 0 && w.menge >= 1 && w.stueckKosten;
    }).map(function (w) {
      return { art: "verteidigung", id: w.id, name: SS.DATEN.verteidigungNachId(w.id).name, menge: Math.floor(w.menge), fertig: Math.max(0, Math.min(Math.floor(w.menge), Math.floor(Number(w.fertig) || 0))),
        stueckMs: Number(w.stueckMs), stueckKosten: w.stueckKosten, start: Number(w.start), ende: Number(w.ende) };
    });
    if (p.truemmer && typeof p.truemmer === "object") ["orbit", "boden"].forEach(function (o) {
      ["metall", "silizium"].forEach(function (r) { neu.truemmer[o][r] = Math.max(0, Number(p.truemmer[o] && p.truemmer[o][r]) || 0); });
    });
    var K = SS.BALANCE.STARTPLAETZE;
    neu.startplaetze = neu.startplaetze.map(function (sp) {
      var alt = (Array.isArray(p.startplaetze) ? p.startplaetze : []).filter(function (x) { return x && x.buchstabe === sp.buchstabe; })[0];
      return { buchstabe: sp.buchstabe, stufe: alt ? Math.max(0, Math.min(K.STUFE_MAX, Math.floor(Number(alt.stufe) || 0))) : 0 };
    });
    // 0.14.1: weitere eigene Planeten (Testphase) behalten Koordinaten + Namen
    if (!istHaupt && p.koordinaten && SS.DATEN.weltraum.leseKoordinaten(p.koordinaten.sektor + ":" + p.koordinaten.system + ":" + p.koordinaten.planet))
      neu.koordinaten = { sektor: p.koordinaten.sektor, system: p.koordinaten.system, planet: p.koordinaten.planet };
    if (!istHaupt && p.name) neu.name = String(p.name).slice(0, 24);
    if (!istHaupt && p.kolonie) neu.kolonie = true; // 0.18.0
    if (p.schild && isFinite(p.schild.bis) && isFinite(p.schild.abklingBis)) neu.schild = { seit: Number(p.schild.seit) || 0, bis: Number(p.schild.bis), abklingBis: Number(p.schild.abklingBis) }; // 0.20.0
    var a = p.bauauftrag;
    if (a && isFinite(a.start) && isFinite(a.ende) && a.kosten && (a.art === "gebaeude" ? SS.DATEN.gebaeudeNachId(a.id) : SS.DATEN.startplatzBuchstaben.indexOf(a.buchstabe) >= 0)) neu.bauauftrag = a;
    neu.bauschlange = (Array.isArray(p.bauschlange) ? p.bauschlange : []).filter(function (q) { // 0.22.0 (alte Stände: leer)
      return q && (q.art === "gebaeude" ? SS.DATEN.gebaeudeNachId(q.id) : q.art === "startplatz" && SS.DATEN.startplatzBuchstaben.indexOf(q.buchstabe) >= 0);
    }).slice(0, (SS.BALANCE.WARTESCHLANGE || {}).GEBAEUDE || 10).map(function (q) { return { art: q.art, id: q.art === "gebaeude" ? q.id : null, buchstabe: q.art === "startplatz" ? q.buchstabe : null }; });
    return neu;
  }

  /**
   * Erstellt einen neuen Spielstand – ohne jede Auswahl, direkt auf einem Hauptplaneten.
   * @param {{name?:string, planetName?:string, jetzt:number, zufall?:function():number}} opt
   */
  function neuerSpielstand(opt) {
    opt = opt || {};
    var jetzt = Number(opt.jetzt);
    if (!isFinite(jetzt)) throw new Error("Zeitpunkt fehlt");
    var name = String((opt.name || "").trim() || "Kommandant").slice(0, 24);
    var neu = {
      version: SS.BALANCE.SPIELSTAND_VERSION,
      name: name,
      erstelltAm: jetzt,
      heimat: hauptplanet(opt.planetName, opt.zufall, opt.heimSchluessel !== undefined ? opt.heimSchluessel : name.toLowerCase() + "|" + jetzt), // 0.34.0: eigene Koordinate je Spieler
      // Kapitel 2: Kunststoff T1–T3 sichtbar (wird produziert); Antimaterie bleibt ausgeblendet (FEST)
      // 0.7.0: Kunststoffwerk T2/T3 gesperrt – Freischaltbedingung folgt später (offene Frage); Master ignoriert die Sperre
      freigeschaltet: { kunststoff_t1: true, kunststoff_t2: true, kunststoff_t3: true, antimaterie: false, kunststoffwerk_t2: false, kunststoffwerk_t3: false },
      zeit: { letzterTick: jetzt, zuletztGespeichert: null },
      statistik: { produziertGesamt: rohstoffMap(null), offlineMsGesamt: 0, schiffeGebaut: 0, verteidigungGebaut: 0 },

      punkte: 0,             // 1 Punkt je 1000 verbaute Rohstoffe (gewichtet, ANNAHME) – schaltet Startplätze frei
      planeten: [neuerPlanet(true)], // Kapitel 2: [0] = Hauptplanet (Koordinaten/Name in „heimat“)

      // --- Andockpunkte für spätere Kapitel (ohne Logik) ---
      forschung: neueForschung(),   // Kapitel 3: Stufe je Forschung
      forschungsschlange: [],       // 0.22.0: Forschungs-Warteschlange (max. 5)
      forschungsauftrag: null,      // Kapitel 3: ein Forschungsauftrag gleichzeitig (OGame) – unabhängig vom Bauauftrag
      schiffe: {},           // v7: leer – Bestand liegt je Planet (planet.schiffe)
      flotten: [], letzteExpeditionen: [], // 0.15.0           // Kapitel 6: Flotten im Flug
      favoriten: [],         // Kapitel 6: gespeicherte Ziel-Koordinaten
      flottenZaehler: 0,
      gegner: [],            // v11 (0.14.1): minimale Test-Gegner (Testphase), volles Weltraum-Kapitel später
      letzterKampfbericht: null, kampfberichte: [], // 0.15.1
      letzterSpionagebericht: null,
      truemmerfelder: [],    // späteres Kapitel
      eingehendeAngriffe: [], // 0.29.0: Angriffswarnung der Übersicht (Haken für spätere KI-Angriffe)
      ereignisse: [],
      nachrichten: [], nachrichtenZaehler: 0, // 0.23.0 Nachrichten
      tutorial: { k: { start: "offen", forschung: "offen", werft: "offen", universum: "offen" }, aktiv: null, schritt: 0 }, // 0.35.0 (Sandro t157u–t159u): Kapitel-Tutorial
      missionen: { v: 1, status: {}, gemeldet: {} }, // 0.35.0: Missionskette (js/data/missionen.js)
      avatar: SS.DATEN.AVATAR_STANDARD || "m1", // 0.35.0 (Sandro t160u): Porträt in der Übersicht, Standard M1 Kommandant
      einstellungen: { schildAutoaktivierung: true, master: false, werftNurBaubar: false, vertNurBaubar: false, werftGruppenZu: {}, vertGruppenZu: {} } // Schild: Solo-Regel · master: Testmodus · 0.33.1: Werft/Verteidigung einklappbar + Filter
    };
    lagerAlias(neu);
    bildZuteilen(neu, neu.planeten[0], opt.zufall); // 0.29.0: auch der Heimatplanet bekommt ein zufälliges Bild (Sandro pt107u)
    if (SS.kern.nachrichten) SS.kern.nachrichten.willkommen(neu); // 0.23.0
    return neu;
  }

  /**
   * 0.35.1: z.rohstoffe bleibt NUR als nicht aufzählbarer Alias auf das Lager des Hauptplaneten (Altaufrufer/Tests, nie gespeichert).
   * Das Spiel selbst liest/schreibt immer planet.rohstoffe (SS.kern.bau.lager).
   */
  function lagerAlias(z) {
    delete z.rohstoffe;
    Object.defineProperty(z, "rohstoffe", { configurable: true, enumerable: false,
      get: function () { return z.planeten && z.planeten[0] ? z.planeten[0].rohstoffe : undefined; },
      set: function (v) { if (z.planeten && z.planeten[0]) z.planeten[0].rohstoffe = rohstoffMap(v); } });
  }
  function lagerGleich(a, b) {
    var s = 0, gl = true;
    SS.DATEN.rohstoffIds.forEach(function (id) { s += Math.abs(Number(a[id]) || 0); if ((Number(a[id]) || 0) !== (Number(b[id]) || 0)) gl = false; });
    return gl && s > 0;
  }
  /**
   * 0.35.1 (Sandro t162u): Altspielstände hatten EIN gemeinsames Lager (z.rohstoffe) → es wird das Lager des Hauptplaneten (unverändert).
   * Jede Kolonie ohne eigenes Lager – oder mit einem Lager, das identisch zum Hauptplanet-Lager ist bzw. dasselbe Objekt –
   * bekommt ein eigenes, frisches Start-Lager (BALANCE.STARTBESTAND_KOLONIE); keine Nachproduktion (konservativ). Idempotent.
   * Hinweis an den Spieler (Nachricht), wenn eine Kolonie neu bestückt wurde.
   */
  function lagerMigration(z, vorher, altLager) {
    var alt = Object.getOwnPropertyDescriptor(z, "rohstoffe"), legacy = alt && "value" in alt ? alt.value : null, hp = z.planeten[0];
    if (altLager || !hp.rohstoffe) hp.rohstoffe = rohstoffMap(legacy || SS.BALANCE.STARTBESTAND); // Altformat: das gemeinsame Lager wird das Lager des Hauptplaneten
    var neubestueckt = [];
    z.planeten.forEach(function (p, i) {
      if (i === 0) return;
      if (!p.rohstoffe || p.rohstoffe === hp.rohstoffe || lagerGleich(p.rohstoffe, hp.rohstoffe)) {
        p.rohstoffe = rohstoffMap(SS.BALANCE.STARTBESTAND_KOLONIE);
        neubestueckt.push(p.name || p.id);
      }
    });
    lagerAlias(z);
    if (neubestueckt.length && vorher < SS.BALANCE.SPIELSTAND_VERSION && SS.kern.nachrichten && SS.kern.nachrichten.neu) {
      SS.kern.nachrichten.neu(z, { kat: "spieler", zeit: z.zeit.letzterTick, titel: "Jeder Planet hat jetzt sein eigenes Lager",
        text: "Bisher teilten sich alle Planeten ein Lager. Ab Version 0.35.1 hat jeder Planet seine eigenen Rohstoffe, Produktion und Energie. Dein Hauptplanet behält alle bisherigen Rohstoffe. " +
          neubestueckt.join(", ") + (neubestueckt.length > 1 ? " starten" : " startet") + " mit einem kleinen eigenen Startlager. Rohstoffe zwischen Planeten bringst du mit Transportflügen." });
    }
  }

  /**
   * 0.41.1 (Hotfix, Sandro pt194u): ergänzt fehlende KERN-Felder eines älteren/unvollständigen Spielstands (lokal oder aus der
   * Google-Sicherung), BEVOR istGueltig prüft – ein Stand wird nie als „beschädigt“ abgelehnt, nur weil Felder fehlen, die sich
   * sicher rekonstruieren lassen (version, zeit.letzterTick, Lager des Hauptplaneten, Planeten-Unterobjekte).
   * Abgelehnt wird nur noch, was gar kein Spielstand ist (kein Objekt, keine Planeten/kein Lager/keine Heimat). → true, wenn repariert/unverändert gültig
   */
  function repariere(z, jetzt) {
    if (!z || typeof z !== "object" || Array.isArray(z)) return false;
    var hatPlaneten = Array.isArray(z.planeten) && z.planeten.length && z.planeten[0] && typeof z.planeten[0] === "object";
    var hatLager = z.rohstoffe && typeof z.rohstoffe === "object";
    if (!hatPlaneten && !hatLager && !z.heimat) return false;
    var vn = Number(z.version);
    if (typeof z.version !== "number" || !isFinite(vn)) z.version = isFinite(vn) && vn > 0 ? Math.floor(vn) : (hatPlaneten ? Math.min(SS.BALANCE.SPIELSTAND_VERSION, 13) : 3);
    if (!z.zeit || typeof z.zeit !== "object") z.zeit = {};
    if (!isFinite(z.zeit.letzterTick) || z.zeit.letzterTick === null) {
      var t = Number(z.zeit.zuletztGespeichert) || Number(z.zeit.syncStand) || Number(jetzt) || Date.now();
      z.zeit.letzterTick = t;
    }
    if (hatPlaneten) {
      z.planeten = z.planeten.filter(function (p) { return p && typeof p === "object"; });
      z.planeten.forEach(function (p) {
        ["gebaeude", "schiffe", "verteidigung", "regler"].forEach(function (k) { if (!p[k] || typeof p[k] !== "object" || Array.isArray(p[k])) p[k] = {}; });
      });
      var hp = z.planeten[0];
      if (!hp.rohstoffe || typeof hp.rohstoffe !== "object") hp.rohstoffe = hatLager ? rohstoffMap(z.rohstoffe) : rohstoffMap(SS.BALANCE.STARTBESTAND_KOLONIE);
    }
    return true;
  }

  /** Prüft grob, ob ein Objekt ein ladbarer Spielstand ist (auch ältere Versionen). */
  function istGueltig(z) {
    if (!z || typeof z !== "object") return false;
    if (typeof z.version !== "number") return false;
    var hl = z.planeten && z.planeten[0] && z.planeten[0].rohstoffe;
    if (!(z.rohstoffe && typeof z.rohstoffe === "object") && !(hl && typeof hl === "object")) return false; // 0.35.1: Altformat (gemeinsames Lager) oder Lager je Planet
    if (!z.zeit || !isFinite(z.zeit.letzterTick)) return false;
    return true;
  }

  /**
   * Ergänzt fehlende Felder und hebt ältere Versionen an. Gibt den (veränderten) Spielstand zurück.
   * v1/v2 → v3: Heimat behalten (falls gültig), alte Startplatz-Wahl verwerfen. v≤3 → v4: Planet mit Gebäuden anlegen (siehe unten).
   * @param {function():number} [zufallFn] nur für Stände ohne gültige Heimat (v1)
   */
  function migriere(z, zufallFn) {
    if (z.version > SS.BALANCE.SPIELSTAND_VERSION) {
      throw new Error("Spielstand stammt aus einer neueren Spielversion (" + z.version + ")");
    }
    var W = SS.DATEN.weltraum;
    delete z.startplatz; // alte Startplatz-Wahl A–Z (v1/v2) – gibt es nicht mehr
    var rd = Object.getOwnPropertyDescriptor(z, "rohstoffe"), altLager = !!(rd && "value" in rd && rd.value && typeof rd.value === "object");
    if (!(rd && rd.get)) z.rohstoffe = rohstoffMap(z.rohstoffe); // Altformat: gemeinsames Lager (wird unten auf die Planeten verteilt)
    z.name = String(z.name || "Kommandant").slice(0, 24);
    var hk = z.heimat && W.leseKoordinaten(z.heimat.sektor + ":" + z.heimat.system + ":" + z.heimat.planet);
    if (!hk) z.heimat = hauptplanet(z.heimat && z.heimat.name, zufallFn);
    else z.heimat = { sektor: hk.sektor, system: hk.system, planet: hk.planet, name: String(z.heimat.name || W.planet(hk.system, hk.planet).name).slice(0, 24) };
    var vorher = z.version;
    z.freigeschaltet = z.freigeschaltet || {};
    ["kunststoff_t1", "kunststoff_t2", "kunststoff_t3"].forEach(function (k) { z.freigeschaltet[k] = vorher < 4 ? true : z.freigeschaltet[k] !== false; });
    z.freigeschaltet.antimaterie = z.freigeschaltet.antimaterie === true;
    ["kunststoffwerk_t2", "kunststoffwerk_t3"].forEach(function (k) { z.freigeschaltet[k] = z.freigeschaltet[k] === true; }); // v<5: gesperrt; v6: über Punkte (unten)
    z.statistik = z.statistik || {};
    z.statistik.produziertGesamt = rohstoffMap(z.statistik.produziertGesamt);
    z.statistik.offlineMsGesamt = Number(z.statistik.offlineMsGesamt) || 0;
    if (!("zuletztGespeichert" in z.zeit)) z.zeit.zuletztGespeichert = null;
    // v≤3 → v4: Planet-Datensatz anlegen. Alte Startplätze (A Stufe 1 ohne Kosten, ANNAHME aus v3) werden verworfen,
    // Strom wird Bilanz (Bestand 0), Lagergrenzen entfallen (Bestände bleiben unverändert).
    if (vorher < 4) {
      z.planeten = [neuerPlanet(true)];
      z.rohstoffe.strom = 0;
    }
    // v9 (0.12.0): Orbitalverteidigungsplattform ist kein Schiff mehr → Bestand in planet.verteidigung; offene Werft-Aufträge erstattet
    var ORBITAL = ["orbitalverteidigungsplattform", "orbitalplattform"];
    if (vorher < 9 && Array.isArray(z.planeten)) z.planeten.forEach(function (p) {
      if (!p) return;
      ORBITAL.forEach(function (id) {
        var n = Math.floor(Number(p.schiffe && p.schiffe[id]) || 0);
        if (p.schiffe) delete p.schiffe[id];
        if (n > 0) { p.verteidigung = p.verteidigung || {}; p.verteidigung.orbitalverteidigungsplattform = (Number(p.verteidigung.orbitalverteidigungsplattform) || 0) + n; }
      });
      if (Array.isArray(p.werftauftraege)) p.werftauftraege = p.werftauftraege.filter(function (w) {
        if (!w || ORBITAL.indexOf(w.id) < 0) return true;
        var fertig = Math.floor(Number(w.fertig) || 0), rest = Math.max(0, Math.floor(Number(w.menge) || 0) - fertig);
        if (w.stueckKosten && typeof w.stueckKosten === "object") Object.keys(w.stueckKosten).forEach(function (r) { if (r in z.rohstoffe) z.rohstoffe[r] += (Number(w.stueckKosten[r]) || 0) * rest; });
        return false;
      });
    });
    // v8 (0.10.0): Schiffsliste nach Sandro – alte IDs 1:1 umbenennen, sonst verwerfen; offene Aufträge alter Schiffe erstatten
    var UM = SS.DATEN.schiffUmbenennung || {};
    var neueId = function (id) { return SS.DATEN.schiffNachId(id) ? id : (UM[id] && SS.DATEN.schiffNachId(UM[id]) ? UM[id] : null); };
    if (vorher < 8 && Array.isArray(z.planeten)) z.planeten.forEach(function (p) {
      if (!p) return;
      if (p.schiffe && typeof p.schiffe === "object") {
        var alt = p.schiffe; p.schiffe = {};
        Object.keys(alt).forEach(function (id) { var n = neueId(id); if (n) p.schiffe[n] = (p.schiffe[n] || 0) + (Math.floor(Number(alt[id]) || 0)); });
      }
      if (Array.isArray(p.werftauftraege)) p.werftauftraege = p.werftauftraege.filter(function (w) {
        if (!w) return false;
        var n = neueId(w.id);
        if (n) { w.id = n; return true; }
        var rest = Math.max(0, Math.floor(Number(w.menge) || 0) - Math.floor(Number(w.fertig) || 0));
        if (w.stueckKosten && typeof w.stueckKosten === "object") Object.keys(w.stueckKosten).forEach(function (r) { if (r in z.rohstoffe) z.rohstoffe[r] += (Number(w.stueckKosten[r]) || 0) * rest; });
        return false;
      });
    });
    // 0.33.0 (Sandro pt123u): Aufklärer entfernt – Bestände (Planet, Hangar) → Kleine Drohnen (n × 2.150/3.000, gerundet, mind. 1); offene Werftaufträge voll erstattet
    // (bereits nach Zeit fertige, aber noch nicht gutgeschriebene Stücke zählen als Bestand). Läuft bei jedem Laden, ist idempotent.
    if (Array.isArray(z.planeten)) z.planeten.forEach(function (p) {
      if (!p) return;
      var E = SS.DATEN.entfernteSchiffe, jetztMs = Date.now();
      if (p.hangar && p.hangar.schiffe) SS.DATEN.ersetzeEntfernteSchiffe(p.hangar.schiffe);
      if (Array.isArray(p.werftauftraege) && E) {
        p.schiffe = p.schiffe && typeof p.schiffe === "object" ? p.schiffe : {};
        for (var qi = 0; qi < p.werftauftraege.length; qi++) {
          var w = p.werftauftraege[qi];
          if (!w || !E[w.id]) continue;
          var fertig = Math.max(0, Math.floor(Number(w.fertig) || 0)), menge = Math.max(0, Math.floor(Number(w.menge) || 0)), sm = Number(w.stueckMs) || 0;
          var zeitFertig = sm > 0 && isFinite(w.start) ? Math.max(fertig, Math.min(menge, Math.floor((jetztMs - w.start) / sm + 1e-9))) : fertig;
          if (zeitFertig > fertig) p.schiffe[w.id] = (Math.floor(Number(p.schiffe[w.id]) || 0)) + (zeitFertig - fertig);
          var rest = Math.max(0, menge - zeitFertig), frei = Math.max(0, (Number(w.ende) || 0) - Math.max(jetztMs, Number(w.start) || 0));
          if (w.stueckKosten && typeof w.stueckKosten === "object") Object.keys(w.stueckKosten).forEach(function (r) { if (r in z.rohstoffe) z.rohstoffe[r] += (Number(w.stueckKosten[r]) || 0) * rest; });
          p.werftauftraege.splice(qi, 1);
          for (var qk = qi; qk < p.werftauftraege.length; qk++) { if (p.werftauftraege[qk]) { p.werftauftraege[qk].start -= frei; p.werftauftraege[qk].ende -= frei; } }
          qi--;
        }
      }
      if (p.schiffe) SS.DATEN.ersetzeEntfernteSchiffe(p.schiffe);
      // 0.33.2 (Sandro pt133u): Maschinen-Nest entfernt – Bestände 1:1 → Salvenwerfer (id raketenbatterie, dazuaddiert);
      // offene Verteidigungsaufträge voll erstattet (nach Zeit fertige, noch nicht gutgeschriebene Stücke zählen als Bestand).
      // Läuft bei jedem Laden, ist idempotent.
      var EV = SS.DATEN.entfernteVerteidigung, jetztDef = Date.now();
      if (Array.isArray(p.verteidigungsauftraege) && EV) {
        p.verteidigung = p.verteidigung && typeof p.verteidigung === "object" ? p.verteidigung : {};
        for (var di = 0; di < p.verteidigungsauftraege.length; di++) {
          var da = p.verteidigungsauftraege[di];
          if (!da || !EV[da.id]) continue;
          var dFertig = Math.max(0, Math.floor(Number(da.fertig) || 0)), dMenge = Math.max(0, Math.floor(Number(da.menge) || 0)), dSm = Number(da.stueckMs) || 0;
          var dZeitFertig = dSm > 0 && isFinite(da.start) ? Math.max(dFertig, Math.min(dMenge, Math.floor((jetztDef - da.start) / dSm + 1e-9))) : dFertig;
          if (dZeitFertig > dFertig) p.verteidigung[da.id] = (Math.floor(Number(p.verteidigung[da.id]) || 0)) + (dZeitFertig - dFertig);
          var dRest = Math.max(0, dMenge - dZeitFertig), dFrei = Math.max(0, (Number(da.ende) || 0) - Math.max(jetztDef, Number(da.start) || 0));
          if (da.stueckKosten && typeof da.stueckKosten === "object") Object.keys(da.stueckKosten).forEach(function (r) { if (r in z.rohstoffe) z.rohstoffe[r] += (Number(da.stueckKosten[r]) || 0) * dRest; });
          p.verteidigungsauftraege.splice(di, 1);
          for (var dk = di; dk < p.verteidigungsauftraege.length; dk++) { if (p.verteidigungsauftraege[dk]) { p.verteidigungsauftraege[dk].start -= dFrei; p.verteidigungsauftraege[dk].ende -= dFrei; } }
          di--;
        }
      }
      if (p.verteidigung) SS.DATEN.ersetzeEntfernteVerteidigung(p.verteidigung);
    });
    if (Array.isArray(z.flotten)) z.flotten.forEach(function (f) { // Flotten im Flug
      if (!f || !f.schiffe || typeof f.schiffe !== "object") return;
      if (SS.DATEN.ersetzeEntfernteSchiffe(f.schiffe) > 0) f.anzahl = Object.keys(f.schiffe).reduce(function (sum, id) { return sum + (Math.floor(Number(f.schiffe[id]) || 0)); }, 0);
    });
    z.planeten = (Array.isArray(z.planeten) && z.planeten.length ? z.planeten : [null]).map(function (p, i) { return planetBereinigen(p, i === 0); });
    z.eingehendeAngriffe = (Array.isArray(z.eingehendeAngriffe) ? z.eingehendeAngriffe : []).filter(function (a) { return a && typeof a.planet === "string" && isFinite(a.ankunft); })
      .map(function (a, i) { return { id: String(a.id || "a" + (i + 1)), planet: a.planet, von: String(a.von || "Unbekannt"), anzahl: Math.max(0, Math.floor(Number(a.anzahl) || 0)), ankunft: Number(a.ankunft) }; });
    lagerMigration(z, vorher, altLager); // 0.35.1 (t162u): eigenes Lager je Planet
    z.planeten.forEach(function (p) { bildZuteilen(z, p, zufallFn); }); // v13 (0.29.0): fehlende Planetenbilder/Hintergründe zufällig zuteilen
    // v4 → v5: Rohölfelder entfallen (Hauptplanet bekommt 1.000.000 Vorkommen über planetBereinigen); vorhandene
    // Geologiestation startet ihren 24-h-Takt ab dem letzten Tick; Startplätze über Stufe 10 werden auf 10 gekappt.
    if (vorher < 5) z.planeten.forEach(function (p) {
      if (p.gebaeude.geologiestation > 0 && p.geologie.naechsterFund == null) SS.kern.geologie.gebaut(p, z.zeit.letzterTick);
    });
    delete z.startplaetze; delete z.gebaeude; delete z.lagerstaetten;
    z.punkte = Math.max(0, Number(z.punkte) || 0);
    SS.kern.bau.freischaltungenPruefen(z); // v6: Kunststoffwerk T2/T3 ab Punkteschwelle frei
    // v12 / 0.23.1 (Sandro t68u): einmalig (nach Freischaltprüfung mit altem Wert – erreichte Freischaltungen bleiben) Punkte aus dem Bestand neu berechnen (Gebäude-/Startplatzstufen, Forschung, Schiffe, Verteidigung je Kosten / 1000).
    if (vorher < 12 && SS.kern.rangliste && SS.kern.forschung) { try { z.forschung = neueForschung(z.forschung); z.punkte = SS.kern.rangliste.punkteSpieler(z, true).gesamt; } catch (e) { /* alter Wert bleibt */ } }
    z.forschung = neueForschung(z.forschung);             // v6: alle Forschungen mit Stufe (unbekannte Einträge entfallen)
    z.forschungsauftrag = forschungsauftragBereinigen(z.forschungsauftrag);
    z.forschungsschlange = (Array.isArray(z.forschungsschlange) ? z.forschungsschlange : []).filter(function (q) { return q && SS.DATEN.forschungNachId(q.id); })
      .slice(0, (SS.BALANCE.WARTESCHLANGE || {}).FORSCHUNG || 5).map(function (q) { return { id: q.id }; }); // 0.22.0
    // v7: früherer Andockpunkt z.schiffe (Spielerebene) → Bestand des Hauptplaneten
    if (z.schiffe && typeof z.schiffe === "object") Object.keys(z.schiffe).forEach(function (id) {
      var n = Math.floor(Number(z.schiffe[id]) || 0), hp = z.planeten[0];
      if (n <= 0 || !SS.DATEN.schiffNachId(id)) return;
      if (id === "solarsatellit") hp.solarsatelliten += n; else hp.schiffe[id] = (hp.schiffe[id] || 0) + n;
    });
    z.schiffe = {};          // Bestand liegt ab v7 je Planet (planet.schiffe)
    z.statistik = z.statistik || {};
    z.statistik.schiffeGebaut = Math.max(0, Math.floor(Number(z.statistik.schiffeGebaut) || 0));
    z.flotten = (Array.isArray(z.flotten) ? z.flotten : []).filter(function (f) {  // v10: nur gültige Flüge behalten
      return f && f.id && f.schiffe && typeof f.schiffe === "object" && f.ziel && isFinite(f.ankunft) && (f.phase === "hin" || (f.phase === "halten" && isFinite(f.haltEnde)) || (f.phase === "rueck" && isFinite(f.rueckkehr)));
    });
    z.favoriten = (Array.isArray(z.favoriten) ? z.favoriten : []).filter(function (k) { return k && SS.DATEN.weltraum.leseKoordinaten(k.sektor + ":" + k.system + ":" + k.planet); });
    z.letzteExpeditionen = Array.isArray(z.letzteExpeditionen) ? z.letzteExpeditionen.slice(0, 10) : []; // 0.15.0
    z.flottenZaehler = Math.max(0, Math.floor(Number(z.flottenZaehler) || 0));
    z.gegner = SS.kern.testphase ? SS.kern.testphase.bereinige(z.gegner) : (Array.isArray(z.gegner) ? z.gegner : []); // v11
    if (z.ki && typeof z.ki === "object" && SS.kern.testphase) z.ki.npc = SS.kern.testphase.bereinige(z.ki.npc); else delete z.ki; // 0.20.0 KI-Welt
    if (!z.letzterKampfbericht || typeof z.letzterKampfbericht !== "object") z.letzterKampfbericht = null;
    z.kampfberichte = (Array.isArray(z.kampfberichte) ? z.kampfberichte : []).filter(function (b) { return b && typeof b === "object"; }).slice(0, 10); // 0.15.1
    if (!z.kampfberichte.length && z.letzterKampfbericht) z.kampfberichte = [z.letzterKampfbericht];
    if (!z.letzterSpionagebericht || typeof z.letzterSpionagebericht !== "object") z.letzterSpionagebericht = null;
    z.truemmerfelder = Array.isArray(z.truemmerfelder) ? z.truemmerfelder : [];
    z.ereignisse = Array.isArray(z.ereignisse) ? z.ereignisse : [];
    if (SS.kern.nachrichten) SS.kern.nachrichten.migriere(z); // 0.23.0 Nachrichten (alte Berichte übernommen)
    // 0.33.2: Maschinen-Nest in gespeicherten Spionageberichten 1:1 zu Salvenwerfern, id raketenbatterie (Kampfberichte behalten den Namen)
    var spioDef = function (b) { if (b && b.verteidigung && typeof b.verteidigung === "object" && !Array.isArray(b.verteidigung) && SS.DATEN.ersetzeEntfernteVerteidigung) SS.DATEN.ersetzeEntfernteVerteidigung(b.verteidigung); };
    if (z.letzterSpionagebericht) spioDef(z.letzterSpionagebericht);
    (z.nachrichten || []).forEach(function (n) { if (n && n.daten) spioDef(n.daten); });
    z.einstellungen = z.einstellungen || {};
    if (typeof z.einstellungen.schildAutoaktivierung !== "boolean") z.einstellungen.schildAutoaktivierung = true;
    z.einstellungen.master = z.einstellungen.master === true;
    if (typeof z.einstellungen.werftNurBaubar !== "boolean") z.einstellungen.werftNurBaubar = false;
    if (typeof z.einstellungen.vertNurBaubar !== "boolean") z.einstellungen.vertNurBaubar = false;
    if (!z.einstellungen.werftGruppenZu || typeof z.einstellungen.werftGruppenZu !== "object") z.einstellungen.werftGruppenZu = {};
    if (!z.einstellungen.vertGruppenZu || typeof z.einstellungen.vertGruppenZu !== "object") z.einstellungen.vertGruppenZu = {};
    // 0.41.1: neue Einstellungen/Anlagen seit 0.40/0.41 mit Standardwerten ergänzen (alte Stände nie ablehnen)
    if (z.einstellungen.vertHangar !== undefined && (!SS.DATEN.verteidigungHangarNachId || !SS.DATEN.verteidigungHangarNachId(z.einstellungen.vertHangar))) delete z.einstellungen.vertHangar;
    if (z.einstellungen.vertAnsicht !== "liste" && z.einstellungen.vertAnsicht !== "hangar") delete z.einstellungen.vertAnsicht;
    if (Array.isArray(z.planeten)) z.planeten.forEach(function (p) {
      if (!p) return;
      if (!p.verteidigung || typeof p.verteidigung !== "object" || Array.isArray(p.verteidigung)) p.verteidigung = {};
      // fehlende Anlagen (z. B. antimateriekanone, empwerfer) zählen überall als 0 (VT.anzahl: ||0) – Bestand bleibt dünn besetzt
      Object.keys(p.verteidigung).forEach(function (id) { var n = Math.floor(Number(p.verteidigung[id]) || 0); if (n > 0) p.verteidigung[id] = n; else delete p.verteidigung[id]; });
      if (!Array.isArray(p.verteidigungsauftraege)) p.verteidigungsauftraege = [];
    });
    // 0.35.0 (Sandro t157u/t158u): Tutorial + Missionen. Bestehende Spielstände: Tutorial gilt als nicht abgeschlossen (wird beim nächsten Start gezeigt),
    // schon erfüllte Missionen werden ohne Belohnung abgehakt.
    if (SS.kern.tutorial) SS.kern.tutorial.sicher(z);
    if (!SS.DATEN.avatarNachId || !SS.DATEN.avatarNachId(z.avatar)) z.avatar = SS.DATEN.AVATAR_STANDARD || "m1"; // 0.35.0 (t160u): still nachrüsten
    if (SS.kern.missionen) { var mNeu = !z.missionen || typeof z.missionen !== "object"; SS.kern.missionen.sicher(z); if (mNeu) SS.kern.missionen.fuerBestand(z); }
    z.version = SS.BALANCE.SPIELSTAND_VERSION;
    return z;
  }

  SS.kern.zustand = { bildZuteilen: bildZuteilen, eingehendeAngriffe: eingehendeAngriffe, hauptplanet: hauptplanet, heimKoordinate: heimKoordinate, hash32: hash32, neuerPlanet: neuerPlanet, neuerSpielstand: neuerSpielstand, istGueltig: istGueltig, repariere: repariere, migriere: migriere };
})(typeof globalThis !== "undefined" ? globalThis : this);
