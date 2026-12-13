// Browser-Playtest 0.39.0 (Sandro pt172u): Söldner-Planeten in Weltraum (Grafik + Retro) und im Spionagebericht; Screenshots playtest/soeldner-*-v0390.png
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
  const handy = g.name === "handy", suf = (handy ? "-handy" : "-desktop") + "-v0390.png";
  const opt = { viewport: g.viewport, hasTouch: g.hasTouch, deviceScaleFactor: g.deviceScaleFactor, locale: "de-DE", timezoneId: "Europe/Vienna" };
  if (BROWSERNAME === "chromium") opt.isMobile = g.isMobile;
  const ctx = await browser.newContext(opt);
  await ctx.addInitScript(() => { try { localStorage.setItem("sternenspiel-tutorial-aus", "1"); } catch (e) { /* */ } });
  const page = await ctx.newPage(), fehler = [];
  page.on("pageerror", (e) => fehler.push("pageerror: " + e.message));
  page.on("console", (m) => { if (m.type() === "error") fehler.push("console.error: " + m.text()); });
  const shot = async (n) => { await page.evaluate(() => { document.getElementById("meldung").className = "meldung"; window.scrollTo(0, 0); }); await sleep(400); await page.screenshot({ path: path.join(OUT, "soeldner-" + n + suf) }); };
  const geheZu = async (hash, seite) => { await page.evaluate((h) => { location.hash = h; }, hash); await page.waitForSelector(`#inhalt[data-seite="${seite}"]`); await sleep(450); };
  const Z = (fn, arg) => page.evaluate(fn, arg);
  await page.goto(URL_); await page.evaluate(() => { localStorage.clear(); localStorage.setItem("sternenspiel-tutorial-aus", "1"); }); await page.reload();
  await page.fill("#eingabe-name", "Sandro"); await page.click("#knopf-neues-spiel");
  await page.waitForSelector('#inhalt[data-seite="uebersicht"]');
  if (await page.isVisible("#dialog")) await page.click("#dialog-ok");
  await geheZu("#flotte", "flotte"); await page.click("#knopf-testphase"); await page.click("#dialog-ok"); await sleep(400);
  const s = await Z(() => { const z = window.SS.app.zustand, KI = window.SS.kern.ki; KI.tick(z, Date.now()); const l = KI.npcs(z, "soeldner"); return { n: l.length, v: z.ki.v, sys: l[0].system, koord: l[0].sektor + ":" + l[0].system + ":" + l[0].planet, name: l[0].name, rivalen: KI.npcs(z, "rivale").length }; });
  ok(s.n >= 3 && s.v === 8 && s.rivalen === 5, `Spielstand: ${s.n} Söldner, ki.v ${s.v}, ${s.rivalen} Rivalen`);
  // 1) Weltraum – Grafik-Ansicht
  await geheZu("#weltraum/system/" + s.sys, "weltraum");
  ok(/Söldner/.test(await page.textContent("#inhalt")), "Weltraum (Grafik): „Söldner“ sichtbar");
  const gold = await Z(() => { const e = document.querySelector(".gx-pl.gx-soeldner"); return e ? getComputedStyle(e).getPropertyValue("--rc").trim() || getComputedStyle(e.querySelector(".gx-ring") || e).borderTopColor : null; });
  ok(!!gold || (await page.locator(".wr-ki-soeldner, .gx-art.a-soeldner").count()) > 0, "Söldner-Planet mit eigener Farbe/Beschriftung (" + gold + ")");
  if (await page.locator(".gx-legende").count()) ok(/Söldner/.test(await page.textContent(".gx-legende")), "Legende nennt Söldner");
  await shot("weltraum-standard");
  // 2) Spionagebericht
  const nid = await Z((k) => { const z = window.SS.app.zustand, KI = window.SS.kern.ki, n = KI.npcs(z, "soeldner")[0]; window.SS.kern.testphase.spionage(z, n, Date.now(), z.planeten[0]); return z.nachrichten.find((x) => x.kat === "spionage").id; });
  await geheZu("#nachrichten/spionage/" + nid, "nachrichten");
  ok(/Söldner/.test(await page.textContent("#nachricht-spionage")) && (await page.locator("#spionage-art.wr-ki-soeldner").count()) === 1, "Spionagebericht: Art „Söldner“ in Gold");
  await shot("spionagebericht");
  // 3) Weltraum – Retro-Ansicht
  await geheZu("#uebersicht", "uebersicht"); await Z(() => { document.querySelector('[data-aktion="ansicht"][data-wert="retro"]').click(); }); await sleep(500);
  await geheZu("#weltraum/system/" + s.sys, "weltraum");
  ok(await Z(() => document.body.classList.contains("retro-an")), "Retro aktiv");
  ok((await page.locator(".wr-ki-soeldner").count()) >= 1 && /Söldner/.test(await page.textContent("#retro-weltraum")), "Weltraum (Retro): Söldner-Zeile");
  await shot("weltraum-retro");
  // 4) Rangliste nennt Söldner
  await geheZu("#rangliste", "rangliste");
  ok(/Söldner/.test(await page.textContent("#inhalt")), "Rangliste: Art „Söldner“");
  ok((await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)) <= 1, "kein waagrechter Überlauf");
  ok(fehler.length === 0, "keine Konsolenfehler " + fehler.join(" | "));
  await ctx.close();
}
(async () => {
  const browser = await chromium.launch({ executablePath: CHROME, headless: true });
  for (const g of GERAETE) await lauf(browser, g);
  await browser.close();
  console.log(`\n${pruefungen - fehlschlaege}/${pruefungen} OK`); process.exit(fehlschlaege ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
