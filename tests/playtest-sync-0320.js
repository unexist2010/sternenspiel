// Browser-Playtest 0.32.0 (Sandro pt117u): Startwahl „Lokal spielen“ / „Mit Google anmelden“, „noch nicht eingerichtet“,
// und der ganze Google-Ablauf mit nachgebautem Google (keine echte Anmeldung, keine Netzwerkzugriffe).
// Aufruf: node tests/playtest-sync-0320.js   Screenshots: playtest/sync0320-*.png
"use strict";
const fs = require("fs");
const path = require("path");
const { pathToFileURL } = require("url");

function ladePlaywright() {
  const kandidaten = [process.env.PLAYWRIGHT_CORE, "playwright-core", "playwright"].filter(Boolean);
  const pnpm = "/usr/local/lib/pnpm/5/.pnpm"; // Fallback auf der Box
  if (fs.existsSync(pnpm)) for (const d of fs.readdirSync(pnpm).filter((d) => d.startsWith("playwright-core@")).sort().reverse()) kandidaten.push(path.join(pnpm, d, "node_modules/playwright-core"));
  for (const k of kandidaten) { try { return require(k); } catch (e) { /* nächster */ } }
  throw new Error("playwright-core nicht gefunden (npm i playwright-core oder PLAYWRIGHT_CORE setzen)");
}
const PW = ladePlaywright();
const { chromium } = PW;
require("./tutorial-aus")(chromium); // 0.35.0: ohne Tutorial
const CHROME = process.env.CHROME || ["/usr/bin/google-chrome", "/opt/google/chrome/chrome", "/usr/bin/chromium"].find((p) => fs.existsSync(p));
const LIVE = process.env.LIVE_URL || "";
const URL_ = LIVE || pathToFileURL(path.join(__dirname, "..", "index.html")).href;
const BASIS = URL_.replace(/[^/]*$/, "");
const OUT = path.join(__dirname, "..", "playtest");
fs.mkdirSync(OUT, { recursive: true });
const VERSION = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8").match(/data-version="([^"]+)"/)[1]; // immer die aktuelle Version
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let fehlschlaege = 0, pruefungen = 0;
function ok(bed, text) { pruefungen++; console.log((bed ? "OK   " : "FAIL ") + text); if (!bed) fehlschlaege++; }

const SHOT = (n) => path.join(OUT, "sync0320-" + n + (process.env.SHOT_SUFFIX || "-v0320") + ".png");
const HANDY = { viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, locale: "de-DE", timezoneId: "Europe/Vienna" };
const DESKTOP = { viewport: { width: 1366, height: 768 }, locale: "de-DE", timezoneId: "Europe/Vienna" };

function beobachte(page, ctx) {
  const o = { fehler: [], extern: [] };
  page.on("pageerror", (e) => o.fehler.push("pageerror: " + e.message));
  page.on("console", (m) => { if (m.type() === "error") o.fehler.push("console.error: " + m.text()); });
  ctx.on("request", (r) => { if (!r.url().startsWith(BASIS) && !r.url().startsWith("data:")) o.extern.push(r.method() + " " + r.url()); });
  return o;
}
const ruhig = (page) => page.evaluate(() => { const m = document.getElementById("meldung"); if (m) m.className = "meldung"; });

/** Teil A: ohne Client-ID (so wie jetzt live) – Startwahl, „noch nicht eingerichtet“, lokales Spiel unverändert. */
async function ohneClientId(browser, opts, name) {
  console.log(`\n== ${name}: ohne Client-ID ==`);
  const ctx = await browser.newContext(opts), page = await ctx.newPage(), o = beobachte(page, ctx);
  await ctx.addInitScript(() => {
    let cfg; window.SS = window.SS || {};
    Object.defineProperty(window.SS, "CONFIG", { configurable: true, get: () => cfg, set: (v) => { cfg = Object.assign({}, v, { GOOGLE_CLIENT_ID: "" }); } });
  });
  await page.goto(URL_); await page.evaluate(() => localStorage.clear()); await page.reload();
  await page.waitForSelector("#sync-bereich #sync-lokal");
  ok(await page.isVisible("#sync-lokal") && await page.isVisible("#sync-google"), "Start: beide Wahlmöglichkeiten sichtbar");
  ok(await page.isDisabled("#sync-google"), "Google-Knopf deaktiviert");
  ok(/noch nicht eingerichtet/.test(await page.textContent("#sync-google")), "Google-Knopf: „noch nicht eingerichtet“");
  ok(await page.isVisible("#sync-nicht-eingerichtet"), "Hinweis „Client-ID fehlt – du spielst lokal“");
  ok((await page.getAttribute("#sync-lokal", "aria-pressed")) === "true", "Lokal ist ausgewählt");
  await page.click("#sync-lokal");
  await page.click("#sync-google", { force: true }).catch(() => {});
  ok((await page.evaluate(() => JSON.parse(localStorage.getItem("sternenspiel_sync_v1") || "{}").modus || "lokal")) === "lokal", "Klick auf deaktivierten Knopf ändert nichts");
  await ruhig(page); await page.screenshot({ path: SHOT("start-" + name) });
  await page.fill("#eingabe-name", "Sandro"); await page.click("#knopf-neues-spiel");
  await page.waitForSelector('#inhalt[data-seite="uebersicht"]');
  if (await page.isVisible("#dialog")) await page.click("#dialog-ok");
  ok(await page.isVisible("#sync-spielstand"), "Übersicht: Kasten „Google-Sicherung“ im Spielstand-Bereich");
  ok(/noch nicht eingerichtet/.test(await page.textContent("#sync-spielstand")), "Spielstand-Kasten: noch nicht eingerichtet");
  ok((await page.getAttribute("#sync-status .sync-chip", "data-sync-zustand")) === "lokal", "Menü-Chip: Lokal");
  await page.evaluate(() => window.SS.app.speichern(true));
  ok(await page.evaluate(() => !!localStorage.getItem(window.SS.kern.profile.spielstandSchluessel(window.SS.app.aktivId))), "lokales Speichern funktioniert");
  await page.reload(); await page.waitForSelector("#sync-bereich #sync-lokal");
  ok((await page.$$("#spieler-liste li, .spieler-karte, [data-profil]")).length >= 1 || /Sandro/.test(await page.textContent("#bildschirm-start")), "nach Neuladen: Spieler Sandro auf dem Startbildschirm");
  if (name === "handy") {
    await page.evaluate(() => { const p = window.SS.kern.profile.liste(localStorage).profile[0]; document.querySelector('[data-aktion="spielen"][data-id="' + p.id + '"]')?.click(); });
    await page.waitForSelector('#inhalt[data-seite="uebersicht"]', { timeout: 5000 }).catch(() => {});
    if (await page.isVisible("#dialog")) await page.click("#dialog-ok");
    if (await page.isVisible("#sync-spielstand")) { await page.evaluate(() => document.getElementById("sync-spielstand").scrollIntoView({ block: "center" })); await ruhig(page); await page.screenshot({ path: SHOT("spielstand-handy") }); }
  }
  ok(o.extern.length === 0, "keine externen Anfragen (" + (o.extern[0] || "–") + ")");
  ok(o.fehler.length === 0, "keine JS-Fehler " + o.fehler.join(" | "));
  await ctx.close();
}

/** Teil B: Client-ID gesetzt, Google (GIS + Drive-API) im Browser nachgebaut – Ablauf Anmelden → Hochladen → Konflikt → offline → Abmelden. */
async function mitAttrappe(browser) {
  console.log("\n== handy: mit Test-Client-ID und nachgebautem Google ==");
  const ctx = await browser.newContext(HANDY), page = await ctx.newPage(), o = beobachte(page, ctx);
  const drive = { dateien: {}, n: 0, offline: false, aufrufe: [] };
  await ctx.addInitScript(() => {
    let cfg; window.SS = window.SS || {};
    Object.defineProperty(window.SS, "CONFIG", { configurable: true, get: () => cfg, set: (v) => { cfg = Object.assign({}, v, { GOOGLE_CLIENT_ID: "test-123.apps.googleusercontent.com", SYNC_INTERVALL_MS: 800 }); } });
    window.__gis = [];
    window.google = { accounts: { oauth2: {
      initTokenClient: (c) => ({ requestAccessToken: () => { window.__gis.push({ scope: c.scope, prompt: c.prompt, client_id: c.client_id }); setTimeout(() => c.callback({ access_token: "tok-" + window.__gis.length, expires_in: 3599, scope: c.scope }), 80); } }),
      hasGrantedAllScopes: (r, s) => (r.scope || "").includes(s), revoke: (t, f) => { window.__revoked = t; f && f(); } } } };
  });
  const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, content-type", "Access-Control-Allow-Methods": "GET, POST, PATCH, OPTIONS" };
  await ctx.route(/^https:\/\/www\.googleapis\.com\//, async (route) => {
    const r = route.request(), u = new URL(r.url()), m = r.method();
    if (m === "OPTIONS") return route.fulfill({ status: 204, headers: cors });
    drive.aufrufe.push(m + " " + u.pathname);
    if (drive.offline) return route.abort("internetdisconnected");
    const json = (status, body) => route.fulfill({ status, headers: Object.assign({ "Content-Type": "application/json" }, cors), body: typeof body === "string" ? body : JSON.stringify(body) });
    if (!/^Bearer tok-/.test(r.headers()["authorization"] || "")) return json(401, {});
    if (u.pathname === "/oauth2/v3/userinfo") return json(200, { email: "sandro@example.com", name: "Sandro O." });
    if (u.pathname === "/drive/v3/files" && m === "GET") { const name = /name='([^']+)'/.exec(u.searchParams.get("q"))[1]; return json(200, { files: Object.keys(drive.dateien).filter((id) => drive.dateien[id].name === name).map((id) => ({ id, name })) }); }
    let t = /^\/drive\/v3\/files\/([^/]+)$/.exec(u.pathname);
    if (t && m === "GET") return drive.dateien[t[1]] ? json(200, drive.dateien[t[1]].inhalt) : json(404, {});
    t = /^\/upload\/drive\/v3\/files\/([^/]+)$/.exec(u.pathname);
    if (t && m === "PATCH") { drive.dateien[t[1]].inhalt = r.postData(); return json(200, { id: t[1] }); }
    if (u.pathname === "/upload/drive/v3/files" && m === "POST") {
      const grenze = /boundary=(\S+)/.exec(r.headers()["content-type"])[1];
      const teile = r.postData().split("--" + grenze).map((x) => x.split("\r\n\r\n").slice(1).join("\r\n\r\n").trim()).filter(Boolean);
      const meta = JSON.parse(teile[0]), id = "datei" + (++drive.n); drive.dateien[id] = { name: meta.name, parents: meta.parents, inhalt: teile[1] }; return json(200, { id });
    }
    return json(400, {});
  });
  const cloud = () => { const d = Object.values(drive.dateien)[0]; return d && JSON.parse(d.inhalt); };
  const chip = () => page.getAttribute("#sync-status .sync-chip", "data-sync-zustand").catch(() => null);
  const warteChip = async (z, ms = 6000) => { const t = Date.now(); while (Date.now() - t < ms) { if ((await chip()) === z) return true; await sleep(100); } return false; };

  await page.goto(URL_); await page.evaluate(() => localStorage.clear()); await page.reload();
  await page.waitForSelector("#sync-google");
  ok(!(await page.isDisabled("#sync-google")), "mit Client-ID: Google-Knopf aktiv");
  ok(o.extern.length === 0, "vor dem Klick lädt nichts von Google");
  // erst lokal spielen (Bestandsspieler), dann Google wählen → Stand wird hochgeladen
  await page.fill("#eingabe-name", "Sandro"); await page.click("#knopf-neues-spiel");
  await page.waitForSelector('#inhalt[data-seite="uebersicht"]'); if (await page.isVisible("#dialog")) await page.click("#dialog-ok");
  const pid = await page.evaluate(() => window.SS.app.aktivId);
  await page.evaluate(() => document.getElementById("knopf-spieler-wechseln").click());
  await page.waitForSelector("#bildschirm-start.aktiv");
  await page.click("#sync-google");
  await page.waitForFunction(() => document.querySelector("#sync-bereich .sync-chip")?.dataset.syncZustand === "ok", null, { timeout: 8000 }).catch(() => {});
  const gis = await page.evaluate(() => window.__gis);
  ok(gis.length === 1 && gis[0].scope === "https://www.googleapis.com/auth/drive.appdata openid email profile" && gis[0].prompt === "select_account", "GIS-Token angefragt: nur drive.appdata (+Profil), Kontoauswahl");
  const c1 = cloud();
  ok(c1 && c1.profile[pid] && Object.values(drive.dateien)[0].name === "sternenspiel-save.json" && Object.values(drive.dateien)[0].parents[0] === "appDataFolder", "erster Login: lokaler Spielstand in appDataFolder/sternenspiel-save.json hochgeladen");
  ok(/sandro@example\.com/.test(await page.textContent("#sync-bereich")), "Startbildschirm zeigt das Google-Konto");
  ok(await page.getAttribute("#sync-google", "aria-pressed") === "true", "„Mit Google anmelden“ ist ausgewählt");
  await ruhig(page); await page.screenshot({ path: SHOT("start-google-handy") });

  // Spiel betreten, Chip im Menü
  await page.evaluate((id) => { document.querySelector('[data-aktion="spielen"][data-id="' + id + '"]')?.click(); }, pid);
  await page.waitForSelector('#inhalt[data-seite="uebersicht"]'); if (await page.isVisible("#dialog")) await page.click("#dialog-ok");
  ok(await warteChip("ok"), "Menü-Chip: synchronisiert");
  // Änderung → gesammelt hochladen
  const vorher = drive.aufrufe.filter((a) => a.startsWith("PATCH")).length;
  await page.evaluate(() => { window.SS.app.zustand.name = window.SS.app.zustand.name; window.SS.app.speichern(true); });
  await sleep(1800);
  ok(drive.aufrufe.filter((a) => a.startsWith("PATCH")).length === vorher + 1, "Änderung wird gesammelt (nach Intervall) hochgeladen");
  await page.evaluate(() => window.SS.app.speichern(true, true)); await sleep(1300);
  ok(drive.aufrufe.filter((a) => a.startsWith("PATCH")).length === vorher + 1, "reines Autospeichern lädt nichts hoch");

  // Konflikt: anderes Gerät hat weitergespielt, dieses auch
  const fremd = Date.now() + 1000; const pk = cloud(); pk.profile[pid].zustand.punkte = 4242; pk.profile[pid].zustand.zeit.syncStand = fremd; pk.profile[pid].ts = fremd; pk.geraet = "Windows";
  Object.values(drive.dateien)[0].inhalt = JSON.stringify(pk);
  await sleep(1100);
  await page.evaluate(() => { window.SS.app.sync().synchronisiere(); }); // jetzt passiert gleich auch hier eine Änderung:
  await page.waitForSelector("#dialog:not([hidden]) [data-wahl]", { timeout: 6000 }).catch(() => {});
  const dtext = await page.textContent("#dialog").catch(() => "");
  // Erwartung: ohne lokale Änderung → runter, kein Konflikt
  ok(!(await page.isVisible("#dialog [data-wahl]")), "nur die Cloud ist neuer → ohne Nachfrage geladen (" + dtext.slice(0, 40) + ")");
  if (await page.isVisible("#dialog")) await page.click("#dialog-ok").catch(() => {});
  await sleep(500);
  ok(await page.evaluate((f) => window.SS.app.zustand.zeit.syncStand === f, fremd), "neuerer Google-Stand geladen");
  const pk2 = cloud(); const fremd2 = Date.now() + 2000; pk2.profile[pid].zustand.punkte = 5151; pk2.profile[pid].zustand.zeit.syncStand = fremd2; pk2.profile[pid].ts = fremd2;
  Object.values(drive.dateien)[0].inhalt = JSON.stringify(pk2);
  await sleep(2100);
  await page.evaluate(() => { window.SS.app.speichern(true); });   // hier auch gespielt
  await page.evaluate(() => { window.SS.app.sync().synchronisiere(); });
  await page.waitForSelector("#dialog:not([hidden]) [data-wahl]", { timeout: 6000 }).catch(() => {});
  const kt = await page.textContent("#dialog-text").catch(() => "");
  ok(/Konflikt/.test(await page.textContent("#dialog-titel")) && /Dieses Gerät/.test(kt) && /Google Drive/.test(kt) && /5[.\u202f ]?151/.test(kt) && /Gespeichert:/.test(kt), "Konflikt-Dialog zeigt beide Stände mit Zeit und Punkten");
  await ruhig(page); await page.screenshot({ path: SHOT("konflikt-handy") });
  await page.click('#dialog [data-wahl="remote"]');
  await sleep(1200); if (await page.isVisible("#dialog")) await page.click("#dialog-ok").catch(() => {});
  ok(await page.evaluate((f) => window.SS.app.zustand.zeit.syncStand === f, fremd2), "Wahl „Google-Stand laden“ übernimmt den Cloud-Stand");
  ok(await page.evaluate((id) => !!localStorage.getItem(window.SS.kern.profile.spielstandSchluessel(id) + "_vor_sync"), pid), "überschriebener Stand bleibt als Sicherung");

  // offline → später nachholen
  drive.offline = true;
  await page.evaluate(() => window.SS.app.speichern(true));
  ok(await warteChip("offline", 5000), "offline: Chip „Offline“, lokal wird weiter gespeichert");
  ok(await page.evaluate(() => JSON.parse(localStorage.getItem("sternenspiel_sync_v1")).ausstehend === true), "Änderung als ausstehend vorgemerkt");
  await page.evaluate(() => { window.SS.app.route(true); const p = document.getElementById("sync-spielstand"); p && p.scrollIntoView({ block: "center" }); });
  await ruhig(page); await page.screenshot({ path: SHOT("offline-handy") });
  drive.offline = false;
  const st = await page.evaluate(() => window.SS.app.zustand.zeit.syncStand);
  await page.evaluate(() => window.dispatchEvent(new Event("online")));
  ok(await warteChip("ok", 5000), "wieder online: automatisch nachgeholt");
  ok(cloud().profile[pid].zustand.zeit.syncStand === st, "Cloud hat den Offline-Stand");
  await page.evaluate(() => { window.SS.app.route(true); const p = document.getElementById("sync-spielstand"); p && p.scrollIntoView({ block: "center" }); });
  ok(await page.isVisible('#sync-spielstand [data-aktion="sync-wechseln"]') && await page.isVisible('#sync-spielstand [data-aktion="sync-abmelden"]'), "Konto wechseln / Abmelden vorhanden");
  await ruhig(page); await page.screenshot({ path: SHOT("spielstand-google-handy") });
  await page.click('#sync-spielstand [data-aktion="sync-abmelden"]');
  ok(await warteChip("lokal", 3000), "Abmelden → lokal");
  ok(await page.evaluate(() => !!window.__revoked), "Token widerrufen");
  ok(o.extern.every((u) => /^(GET|POST|PATCH|OPTIONS) https:\/\/www\.googleapis\.com\/(drive\/v3|upload\/drive\/v3|oauth2\/v3\/userinfo)/.test(u)), "nur Drive-/Userinfo-Aufrufe nach außen");
  const echt = o.fehler.filter((f) => !/ERR_INTERNET_DISCONNECTED/.test(f)); // simuliertes Offline erzeugt erwartete Ladefehler
  ok(echt.length === 0, "keine JS-Fehler " + echt.join(" | "));
  await ctx.close();
}

(async () => {
  const browser = await chromium.launch({ executablePath: CHROME, headless: true });
  try {
    await ohneClientId(browser, HANDY, "handy");
    await ohneClientId(browser, DESKTOP, "desktop");
    await mitAttrappe(browser);
  } finally { await browser.close(); }
  console.log(`\n${pruefungen - fehlschlaege}/${pruefungen} Prüfungen OK – Version ${VERSION}`);
  process.exit(fehlschlaege ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
