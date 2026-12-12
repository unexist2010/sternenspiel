// Browser-Playtest 0.36.0 (Sandro pt167u): Spionagebericht frisch vs. älter als 6 h („(veraltet)“), Sperre nach Spionage.
// Aufruf:  node tests/playtest-spionage-0360.js                  → file:// (ohne Server)
//          LIVE_URL=https://unexist2010.github.io/sternenspiel/ node tests/playtest-spionage-0360.js
//          PLAYTEST_BROWSER=firefox node tests/playtest-spionage-0360.js
// Desktop 1366×768 und Handy 412×915. Screenshots: playtest/spionage-*-v0360.png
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
const TAG = 24 * 3600000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let fehlschlaege = 0, pruefungen = 0;
function ok(bed, text) { pruefungen++; console.log((bed ? "OK   " : "FAIL ") + text); if (!bed) fehlschlaege++; }
const GERAETE = [
  { name: "desktop", viewport: { width: 1366, height: 768 }, isMobile: false, hasTouch: false, deviceScaleFactor: 1 },
  { name: "handy", viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
];
const BROWSERNAME = process.env.PLAYTEST_BROWSER || "chromium";

async function lauf(browser, g) {
  console.log(`\n== ${BROWSERNAME} ${g.name} ${g.viewport.width}×${g.viewport.height} ==`);
  const handy = g.name === "handy";
  const opt = { viewport: g.viewport, hasTouch: g.hasTouch, deviceScaleFactor: g.deviceScaleFactor, locale: "de-DE", timezoneId: "Europe/Vienna" };
  if (BROWSERNAME === "chromium") opt.isMobile = g.isMobile;
  const ctx = await browser.newContext(opt);
  const page = await ctx.newPage();
  const fehler = [];
  page.on("pageerror", (e) => fehler.push("pageerror: " + e.message));
  page.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") fehler.push("console." + m.type() + ": " + m.text()); });
  page.on("request", (r) => { if (!r.url().startsWith(BASIS) && !r.url().startsWith("data:")) fehler.push("externe Anfrage: " + r.url()); });
  const shot = async (n) => { await page.evaluate(() => { document.getElementById("meldung").className = "meldung"; window.scrollTo(0, 0); }); await sleep(300); await page.screenshot({ path: path.join(OUT, "spionage-" + n + (handy ? "-handy" : "-desktop") + "-v0360.png"), fullPage: false }); };
  const geheZu = async (hash, seite) => { await page.evaluate((h) => { location.hash = h; }, hash); await page.waitForSelector(`#inhalt[data-seite="${seite}"]`); await sleep(350); };
  const Z = (fn, arg) => page.evaluate(fn, arg);
  await page.goto(URL_); await page.evaluate(() => localStorage.clear()); await page.reload();
  await page.fill("#eingabe-name", "Sandro"); await page.click("#knopf-neues-spiel");
  await page.waitForSelector('#inhalt[data-seite="uebersicht"]');
  if (await page.isVisible("#dialog")) await page.click("#dialog-ok");
  await geheZu("#flotte", "flotte"); await page.click("#knopf-testphase"); await page.click("#dialog-ok"); await sleep(400);
  // Spionagebericht gegen einen KI-Planeten erzeugen (jetzt) → Sperre
  const r = await Z(() => {
    const z = window.SS.app.zustand, KI = window.SS.kern.ki; window.SS.kern.ki.tick(z, Date.now());
    const n = KI.npcs(z, "pirat")[0] || KI.npcs(z)[0], hp = z.planeten[0];
    const b = window.SS.kern.testphase.spionage(z, n, Date.now(), hp);
    return { name: n.name, bis: n.ki.sperre && n.ki.sperre.bis, jetzt: Date.now(), sperre: !!n.ki.sperre };
  });
  ok(r.sperre && r.bis - r.jetzt > 5.9 * 3600000 && r.bis - r.jetzt <= 6 * 3600000, `Spionage setzt die 6-h-Sperre auf ${r.name}`);
  const nid = await Z(() => window.SS.app.zustand.nachrichten.find((n) => n.kat === "spionage").id);
  await geheZu("#nachrichten/spionage/" + nid, "nachrichten");
  ok(!/veraltet/.test(await page.textContent("#nachricht-detail")) && !/veraltet/.test(await page.textContent(".nachrichten-liste, #nachrichten-liste, .nachricht-zeile")), "frischer Bericht: keine „(veraltet)“-Marke, keine Restzeit");
  ok(!/(Restzeit|noch gültig|gültig bis)/i.test(await page.textContent("#inhalt")), "keine Gültigkeits-/Restzeitanzeige");
  await shot("bericht-frisch");
  // Bericht um 7 h altern lassen
  await Z((id) => { const z = window.SS.app.zustand, n = z.nachrichten.find((x) => x.id === id), d = 7 * 3600000; n.zeit -= d; n.daten.zeit -= d; if (z.letzterSpionagebericht) z.letzterSpionagebericht.zeit -= d; }, nid);
  await geheZu("#nachrichten/alle", "nachrichten"); await geheZu("#nachrichten/spionage/" + nid, "nachrichten");
  ok(/\(veraltet\)/.test(await page.textContent("#nachricht-detail")), "alter Bericht (7 h): „(veraltet)“ im Detail");
  ok(/\(veraltet\)/.test(await page.textContent(".nachricht-zeile")), "alter Bericht: „(veraltet)“ in der Liste");
  await shot("bericht-veraltet");
  await geheZu("#flotte", "flotte");
  ok(/\(veraltet\)/.test(await page.textContent("#inhalt")), "Flotte › Letzter Spionagebericht: „(veraltet)“");
  ok((await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)) <= 1, "kein waagrechter Überlauf");
  ok(fehler.length === 0, "keine Konsolenfehler " + fehler.join(" | "));
  await ctx.close();
}
(async () => {
  const browser = await chromium.launch({ executablePath: CHROME, headless: true });
  for (const g of GERAETE) await lauf(browser, g);
  await browser.close();
  console.log(`\n${pruefungen - fehlschlaege}/${pruefungen} OK`); process.exit(fehlschlaege ? 1 : 0);
})();
