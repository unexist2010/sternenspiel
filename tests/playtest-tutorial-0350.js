// Browser-Playtest 0.35.0 (Sandro t157u–t161u): Kapitel-Tutorial, Missionen, Planetenbild-Stift, Avatare, Anlege-Formular.
// Google ist nachgebaut (wie playtest-universum-0340) – nichts nach außen. Aufruf: node tests/playtest-tutorial-0350.js
// Screenshots: playtest/*-v0350.png
"use strict";
const fs = require("fs");
const path = require("path");
const http = require("http");
const { execFileSync } = require("child_process");

function ladePlaywright() {
  const kandidaten = [process.env.PLAYWRIGHT_CORE, "playwright-core", "playwright"].filter(Boolean);
  const pnpm = "/usr/local/lib/pnpm/5/.pnpm";
  if (fs.existsSync(pnpm)) for (const d of fs.readdirSync(pnpm).filter((d) => d.startsWith("playwright-core@")).sort().reverse()) kandidaten.push(path.join(pnpm, d, "node_modules/playwright-core"));
  for (const k of kandidaten) { try { return require(k); } catch (e) { /* nächster */ } }
  throw new Error("playwright-core nicht gefunden");
}
const { chromium } = ladePlaywright();
const CHROME = process.env.CHROME || ["/usr/bin/google-chrome", "/opt/google/chrome/chrome", "/usr/bin/chromium"].find((p) => fs.existsSync(p));
const WURZEL = path.join(__dirname, "..");
const OUT = path.join(WURZEL, "playtest"); fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let fehl = 0, n = 0;
function ok(bed, text) { n++; console.log((bed ? "OK   " : "FAIL ") + text); if (!bed) fehl++; }
const HANDY = { viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, locale: "de-DE", timezoneId: "Europe/Vienna" };
const DESKTOP = { viewport: { width: 1366, height: 860 }, locale: "de-DE", timezoneId: "Europe/Vienna" };
const KONTEN = { sandro: { sub: "111", email: "sandro@example.com", name: "Sandro O." }, sandra: { sub: "222", email: "sandra@example.com", name: "Sandra M." } };

function server() {
  const typen = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg", ".json": "application/json" };
  const s = http.createServer((req, res) => {
    const p = path.join(WURZEL, decodeURIComponent(req.url.split("?")[0]).replace(/^\/$/, "/index.html"));
    if (!p.startsWith(WURZEL) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { "Content-Type": typen[path.extname(p)] || "application/octet-stream" }); fs.createReadStream(p).pipe(res);
  });
  return new Promise((ok) => s.listen(0, "127.0.0.1", () => ok(s)));
}

const DRIVE = {}; // je Konto eigener appDataFolder
async function kontext(browser, opts, konto) {
  const ctx = await browser.newContext(opts), page = await ctx.newPage(), o = { fehler: [], extern: [] };
  page.on("pageerror", (e) => o.fehler.push("pageerror: " + e.message));
  page.on("console", (m) => { if (m.type() === "error" && !/favicon/.test(m.text())) o.fehler.push("console.error: " + m.text()); });
  await ctx.addInitScript((standard) => {
    let cfg; window.SS = window.SS || {};
    Object.defineProperty(window.SS, "CONFIG", { configurable: true, get: () => cfg, set: (v) => { cfg = Object.assign({}, v, { GOOGLE_CLIENT_ID: "test-123.apps.googleusercontent.com", SYNC_INTERVALL_MS: 600 }); } });
    window.__gis = [];
    window.google = { accounts: { oauth2: {
      initTokenClient: (c) => ({ requestAccessToken: () => { const k = localStorage.getItem("__testkonto") || standard; window.__gis.push({ prompt: c.prompt, konto: k }); setTimeout(() => c.callback({ access_token: "tok-" + k + "-" + window.__gis.length, expires_in: 3599, scope: c.scope }), 60); } }),
      hasGrantedAllScopes: (r, s) => (r.scope || "").includes(s), revoke: (t, f) => { f && f(); } } } };
  }, konto);
  const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, content-type", "Access-Control-Allow-Methods": "GET, POST, PATCH, OPTIONS" };
  await ctx.route(/^https:\/\/(www\.googleapis\.com|accounts\.google\.com)\//, async (route) => {
    const r = route.request(), u = new URL(r.url()), m = r.method();
    if (u.hostname === "accounts.google.com") { o.extern.push(m + " " + u.href); return route.abort(); }
    if (m === "OPTIONS") return route.fulfill({ status: 204, headers: cors });
    const json = (status, body) => route.fulfill({ status, headers: Object.assign({ "Content-Type": "application/json" }, cors), body: typeof body === "string" ? body : JSON.stringify(body) });
    const t = /^Bearer tok-([a-z]+)-/.exec(r.headers()["authorization"] || ""); if (!t) return json(401, {});
    const konto = t[1], d = (DRIVE[konto] = DRIVE[konto] || { dateien: {}, n: 0 });
    if (u.pathname === "/oauth2/v3/userinfo") return json(200, KONTEN[konto]);
    if (u.pathname === "/drive/v3/files" && m === "GET") { const name = /name='([^']+)'/.exec(u.searchParams.get("q"))[1]; return json(200, { files: Object.keys(d.dateien).filter((id) => d.dateien[id].name === name).map((id) => ({ id, name })) }); }
    let x = /^\/drive\/v3\/files\/([^/]+)$/.exec(u.pathname);
    if (x && m === "GET") return d.dateien[x[1]] ? json(200, d.dateien[x[1]].inhalt) : json(404, {});
    x = /^\/upload\/drive\/v3\/files\/([^/]+)$/.exec(u.pathname);
    if (x && m === "PATCH") { d.dateien[x[1]].inhalt = r.postData(); return json(200, { id: x[1] }); }
    if (u.pathname === "/upload/drive/v3/files" && m === "POST") {
      const grenze = /boundary=(\S+)/.exec(r.headers()["content-type"])[1];
      const teile = r.postData().split("--" + grenze).map((y) => y.split("\r\n\r\n").slice(1).join("\r\n\r\n").trim()).filter(Boolean);
      const meta = JSON.parse(teile[0]), id = konto + "-datei" + (++d.n); d.dateien[id] = { name: meta.name, inhalt: teile[1] }; return json(200, { id });
    }
    return json(400, {});
  });
  return { ctx, page, o };
}
const ruhig = async (page) => { await page.evaluate(() => { const m = document.getElementById("meldung"); if (m) { m.style.transition = "none"; m.className = "meldung"; } }); await sleep(150); };
const imSpiel = async (page) => { await page.waitForSelector("#bildschirm-spiel.aktiv", { timeout: 10000 }); await page.waitForFunction(() => window.SS.app.zustand && window.SS.app.zustand.ki, null, { timeout: 8000 }); await sleep(300); if (await page.isVisible("#dialog")) await page.click("#dialog-ok").catch(() => {}); };
const welt = (page) => page.evaluate(() => { const z = window.SS.app.zustand, KI = window.SS.kern.ki;
  return { name: z.name, heimat: { s: z.heimat.sektor, sys: z.heimat.system, p: z.heimat.planet }, saat: z.ki.saat, uv: z.ki.uv, weltTag: KI.weltTag(z, z.ki.spieltag),
    npc: KI.npcs(z).map((n) => [n.id, n.name, n.ki.art, n.sektor + ":" + n.system + ":" + n.planet, n.ki.faktor.toFixed(6)].join("|")),
    punkte: KI.npcs(z).slice(0, 3).map((n) => KI.punkte(z, n, Date.now())) }; });
const cloudVon = (konto) => { const d = DRIVE[konto]; const f = d && Object.values(d.dateien)[0]; return f ? JSON.parse(f.inhalt) : null; };

const D = (page, f, a) => page.evaluate(f, a);
const popup = (page) => D(page, () => { const p = document.getElementById("tut-popup"); return p && !p.hidden ? { k: p.dataset.kapitel, s: Number(p.dataset.schritt), titel: p.querySelector(".tut-titel").textContent, text: p.querySelector(".tut-text").textContent } : null; });
const klasse = (page, id) => D(page, (id) => { const a = document.querySelector('#menue-liste a[data-seite="' + id + '"]'); return a ? a.className : null; }, id);
const tut = (page, w) => page.click('#tut-popup [data-tut="' + w + '"]');
const shot = async (page, name, voll) => { await ruhig(page); await page.screenshot({ path: path.join(OUT, name), fullPage: !!voll }); console.log("     📷 playtest/" + name); };
const neuerSpieler = async (page, name, wahl) => {
  await page.waitForSelector("#bildschirm-start.aktiv");
  if (await page.isVisible("#sync-held #sync-lokal")) await page.click("#sync-held #sync-lokal");
  if (wahl && wahl.vorher) await wahl.vorher();
  if (wahl && wahl.avatar) await page.click('#neu-avatare input[value="' + wahl.avatar + '"] >> xpath=..');
  if (wahl && wahl.bild) await page.click('#neu-planeten input[value="' + wahl.bild + '"] >> xpath=..');
  await page.fill("#eingabe-name", name); await page.click("#knopf-neues-spiel"); await imSpiel(page);
  await page.waitForSelector("#tut-popup:not([hidden])", { timeout: 5000 }).catch(() => {});
};
const aendere = async (page, f, a) => { await D(page, f, a); await D(page, () => { window.SS.app.speichern(true); window.SS.app.route(true); }); await sleep(250); };

(async () => {
  const srv = await server(), URL_ = "http://127.0.0.1:" + srv.address().port + "/index.html";
  const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ["--no-sandbox"] });
  try {
    // ---------- 1) Desktop: neuer Spieler → Kapitel „Aufbau“ ----------
    console.log("\n== 1) Desktop: neuer Spieler, Kapitel „Aufbau“ ==");
    const A = await kontext(browser, DESKTOP, "sandro"), p = A.page;
    await p.goto(URL_);
    await neuerSpieler(p, "Testa", { avatar: "w1", bild: 3, vorher: async () => {
      const f = await D(p, () => ({ av: document.querySelectorAll("#neu-avatare input").length, pl: document.querySelectorAll("#neu-planeten input").length,
        avAn: (document.querySelector("#neu-avatare input:checked") || {}).value, plAn: (document.querySelector("#neu-planeten input:checked") || {}).value,
        text: document.getElementById("neu-willkommen").textContent, label: document.querySelector("#form-neu label.feld span").textContent }));
      ok(f.av === 8 && f.pl === 10, "Anlegen: 8 Avatare + 10 Planetenbilder");
      ok(f.avAn === "m1" && f.plAn === "1", "Vorauswahl M1 + Planet 01");
      ok(/^Willkommen im Spiel!/.test(f.text) && f.label === "Name deines Avatars (Spielername)", "Begrüßung + neues Namenslabel");
      await p.click('#neu-avatare input[value="w1"] >> xpath=..'); await p.click('#neu-planeten input[value="3"] >> xpath=..');
      await p.fill("#eingabe-name", "Testa");
      await D(p, () => document.getElementById("form-neu").scrollIntoView());
      await shot(p, "anlegen-v0350.png", true);
      ok(await D(p, () => document.querySelector("#form-neu").getBoundingClientRect().height) < 900, "Formular kompakt (Desktop)");
    } });
    let pu = await popup(p);
    ok(pu && pu.k === "start" && pu.s === 0, "Tutorial startet automatisch (Aufbau, Schritt 1): " + JSON.stringify(pu && pu.titel));
    ok(/tut-aus/.test(await klasse(p, "flotte")) && /tut-aus/.test(await klasse(p, "forschung")) && /tut-aus/.test(await klasse(p, "werft")), "Flotte, Forschung, Werft ausgegraut");
    ok(!/tut-aus/.test(await klasse(p, "uebersicht")), "Übersicht frei");
    ok(await p.isVisible("#ue-avatar img") && await p.isVisible("#ue-stift") && await p.isVisible("#ue-avatar-stift"), "Avatar + beide Stifte sichtbar");
    ok((await D(p, () => window.SS.app.zustand.avatar)) === "w1" && (await D(p, () => window.SS.app.zustand.planeten[0].bild)) === 3, "Wahl aus dem Formular übernommen (W1, Planet 03)");
    ok(/w1\.webp/.test(await D(p, () => document.querySelector("#ue-avatar img").src)) && /planet-03/.test(await D(p, () => document.getElementById("ue-planet").src)), "Übersicht zeigt W1 + Planet 03");
    await shot(p, "tutorial-start-v0350.png");
    await p.click('#menue-liste a[data-seite="flotte"]', { force: true }); await sleep(200);
    ok(!/flotte/.test(await D(p, () => location.hash)), "Klick auf ausgegrautes Flotte bleibt ohne Wirkung");
    await tut(p, "weiter"); await sleep(200);
    ok(/tut-ziel/.test(await klasse(p, "gebaeude")), "Schritt 2: Gebäude hervorgehoben");
    await p.click('#menue-liste a[data-seite="gebaeude"]'); await sleep(400);
    pu = await popup(p); ok(pu && pu.s === 2 && /Produktion/.test(pu.titel), "Klick auf Gebäude → Schritt 3 Produktion");
    ok(await D(p, () => !!document.querySelector('.gebaeude-tabs a[data-tab="anlagen"].tut-ziel')), "Tab Anlagen hervorgehoben");
    await p.click('.gebaeude-tabs a[data-tab="anlagen"]'); await sleep(400);
    pu = await popup(p); ok(pu && pu.s === 3, "Klick auf Anlagen → Schritt 4");
    await tut(p, "weiter"); await sleep(250);
    pu = await popup(p); ok(pu && pu.text === "Hier kommen später die Forschungen – dazu kommen wir zurück, sobald du deine erste Forschungseinrichtung gebaut hast.", "Forschungs-Hinweis (Sandros Text)");
    ok(/tut-aus/.test(await klasse(p, "forschung")) && /tut-fokus/.test(await klasse(p, "forschung")), "Forschung ausgegraut + markiert");
    await shot(p, "tutorial-hinweis-forschung-v0350.png");
    await tut(p, "weiter"); await sleep(250);
    pu = await popup(p); ok(pu && pu.text === "Hier bauen wir später Schiffe, sobald du die nötigen Gebäude (Schiffswerft) hast.", "Werft-Hinweis (Sandros Text)");
    await p.click('#menue-liste a[data-seite="missionen"]'); await sleep(400);
    pu = await popup(p); ok(pu && pu.s === 6 && await p.isVisible('#tut-popup [data-tut="nochmal"]') && await p.isVisible('#tut-popup [data-tut="fertig"]'), "letzter Schritt: zwei End-Knöpfe");
    ok(/jederzeit unter „Missionen“ erneut abspielen/.test(await p.textContent("#tut-popup")), "Hinweis: unter Missionen erneut abspielbar");
    await shot(p, "tutorial-ende-v0350.png");
    await tut(p, "fertig"); await sleep(300);
    ok(!(await popup(p)) && (await D(p, () => window.SS.app.zustand.tutorial.k.start)) === "fertig", "„nicht mehr anzeigen“ → Aufbau fertig");
    ok(!/tut-aus/.test(await klasse(p, "flotte")) && /tut-aus/.test(await klasse(p, "forschung")), "danach: Flotte frei, Forschung weiter gesperrt (keine Einrichtung)");

    // ---------- 2) Missionen ----------
    console.log("\n== 2) Missionen ==");
    await aendere(p, () => { const hp = window.SS.app.zustand.planeten[0]; hp.gebaeude.metallmine = 2; hp.gebaeude.siliziummine = 2; });
    await p.waitForFunction(() => !document.getElementById("missionen-badge").hidden, null, { timeout: 4000 }).catch(() => {});
    ok(!(await D(p, () => document.getElementById("missionen-badge").hidden)), "Badge „!“ am Menüpunkt Missionen");
    ok(await p.isVisible('[data-mission="m01"] [data-aktion="mission-abholen"]'), "m01: Abholen-Knopf aktiv");
    await shot(p, "missionen-v0350.png", true);
    const m0 = await D(p, () => window.SS.app.zustand.rohstoffe.metall);
    await p.click('[data-mission="m01"] [data-aktion="mission-abholen"]'); await sleep(300);
    ok(await p.isVisible("#dialog") && /Mission abgeschlossen/.test(await p.textContent("#dialog-titel")), "Abschluss-Meldung");
    await shot(p, "mission-abgeschlossen-v0350.png");
    await p.click("#dialog-ok"); await sleep(200);
    ok((await D(p, () => window.SS.app.zustand.rohstoffe.metall)) >= m0 + 60, "Belohnung gutgeschrieben");
    ok(await D(p, () => document.querySelector('[data-mission="m02"]').dataset.zustand === "aktiv"), "m02 jetzt aktiv");

    // ---------- 3) Kapitel Forschung ----------
    console.log("\n== 3) Kapitel Forschung (ab Forschungseinrichtung 1, beim ersten Besuch) ==");
    await aendere(p, () => { window.SS.app.zustand.planeten[0].gebaeude.forschungseinrichtung = 1; });
    await D(p, () => window.SS.app.route(true));
    ok(!/tut-aus/.test(await klasse(p, "forschung")), "Forschung jetzt normal klickbar");
    await p.click('#menue-liste a[data-seite="forschung"]'); await sleep(400);
    pu = await popup(p); ok(pu && pu.k === "forschung" && pu.s === 0, "erster Besuch → Kapitel Forschung");
    await tut(p, "weiter"); await tut(p, "weiter"); await sleep(250);
    ok(await D(p, () => !!document.querySelector("#inhalt [data-gruppe].tut-fokus")), "Kategorien markiert");
    await shot(p, "tutorial-forschung-v0350.png");
    await tut(p, "zu"); await sleep(250);
    ok(!(await popup(p)) && (await D(p, () => window.SS.app.zustand.tutorial.k.forschung)) === "offen", "✕ → Kapitel bleibt offen");

    // ---------- 4) Kapitel Werft & Raumflughafen ----------
    console.log("\n== 4) Kapitel Werft & Raumflughafen ==");
    await aendere(p, () => { const z = window.SS.app.zustand; z.planeten[0].gebaeude.werft = 1; Object.assign(z.forschung, { verbrennung: 1, computer: 1, waffen: 1, energie: 1 }); });
    await p.click('#menue-liste a[data-seite="werft"]'); await sleep(400);
    pu = await popup(p); ok(pu && pu.k === "werft", "erster Werft-Besuch → Kapitel Werft & Raumflughafen");
    await tut(p, "weiter"); await sleep(200); await tut(p, "weiter"); await sleep(500);
    ok(/raumflughafen/.test(await D(p, () => location.hash)), "Weiter führt zum Raumflughafen");
    await aendere(p, () => { window.SS.app.zustand.planeten[0].gebaeude.raumflughafen = 1; });
    await tut(p, "weiter"); await sleep(300);
    pu = await popup(p); ok(pu && /Startplätze A–Z/.test(pu.titel) && await D(p, () => !!document.querySelector("#startplatz-liste.tut-fokus")), "Startplätze erklärt + markiert");
    await shot(p, "tutorial-raumflughafen-v0350.png");
    for (let i = 0; i < 5; i++) { await tut(p, "weiter"); await sleep(150); }
    pu = await popup(p); ok(pu && /Geschützt im Hangar/.test(pu.titel), "Hangar-Schutz-Schritt");
    await shot(p, "tutorial-hangar-v0350.png");
    await tut(p, "weiter"); await sleep(150);
    ok(await p.isVisible('#tut-popup [data-tut="fertig"]'), "Ende Werft-Kapitel mit End-Knöpfen");
    await tut(p, "nochmal"); await sleep(300);
    ok((await D(p, () => window.SS.app.zustand.tutorial.k.werft)) === "offen", "„nochmal anzeigen“ → bleibt offen");

    // ---------- 5) Kapitel Flotte & Universum (erstes Schiff) ----------
    console.log("\n== 5) Kapitel Flotte & Universum ==");
    await aendere(p, () => { window.SS.app.zustand.planeten[0].schiffe = { kleine_drohne: 1 }; });
    await p.waitForFunction(() => { const x = document.getElementById("tut-popup"); return x && !x.hidden && x.dataset.kapitel === "universum"; }, null, { timeout: 5000 }).catch(() => {});
    pu = await popup(p); ok(pu && pu.k === "universum" && /flotte/.test(await D(p, () => location.hash)), "erstes Schiff → Kapitel öffnet sich automatisch (Flotte)");
    await shot(p, "tutorial-universum-v0350.png");
    await tut(p, "zu"); await sleep(200);

    // ---------- 6) Planetenbild + Avatar ----------
    console.log("\n== 6) Planetenbild + Avatar ==");
    await p.reload(); await sleep(800); await imSpiel(p).catch(() => {});
    if (await p.isVisible("#bildschirm-start.aktiv")) { await p.click('[data-aktion="spielen"]'); await imSpiel(p); }
    await sleep(500);
    pu = await popup(p); ok(pu && pu.k === "universum", "Neustart: Aufbau fertig → nicht erneut; offenes Universum-Kapitel kommt wieder");
    if (pu) await tut(p, "zu");
    await D(p, () => { location.hash = "#uebersicht"; }); await sleep(400);
    await shot(p, "uebersicht-avatar-v0350.png");
    await p.click("#ue-stift"); await sleep(300);
    ok((await D(p, () => document.querySelectorAll("#dialog .planetbild-wahl [data-wahl]").length)) === 10, "Planetenbild-Auswahl mit 10 Bildern");
    await shot(p, "planetbild-wahl-v0350.png");
    await p.click('#dialog [data-wahl="7"]'); await sleep(400);
    ok((await D(p, () => window.SS.app.zustand.planeten[0].bild)) === 7 && /planet-07/.test(await D(p, () => document.getElementById("ue-planet").src)), "Bild 7 gesetzt + angezeigt");
    ok(/planet-07/.test(await D(p, () => document.querySelector("#menue-planet img") ? document.querySelector("#menue-planet img").src : "")), "auch im Seitenmenü");
    await p.click("#ue-avatar-stift"); await sleep(300);
    ok((await D(p, () => document.querySelectorAll("#dialog .avatar-wahl [data-wahl]").length)) === 8, "Avatar-Auswahl mit 8 Porträts");
    await shot(p, "avatar-wahl-v0350.png");
    await p.click('#dialog [data-wahl="w2"]'); await sleep(400);
    ok((await D(p, () => window.SS.app.zustand.avatar)) === "w2" && /w2\.webp/.test(await D(p, () => document.querySelector("#ue-avatar img").src)), "Avatar W2 (Pilotin) gesetzt + angezeigt");
    ok(await D(p, () => JSON.parse(localStorage.getItem(Object.keys(localStorage).find((k) => /sternenspiel_profil_/.test(k)) || "null") || "{}") !== null), "gespeichert");
    await shot(p, "uebersicht-avatar-geaendert-v0350.png");
    ok(A.o.fehler.length === 0, "keine JS-Fehler Desktop" + (A.o.fehler.length ? ": " + A.o.fehler.slice(0, 3).join(" | ") : ""));
    await A.ctx.close();

    // ---------- 7) Handy ----------
    console.log("\n== 7) Handy ==");
    const B = await kontext(browser, HANDY, "sandra"), q = B.page;
    await q.goto(URL_);
    await neuerSpieler(q, "Handy", { vorher: async () => {
      await D(q, () => document.getElementById("form-neu").scrollIntoView());
      await shot(q, "anlegen-handy-v0350.png", true);
      const h = await D(q, () => ({ f: document.getElementById("form-neu").getBoundingClientRect().height, w: document.documentElement.scrollWidth, iw: innerWidth }));
      ok(h.w <= h.iw && h.f < 1100, "Handy: Formular ohne Querscrollen, kompakt " + JSON.stringify(h));
    } });
    ok((await D(q, () => window.SS.app.zustand.avatar)) === "m1" && (await D(q, () => window.SS.app.zustand.planeten[0].bild)) === 1, "Handy: Ein-Tipp-Anlegen mit Vorauswahl M1 / Planet 01");
    pu = await popup(q); ok(pu && pu.k === "start", "Handy: Tutorial startet");
    const lage = await D(q, () => { const r = document.getElementById("tut-popup").getBoundingClientRect(), l = document.getElementById("hauptleiste").getBoundingClientRect(); return { l: r.left, r: r.right, b: r.bottom, lt: l.top, w: innerWidth }; });
    ok(lage.l >= 0 && lage.r <= lage.w && lage.b <= lage.lt + 1, "Pop-up im Bild, über der Menüleiste " + JSON.stringify(lage));
    await tut(q, "weiter"); await sleep(250);
    ok(/tut-ziel/.test(await klasse(q, "gebaeude")) && /tut-aus/.test(await klasse(q, "flotte")), "Handy: Gebäude hervorgehoben, Rest ausgegraut");
    await shot(q, "tutorial-start-handy-v0350.png");
    await tut(q, "zu"); await sleep(200);
    await shot(q, "uebersicht-avatar-handy-v0350.png", true);
    ok(await q.isVisible("#ue-avatar img") && await q.isVisible("#ue-stift"), "Handy: Avatar + Planeten-Stift");
    await q.click("#ue-avatar-stift"); await sleep(300); await shot(q, "avatar-wahl-handy-v0350.png"); await q.click('#dialog [data-wahl="abbrechen"]');
    ok(B.o.fehler.length === 0, "keine JS-Fehler Handy" + (B.o.fehler.length ? ": " + B.o.fehler.slice(0, 3).join(" | ") : ""));
    await B.ctx.close();

    // ---------- 8) Bestehender Spielstand (ohne tutorial/missionen/avatar) ----------
    console.log("\n== 8) Bestehender Spielstand ==");
    const C = await kontext(browser, DESKTOP, "sandro"), r = C.page;
    await r.goto(URL_); await neuerSpieler(r, "Altspieler");
    await D(r, () => { window.SS.app.zeigeStart(); const id = window.SS.kern.profile.ladeIndex(localStorage).index.profile[0].id; const z = window.SS.kern.profile.ladeProfil(localStorage, id).zustand; window.SS.app.__altId = id; delete z.tutorial; delete z.missionen; delete z.avatar; Object.assign(z.planeten[0].gebaeude, { metallmine: 5, siliziummine: 4, solarfarm: 4, bohrstation: 3, kunststoffwerk_t1: 1 }); window.SS.kern.profile.speichereProfil(localStorage, window.SS.app.__altId, z, Date.now()); });
    await r.reload(); await sleep(500);
    if (await r.isVisible("#bildschirm-start.aktiv")) { await r.click('[data-aktion="spielen"]'); }
    await imSpiel(r); await sleep(600);
    const alt = await D(r, () => { const z = window.SS.app.zustand; return { av: z.avatar, k: z.tutorial.k.start, st: z.missionen.status, akt: window.SS.kern.missionen.aktuelle(z).id }; });
    ok(alt.av === "m1", "alter Stand bekommt still Avatar M1");
    ok(alt.k === "offen" && (await popup(r)) && (await popup(r)).k === "start", "alter Stand: Tutorial wird beim Start gezeigt (t158u)");
    ok(Object.values(alt.st).length === 5 && Object.values(alt.st).every((x) => x === "uebersprungen") && alt.akt === "m06", "erfüllte Missionen ohne Belohnung abgehakt, m06 aktiv: " + JSON.stringify(alt));
    await shot(r, "tutorial-bestand-v0350.png");
    ok(C.o.fehler.length === 0, "keine JS-Fehler Bestand" + (C.o.fehler.length ? ": " + C.o.fehler.slice(0, 3).join(" | ") : ""));
    await C.ctx.close();
  } catch (e) { console.error(e); fehl++; } finally { await browser.close(); srv.close(); }
  console.log("\n" + (n - fehl) + "/" + n + " OK" + (fehl ? " – " + fehl + " FEHLER" : ""));
  process.exit(fehl ? 1 : 0);
})();
