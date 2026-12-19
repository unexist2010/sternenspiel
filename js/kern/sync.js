/*
 * Sternenspiel – Google-Sicherung (0.32.0, Sandro pt117u): Spielstände zwischen Geräten abgleichen.
 * Ablage: EINE Datei (SS.CONFIG.SYNC_DATEINAME, JSON) im versteckten App-Ordner von Google Drive („appDataFolder“,
 * Scope drive.appdata – das Spiel sieht nur seine eigene Datei, nicht das restliche Drive).
 *
 * Dateiformat: { format:"sternenspiel-sync", v:1, spielVersion, geaendert, geraet,
 *                profile: { <id>: { meta, ts, zustand } }, geloescht: { <id>: ts } }
 * Abgleich je Spielerprofil als Drei-Wege-Vergleich mit der „Basis“ (Zeitstempel beim letzten erfolgreichen Abgleich):
 *   nur lokal geändert → hochladen · nur in der Cloud geändert → herunterladen · beide geändert → KONFLIKT (Spieler wählt)
 *   lokal gelöscht (Cloud unverändert) → in der Cloud löschen (Grabstein) · Grabstein + lokal unverändert → lokal löschen
 *   Cloud-Datei fehlt → alles Lokale hochladen (erste Anmeldung = Übernahme der lokalen Spielstände).
 * 0.34.0: Profile sind an die Google-Konto-ID gebunden (meta.konto). Abgeglichen werden nur ungebundene und eigene Profile –
 *   Spieler eines anderen Kontos auf demselben Gerät landen nie in fremdem Drive und werden ohne dessen Anmeldung nicht geladen.
 * Vor dem Überschreiben/Löschen eines lokalen Stands bleibt eine Sicherung (<schlüssel>_vor_sync).
 * Kein DOM, fetch und Token werden hereingereicht → Node-Tests mit nachgebauter Drive-API.
 */
(function (g) {
  "use strict";
  var SS = (g.SS = g.SS || {});
  SS.kern = SS.kern || {};
  var STATUS_SCHLUESSEL = "sternenspiel_sync_v1";
  var FORMAT = "sternenspiel-sync";
  var API = "https://www.googleapis.com/drive/v3/files", UPLOAD = "https://www.googleapis.com/upload/drive/v3/files";
  function cfg() { return SS.CONFIG || {}; }
  function dateiname() { return cfg().SYNC_DATEINAME || "sternenspiel-save.json"; }

  // ---------- Sync-Zustand (lokal, je Browser) ----------
  function leererStatus() { return { modus: "lokal", konto: null, basis: {}, letzterSync: 0, ausstehend: false, dateiId: null }; }
  function ladeStatus(speicher) {
    try {
      var s = JSON.parse(speicher.getItem(STATUS_SCHLUESSEL) || "null");
      if (!s || typeof s !== "object") return leererStatus();
      var l = leererStatus(); Object.keys(l).forEach(function (k) { if (!(k in s)) s[k] = l[k]; });
      if (!s.basis || typeof s.basis !== "object") s.basis = {};
      return s;
    } catch (e) { return leererStatus(); }
  }
  function schreibeStatus(speicher, s) { try { speicher.setItem(STATUS_SCHLUESSEL, JSON.stringify(s)); } catch (e) { /* voll/privat */ } }

  // ---------- Lokale Profile lesen/schreiben ----------
  /** Versionsstempel eines Spielstands: letzte Spieler-Aktion (zeit.syncStand), sonst letztes Speichern.
   *  Reines Autospeichern ändert syncStand nicht → ein untätiger Tab gilt nicht als „weitergespielt“. */
  function zeitVon(z, meta) { return Number(z && z.zeit && (z.zeit.syncStand || z.zeit.zuletztGespeichert || z.zeit.letzterTick)) || Number(meta && meta.zuletztGespielt) || 0; }
  /** { <id>: { meta, ts, zustand } } aus localStorage (kaputte Stände werden übersprungen). */
  /** 0.34.0: mit konto nur Profile, die ungebunden sind oder diesem Google-Konto gehören (fremde Profile werden nie hoch-/abgeglichen). */
  function lokaleProfile(speicher, konto) {
    var PR = SS.kern.profile, out = {};
    PR.ladeIndex(speicher).index.profile.forEach(function (m) {
      if (konto !== undefined && !PR.gehoertZu(m, konto)) return;
      var roh; try { roh = speicher.getItem(PR.spielstandSchluessel(m.id)); } catch (e) { roh = null; }
      if (roh == null) return;
      var z; try { z = JSON.parse(roh); } catch (e) { return; }
      out[m.id] = { meta: m, ts: zeitVon(z, m), zustand: z };
    });
    return out;
  }
  function indexSchreiben(speicher, fn) {
    var PR = SS.kern.profile, idx = PR.ladeIndex(speicher).index;
    fn(idx);
    speicher.setItem(SS.BALANCE.PROFIL_INDEX_SCHLUESSEL, JSON.stringify(idx));
  }
  function sichere(speicher, id) {
    var k = SS.kern.profile.spielstandSchluessel(id);
    try { var roh = speicher.getItem(k); if (roh != null) speicher.setItem(k + "_vor_sync", roh); } catch (e) { /* Platz voll → ohne Sicherung */ }
  }
  function schreibeLokal(speicher, id, e) {
    // 0.41.1: Cloud-Stand vor dem Schreiben reparieren/migrieren (ältere Spielversionen nie als beschädigt ablehnen)
    try { var ZS = SS.kern.zustand; if (e.zustand && ZS.repariere(e.zustand) && ZS.istGueltig(e.zustand)) e = Object.assign({}, e, { zustand: ZS.migriere(e.zustand) }); } catch (err) { /* neuere Version: unverändert ablegen */ }
    sichere(speicher, id);
    speicher.setItem(SS.kern.profile.spielstandSchluessel(id), JSON.stringify(e.zustand));
    indexSchreiben(speicher, function (idx) {
      var m = Object.assign({}, e.meta, { id: id });
      var i = -1; idx.profile.forEach(function (p, j) { if (p.id === id) i = j; });
      if (i >= 0) idx.profile[i] = m; else idx.profile.push(m);
    });
  }
  function loescheLokal(speicher, id) {
    sichere(speicher, id);
    indexSchreiben(speicher, function (idx) { idx.profile = idx.profile.filter(function (p) { return p.id !== id; }); });
    try { speicher.removeItem(SS.kern.profile.spielstandSchluessel(id)); } catch (e) { /* egal */ }
  }

  // ---------- Paket (Cloud-Datei) ----------
  function paket(profile, geloescht, jetzt, geraet) {
    return { format: FORMAT, v: 1, spielVersion: SS.VERSION, geaendert: jetzt, geraet: geraet || "", profile: profile, geloescht: geloescht || {} };
  }
  function entpacke(obj) {
    if (!obj || obj.format !== FORMAT || typeof obj.profile !== "object") return { profile: {}, geloescht: {}, geraet: "", geaendert: 0 };
    var p = {};
    Object.keys(obj.profile).forEach(function (id) { var e = obj.profile[id]; if (e && e.zustand && e.meta) p[id] = { meta: e.meta, ts: Number(e.ts) || zeitVon(e.zustand, e.meta), zustand: e.zustand }; });
    return { profile: p, geloescht: obj.geloescht || {}, geraet: obj.geraet || "", geaendert: Number(obj.geaendert) || 0 };
  }

  // ---------- Drei-Wege-Plan ----------
  /**
   * plane(lokal, remote{profile,geloescht}, basis) → [{ id, aktion, lokal, remote }]
   * aktion: gleich | hoch | runter | konflikt | lokal_loeschen | remote_loeschen
   */
  function plane(lokal, remote, basis) {
    basis = basis || {}; var rp = remote.profile || {}, grab = remote.geloescht || {}, ids = {}, out = [];
    Object.keys(lokal).concat(Object.keys(rp)).forEach(function (id) { ids[id] = true; });
    Object.keys(basis).forEach(function (id) { if (!lokal[id] && !rp[id]) delete basis[id]; });
    Object.keys(ids).forEach(function (id) {
      var l = lokal[id], r = rp[id], b = basis[id], a;
      if (l && r) {
        if (l.ts === r.ts) a = "gleich";
        else if (b === undefined) a = "konflikt";
        else { var lc = l.ts > b, rc = r.ts > b; a = lc && rc ? "konflikt" : rc ? "runter" : lc ? "hoch" : (r.ts > l.ts ? "runter" : "hoch"); }
      } else if (l) a = grab[id] !== undefined && b !== undefined && l.ts <= b ? "lokal_loeschen" : "hoch";
      else a = b !== undefined && r.ts <= b ? "remote_loeschen" : "runter";
      out.push({ id: id, aktion: a, lokal: l || null, remote: r || null });
    });
    return out;
  }
  function konfliktInfo(x) {
    var w = function (e) { return e ? { ts: e.ts, punkte: Math.round(Number(e.zustand && e.zustand.punkte) || 0), name: (e.meta && e.meta.name) || "", planet: (e.meta && e.meta.planet) || "" } : null; };
    return { id: x.id, name: (x.lokal && x.lokal.meta.name) || (x.remote && x.remote.meta.name) || x.id, lokal: w(x.lokal), remote: w(x.remote) };
  }

  /** Führt einen Plan aus (lokale Seite) und liefert den neuen Cloud-Inhalt + Basis. entscheidungen: { <id>: "lokal" | "remote" } */
  function wende(speicher, plan, remote, entscheidungen, jetzt) {
    entscheidungen = entscheidungen || {};
    var neu = {}, grab = Object.assign({}, remote.geloescht || {}), basis = {}, r = { hoch: [], runter: [], lokalGeloescht: [], remoteGeloescht: [] };
    plan.forEach(function (x) {
      var a = x.aktion;
      if (a === "konflikt") a = entscheidungen[x.id] === "remote" ? "runter" : "hoch";
      if (a === "gleich") { neu[x.id] = x.remote; basis[x.id] = x.remote.ts; }
      else if (a === "hoch") { neu[x.id] = x.lokal; basis[x.id] = x.lokal.ts; delete grab[x.id]; r.hoch.push(x.id); }
      else if (a === "runter") { schreibeLokal(speicher, x.id, x.remote); neu[x.id] = x.remote; basis[x.id] = x.remote.ts; r.runter.push(x.id); }
      else if (a === "lokal_loeschen") { loescheLokal(speicher, x.id); r.lokalGeloescht.push(x.id); }
      else if (a === "remote_loeschen") { grab[x.id] = jetzt; r.remoteGeloescht.push(x.id); }
    });
    r.profile = neu; r.geloescht = grab; r.basis = basis;
    return r;
  }

  // ---------- Drive REST v3 (fetch hereingereicht) ----------
  function fehler(art, text, status) { var e = new Error(text); e.art = art; e.status = status; return e; }
  function drive(fetchFn, tokenFn) {
    function anfrage(url, opt) {
      var tok = tokenFn();
      if (!tok) return Promise.reject(fehler("anmelden", "Nicht bei Google angemeldet"));
      opt = opt || {}; opt.headers = Object.assign({ Authorization: "Bearer " + tok }, opt.headers || {});
      return Promise.resolve().then(function () { return fetchFn(url, opt); }).then(function (res) {
        if (res.status === 401 || res.status === 403) throw fehler("anmelden", "Google-Anmeldung abgelaufen (" + res.status + ")", res.status);
        if (!res.ok) throw fehler(res.status === 404 ? "fehlt" : "fehler", "Google Drive: HTTP " + res.status, res.status);
        return res;
      }, function (e) { if (e && e.art) throw e; throw fehler("offline", "Keine Verbindung zu Google (" + ((e && e.message) || e) + ")"); });
    }
    return {
      finde: function () {
        var q = encodeURIComponent("name='" + dateiname() + "' and trashed=false");
        return anfrage(API + "?spaces=appDataFolder&fields=files(id,name,modifiedTime)&pageSize=10&q=" + q).then(function (r) { return r.json(); })
          .then(function (j) { return (j.files || [])[0] || null; });
      },
      lade: function (id) { return anfrage(API + "/" + encodeURIComponent(id) + "?alt=media").then(function (r) { return r.json(); }); },
      schreibe: function (id, inhalt) {
        var text = JSON.stringify(inhalt);
        if (id) return anfrage(UPLOAD + "/" + encodeURIComponent(id) + "?uploadType=media&fields=id", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: text }).then(function (r) { return r.json(); });
        var grenze = "sternenspiel" + Math.random().toString(36).slice(2);
        var body = "--" + grenze + "\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n" + JSON.stringify({ name: dateiname(), parents: ["appDataFolder"], mimeType: "application/json" }) +
          "\r\n--" + grenze + "\r\nContent-Type: application/json\r\n\r\n" + text + "\r\n--" + grenze + "--";
        return anfrage(UPLOAD + "?uploadType=multipart&fields=id", { method: "POST", headers: { "Content-Type": "multipart/related; boundary=" + grenze }, body: body }).then(function (r) { return r.json(); });
      }
    };
  }

  // ---------- Motor ----------
  /**
   * motor({ speicher, drive, jetzt(), geraet, online() }) → { synchronisiere({ entscheidungen }) → Promise<Ergebnis> }
   * Ergebnis.status: ok | konflikt (konflikte[]) | offline | anmelden | fehler – bei Fehlern bleibt „ausstehend“ gesetzt.
   */
  function motor(o) {
    var laeuft = null;
    function einmal(opt) {
      opt = opt || {};
      var st = ladeStatus(o.speicher), jetzt = o.jetzt ? o.jetzt() : Date.now();
      if (o.online && !o.online()) { st.ausstehend = true; schreibeStatus(o.speicher, st); return Promise.resolve({ status: "offline", fehler: "Offline – wird später hochgeladen." }); }
      var dateiId = st.dateiId, remoteRoh = null;
      var holen = function () {
        if (!dateiId) return o.drive.finde().then(function (f) { dateiId = f ? f.id : null; return dateiId ? o.drive.lade(dateiId) : null; });
        return o.drive.lade(dateiId).catch(function (e) { if (e.art !== "fehlt") throw e; dateiId = null; return holen(); });
      };
      return holen().then(function (roh) {
        remoteRoh = roh;
        var remote = entpacke(roh), lokal = lokaleProfile(o.speicher, st.konto || null);
        var basis = roh ? Object.assign({}, st.basis) : {}; // keine Cloud-Datei → nichts löschen, alles hochladen
        var plan = plane(lokal, remote, basis), ent = opt.entscheidungen || {};
        var offen = plan.filter(function (x) { return x.aktion === "konflikt" && !ent[x.id]; });
        if (offen.length) return { status: "konflikt", konflikte: offen.map(konfliktInfo), geraet: remote.geraet };
        var r = wende(o.speicher, plan, remote, ent, jetzt);
        var schreiben = r.hoch.length || r.remoteGeloescht.length || (!remoteRoh && Object.keys(r.profile).length);
        var fertig = function (neueId) {
          var s2 = ladeStatus(o.speicher);
          s2.basis = r.basis; s2.dateiId = neueId || dateiId; s2.letzterSync = jetzt; s2.ausstehend = false; s2.fehler = null;
          schreibeStatus(o.speicher, s2);
          if (st.konto) SS.kern.profile.binde(o.speicher, Object.keys(r.profile), st.konto); // 0.34.0: abgeglichene Profile gehören jetzt diesem Konto
          return { status: "ok", hoch: r.hoch, runter: r.runter, lokalGeloescht: r.lokalGeloescht, remoteGeloescht: r.remoteGeloescht };
        };
        if (!schreiben) return fertig(dateiId);
        return o.drive.schreibe(dateiId, paket(r.profile, r.geloescht, jetzt, o.geraet)).then(function (j) { return fertig((j && j.id) || dateiId); });
      }).catch(function (e) {
        var s3 = ladeStatus(o.speicher); s3.ausstehend = true; s3.fehler = (e && e.message) || String(e); schreibeStatus(o.speicher, s3);
        var art = e && e.art;
        return { status: art === "offline" ? "offline" : art === "anmelden" ? "anmelden" : "fehler", fehler: s3.fehler };
      });
    }
    return {
      synchronisiere: function (opt) {
        if (laeuft) return laeuft.then(function () { return einmal(opt); }); // nie zwei Abgleiche gleichzeitig
        laeuft = einmal(opt).then(function (r) { laeuft = null; return r; }, function (e) { laeuft = null; throw e; });
        return laeuft;
      }
    };
  }

  SS.kern.sync = { STATUS_SCHLUESSEL: STATUS_SCHLUESSEL, FORMAT: FORMAT, ladeStatus: ladeStatus, schreibeStatus: schreibeStatus, lokaleProfile: lokaleProfile,
    zeitVon: zeitVon, plane: plane, wende: wende, paket: paket, entpacke: entpacke, drive: drive, motor: motor, konfliktInfo: konfliktInfo };
})(typeof globalThis !== "undefined" ? globalThis : this);
