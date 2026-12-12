// Browser-Playtest 0.37.0 (Sandro pt169u): Retro-Ansicht ab Stufe 2 – umgestellte Seiten (Gebäude, …) mit ihren Funktionen, Desktop + Handy. SEITEN=gebaeude,forschung … wählt aus.
// Aufruf:  node tests/playtest-retro-seiten.js                  → file:// (ohne Server)
//          LIVE_URL=https://unexist2010.github.io/sternenspiel/ node tests/playtest-retro-seiten.js
//          PLAYTEST_BROWSER=firefox node tests/playtest-retro-seiten.js
// Desktop 1280×800 und Handy 412×915. Screenshots: playtest/retro-*-v0370.png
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
const CHROME = process.env.CHROME || ["/usr/bin/google-chrome", "/opt/google/chrome/chrome", "/usr/bin/chromium"].find((p) => fs.existsSync(p));
const LIVE = process.env.LIVE_URL || "";
const URL_ = LIVE || pathToFileURL(path.join(__dirname, "..", "index.html")).href;
const BASIS = URL_.replace(/[^/]*$/, "");
const OUT = path.join(__dirname, "..", "playtest");
fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let fehlschlaege = 0, pruefungen = 0;
function ok(bed, text) { pruefungen++; console.log((bed ? "OK   " : "FAIL ") + text); if (!bed) fehlschlaege++; }
const GERAETE = [
  { name: "desktop", viewport: { width: 1280, height: 800 }, isMobile: false, hasTouch: false, deviceScaleFactor: 1 },
  { name: "handy", viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
];
const VERSION = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8").match(/data-version="([^"]+)"/)[1];
const TAG = "v" + VERSION.split(".").join("").replace(/^0/, "0"); // 0.37.1 → v0371
const SEITEN = (process.env.SEITEN || "gebaeude").split(",");
const PRUEF = {};

PRUEF.gebaeude = async (page, ok, shot, geheZu, handy) => {
  await geheZu("#gebaeude/produktion", "gebaeude");
  ok(await page.evaluate(() => document.body.classList.contains("retro-an") && !document.body.classList.contains("vollbild-karte")), "Gebäude: Retro-Rahmen, keine Vollbild-Karte");
  ok(await page.locator("#retro-gebaeude .anlage").count() >= 5 && await page.isVisible("#retro-gebaeude [data-gebaeude=\"solarsatellit\"]"), "Produktion: Gebäudeliste + Solarsatelliten");
  ok(await page.isVisible("#bauauftrag-box"), "Bauauftrag-/Warteschlangen-Kasten");
  await shot("gebaeude-produktion", true);
  // Bauen (Master aus): erste Mine bauen → Auftrag läuft, dann einreihen, entfernen, abbrechen
  await page.evaluate(() => { const z = window.SS.app.zustand; if (window.SS.kern.bau.istMaster(z)) window.SS.kern.bau.masterSetzen(z, false, Date.now()); window.SS.app.route(true); });
  await sleep(300);
  const knopf = page.locator('#retro-gebaeude [data-gebaeude="metallmine"] button[data-aktion="bauen"]');
  await knopf.click(); await sleep(400);
  ok(await page.evaluate(() => { const p = window.SS.app.zustand.planeten[0]; return !!p.bauauftrag && p.bauauftrag.id === "metallmine"; }), "Bauen startet den Auftrag (Metallmine)");
  await page.locator('#retro-gebaeude [data-gebaeude="siliziummine"] button[data-aktion="bauen"]').click(); await sleep(400);
  ok(await page.evaluate(() => (window.SS.app.zustand.planeten[0].bauschlange || []).length === 1), "Zweiter Auftrag wird eingereiht (Warteschlange)");
  ok(await page.isVisible('#bauschlange [data-aktion="schlange-entfernen"]'), "Warteschlange sichtbar mit Entfernen");
  await shot("gebaeude-warteschlange");
  await page.click('#bauschlange [data-aktion="schlange-entfernen"]'); await sleep(400);
  ok(await page.evaluate(() => (window.SS.app.zustand.planeten[0].bauschlange || []).length === 0), "Aus Warteschlange entfernt");
  await page.click('#bauauftrag-box [data-aktion="abbrechen"]'); await sleep(300);
  if (await page.isVisible("#dialog")) { await page.click("#dialog-ok"); await sleep(300); }
  ok(await page.evaluate(() => !window.SS.app.zustand.planeten[0].bauauftrag), "Bauauftrag abgebrochen");
  await geheZu("#gebaeude/anlagen", "gebaeude");
  ok(await page.locator('#retro-gebaeude .gebaeude-tabs a[data-tab="anlagen"].aktiv').count() === 1 && await page.locator("#retro-gebaeude .anlage").count() >= 4, "Reiter Anlagen mit Liste");
  await shot("gebaeude-anlagen", true);
  await page.click('#retro-gebaeude a[data-retro="startplaetze"]'); await sleep(500);
  ok(await page.isVisible("#startplatz-liste") && await page.evaluate(() => document.body.classList.contains("retro-an")), "Startplätze/Raumflughafen im Retro-Rahmen");
  await shot("gebaeude-startplaetze", true);
};

async function lauf(browser, g) {
  console.log(`\n== ${g.name} ${g.viewport.width}×${g.viewport.height} ==`);
  const handy = g.name === "handy", suf = (handy ? "-handy-" : "-desktop-") + TAG + ".png";
  const ctx = await browser.newContext({ viewport: g.viewport, hasTouch: g.hasTouch, deviceScaleFactor: g.deviceScaleFactor, isMobile: g.isMobile, locale: "de-DE", timezoneId: "Europe/Vienna" });
  await ctx.addInitScript(() => { try { localStorage.setItem("sternenspiel-tutorial-aus", "1"); } catch (e) { /* */ } });
  const page = await ctx.newPage(), fehler = [];
  page.on("pageerror", (e) => fehler.push("pageerror: " + e.message));
  page.on("console", (m) => { if (m.type() === "error") fehler.push("console.error: " + m.text()); });
  const shot = async (n, voll) => { await page.evaluate(() => { document.getElementById("meldung").className = "meldung"; window.scrollTo(0, 0); }); await sleep(350); await page.screenshot({ path: path.join(OUT, "retro-" + n + suf), fullPage: !!voll }); };
  const geheZu = async (hash, seite) => { await page.evaluate((h) => { location.hash = h; }, hash); await page.waitForSelector(`#inhalt[data-seite="${seite}"]`); await sleep(350); };
  await page.goto(URL_); await page.evaluate(() => { localStorage.clear(); localStorage.setItem("sternenspiel-tutorial-aus", "1"); localStorage.setItem("sternenspiel-ansicht", "retro"); }); await page.reload();
  await page.fill("#eingabe-name", "Sandro"); await page.click("#knopf-neues-spiel");
  await page.waitForSelector('#inhalt[data-seite="uebersicht"]');
  if (await page.isVisible("#dialog")) await page.click("#dialog-ok");
  // Testphase (Schiffe, Kolonie, Rohstoffe) – Knopf liegt auf der Flotten-Seite
  await geheZu("#flotte", "flotte"); await page.click("#knopf-testphase"); await page.click("#dialog-ok"); await sleep(500);
  for (const s of SEITEN) { if (PRUEF[s]) await PRUEF[s](page, ok, shot, geheZu, handy); else ok(false, "keine Prüfung für " + s); }
  ok(fehler.length === 0, "keine Konsolenfehler " + fehler.slice(0, 3).join(" | "));
  await ctx.close();
}

(async () => {
  const browser = await chromium.launch({ executablePath: CHROME, headless: true });
  for (const g of GERAETE) await lauf(browser, g);
  await browser.close();
  console.log(`\n${pruefungen - fehlschlaege}/${pruefungen} OK`); process.exit(fehlschlaege ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
