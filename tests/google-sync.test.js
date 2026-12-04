// 0.32.0 (Sandro pt117u) – Google-Sicherung: Drei-Wege-Abgleich mit nachgebauter Drive-REST-API (appDataFolder).
const test = require("node:test");
const assert = require("node:assert/strict");
const { ladeSpiel, speicherAttrappe } = require("./lade-spiel");
const T0 = Date.UTC(2026, 11, 4, 8, 0, 0);

/** Nachgebaute Drive-API v3 (nur die Aufrufe aus js/kern/sync.js). */
function driveServer() {
  const dateien = {}; let n = 0;
  const srv = { dateien, aufrufe: [], offline: false, status: 0, token: "tok" };
  const antwort = (status, body) => ({ ok: status >= 200 && status < 300, status, json: async () => (typeof body === "string" ? JSON.parse(body) : body) });
  srv.fetch = async (url, opt = {}) => {
    srv.aufrufe.push((opt.method || "GET") + " " + url.replace(/\?.*/, ""));
    if (srv.offline) throw new TypeError("Failed to fetch");
    if (srv.status) return antwort(srv.status, {});
    assert.equal(opt.headers.Authorization, "Bearer " + srv.token, "Bearer-Token mitgeschickt");
    const u = new URL(url);
    if (u.pathname === "/drive/v3/files" && (opt.method || "GET") === "GET") {
      assert.equal(u.searchParams.get("spaces"), "appDataFolder", "nur im App-Ordner suchen");
      const name = /name='([^']+)'/.exec(u.searchParams.get("q"))[1];
      return antwort(200, { files: Object.keys(dateien).filter((id) => dateien[id].name === name).map((id) => ({ id, name })) });
    }
    let m = /^\/drive\/v3\/files\/([^/]+)$/.exec(u.pathname);
    if (m && u.searchParams.get("alt") === "media") return dateien[m[1]] ? antwort(200, dateien[m[1]].inhalt) : antwort(404, {});
    m = /^\/upload\/drive\/v3\/files\/([^/]+)$/.exec(u.pathname);
    if (m && opt.method === "PATCH") { if (!dateien[m[1]]) return antwort(404, {}); dateien[m[1]].inhalt = opt.body; return antwort(200, { id: m[1] }); }
    if (u.pathname === "/upload/drive/v3/files" && opt.method === "POST") {
      const grenze = /boundary=(\S+)/.exec(opt.headers["Content-Type"])[1];
      const teile = opt.body.split("--" + grenze).map((t) => t.split("\r\n\r\n").slice(1).join("\r\n\r\n").trim()).filter(Boolean);
      const meta = JSON.parse(teile[0]); assert.deepEqual(meta.parents, ["appDataFolder"]);
      const id = "d" + (++n); dateien[id] = { name: meta.name, inhalt: teile[1] }; return antwort(200, { id });
    }
    return antwort(400, {});
  };
  return srv;
}
function geraet(SS, srv, uhr) {
  const speicher = speicherAttrappe(), K = SS.kern.sync;
  const st = K.ladeStatus(speicher); st.modus = "google"; K.schreibeStatus(speicher, st);
  const motor = K.motor({ speicher, jetzt: () => uhr.t, geraet: "Test", drive: K.drive(srv.fetch, () => srv.token) });
  return { speicher, motor, sync: (o) => motor.synchronisiere(o), status: () => K.ladeStatus(speicher) };
}
function setup() {
  const SS = ladeSpiel(), srv = driveServer(), uhr = { t: T0 };
  return { SS, srv, uhr, PR: SS.kern.profile, A: geraet(SS, srv, uhr), B: geraet(SS, srv, uhr) };
}
const spiele = (PR, g, id, uhr, punkte) => { const z = PR.ladeProfil(g.speicher, id).zustand; z.punkte = punkte; uhr.t += 60000; PR.speichereProfil(g.speicher, id, z, uhr.t); };
const cloud = (srv) => JSON.parse(Object.values(srv.dateien)[0].inhalt);

test("Erste Anmeldung lädt lokale Spielstände hoch, zweites Gerät lädt sie herunter", async () => {
  const { SS, srv, uhr, PR, A, B } = setup();
  const p = PR.erstelle(A.speicher, { name: "Sandro", jetzt: uhr.t }).profil;
  const r = await A.sync();
  assert.equal(r.status, "ok"); assert.deepEqual([...r.hoch], [p.id]);
  assert.equal(Object.keys(srv.dateien).length, 1);
  const c = cloud(srv); assert.equal(c.format, "sternenspiel-sync"); assert.equal(c.spielVersion, SS.VERSION); assert.ok(c.profile[p.id].zustand.heimat);
  assert.equal(Object.values(srv.dateien)[0].name, "sternenspiel-save.json");
  assert.equal(A.status().ausstehend, false); assert.ok(A.status().basis[p.id]);
  const rb = await B.sync();
  assert.equal(rb.status, "ok"); assert.deepEqual([...rb.runter], [p.id]);
  assert.equal(PR.liste(B.speicher).profile[0].name, "Sandro");
  assert.equal((await A.sync()).hoch.length, 0, "nichts geändert → nichts hochladen");
});

test("Cloud neuer → herunterladen (mit Sicherung); lokal neuer → hochladen", async () => {
  const { srv, uhr, PR, A, B } = setup();
  const id = PR.erstelle(A.speicher, { name: "Sandro", jetzt: uhr.t }).profil.id;
  await A.sync(); await B.sync();
  spiele(PR, B, id, uhr, 777);
  const rb = await B.sync(); assert.deepEqual([...rb.hoch], [id], "lokal neuer → hochladen");
  assert.equal(cloud(srv).profile[id].zustand.punkte, 777);
  const ra = await A.sync(); assert.deepEqual([...ra.runter], [id], "Cloud neuer → herunterladen");
  assert.equal(PR.ladeProfil(A.speicher, id).zustand.punkte, 777);
  assert.ok(A.speicher.getItem(PR.spielstandSchluessel(id) + "_vor_sync"), "alter Stand als Sicherung");
});

test("Konflikt: beide Geräte geändert → Wahl, danach gewinnt die gewählte Seite", async () => {
  const { srv, uhr, PR, A, B } = setup();
  const id = PR.erstelle(A.speicher, { name: "Sandro", jetzt: uhr.t }).profil.id;
  await A.sync(); await B.sync();
  spiele(PR, A, id, uhr, 100); spiele(PR, B, id, uhr, 200);
  await A.sync();
  const k = await B.sync();
  assert.equal(k.status, "konflikt"); assert.equal(k.konflikte.length, 1);
  assert.equal(k.konflikte[0].lokal.punkte, 200); assert.equal(k.konflikte[0].remote.punkte, 100);
  assert.ok(k.konflikte[0].lokal.ts > k.konflikte[0].remote.ts && k.konflikte[0].name === "Sandro");
  assert.equal(PR.ladeProfil(B.speicher, id).zustand.punkte, 200, "ohne Entscheidung nichts überschrieben");
  const r1 = await B.sync({ entscheidungen: { [id]: "remote" } });
  assert.deepEqual([...r1.runter], [id]); assert.equal(PR.ladeProfil(B.speicher, id).zustand.punkte, 100);
  spiele(PR, A, id, uhr, 300); spiele(PR, B, id, uhr, 400); await A.sync();
  const r2 = await B.sync({ entscheidungen: { [id]: "lokal" } });
  assert.deepEqual([...r2.hoch], [id]); assert.equal(cloud(srv).profile[id].zustand.punkte, 400);
});

test("Offline: Änderungen warten (ausstehend) und werden später hochgeladen; abgelaufene Anmeldung", async () => {
  const { srv, uhr, PR, A } = setup();
  const id = PR.erstelle(A.speicher, { name: "Sandro", jetzt: uhr.t }).profil.id;
  srv.offline = true;
  const r = await A.sync();
  assert.equal(r.status, "offline"); assert.equal(A.status().ausstehend, true); assert.equal(Object.keys(srv.dateien).length, 0);
  assert.ok(PR.ladeProfil(A.speicher, id).zustand, "lokal weiter spielbar");
  srv.offline = false;
  const r2 = await A.sync(); assert.equal(r2.status, "ok"); assert.equal(A.status().ausstehend, false); assert.ok(cloud(srv).profile[id]);
  srv.status = 401; spiele(PR, A, id, uhr, 5);
  const r3 = await A.sync(); assert.equal(r3.status, "anmelden"); assert.equal(A.status().ausstehend, true);
  srv.status = 0; assert.equal((await A.sync()).hoch.length, 1);
  const K = A.motor; assert.ok(K);
});

test("Löschen wird übertragen (Grabstein); fehlende Cloud-Datei löscht nie lokal", async () => {
  const { SS, srv, uhr, PR, A, B } = setup();
  const id1 = PR.erstelle(A.speicher, { name: "Eins", jetzt: uhr.t }).profil.id;
  const id2 = PR.erstelle(A.speicher, { name: "Zwei", jetzt: uhr.t + 1 }).profil.id;
  await A.sync(); await B.sync(); assert.equal(PR.liste(B.speicher).profile.length, 2);
  PR.loesche(A.speicher, id1);
  const ra = await A.sync(); assert.deepEqual([...ra.remoteGeloescht], [id1]); assert.ok(cloud(srv).geloescht[id1]);
  const rb = await B.sync(); assert.deepEqual([...rb.lokalGeloescht], [id1]); assert.deepEqual(PR.liste(B.speicher).profile.map((p) => p.id), [id2]);
  for (const k of Object.keys(srv.dateien)) delete srv.dateien[k]; // Cloud-Datei weg (z. B. App-Daten in Drive gelöscht)
  const rb2 = await B.sync(); assert.equal(rb2.status, "ok"); assert.deepEqual([...rb2.hoch], [id2]); assert.equal(PR.liste(B.speicher).profile.length, 1);
  const plan = SS.kern.sync.plane({ x: { ts: 5, meta: {}, zustand: {} } }, { profile: {}, geloescht: {} }, { x: 5 });
  assert.equal(plan[0].aktion, "hoch", "ohne Grabstein nie lokal löschen");
});

test("Konfiguration: Client-ID leer = nicht eingerichtet; Scope nur drive.appdata", () => {
  const { SS } = setup();
  assert.equal(SS.CONFIG.GOOGLE_CLIENT_ID, "212106452111-j14r6ot1qnqel9rrhbfr2v4pnkkuv45f.apps.googleusercontent.com", "Client-ID aus der Cloud Console eingetragen");
  const fs = require("fs"), src = fs.readFileSync(require("path").join(__dirname, "..", "js/ui/sync-ui.js"), "utf8");
  assert.ok(/https:\/\/www\.googleapis\.com\/auth\/drive\.appdata openid email profile/.test(src));
  assert.ok(!/auth\/drive(?!\.appdata)\b[^.]/.test(src.replace(/drive\.appdata/g, "")), "kein voller Drive-Scope");
});

test("Untätiger offener Tab (nur Autospeichern) löst keinen Konflikt aus", async () => {
  const { uhr, PR, A, B } = setup();
  const id = PR.erstelle(A.speicher, { name: "Sandro", jetzt: uhr.t }).profil.id;
  const aktion = (g, punkte) => { const z = PR.ladeProfil(g.speicher, id).zustand; z.punkte = punkte; uhr.t += 60000; z.zeit.syncStand = uhr.t; PR.speichereProfil(g.speicher, id, z, uhr.t); };
  const auto = (g) => { const z = PR.ladeProfil(g.speicher, id).zustand; uhr.t += 60000; PR.speichereProfil(g.speicher, id, z, uhr.t); };
  aktion(A, 10); await A.sync(); await B.sync();
  auto(A); auto(A);            // Handy-Tab bleibt offen, speichert nur automatisch
  aktion(B, 99); await B.sync(); // am PC weitergespielt
  auto(A);
  const r = await A.sync();
  assert.equal(r.status, "ok", "kein Konflikt"); assert.deepEqual([...r.runter], [id]);
  assert.equal(PR.ladeProfil(A.speicher, id).zustand.punkte, 99);
});
