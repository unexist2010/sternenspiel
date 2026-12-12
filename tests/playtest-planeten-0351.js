// Browser-Playtest 0.35.1 (Sandro t162u): jeder Planet hat sein eigenes Lager – Ressourcenleiste, Bau, Reload, Planetenwechsel (Hauptplanet + Kolonie).
// Aufruf:  node tests/playtest-planeten-0351.js                  → file:// (ohne Server)
//          LIVE_URL=https://unexist2010.github.io/sternenspiel/ node tests/playtest-planeten-0351.js
//          PLAYTEST_BROWSER=firefox node tests/playtest-planeten-0351.js
// Desktop 1366×768 und Handy 412×915. Screenshots: playtest/planeten-*-v0351.png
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
  page.on("requestfailed", (r) => { if (!/favicon/.test(r.url())) fehler.push("requestfailed: " + r.url()); });
  page.on("request", (r) => { if (!r.url().startsWith(BASIS) && !r.url().startsWith("data:")) fehler.push("externe Anfrage: " + r.url()); });
  const shot = async (n) => { await page.evaluate(() => { document.getElementById("meldung").className = "meldung"; window.scrollTo(0, 0); }); await sleep(300); await page.screenshot({ path: path.join(OUT, "planeten-" + n + (handy ? "-handy" : "-desktop") + "-v0351.png"), fullPage: false }); };
  const geheZu = async (hash, seite) => { await page.evaluate((h) => { location.hash = h; }, hash); await page.waitForSelector(`#inhalt[data-seite="${seite}"]`); await sleep(250); };
  const Z = (fn, arg) => page.evaluate(fn, arg);
  const leiste = (id) => Z((i) => { const e = document.querySelector(`#ressourcen-leiste [data-rohstoff="${i}"] .rs-wert`); return e ? e.textContent : null; }, id);
  const waehle = async (id) => { await geheZu("#flotte", "flotte"); if (handy) { await page.click("#knopf-menue-auf"); await sleep(300); } await page.click(`#planeten-liste a[data-planet="${id}"]`, { timeout: 5000 }).catch(async (e) => { await page.screenshot({ path: "/tmp/fehler-planetenwahl.png" }); console.log(await Z(() => { const e = document.querySelector("#planeten-liste"); return e && e.outerHTML.slice(0, 400) + " | " + document.getElementById("menue").className + " " + getComputedStyle(document.getElementById("menue")).display; })); throw e; }); await sleep(500); };
  await page.goto(URL_); await page.evaluate(() => localStorage.clear()); await page.reload();
  await page.fill("#eingabe-name", "Sandro"); await page.click("#knopf-neues-spiel");
  await page.waitForSelector('#inhalt[data-seite="uebersicht"]');
  if (await page.isVisible("#dialog")) await page.click("#dialog-ok");
  await geheZu("#flotte", "flotte"); await page.click("#knopf-testphase"); await page.click("#dialog-ok"); await sleep(400);
  const ids = await Z(() => { const z = window.SS.app.zustand; z.einstellungen.master = false; z.planeten[0].rohstoffe.metall = 123456; z.planeten[0].rohstoffe.silizium = 65432; z.planeten[0].rohstoffe.rohoel = 4321; z.planeten[1].rohstoffe.metall = 777; z.planeten[1].rohstoffe.silizium = 333; z.planeten[1].rohstoffe.rohoel = 111; return z.planeten.map((p) => p.id); });
  ok(ids.length >= 2, "Hauptplanet + Kolonie vorhanden: " + ids.join(", "));
  await geheZu("#uebersicht", "uebersicht"); await sleep(700);
  const hm = await leiste("metall"), hs = await leiste("silizium"), ho = await leiste("rohoel");
  ok(/123/.test(hm) && /65/.test(hs), `Hauptplanet: Ressourcenleiste zeigt SEIN Lager (Metall ${hm}, Silizium ${hs}, Rohöl ${ho})`);
  await shot("leiste-hauptplanet");
  await waehle(ids[1]); await geheZu("#uebersicht", "uebersicht"); await sleep(700);
  const km = await leiste("metall"), ks = await leiste("silizium"), ko = await leiste("rohoel");
  ok(km !== hm && /^7[0-9]{2}$/.test(km.replace(/\s/g, "")) && ks !== hs, `Kolonie: Ressourcenleiste zeigt IHR Lager (Metall ${km}, Silizium ${ks}, Rohöl ${ko})`);
  await shot("leiste-kolonie");
  // Produktion – Rohstofftabelle der Kolonie
  await geheZu("#rohstoffe", "rohstoffe"); await sleep(500);
  const tabK = await Z(() => document.querySelector('#rohstoff-tabelle tr[data-rohstoff="metall"] [data-live="bestand:metall"]').textContent);
  ok(tabK === km || tabK.replace(/\D/g, "").startsWith("77"), "Rohstofftabelle der Kolonie zeigt das Kolonie-Lager (" + tabK + ")");
  await shot("rohstoffe-kolonie");
  await geheZu("#gebaeude/produktion", "gebaeude"); await sleep(500);
  // Bauen auf der Kolonie zahlt NUR aus dem Kolonie-Lager
  const vor = await Z(() => { const z = window.SS.app.zustand; return { h: z.planeten[0].rohstoffe.metall, k: z.planeten[1].rohstoffe.metall }; });
  await Z(() => { document.querySelector('.kp-schild[data-plot="metallmine"]').dispatchEvent(new MouseEvent("click", { bubbles: true })); });
  await sleep(300);
  if (await page.isVisible('#karte-popup [data-modus="sofort"]')) await page.click('#karte-popup [data-modus="sofort"]'); await sleep(500);
  const nach = await Z(() => { const z = window.SS.app.zustand; return { h: z.planeten[0].rohstoffe.metall, k: z.planeten[1].rohstoffe.metall, a: z.planeten[1].bauauftrag && z.planeten[1].bauauftrag.id, ah: z.planeten[0].bauauftrag }; });
  ok(nach.a === "metallmine" && nach.k < vor.k && Math.abs(nach.h - vor.h) < 1000 && !nach.ah, `Bau auf der Kolonie: Kolonie-Lager ${Math.floor(vor.k)}→${Math.floor(nach.k)}, Hauptlager ${Math.floor(vor.h)}→${Math.floor(nach.h)} (nur Produktion)`);
  // Hauptplanet: teures Gebäude ist leistbar, auf der Kolonie nicht (Kostenmarkierung folgt dem gewählten Planeten)
  await waehle(ids[0]); await geheZu("#gebaeude/produktion", "gebaeude"); await sleep(500);
  const hLeist = await Z(() => !!document.querySelector('.kp-schild[data-plot="solarfarm"].leistbar, .kp-schild[data-plot="siliziummine"].leistbar'));
  ok(hLeist, "Hauptplanet: Bauplätze leistbar (reiches Lager)");
  await waehle(ids[1]); await geheZu("#gebaeude/produktion", "gebaeude"); await sleep(500);
  await Z(() => { const z = window.SS.app.zustand; z.planeten[1].rohstoffe.metall = 0; z.planeten[1].rohstoffe.silizium = 0; });
  await sleep(1500);
  const kLeist = await Z(() => document.querySelectorAll(".kp-schild.leistbar").length);
  ok(kLeist === 0, "Kolonie ohne Rohstoffe: nichts leistbar, obwohl der Hauptplanet reich ist (" + kLeist + ")");
  // Reload: beide Lager bleiben getrennt erhalten
  await Z(() => { const z = window.SS.app.zustand; z.planeten[0].rohstoffe.metall = 222222; z.planeten[1].rohstoffe.metall = 4444; window.SS.app.speichern && window.SS.app.speichern(true); });
  await sleep(500);
  await page.evaluate(() => location.reload()); await sleep(1000);
  if (await page.isVisible("#profil-liste button")) { await page.click("#profil-liste button"); await sleep(600); }
  const rl = await Z(() => { const z = window.SS.app && window.SS.app.zustand; return z ? z.planeten.map((p) => Math.floor(p.rohstoffe.metall)) : null; });
  ok(rl && rl[0] >= 222222 && rl[1] >= 4444 && rl[1] < 10000 && rl[0] > 100000, "Nach Neuladen: Lager je Planet erhalten " + JSON.stringify(rl));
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
