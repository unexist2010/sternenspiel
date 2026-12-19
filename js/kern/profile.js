/*
 * Sternenspiel – Spielerprofile (FEST, Sandros Wunsch).
 * Mehrere Spieler pro Browser; jeder hat seinen EIGENEN Spielstand in localStorage:
 *   sternenspiel_profile_v1          → Profil-Index { version, profile: [ {id, name, planet, koordinaten, erstelltAm, zuletztGespielt} ] }
 *   sternenspiel_spielstand_p_<id>   → Spielstand des Profils (Format wie bisher, v3)
 * Ein alter Einzel-Spielstand (Schlüssel sternenspiel_spielstand_v1, v1/v2/v3) wird automatisch als erstes Profil übernommen.
 * Alle Funktionen werfen NIE wegen kaputter Daten – Fehler kommen als Text zurück, damit der Start nie blockiert.
 */
(function (g) {
  "use strict";
  var SS = (g.SS = g.SS || {});
  SS.kern = SS.kern || {};
  var B = SS.BALANCE;
  var INDEX_VERSION = 1;

  function spielstandSchluessel(id) { return B.PROFIL_SPIELSTAND_PRAEFIX + id; }

  function neueId(jetzt, zufallFn) {
    var r = zufallFn || Math.random;
    return Number(jetzt).toString(36) + Math.floor(r() * 1e9).toString(36);
  }

  function leererIndex() { return { version: INDEX_VERSION, profile: [] }; }

  /** Liest den Profil-Index. Rückgabe { index, fehler } (kaputter Index → leer + Fehlertext, alter Inhalt bleibt als Sicherung). */
  function ladeIndex(speicher) {
    var roh;
    try { roh = speicher.getItem(B.PROFIL_INDEX_SCHLUESSEL); } catch (e) { return { index: leererIndex(), fehler: "Speicher nicht verfügbar" }; }
    if (roh == null) return { index: leererIndex(), fehler: null };
    try {
      var idx = JSON.parse(roh);
      if (!idx || !Array.isArray(idx.profile)) throw new Error("Format");
      idx.profile = idx.profile.filter(function (p) { return p && typeof p.id === "string" && p.id; }).map(function (p) {
        return { id: p.id, name: String(p.name || "Spieler").slice(0, 24), planet: String(p.planet || "").slice(0, 24), koordinaten: String(p.koordinaten || ""),
          erstelltAm: Number(p.erstelltAm) || 0, zuletztGespielt: Number(p.zuletztGespielt) || 0, konto: p.konto ? String(p.konto).slice(0, 120) : undefined };
      });
      idx.version = INDEX_VERSION;
      return { index: idx, fehler: null };
    } catch (e) {
      try { speicher.setItem(B.PROFIL_INDEX_SCHLUESSEL + "_defekt_" + Date.now(), roh); } catch (e2) { /* egal */ }
      return { index: leererIndex(), fehler: "Spielerliste war beschädigt und wurde zurückgesetzt (Sicherung angelegt)." };
    }
  }

  function schreibeIndex(speicher, idx) { speicher.setItem(B.PROFIL_INDEX_SCHLUESSEL, JSON.stringify(idx)); }

  function meta(id, z, jetzt, alt) {
    return {
      id: id, name: z.name, planet: z.heimat.name, koordinaten: SS.DATEN.weltraum.koordinatenText(z.heimat),
      erstelltAm: (alt && alt.erstelltAm) || z.erstelltAm || jetzt, zuletztGespielt: jetzt,
      konto: (alt && alt.konto) || undefined // 0.34.0: an ein Google-Konto gebunden (kontoId)
    };
  }

  // ---------- 0.34.0 (Sandro t146u): Konto-Bindung ----------
  /** Stabile Konto-Kennung aus { sub, email }: bevorzugt die Google-Konto-ID (sub), sonst „email:<adresse>“. */
  function kontoId(k) { if (!k) return ""; if (k.sub) return "g:" + String(k.sub); return k.email ? "email:" + String(k.email).trim().toLowerCase() : ""; }
  /** Gehört ein Profil (meta.konto) zu konto { sub, email }? Ungebundene Profile gehören jedem (lokal angelegt, noch nie synchronisiert). */
  function gehoertZu(m, k) {
    if (!m || !m.konto) return true;
    if (!k) return false;
    return m.konto === kontoId(k) || (!!k.email && m.konto === "email:" + String(k.email).trim().toLowerCase()) || (!!k.sub && m.konto === "g:" + k.sub);
  }
  /** Profile an ein Konto binden (bzw. „email:“-Bindung auf die Konto-ID heben). Liefert die Zahl geänderter Einträge. */
  function binde(speicher, ids, k) {
    var kid = kontoId(k); if (!kid) return 0;
    var idx = ladeIndex(speicher).index, n = 0, set = {}; (ids || []).forEach(function (id) { set[id] = 1; });
    idx.profile.forEach(function (p) { if (set[p.id] && gehoertZu(p, k) && p.konto !== kid) { p.konto = kid; n += 1; } });
    if (n) schreibeIndex(speicher, idx);
    return n;
  }

  // ---------- 0.34.0: Spielername auf dem Gerät merken (Cookie + localStorage) ----------
  var NAME_COOKIE = "sternenspiel_name", NAME_SCHLUESSEL = "sternenspiel_name_v1";
  function merkeName(doc, speicher, name) {
    name = String(name || "").trim().slice(0, 24); if (!name) return false;
    try { if (doc) doc.cookie = NAME_COOKIE + "=" + encodeURIComponent(name) + "; max-age=31536000; path=/; SameSite=Lax"; } catch (e) { /* file:// o. Ä. */ }
    try { if (speicher) speicher.setItem(NAME_SCHLUESSEL, name); } catch (e) { /* voll/privat */ }
    return true;
  }
  function gemerkterName(doc, speicher) {
    var c = ""; try { c = String((doc && doc.cookie) || ""); } catch (e) { c = ""; }
    var m = c.split(/;\s*/).filter(function (t) { return t.indexOf(NAME_COOKIE + "=") === 0; })[0];
    if (m) { try { var v = decodeURIComponent(m.slice(NAME_COOKIE.length + 1)).trim(); if (v) return v.slice(0, 24); } catch (e) { /* kaputt */ } }
    try { var l = speicher && speicher.getItem(NAME_SCHLUESSEL); if (l) return String(l).trim().slice(0, 24); } catch (e) { /* egal */ }
    return "";
  }

  function nameVergeben(idx, name, ausserId) {
    var n = String(name).trim().toLowerCase();
    return idx.profile.some(function (p) { return p.id !== ausserId && p.name.trim().toLowerCase() === n; });
  }

  /**
   * Übernimmt einen alten Einzel-Spielstand als Profil (einmalig). Rückgabe { profil, fehler }.
   * Ein unlesbarer Altstand wird als Sicherung umbenannt und blockiert nichts.
   */
  function migriereEinzelstand(speicher, jetzt, zufallFn) {
    var altKey = B.SPEICHER_SCHLUESSEL;
    if (!SS.kern.speicher.vorhanden(speicher, altKey)) return { profil: null, fehler: null };
    var roh = speicher.getItem(altKey);
    var r = SS.kern.speicher.lade(speicher, altKey);
    if (!r.zustand) {
      try { speicher.setItem(altKey + "_defekt", roh); speicher.removeItem(altKey); } catch (e) { /* egal */ }
      return { profil: null, fehler: "Alter Spielstand konnte nicht übernommen werden (" + r.fehler + "). Eine Sicherung wurde angelegt." };
    }
    var idx = ladeIndex(speicher).index;
    var z = r.zustand;
    if (nameVergeben(idx, z.name)) z.name = (z.name + " (alt)").slice(0, 24);
    var id = neueId(jetzt, zufallFn);
    var zuletzt = z.zeit.zuletztGespeichert || z.zeit.letzterTick || jetzt;
    speicher.setItem(spielstandSchluessel(id), JSON.stringify(z)); // unverändert übernehmen (Offline-Zeit läuft ab altem Speicherzeitpunkt)
    var m = meta(id, z, zuletzt);
    idx.profile.push(m);
    schreibeIndex(speicher, idx);
    try { speicher.setItem(altKey + "_uebernommen", roh); speicher.removeItem(altKey); } catch (e) { /* egal */ }
    return { profil: m, fehler: null };
  }

  /** Profile, zuletzt gespielte zuerst. */
  function liste(speicher) {
    var r = ladeIndex(speicher);
    var l = r.index.profile.slice().sort(function (a, b) { return b.zuletztGespielt - a.zuletztGespielt; });
    return { profile: l, fehler: r.fehler };
  }

  /**
   * Legt einen neuen Spieler an – automatischer Start auf zufälligem Hauptplaneten.
   * Rückgabe { profil, zustand, fehler }.
   */
  function erstelle(speicher, opt) {
    opt = opt || {};
    var jetzt = Number(opt.jetzt);
    var idx = ladeIndex(speicher).index;
    var name = String(opt.name || "").trim().slice(0, 24);
    if (!name) return { profil: null, zustand: null, fehler: "Bitte einen Spielernamen eingeben." };
    if (nameVergeben(idx, name)) return { profil: null, zustand: null, fehler: "Den Spieler „" + name + "“ gibt es schon." };
    if (idx.profile.length >= B.MAX_PROFILE) return { profil: null, zustand: null, fehler: "Höchstens " + B.MAX_PROFILE + " Spieler möglich." };
    var id = neueId(jetzt, opt.zufall), kid = kontoId(opt.konto);
    // 0.34.0: eigener Startplanet je Spieler – Hash aus Google-Konto (sonst Spielername) + Profil-ID
    var z = SS.kern.zustand.neuerSpielstand({ name: name, planetName: opt.planetName, jetzt: jetzt, zufall: opt.zufall, heimSchluessel: (kid || "name:" + name.toLowerCase()) + "|" + id });
    // 0.35.0 (Sandro t161u): Avatar + Planetenbild aus dem Anlege-Formular (ungültig/fehlend → Standard M1 bzw. zugeteiltes Bild)
    if (opt.avatar && SS.DATEN.avatarNachId && SS.DATEN.avatarNachId(opt.avatar)) z.avatar = opt.avatar;
    var bild = Math.floor(Number(opt.bild));
    if (bild >= 1 && SS.DATEN.planetenbilder && bild <= SS.DATEN.planetenbilder.length) z.planeten[0].bild = bild;
    SS.kern.speicher.speichere(speicher, z, jetzt, spielstandSchluessel(id));
    var m = meta(id, z, jetzt, kid ? { konto: kid } : null);
    idx.profile.push(m);
    schreibeIndex(speicher, idx);
    return { profil: m, zustand: z, fehler: null };
  }

  function finde(idx, id) {
    for (var i = 0; i < idx.profile.length; i++) if (idx.profile[i].id === id) return idx.profile[i];
    return null;
  }

  /** Lädt den Spielstand eines Profils (ohne Offline-Fortschritt). Rückgabe { zustand, fehler }. */
  function ladeProfil(speicher, id) {
    if (!finde(ladeIndex(speicher).index, id)) return { zustand: null, fehler: "Spieler nicht gefunden." };
    var r = SS.kern.speicher.lade(speicher, spielstandSchluessel(id));
    // 0.41.1: Hauptstand defekt/fehlt → Sicherung vor dem letzten Google-Abgleich versuchen (statt den Spieler zu verlieren)
    if (!r.zustand) { var b = SS.kern.speicher.lade(speicher, spielstandSchluessel(id) + "_vor_sync"); if (b.zustand) return { zustand: b.zustand, fehler: null, ausSicherung: true }; }
    if (!r.zustand && !r.fehler) return { zustand: null, fehler: "Für diesen Spieler fehlt der Spielstand." };
    return r;
  }

  /** Speichert den Spielstand eines Profils und aktualisiert dessen Eintrag in der Liste. */
  function speichereProfil(speicher, id, zustand, jetzt) {
    SS.kern.speicher.speichere(speicher, zustand, jetzt, spielstandSchluessel(id));
    var idx = ladeIndex(speicher).index;
    var alt = finde(idx, id);
    var m = meta(id, zustand, jetzt, alt);
    if (alt) idx.profile[idx.profile.indexOf(alt)] = m; else idx.profile.push(m);
    schreibeIndex(speicher, idx);
    return m;
  }

  /** Löscht ein Profil samt Spielstand. */
  function loesche(speicher, id) {
    var idx = ladeIndex(speicher).index;
    idx.profile = idx.profile.filter(function (p) { return p.id !== id; });
    schreibeIndex(speicher, idx);
    SS.kern.speicher.loesche(speicher, spielstandSchluessel(id));
    return true;
  }

  /**
   * Setzt NUR den Spielstand dieses Profils zurück (ANNAHME: Name und Hauptplanet bleiben, alles andere neu).
   * Rückgabe { zustand, fehler }.
   */
  function zuruecksetzen(speicher, id, jetzt) {
    var idx = ladeIndex(speicher).index;
    var p = finde(idx, id);
    if (!p) return { zustand: null, fehler: "Spieler nicht gefunden." };
    var alt = SS.kern.speicher.lade(speicher, spielstandSchluessel(id)).zustand;
    var z = SS.kern.zustand.neuerSpielstand({ name: p.name, jetzt: jetzt });
    if (alt) z.heimat = alt.heimat;
    speichereProfil(speicher, id, z, jetzt);
    return { zustand: z, fehler: null };
  }

  SS.kern.profile = {
    spielstandSchluessel: spielstandSchluessel,
    ladeIndex: ladeIndex,
    migriereEinzelstand: migriereEinzelstand,
    liste: liste,
    erstelle: erstelle,
    kontoId: kontoId,
    gehoertZu: gehoertZu,
    binde: binde,
    merkeName: merkeName,
    gemerkterName: gemerkterName,
    NAME_COOKIE: NAME_COOKIE,
    ladeProfil: ladeProfil,
    speichereProfil: speichereProfil,
    loesche: loesche,
    zuruecksetzen: zuruecksetzen
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
