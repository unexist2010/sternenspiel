// 0.28.1 (Sandro pt103u): Vergleich Standard- vs. HD-Bilder der Gebäude-Szene auf großem Bildschirm.
// Aufruf: node tests/screenshot-hd.js  (LIVE_URL=… möglich) → playtest/hd-*.png
// Je Tab „voll“ (alle Stufe 15+): 2560×1440 (DPR 1) mit HD, dieselbe Ansicht mit erzwungenen Standardbildern, plus 1280×720 @ DPR 2.
"use strict";
const fs = require("fs"), path = require("path"), { pathToFileURL } = require("url");
function ladePlaywright() {
  const k = [process.env.PLAYWRIGHT_CORE, "playwright-core", "playwright"].filter(Boolean), pnpm = "/usr/local/lib/pnpm/5/.pnpm";
  if (fs.existsSync(pnpm)) for (const d of fs.readdirSync(pnpm).filter((d) => d.startsWith("playwright-core@")).sort().reverse()) k.push(path.join(pnpm, d, "node_modules/playwright-core"));
  for (const x of k) { try { return require(x); } catch (e) { /* weiter */ } }
  throw new Error("playwright-core nicht gefunden");
}
const { chromium } = ladePlaywright();
const CHROME = process.env.CHROME || ["/usr/bin/google-chrome", "/opt/google/chrome/chrome", "/usr/bin/chromium"].find((p) => fs.existsSync(p));
const URL_ = process.env.LIVE_URL || pathToFileURL(path.join(__dirname, "..", "index.html")).href;
const OUT = path.join(__dirname, "..", "playtest"); fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let fehler = 0; const ok = (b, t) => { console.log((b ? "OK   " : "FAIL ") + t); if (!b) fehler++; };
async function lauf(browser, name, viewport, dpr) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: dpr, locale: "de-DE" }), page = await ctx.newPage();
  await page.goto(URL_); await page.evaluate(() => localStorage.clear()); await page.reload();
  await page.fill("#eingabe-name", "Sandro"); await page.click("#knopf-neues-spiel");
  await page.waitForSelector('#inhalt[data-seite="uebersicht"]'); if (await page.isVisible("#dialog")) await page.click("#dialog-ok");
  await page.evaluate(() => { const z = SS.app.zustand, p = z.planeten[0]; Object.assign(p.gebaeude, { metallmine: 18, siliziummine: 16, solarfarm: 17, bohrstation: 15, oelverbrennung: 15, kunststoffwerk_t1: 15, kunststoffwerk_t2: 15, kunststoffwerk_t3: 15, forschungseinrichtung: 16, werft: 15, verteidigungswerft: 15, raumflughafen: 15, geologiestation: 15 }); [10, 10, 10, 3].forEach((n, i) => { p.startplaetze[i].stufe = n; }); z.freigeschaltet.kunststoff_t2 = true; z.freigeschaltet.kunststoff_t3 = true; });
  for (const tab of ["produktion", "anlagen"]) {
    for (const modus of ["hd", "standard"]) {
      await page.evaluate(([tab, modus]) => { SS.ui.planetenkarte.hd = modus === "hd"; location.hash = "#gebaeude/" + tab; SS.app.route(true); window.scrollTo(0, 0); }, [tab, modus]);
      await page.waitForFunction(() => Array.from(document.querySelectorAll("#inhalt .kp-szene image")).length > 0);
      await page.evaluate(() => Promise.all(Array.from(document.querySelectorAll("#inhalt .kp-szene image")).map((i) => new Promise((r) => { const b = new Image(); b.onload = b.onerror = r; b.src = i.getAttribute("href"); }))));
      await sleep(800);
      const n = await page.evaluate(() => Array.from(document.querySelectorAll("#inhalt .kp-szene image")).filter((i) => /\/hd\//.test(i.getAttribute("href"))).length);
      ok(modus === "hd" ? n > 0 : n === 0, `${name} ${tab} ${modus}: ${n} HD-Bilder`);
      await page.screenshot({ path: path.join(OUT, `hd-${tab}-${name}-${modus}.png`) });
      if (name === "2560") { // Ausschnitt 1:1 zum Schärfevergleich (Raumflughafen bzw. Metallmine)
        const clip = tab === "anlagen" ? { x: 1550, y: 560, width: 900, height: 560 } : { x: 120, y: 600, width: 900, height: 560 };
        await page.screenshot({ path: path.join(OUT, `hd-${tab}-ausschnitt-${modus}.png`), clip });
      }
    }
    await page.evaluate(() => { delete SS.ui.planetenkarte.hd; SS.app.route(true); }); await sleep(300);
    const auto = await page.evaluate(() => document.querySelector("#inhalt .kp-szene").classList.contains("kp-hd"));
    ok(auto === true, `${name} ${tab}: automatisch HD (${viewport.width} × DPR ${dpr})`);
  }
  await ctx.close();
}
(async () => {
  const browser = await chromium.launch(CHROME ? { executablePath: CHROME } : {});
  try { await lauf(browser, "2560", { width: 2560, height: 1440 }, 1); await lauf(browser, "1280dpr2", { width: 1280, height: 720 }, 2); }
  finally { await browser.close(); }
  console.log(fehler ? `${fehler} Fehler` : "alles OK"); process.exit(fehler ? 1 : 0);
})();
