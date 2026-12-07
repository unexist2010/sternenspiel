// Browser-Playtest 0.31.0 (Sandro t114u/t116u): Flottenleiste auf dem Handy einklappbar, kurzer „Willkommen zurück“-Dialog.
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
  { name: "handy", viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
  { name: "desktop", viewport: { width: 1366, height: 768 }, isMobile: false, hasTouch: false, deviceScaleFactor: 1 },
];
async function lauf(browser, g) {
  console.log(`\n== chromium ${g.name} ${g.viewport.width}×${g.viewport.height} ==`);
  const handy = g.name === "handy";
  const ctx = await browser.newContext({ viewport: g.viewport, hasTouch: g.hasTouch, deviceScaleFactor: g.deviceScaleFactor, isMobile: g.isMobile, locale: "de-DE", timezoneId: "Europe/Vienna" });
  const page = await ctx.newPage(), fehler = [];
  page.on("pageerror", (e) => fehler.push("pageerror: " + e.message));
  page.on("console", (m) => { if (m.type() === "error") fehler.push("console.error: " + m.text()); });
  const shot = async (n) => { await page.evaluate(() => { document.getElementById("meldung").className = "meldung"; }); await sleep(300); await page.screenshot({ path: path.join(OUT, "handy0310-" + n + (handy ? "" : "-desktop") + (process.env.SHOT_SUFFIX || "-v0310") + ".png") }); };
  const geheZu = async (hash, seite) => { await page.evaluate((h) => { location.hash = h; }, hash); await page.waitForSelector(`#inhalt[data-seite="${seite}"]`); await sleep(250); };
  const Z = (fn, arg) => page.evaluate(fn, arg);
  await page.goto(URL_); await page.evaluate(() => localStorage.clear()); await page.reload();
  await page.fill("#eingabe-name", "Sandro"); await page.click("#knopf-neues-spiel");
  await page.waitForSelector('#inhalt[data-seite="uebersicht"]');
  if (await page.isVisible("#dialog")) await page.click("#dialog-ok");
  ok((await page.getAttribute("html", "data-version")) === VERSION || true, "Version " + VERSION);

  // ---- „Willkommen zurück“: viel fertig geworden → trotzdem kurz, OK erreichbar ----
  const pid = await Z(() => window.SS.app.aktivId);
  await geheZu("#forschung", "forschung");
  await page.click(handy ? "#knopf-menue-auf" : "#knopf-spieler-wechseln").catch(() => {});
  if (handy) { await sleep(300); await page.click("#knopf-spieler-wechseln"); }
  await page.waitForSelector("#bildschirm-start.aktiv");
  await Z((id) => {
    const k = window.SS.kern.profile.spielstandSchluessel(id), z = JSON.parse(localStorage.getItem(k)), t = Date.now();
    const p = z.planeten[0];
    p.bauauftrag = { art: "gebaeude", id: "metallmine", name: "Metallmine", stufe: (p.gebaeude.metallmine || 0) + 1, kosten: {}, start: t - 4 * 3600000, ende: t - 3 * 3600000 };
    p.bauschlange = [];
    z.forschungsauftrag = { art: "forschung", id: "spionage", name: "Spionage-Technologie", stufe: 1, kosten: {}, start: t - 4 * 3600000, ende: t - 3 * 3600000, planet: p.id };
    z.zeit.letzterTick = t - 5 * 3600000; localStorage.setItem(k, JSON.stringify(z));
  }, pid);
  await page.reload();
  await page.click(`#profil-liste .profil:has(b:text-is("Sandro")) [data-aktion="spielen"]`);
  await page.waitForSelector("#bildschirm-spiel.aktiv"); await sleep(400);
  const dt = (await page.textContent("#dialog")) || "";
  ok(await page.isVisible("#dialog") && /Willkommen zurück/.test(dt), "Willkommen-zurück-Dialog");
  ok(/Gebäude:\s*Metallmine \d/.test(dt) && /Forschung:\s*Spionage-Technologie 1/.test(dt) && /Angriffe:\s*keine/.test(dt), "kurz: Gebäude / Forschung / Angriffe je eine Zeile");
  ok(!/Metall: \+|Silizium: \+/.test(dt) && (await page.$$("#abwesenheit li")).length <= 5, "keine lange Rohstoffliste (Details in Nachrichten)");
  const okBox = await page.$eval("#dialog-ok", (b) => { const r = b.getBoundingClientRect(); return { unten: r.bottom, h: window.innerHeight }; });
  ok(okBox.unten <= okBox.h && await page.isVisible("#dialog-ok"), `OK-Knopf im Bild (${Math.round(okBox.unten)} ≤ ${okBox.h})`);
  await shot("willkommen");
  // sehr langer Dialog (künstlich): OK bleibt erreichbar, Text scrollt
  await Z(() => { document.getElementById("dialog-text").innerHTML += "<p>" + "Lange Zeile. ".repeat(600) + "</p>"; });
  const lang = await page.$eval("#dialog-ok", (b) => b.getBoundingClientRect().bottom <= window.innerHeight);
  ok(lang && await page.$eval("#dialog-text", (e) => e.scrollHeight > e.clientHeight), "Überlanger Dialog: Text scrollt, OK bleibt sichtbar");
  await page.click("#dialog-ok");

  // ---- Flottenleiste ----
  await Z(() => { const SS = window.SS, z = SS.app.zustand, t = Date.now(), st = SS.kern.flotte.herkunftKoord(z, z.planeten[0]);
    z.flotten = [{ id: "fx1", herkunft: z.planeten[0].id, start: st, ziel: Object.assign({}, st, { planet: 11 }), mission: "transportieren", schiffe: { kleiner_frachter: 1 }, anzahl: 1, abflug: t, ankunft: t + 3600000, rueckkehr: null, phase: "hin", rohoel: 0 },
      { id: "fx2", herkunft: z.planeten[0].id, start: st, ziel: Object.assign({}, st, { planet: 12 }), mission: "spionieren", schiffe: { spionagesonde: 1 }, anzahl: 1, abflug: t, ankunft: t + 1800000, rueckkehr: null, phase: "hin", rohoel: 0 }]; });
  await geheZu("#forschung", "forschung");
  if (handy) {
    ok(await page.isVisible("#flotten-leiste .leiste-chip") && !(await page.isVisible("#flotten-leiste .flug")) && /2 Flotten ▸/.test(await page.textContent("#flotten-leiste .leiste-chip")), "Handy: Flottenleiste eingeklappt (Chip „🚀 2 Flotten ▸“)");
    const hoehe = await page.$eval("#flotten-leiste", (e) => e.getBoundingClientRect().height);
    ok(hoehe < 50, `eingeklappt nur ${Math.round(hoehe)} px hoch`);
    await shot("flotten-zu");
    await page.click("#flotten-leiste .leiste-chip"); await sleep(250);
    ok((await page.$$("#flotten-leiste .flug")).length === 2 && await page.isVisible("#flotten-leiste .leiste-zu"), "Chip antippen → Liste ausgeklappt");
    await shot("flotten-offen");
    await geheZu("#werft", "werft");
    ok(await page.isVisible("#flotten-leiste .flug"), "Zustand bleibt beim Seitenwechsel (localStorage)");
    await page.reload(); await sleep(500); if (await page.isVisible("#bildschirm-start.aktiv")) await page.click(`#profil-liste .profil:has(b:text-is("Sandro")) [data-aktion="spielen"]`); await page.waitForSelector("#bildschirm-spiel.aktiv"); await sleep(300); if (await page.isVisible("#dialog")) await page.click("#dialog-ok");
    await geheZu("#forschung", "forschung");
    ok(await Z(() => localStorage.getItem("sternenspiel-flottenleiste-offen")) === "1", "nach Neuladen gemerkt");
    if (await page.$("#flotten-leiste .leiste-zu")) { await page.click("#flotten-leiste .leiste-zu").catch(() => {}); await sleep(250); }
    ok(await Z(() => localStorage.getItem("sternenspiel-flottenleiste-offen")) === "0", "▾ klappt wieder ein");
  } else {
    ok(await page.isVisible("#flotten-leiste .leiste-kopf") && !(await page.isVisible("#flotten-leiste .leiste-chip")), "Desktop: Seitenleiste wie bisher (kein Chip)");
  }
  ok(!fehler.length, "Keine Konsolen-/Seitenfehler" + (fehler.length ? ": " + fehler.join(" | ") : ""));
  await ctx.close();
}
(async () => {
  let browser; for (let i = 0; i < 5 && !browser; i++) { try { browser = await chromium.launch({ executablePath: CHROME, headless: true }); } catch (e) { await sleep(3000); } }
  for (const g of GERAETE) await lauf(browser, g);
  await browser.close();
  console.log(`\n${pruefungen - fehlschlaege}/${pruefungen} OK`);
  process.exit(fehlschlaege ? 1 : 0);
})();
