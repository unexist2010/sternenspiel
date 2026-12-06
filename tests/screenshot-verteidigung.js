// Screenshot der Seite „Verteidigung“ (Desktop 1366×768, ganze Seite) → playtest/verteidigung-v<Version>.png
// Aufruf: node tests/screenshot-verteidigung.js   (prüft zusätzlich, dass alle 9 Bilder geladen sind und die 8 Bodenanlagen PNGs zeigen)
"use strict";
const fs = require("fs");
const path = require("path");
const { pathToFileURL } = require("url");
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
const VERSION = fs.readFileSync(path.join(WURZEL, "index.html"), "utf8").match(/data-version="([^"]+)"/)[1];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const browser = await chromium.launch(CHROME ? { executablePath: CHROME } : {});
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, locale: "de-DE", timezoneId: "Europe/Vienna" });
  const page = await ctx.newPage();
  const fehler = [];
  page.on("pageerror", (e) => fehler.push("pageerror: " + e.message));
  page.on("requestfailed", (r) => { if (!/favicon/.test(r.url())) fehler.push("requestfailed: " + r.url()); });
  await page.goto(pathToFileURL(path.join(WURZEL, "index.html")).href);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.fill("#eingabe-name", "Sandro");
  await page.click("#knopf-neues-spiel");
  await page.waitForSelector('#inhalt[data-seite="uebersicht"]');
  await page.evaluate(() => { const z = window.SS.app.zustand; z.planeten[0].gebaeude.verteidigungswerft = 8; Object.assign(z.forschung, { energie: 20, laser: 20, ionen: 20, plasma: 20, waffen: 20, schild: 20, panzerung: 20, computer: 20, spionage: 20 }); // alles freigeschaltet: Bilder in voller Helligkeit
     Object.assign(z.rohstoffe, { metall: 5e7, silizium: 5e7, rohoel: 5e7, kunststoff_t1: 1e6, kunststoff_t2: 1e6, kunststoff_t3: 1e6 }); window.SS.app.speichern(); window.SS.app.route(true); });
  await page.evaluate(() => { location.hash = "#verteidigung"; });
  await page.waitForSelector('#inhalt[data-seite="verteidigung"]');
  await sleep(800);
  const bilder = await page.$$eval("article.def-kachel", (k) => k.map((a) => { const i = a.querySelector("img.anlage-bild"); return { id: a.getAttribute("data-def"), src: i.getAttribute("src"), ok: i.complete && i.naturalWidth > 0, w: i.naturalWidth, shown: Math.round(i.getBoundingClientRect().width) }; }));
  bilder.forEach((b) => console.log((b.ok ? "OK   " : "FAIL ") + b.id.padEnd(32) + b.src + "  natürlich " + b.w + "px, angezeigt " + b.shown + "px"));
  const pngs = bilder.filter((b) => /\.png$/.test(b.src) && b.src.includes("assets/verteidigung/")).length;
  console.log(`Bilder: ${bilder.length}, davon geladen ${bilder.filter((b) => b.ok).length}, Bodenanlagen-PNG ${pngs} (erwartet 8)`);
  await page.evaluate(() => { // feste Leisten/Hinweise würden im Ganzseiten-Screenshot mitten im Bild stehen
    document.getElementById("meldung").className = "meldung";
    document.querySelectorAll("body *").forEach((e) => { if (getComputedStyle(e).position === "fixed" && e.id !== "inhalt") e.style.visibility = "hidden"; });
    window.scrollTo(0, 0);
  });
  await sleep(300);
  const out = path.join(WURZEL, "playtest", `verteidigung-v${VERSION.replace(/\./g, "")}.png`);
  await page.screenshot({ path: out, fullPage: true });
  console.log("Screenshot:", out);
  if (fehler.length) console.log("Fehler:", fehler.join(" | "));
  await browser.close();
  process.exit(bilder.length === 9 && bilder.every((b) => b.ok) && pngs === 8 && !fehler.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
