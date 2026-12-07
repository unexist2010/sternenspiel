// Browser-Playtest 0.34.0 (Sandro t146u): gemeinsames Universum + neuer Startbildschirm (Google groß, lokal klein),
// Namens-Cookie, Konto-Bindung. Google (GIS + Drive + userinfo) ist nachgebaut – keine echte Anmeldung, nichts nach außen.
// Aufruf: node tests/playtest-universum-0340.js   (startet selbst einen lokalen HTTP-Server, damit Cookies echt sind)
// Screenshots: playtest/start-v0340.png, playtest/start-handy-v0340.png, playtest/galaxie-zwei-spieler-v0340.png (+ Einzelbilder)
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

(async () => {
  const srv = await server(), URL_ = "http://127.0.0.1:" + srv.address().port + "/index.html";
  const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ["--no-sandbox"] });
  try {
    // ---------- 1) Sandro, Desktop, frisch: großer Google-Kasten → Anmelden → neuer Spieler (an Konto gebunden) ----------
    console.log("\n== 1) Sandro (Desktop, frisch) ==");
    const A = await kontext(browser, DESKTOP, "sandro");
    await A.page.goto(URL_); await A.page.waitForSelector("#bildschirm-start.aktiv");
    ok(await A.page.isVisible("#sync-held"), "frisch: großer Kasten „Mit Google anmelden“");
    ok(await A.page.isVisible("#sync-held #sync-google") && await A.page.isVisible("#sync-held #sync-lokal"), "Google-Knopf groß + „oder lokal spielen“ klein");
    ok((await A.page.evaluate(() => parseFloat(getComputedStyle(document.querySelector("#sync-held #sync-google")).fontSize))) > (await A.page.evaluate(() => parseFloat(getComputedStyle(document.querySelector("#sync-held #sync-lokal")).fontSize))), "Google-Knopf größer als die Lokal-Alternative");
    ok(A.o.extern.length === 0, "vor dem Klick nichts von Google geladen");
    await ruhig(A.page); await A.page.screenshot({ path: path.join(OUT, "start-v0340.png"), fullPage: true });
    await A.page.click("#sync-held #sync-google");
    await A.page.waitForFunction(() => document.querySelector("#sync-bereich .sync-chip")?.dataset.syncZustand === "ok", null, { timeout: 8000 }).catch(() => {});
    ok((await A.page.evaluate(() => window.__gis.length)) === 1, "GIS-Anmeldung angefragt");
    ok(await A.page.evaluate(() => JSON.parse(localStorage.getItem("sternenspiel_sync_v1")).konto.sub === "111"), "Konto-ID (sub) gespeichert");
    await A.page.fill("#eingabe-name", "Sandro"); await A.page.click("#knopf-neues-spiel"); await imSpiel(A.page);
    const wa = await welt(A.page);
    ok(await A.page.evaluate(() => window.SS.kern.profile.ladeIndex(localStorage).index.profile[0].konto === "g:111"), "neuer Spieler an Google-Konto gebunden");
    ok(await A.page.evaluate(() => document.cookie.includes("sternenspiel_name=Sandro")), "Name im Cookie gemerkt");
    await A.page.evaluate(() => window.SS.app.speichern(true)); await A.page.evaluate(() => window.SS.app.sync().synchronisiere());
    await sleep(500);
    ok(!!cloudVon("sandro") && Object.keys(cloudVon("sandro").profile).length === 1, "Sandros Stand liegt in SEINEM Drive");

    // ---------- 2) Sandra, Handy, frisch: lokal spielen ----------
    console.log("\n== 2) Sandra (Handy, frisch, lokal) ==");
    const B = await kontext(browser, HANDY, "sandra");
    await B.page.goto(URL_); await B.page.waitForSelector("#bildschirm-start.aktiv");
    ok(await B.page.isVisible("#sync-held"), "Handy: großer Google-Kasten");
    await ruhig(B.page); await B.page.screenshot({ path: path.join(OUT, "start-handy-v0340.png"), fullPage: false });
    await B.page.click("#sync-held #sync-lokal");
    ok(!(await B.page.isVisible("#sync-held")), "„lokal spielen“ blendet den Kasten aus");
    ok(await B.page.evaluate(() => document.activeElement && document.activeElement.id === "eingabe-name"), "Fokus im Namensfeld");
    await B.page.fill("#eingabe-name", "Sandra"); await B.page.click("#knopf-neues-spiel"); await imSpiel(B.page);
    const wb = await welt(B.page);

    // ---------- 3) Vergleich: gleiche NPCs, verschiedene Heimat ----------
    console.log("\n== 3) Vergleich Sandro ↔ Sandra ==");
    console.log("   Sandro Heimat " + JSON.stringify(wa.heimat) + " · Sandra Heimat " + JSON.stringify(wb.heimat) + " · NPCs " + wa.npc.length + "/" + wb.npc.length);
    ok(wa.saat === wb.saat && wa.uv === 1 && wb.uv === 1, "gleiche Universums-Saat + Version");
    ok(!(wa.heimat.sys === wb.heimat.sys && wa.heimat.p === wb.heimat.p), "verschiedene Heimatplaneten");
    const gem = wa.npc.filter((x) => wb.npc.includes(x));
    ok(gem.length === wa.npc.length && gem.length === wb.npc.length && gem.length >= 11, "identische NPCs (ID, Name, Art, Koordinate, Faktor): " + gem.length);
    ok(wa.npc.every((x) => x.split("|")[3] !== "1:" + wa.heimat.sys + ":" + wa.heimat.p) && wb.npc.every((x) => x.split("|")[3] !== "1:" + wb.heimat.sys + ":" + wb.heimat.p), "kein NPC auf einem Heimatplaneten");

    // ---------- 4) Galaxie-Screenshot: gleiches System bei beiden ----------
    const zaehl = {}; gem.forEach((x) => { const s = x.split("|")[3].split(":")[1]; zaehl[s] = (zaehl[s] || 0) + 1; });
    const sys = Object.keys(zaehl).sort((a, b) => zaehl[b] - zaehl[a] || a - b)[0];
    await B.page.setViewportSize(DESKTOP.viewport);
    for (const [K, wer] of [[A, "sandro"], [B, "sandra"]]) {
      await K.page.evaluate((s) => { location.hash = "#weltraum/system/" + s; }, sys); await sleep(700); await ruhig(K.page);
      await K.page.screenshot({ path: path.join(OUT, "galaxie-" + wer + "-v0340.png") });
    }
    const listeA = await A.page.evaluate(() => document.getElementById("inhalt").innerText), listeB = await B.page.evaluate(() => document.getElementById("inhalt").innerText);
    const npcNamen = gem.filter((x) => x.split("|")[3].split(":")[1] === sys).map((x) => x.split("|")[1]);
    ok(npcNamen.every((nm) => listeA.includes(nm) && listeB.includes(nm)), "System " + sys + ": beide sehen " + npcNamen.join(", "));
    try {
      execFileSync("python3", ["-c", `
from PIL import Image, ImageDraw, ImageFont
a=Image.open("${path.join(OUT, "galaxie-sandro-v0340.png")}").convert("RGB"); b=Image.open("${path.join(OUT, "galaxie-sandra-v0340.png")}").convert("RGB")
b=b.resize((a.width, round(b.height*a.width/b.width)), Image.LANCZOS) if b.width!=a.width else b
w=a.width+b.width+24; h=max(a.height,b.height)+54
c=Image.new("RGB",(w,h),(6,14,30)); d=ImageDraw.Draw(c)
try: f=ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",26)
except Exception: f=ImageFont.load_default()
d.text((16,12),"Sandro – Heimat ${wa.heimat.s}:${wa.heimat.sys}:${wa.heimat.p} · System ${sys}",fill=(120,230,255),font=f)
d.text((a.width+40,12),"Sandra – Heimat ${wb.heimat.s}:${wb.heimat.sys}:${wb.heimat.p} · System ${sys}",fill=(255,200,120),font=f)
c.paste(a,(0,54)); c.paste(b,(a.width+24,54)); c.save("${path.join(OUT, "galaxie-zwei-spieler-v0340.png")}")
`]);
      ok(fs.existsSync(path.join(OUT, "galaxie-zwei-spieler-v0340.png")), "Galaxie-Bild beider Spieler erstellt");
    } catch (e) { ok(false, "Bild zusammensetzen: " + e.message); }

    // ---------- 5) Namens-Cookie: localStorage weg → Name trotzdem vorausgefüllt ----------
    console.log("\n== 5) Namens-Cookie ==");
    // gleiches Cookie, aber leerer localStorage (wie Website-Daten gelöscht / neues Profil im Browser)
    const D = await kontext(browser, HANDY, "sandra");
    const kekse = (await B.ctx.cookies()).filter((c) => c.name === "sternenspiel_name");
    ok(kekse.length === 1 && decodeURIComponent(kekse[0].value) === "Sandra" && kekse[0].expires > Date.now() / 1000 + 300 * 86400, "Cookie sternenspiel_name=Sandra (1 Jahr gültig)");
    await D.ctx.addCookies(kekse);
    await D.page.goto(URL_); await D.page.waitForSelector("#bildschirm-start.aktiv");
    ok(await D.page.evaluate(() => !localStorage.getItem("sternenspiel_name_v1")), "localStorage leer");
    ok(await D.page.isVisible("#sync-held"), "ohne Spieler wieder der Google-Kasten");
    ok((await D.page.inputValue("#eingabe-name")) === "Sandra", "Spielername aus dem Cookie vorausgefüllt");
    await D.ctx.close();

    // ---------- 6) Sandros zweites Gerät: Anmelden → Stand wird automatisch geladen ----------
    console.log("\n== 6) Sandro, zweites Gerät ==");
    const C = await kontext(browser, HANDY, "sandro");
    await C.page.goto(URL_); await C.page.waitForSelector("#sync-held #sync-google");
    await C.page.click("#sync-held #sync-google");
    await C.page.waitForSelector("#bildschirm-spiel.aktiv", { timeout: 10000 }).catch(() => {});
    await sleep(400); if (await C.page.isVisible("#dialog")) await C.page.click("#dialog-ok").catch(() => {});
    const wc = await C.page.evaluate(() => window.SS.app.zustand && { name: window.SS.app.zustand.name, sys: window.SS.app.zustand.heimat.system, p: window.SS.app.zustand.heimat.planet });
    ok(!!wc && wc.name === "Sandro" && wc.sys === wa.heimat.sys && wc.p === wa.heimat.p, "nach Google-Anmeldung: Sandros Stand automatisch geladen (" + JSON.stringify(wc) + ")");

    // ---------- 7) Gleiches Gerät, anderes Konto (Sandra): Sandros Spieler gesperrt, landet nicht in ihrem Drive ----------
    console.log("\n== 7) anderes Google-Konto auf Sandros Gerät ==");
    await C.page.evaluate(() => { window.SS.app.speichern(true); localStorage.setItem("__testkonto", "sandra"); window.SS.app.zeigeStart(); });
    await C.page.waitForSelector("#bildschirm-start.aktiv");
    await C.page.evaluate(() => window.SS.app.sync().aktion("sync-wechseln")); await sleep(1500);
    await C.page.evaluate(() => window.SS.app.zeigeStart());
    ok(await C.page.evaluate(() => JSON.parse(localStorage.getItem("sternenspiel_sync_v1")).konto.sub === "222"), "jetzt mit Sandras Konto verbunden");
    const gesperrt = await C.page.evaluate(() => [...document.querySelectorAll("#profil-liste .profil")].map((e) => ({ g: e.dataset.gesperrt === "1", t: e.innerText, spielen: !!e.querySelector('[data-aktion="spielen"]') })));
    ok(gesperrt.length === 1 && gesperrt[0].g && !gesperrt[0].spielen && /Sandro/.test(gesperrt[0].t), "Sandros Spieler gesperrt, kein „Spielen“-Knopf");
    const cs = cloudVon("sandra");
    ok(!cs || Object.values(cs.profile).every((e) => e.meta.name !== "Sandro"), "Sandros Stand wurde NICHT in Sandras Drive geladen");
    await ruhig(C.page); await C.page.screenshot({ path: path.join(OUT, "start-gesperrt-handy-v0340.png") });

    [A, B, C].forEach((K, i) => ok(K.o.fehler.length === 0, "Kontext " + "ABC"[i] + ": keine JS-Fehler " + K.o.fehler.join(" | ")));
    [A, B, C].forEach((K, i) => ok(K.o.extern.length === 0, "Kontext " + "ABC"[i] + ": nichts nach außen (" + (K.o.extern[0] || "–") + ")"));
  } finally { await browser.close(); srv.close(); }
  console.log(`\n${n - fehl}/${n} OK`);
  process.exit(fehl ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
