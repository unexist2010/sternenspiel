// Browser-Playtest Weltraum (0.16.0): Systemansicht 1–12, Alpha/Beta Spionage (Auto-Sonde) + Angriff, Kolonisieren, Expedition.
// Aufruf:  node tests/playtest-testphase.js                  → file:// (ohne Server)
//          LIVE_URL=https://unexist2010.github.io/sternenspiel/ node tests/playtest-testphase.js
//          PLAYTEST_BROWSER=firefox node tests/playtest-testphase.js
// Desktop 1366×768 und Handy 412×915. Screenshots: playtest/testphase-*.png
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
  { name: "fold", viewport: { width: 707, height: 823 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2.625 }, // 0.31.0: Galaxy Z Fold 6 aufgeklappt
];
const BROWSERNAME = process.env.PLAYTEST_BROWSER || "chromium";

async function lauf(browser, g) {
  console.log(`\n== ${BROWSERNAME} ${g.name} ${g.viewport.width}×${g.viewport.height} ==`);
  const handy = g.name === "handy", breit = !handy; // 0.31.0: breit (≥ 700 px) → Galaxieansicht „Hybrid 1“
  const opt = { viewport: g.viewport, hasTouch: g.hasTouch, deviceScaleFactor: g.deviceScaleFactor, locale: "de-DE", timezoneId: "Europe/Vienna" };
  if (BROWSERNAME === "chromium") opt.isMobile = g.isMobile;
  const ctx = await browser.newContext(opt);
  const page = await ctx.newPage();
  const fehler = [];
  page.on("pageerror", (e) => fehler.push("pageerror: " + e.message));
  page.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") fehler.push("console." + m.type() + ": " + m.text()); });
  page.on("requestfailed", (r) => { if (!/favicon/.test(r.url())) fehler.push("requestfailed: " + r.url()); }); // Firefox bricht das Favicon beim Neuladen ab (wie Kapitel 1)
  page.on("request", (r) => { if (!r.url().startsWith(BASIS) && !r.url().startsWith("data:")) fehler.push("externe Anfrage: " + r.url()); });
  const praefix = "weltraum-";
  const shot = async (n) => { await page.evaluate(() => { document.getElementById("meldung").className = "meldung"; window.scrollTo(0, 0); }); await sleep(300); await page.screenshot({ path: path.join(OUT, praefix + n + (process.env.SHOT_SUFFIX || "") + ".png"), fullPage: !handy }); };
  const geheZu = async (hash, seite) => { await page.evaluate((h) => { location.hash = h; }, hash); await page.waitForSelector(`#inhalt[data-seite="${seite}"]`); await sleep(250); };
  const Z = (fn, arg) => page.evaluate(fn, arg);
  await page.goto(URL_); await page.evaluate(() => localStorage.clear()); await page.reload();
  await page.fill("#eingabe-name", "Sandro"); await page.click("#knopf-neues-spiel");
  await page.waitForSelector('#inhalt[data-seite="uebersicht"]');
  if (await page.isVisible("#dialog")) await page.click("#dialog-ok");
  await geheZu("#flotte", "flotte"); await page.click("#knopf-testphase"); await page.click("#dialog-ok"); await sleep(400);
  const gk = await Z(() => window.SS.app.zustand.gegner.map((g) => window.SS.DATEN.weltraum.koordinatenText(g)));
  await geheZu("#weltraum", "weltraum");
  ok(!(await page.$(".platzhalter")), "Weltraum ohne Platzhalter");
  ok((await page.$$("#wr-tabelle tbody tr")).length === 13, "12 Positionen + Expeditionsraum");
  ok((await page.$$("#wr-fenster li")).length === 5, "5 Sonnensysteme im Sektor-Fenster");
  ok((await page.$$("tr.wr-gegner")).length === 2, "Alpha + Beta sichtbar");
  ok(await page.$eval("tr.wr-leer .wr-kolonisieren", (a) => !!a.querySelector("svg.sym") && a.textContent.trim() === "" && a.getAttribute("data-tip") === "Kolonisieren"), "0.21.2: Kolonisieren als Symbol mit Tooltip-Text");
  ok((await page.$$("tr.wr-leer .wr-spionieren, tr.wr-leer .wr-angriff")).length === 0 && (await page.$$("tr.wr-leer .wr-kolonisieren")).length === 8, "Leer: nur Kolonisieren");
  await shot("system" + (handy ? "-handy" : g.name === "fold" ? "-fold" : ""));
  // 0.31.0 (Sandro pt112u): Hybrid 1 – Orbit + Zielliste, Auswahl Liste ↔ Planet, Expedition als kleine Galaxie, Filter
  ok(!!(await page.$("#gx-szene")) === breit, breit ? "0.31.0: Galaxieansicht Hybrid 1 (breit)" : "0.31.0: Handy behält die klassische Tabelle");
  if (breit) {
    ok((await page.$$("#gx-orbit .gx-pl")).length === 12 && await page.isVisible("#gx-orbit .gx-sonne") && await Z(() => document.body.classList.contains("vollbild-karte")), "Orbit: Sonne + 12 Planeten, Vollbild-Szene");
    const pos = await page.getAttribute("tr.wr-gegner", "data-gx-pos");
    await page.click(`#gx-orbit .gx-pl[data-gx-pos="${pos}"]`, { position: { x: 6, y: 20 } });
    ok(await page.$eval(`tr[data-gx-pos="${pos}"]`, (e) => e.classList.contains("gx-sel")), "Klick auf Planet markiert die Listenzeile");
    await page.click('tr.wr-leer td.nm');
    const lp = await page.getAttribute("tr.wr-leer", "data-gx-pos");
    ok(await page.$eval(`#gx-orbit .gx-pl[data-gx-pos="${lp}"]`, (e) => e.classList.contains("gx-sel")) && !(await page.$eval(`tr[data-gx-pos="${pos}"]`, (e) => e.classList.contains("gx-sel"))), "Klick auf Zeile markiert den Planeten (kein Popup)");
    await page.click("#gx-orbit .gx-expo");
    ok(await page.$eval("tr.wr-expedition", (e) => e.classList.contains("gx-sel")) && (await page.textContent("#gx-orbit .gx-expo")).trim() === "", "Mini-Galaxie (unbeschriftet) markiert Expedition (Pos. 13)");
    await page.click('.gx-f[data-filter="npc"]');
    ok(await page.$$eval("#wr-tabelle tbody tr", (r) => r.filter((x) => x.offsetParent !== null).length) === 2, "Filter NPC: nur Gegner-Zeilen");
    await page.click('.gx-f[data-filter="alle"]');
    ok(await page.$$eval("#wr-tabelle tbody tr", (r) => r.filter((x) => x.offsetParent !== null).length) === 13, "Filter Alle");
    await shot("h1-auswahl" + (g.name === "fold" ? "-fold" : ""));
  }
  for (const k of gk) {
    const vorher = await Z(() => window.SS.app.zustand.planeten[0].schiffe.spionagesonde || 0);
    const berichtVorher = await Z(() => (window.SS.app.zustand.letzterSpionagebericht || {}).zeit || 0);
    await geheZu("#weltraum", "weltraum");
    await page.click(`tr[data-koord="${k}"] .wr-spionieren`); await sleep(500);
    ok((await page.getAttribute("#inhalt", "data-seite")) === "weltraum" && /^#weltraum/.test(await Z(() => location.hash)), `0.29.1 Spionage ${k}: bleibt in der Weltraum-Ansicht`);
    ok(/Spionagebericht/.test(await page.textContent("#meldung")), `Spionage ${k}: Toast mit Bericht (Master sofort)`);
    const s = await Z(() => ({ n: window.SS.app.zustand.planeten[0].schiffe.spionagesonde || 0, b: window.SS.app.zustand.letzterSpionagebericht }));
    ok(s.b && window_k(s.b) === k && s.b.rohstoffe && s.b.einschaetzung, `Spionage ${k}: Sonde automatisch geflogen, Bericht mit Rohstoffen + Einschätzung (Sonden ${vorher}→${s.n})`);
    await geheZu("#weltraum", "weltraum");
    await page.click(`tr[data-koord="${k}"] .wr-angriff`); await page.waitForSelector('#inhalt[data-seite="flotte"]'); await sleep(300);
    ok((await page.inputValue("#send-mission")) === "angriff" && (await page.inputValue("#send-koord")) === k, `Angriff ${k}: vorausgefüllt`);
    if (k === gk[0]) { await page.click(".sym-knopf[data-mission=transportieren]"); ok((await page.inputValue("#send-mission")) === "transportieren" && (await page.$$(".sym-knopf.aktiv[data-mission=transportieren]")).length === 1, "0.21.2: Missions-Symbol im Flottenmenü wählt Mission"); await page.click(".sym-knopf[data-mission=angriff]"); }
    await page.fill('input[data-send-menge="kreuzer"]', "5").catch(() => {}); await Z(() => window.SS.app.route && 0);
    await page.dispatchEvent('input[data-send-menge]', "input").catch(() => {});
    const los = await page.isEnabled("#knopf-lossenden");
    if (los) { await page.click("#knopf-lossenden"); await sleep(400); }
    ok(los && (await Z(() => !!window.SS.app.zustand.letzterKampfbericht)), `Angriff ${k}: gesendet, Kampfbericht`);
  }
  await geheZu("#weltraum", "weltraum");
  const leer = await page.getAttribute("tr.wr-leer", "data-koord");
  await page.click("tr.wr-leer .wr-kolonisieren"); await page.waitForSelector('#inhalt[data-seite="flotte"]'); await sleep(300);
  ok((await page.inputValue("#send-mission")) === "kolonisieren" && (await page.inputValue("#send-koord")) === leer, "Kolonisieren vorausgefüllt");
  await geheZu("#weltraum", "weltraum");
  await page.click("tr.wr-expedition .wr-expedition"); await page.waitForSelector('#inhalt[data-seite="flotte"]'); await sleep(300);
  ok((await page.inputValue("#send-mission")) === "expedition" && /:13$/.test(await page.inputValue("#send-koord")), "Expedition :13 vorausgefüllt");
  await page.evaluate(() => { window.SS.app.zustand.planeten[0].schiffe.spionagesonde = 0; });
  await geheZu("#weltraum", "weltraum");
  await page.click(`tr[data-koord="${gk[0]}"] .wr-spionieren`); await sleep(400);
  ok((await page.getAttribute("#inhalt", "data-seite")) === "weltraum" && /Keine Spionagesonde/.test(await page.textContent("#meldung")), "Ohne Sonde: bleibt im Weltraum + Hinweis");
  // 0.29.1: ohne Master fliegt die Sonde wirklich → Symbol an der Zielzeile, bis sie zurück ist
  await page.evaluate(() => { const z = window.SS.app.zustand; z.einstellungen.master = false; z.planeten[0].schiffe.spionagesonde = 3; z.forschung.spionage = 2; z.forschung.computer = 0; z.flotten = []; });
  await geheZu("#flotte", "flotte"); await geheZu("#weltraum", "weltraum");
  const chip0 = await page.textContent("#wr-flotten-chip");
  ok(/Flotten 0\/1/.test(chip0), "Chip „Flotten 0/1“ (1 + Computer 0): " + chip0);
  await page.click(`tr[data-koord="${gk[1]}"] .wr-spionieren`); await sleep(400);
  ok((await page.getAttribute("#inhalt", "data-seite")) === "weltraum" && /Spionagesonde unterwegs/.test(await page.textContent("#meldung")), "Ohne Master: Toast „Sonde unterwegs“, bleibt im Weltraum");
  ok(await page.isVisible(`tr[data-koord="${gk[1]}"] .wr-sonde`), "Sonden-Symbol an der Zielzeile");
  ok(/Flotten 1\/1/.test(await page.textContent("#wr-flotten-chip")), "Chip „Flotten 1/1“ – Sonde belegt einen Platz");
  await page.click(`tr[data-koord="${gk[0]}"] .wr-spionieren`); await sleep(300);
  ok(/Alle Flotten-Plätze belegt \(1\/1\)/.test(await page.textContent("#meldung")), "2. Sonde: alle Flotten-Plätze belegt (Computer-Technologie)");
  await page.evaluate(() => window.scrollTo(0, 0)); await sleep(1200);
  ok(/\d/.test(await page.textContent(`tr[data-koord="${gk[1]}"] .wr-sonde-zeit`)), "Sonde: Restzeit läuft");
  await page.screenshot({ path: path.join(OUT, praefix + "sonde-unterwegs" + (handy ? "-handy" : "") + (process.env.SHOT_SUFFIX || "") + ".png"), fullPage: !handy });
  await page.waitForSelector(`tr[data-koord="${gk[1]}"] .wr-sonde`, { state: "detached", timeout: 120000 });
  ok(!(await page.$(`tr[data-koord="${gk[1]}"] .wr-sonde`)) && (await page.getAttribute("#inhalt", "data-seite")) === "weltraum", "Sonde zurück → Symbol weg, weiter im Weltraum");
  const sb = await Z(() => window.SS.app.zustand.letzterSpionagebericht);
  ok(sb && sb.stufe === 2 && sb.rohstoffe && sb.spio && sb.spio.grund === "keine_spionage" && sb.verteidigung && sb.bodenbewegungen !== null, "Testgegner ohne Spionage: volle Sicht (Differenz-Regel)");
  const sid = await Z(() => window.SS.app.zustand.nachrichten.find((n) => n.kat === "spionage").id);
  await geheZu("#nachrichten/spionage/" + sid, "nachrichten");
  ok(await page.isVisible("#spionage-rohstoffe") && await page.isVisible("#spionage-einschaetzung"), "Bericht: Rohstoffe + Einschätzung sichtbar");
  await page.evaluate(() => window.scrollTo(0, 0)); await sleep(200);
  await page.screenshot({ path: path.join(OUT, praefix + "spionagebericht" + (handy ? "-handy" : "") + (process.env.SHOT_SUFFIX || "") + ".png"), fullPage: !handy });
  await geheZu("#weltraum/system/" + (await Z(() => window.SS.app.zustand.heimat.system + 1)), "weltraum");
  ok(await page.isVisible("#wr-tabelle"), "Navigation Nachbarsystem");
  ok((await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)) <= 1, "kein waagrechter Überlauf");
  ok(fehler.length === 0, "keine Konsolenfehler " + fehler.join(" | "));
  await ctx.close();
}
function window_k(b) { return b.koordinaten.sektor + ":" + b.koordinaten.system + ":" + b.koordinaten.planet; }
(async () => {
  const browser = await chromium.launch({ executablePath: CHROME, headless: true });
  for (const g of GERAETE) await lauf(browser, g);
  await browser.close();
  console.log(`\n${pruefungen - fehlschlaege}/${pruefungen} OK`); process.exit(fehlschlaege ? 1 : 0);
})();
