// Browser-Playtest 0.42.0 – Kombiniertes Desktop- (1366×768) + Mobile-Update (390×844).
// Aufruf: SHOTS=/workspace/sternenspiel-live-screenshots/release-0420 node tests/playtest-0420.js
"use strict";
const fs = require("fs");
const path = require("path");
const { pathToFileURL } = require("url");

function ladePlaywright() {
  const kandidaten = [process.env.PLAYWRIGHT_CORE, "playwright-core", "playwright"].filter(Boolean);
  const pnpm = "/usr/local/lib/pnpm/5/.pnpm";
  if (fs.existsSync(pnpm)) for (const d of fs.readdirSync(pnpm).filter((d) => d.startsWith("playwright-core@")).sort().reverse()) kandidaten.push(path.join(pnpm, d, "node_modules/playwright-core"));
  for (const k of kandidaten) { try { return require(k); } catch (e) { /* */ } }
  throw new Error("playwright-core nicht gefunden");
}
const { chromium } = ladePlaywright();
const CHROME = process.env.CHROME || ["/usr/bin/google-chrome", "/opt/google/chrome/chrome", "/usr/bin/chromium"].find((p) => fs.existsSync(p));
const URL_ = process.env.LIVE_URL || pathToFileURL(path.join(__dirname, "..", "index.html")).href;
const OUT = process.env.SHOTS || "/workspace/sternenspiel-live-screenshots/release-0420";
fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let fail = 0, total = 0;
function ok(cond, msg) { total++; console.log((cond ? "OK   " : "FAIL ") + msg); if (!cond) fail++; }

async function setupPlayer(page, seedFn) {
  await page.goto(URL_, { waitUntil: "domcontentloaded" });
  await page.waitForSelector("#eingabe-name");
  await page.fill("#eingabe-name", "Tester042");
  await page.click("#knopf-neues-spiel");
  await page.waitForSelector("#bildschirm-spiel.aktiv");
  await sleep(300);
  if (seedFn) {
    await page.evaluate(() => { const b = document.getElementById("knopf-spieler-wechseln"); if (b) b.click(); });
    await page.waitForSelector("#bildschirm-start.aktiv");
    await sleep(200);
    await page.evaluate(seedFn);
    await page.waitForSelector("#profil-liste button");
    await page.click("#profil-liste button.primaer, #profil-liste button");
    await page.waitForSelector("#bildschirm-spiel.aktiv");
    await sleep(300);
  }
}

async function runDesktop(browser) {
  console.log("\n== Desktop 1366×768 ==");
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, locale: "de-DE", timezoneId: "Europe/Vienna" });
  await ctx.addInitScript(() => { try { localStorage.setItem("sternenspiel-tutorial-aus", "1"); } catch (e) {} });
  const page = await ctx.newPage(), errs = [];
  page.on("pageerror", (e) => errs.push("pageerror: " + e.message));
  page.on("console", (m) => { if (m.type() === "error") errs.push("console: " + m.text()); });

  await setupPlayer(page, () => {
    const k = Object.keys(localStorage).find((x) => x.startsWith("sternenspiel_spielstand_p_"));
    const z = JSON.parse(localStorage.getItem(k));
    const p = z.planeten[0];
    p.gebaeude.metallmine = 5; p.gebaeude.siliziummine = 4; p.gebaeude.solarfarm = 6;
    p.gebaeude.forschungseinrichtung = 4; p.gebaeude.werft = 7; p.gebaeude.verteidigungswerft = 2; p.gebaeude.raumflughafen = 1;
    p.startplaetze[0].stufe = 3;
    p.rohstoffe = { metall: 500000, silizium: 400000, rohoel: 300000, kunststoff_t1: 5000, kunststoff_t2: 2000, kunststoff_t3: 500 };
    p.schiffe = { kleine_drohne: 12, kleiner_frachter: 8, kreuzer: 4, grosser_frachter: 3, spionagesonde: 5 };
    p.verteidigung = { raketenbatterie: 10, laserturm: 4 };
    // T3 partially unlocked (kreuzer + grosser_frachter open, bomber & schlachtkreuzer locked), T4/T5 locked
    Object.assign(z.forschung, { verbrennung: 6, impuls: 5, hyperraumantrieb: 2, komprimierung: 4, computer: 4, waffen: 4, schild: 2, panzerung: 3, laser: 4, energie: 4, ionen: 4, plasma: 1 });
    z.einstellungen = Object.assign(z.einstellungen || {}, { werftHangar: "t3", vertHangar: "d1" });
    localStorage.setItem(k, JSON.stringify(z));
  });

  const go = async (h, s) => { await page.evaluate((x) => { location.hash = x; const m = document.getElementById("meldung"); if (m) m.className = "meldung"; }, h); await page.waitForSelector(`#inhalt[data-seite="${s}"]`); await sleep(350); await page.evaluate(() => { const m = document.getElementById("meldung"); if (m) m.className = "meldung"; }); };

  // 1. Gebäude PC framed
  await go("#gebaeude/produktion", "gebaeude");
  const gebOk = await page.evaluate(() => !document.body.classList.contains("vollbild-karte") && !!document.getElementById("planetenkarte-rahmen") && !!document.getElementById("seiten-info"));
  ok(gebOk, "Desktop Gebäude: gerahmt (keine Vollbild-Szene) + Seitenkopf-ⓘ");
  await page.screenshot({ path: path.join(OUT, "gebaeude-desktop-rahmen.png") });

  // 2. Werft T3 partially locked (tarp overlay + locked T4/T5 tabs)
  await go("#werft", "werft");
  const werftInfo = await page.evaluate(() => ({
    tier: document.querySelector("#werft-hangar")?.getAttribute("data-tier"),
    planes: document.querySelectorAll("#werft-hangar .wh-plane").length,
    lockedTabs: document.querySelectorAll("#werft-hangar-tabs .knopf.gesperrt[disabled]").length,
    kopfInfo: !!document.getElementById("seiten-info"),
  }));
  ok(werftInfo.tier === "t3" && werftInfo.planes >= 1 && werftInfo.lockedTabs >= 1 && werftInfo.kopfInfo,
    `Desktop Werft T3: tier=${werftInfo.tier}, planen=${werftInfo.planes}, lockedTabs=${werftInfo.lockedTabs}`);
  await page.locator("#werft-hangar").screenshot({ path: path.join(OUT, "werft-t3-gesperrt-desktop.png") });

  // 3. Verteidigung D1 partially locked (tarp overlay + locked D2/S tabs, no simulator)
  await go("#verteidigung", "verteidigung");
  const vertD1 = await page.evaluate(() => ({
    tier: document.querySelector("#vert-hangar")?.getAttribute("data-tier"),
    planes: document.querySelectorAll("#vert-hangar .wh-plane").length,
    lockedTabs: document.querySelectorAll("#vert-hangar-tabs .knopf.gesperrt[disabled]").length,
    sim: !!document.getElementById("sim-box"),
    titel: document.querySelector("#vert-hangar .box-kopf span")?.textContent,
  }));
  ok(vertD1.tier === "d1" && vertD1.planes >= 1 && vertD1.lockedTabs >= 1 && !vertD1.sim && vertD1.titel === "Leichte Verteidigung",
    `Desktop Verteidigung D1 gesperrt: planen=${vertD1.planes}, lockedTabs=${vertD1.lockedTabs}, sim=${vertD1.sim}, titel=${vertD1.titel}`);
  await page.locator("#vert-hangar").screenshot({ path: path.join(OUT, "vert-d1-gesperrt-desktop.png") });

  // 4. Verteidigung D2 open (unlock via Master to capture new D2 image & coords cleanly)
  await page.click("#knopf-master");
  await sleep(300);
  await page.click('#vert-hangar-tabs button[data-tier="d2"]');
  await sleep(400);
  const vertD2 = await page.evaluate(() => document.querySelector("#vert-hangar")?.getAttribute("data-tier"));
  ok(vertD2 === "d2", "Desktop Verteidigung D2 (Master) geöffnet");
  await page.locator("#vert-hangar").screenshot({ path: path.join(OUT, "vert-d2-desktop.png") });

  // 5. Flotte PC Konzept A (2-Spalten)
  await go("#flotte", "flotte");
  const flPc = await page.evaluate(() => {
    const g = document.querySelector(".send-gitter");
    const cs = g ? getComputedStyle(g) : null;
    return { cols: cs ? cs.gridTemplateColumns.split(" ").length : 0, filter: document.querySelectorAll(".send-filter button").length, mobilBar: getComputedStyle(document.getElementById("send-leiste-mobil")).display };
  });
  ok(flPc.cols === 2 && flPc.filter === 4 && flPc.mobilBar === "none", `Desktop Flotte Konzept A: cols=${flPc.cols}, filter=${flPc.filter}`);
  await page.locator("#send-box").screenshot({ path: path.join(OUT, "flotte-pc-konzept-a.png") });

  // 6. Test Seitenkopf-ⓘ modal opens cleanly
  await page.click("#seiten-info");
  await sleep(250);
  const infoOpen = await page.evaluate(() => !document.getElementById("infofenster").hidden);
  ok(infoOpen, "Desktop Seitenkopf-ⓘ Modal öffnet sich");

  ok(errs.length === 0, "Desktop 0 Konsolen-/Seitenfehler" + (errs.length ? " (" + errs.join("; ") + ")" : ""));
  await ctx.close();
}

async function runMobile(browser) {
  console.log("\n== Mobile 390×844 ==");
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, locale: "de-DE", timezoneId: "Europe/Vienna" });
  await ctx.addInitScript(() => { try { localStorage.setItem("sternenspiel-tutorial-aus", "1"); } catch (e) {} });
  const page = await ctx.newPage(), errs = [];
  page.on("pageerror", (e) => errs.push("pageerror: " + e.message));
  page.on("console", (m) => { if (m.type() === "error") errs.push("console: " + m.text()); });

  await setupPlayer(page, () => {
    const k = Object.keys(localStorage).find((x) => x.startsWith("sternenspiel_spielstand_p_"));
    const z = JSON.parse(localStorage.getItem(k));
    const p = z.planeten[0];
    p.gebaeude.metallmine = 4; p.gebaeude.siliziummine = 3; p.gebaeude.bohrstation = 2; p.gebaeude.solarfarm = 5;
    p.gebaeude.forschungseinrichtung = 2; p.gebaeude.werft = 2; p.gebaeude.verteidigungswerft = 2; p.gebaeude.raumflughafen = 1;
    p.startplaetze[0].stufe = 2;
    p.rohstoffe = { metall: 50000, silizium: 40000, rohoel: 30000 };
    p.schiffe = { kleine_drohne: 8, kleiner_frachter: 4, spionagesonde: 3 };
    localStorage.setItem(k, JSON.stringify(z));
  });

  const go = async (h, s) => { await page.evaluate((x) => { location.hash = x; const m = document.getElementById("meldung"); if (m) m.className = "meldung"; }, h); await page.waitForSelector(`#inhalt[data-seite="${s}"]`); await sleep(350); await page.evaluate(() => { const m = document.getElementById("meldung"); if (m) m.className = "meldung"; }); };

  // 1. Gebäude Mobile Produktion (Kombi B+A, no duplicate desktop list)
  await go("#gebaeude/produktion", "gebaeude");
  const gbProd = await page.evaluate(() => ({
    mobilVis: getComputedStyle(document.getElementById("gebaeude-mobil")).display !== "none",
    deskVis: getComputedStyle(document.querySelector(".gb-desktop")).display !== "none",
    cards: document.querySelectorAll("#gebaeude-mobil .gb-karte").length,
    badges: document.querySelectorAll("#gebaeude-mobil .gb-badge").length,
  }));
  ok(gbProd.mobilVis && !gbProd.deskVis && gbProd.cards === 8 && gbProd.badges === 8,
    `Mobile Gebäude Produktion: mobil=${gbProd.mobilVis}, desk=${gbProd.deskVis}, cards=${gbProd.cards}`);
  await page.screenshot({ path: path.join(OUT, "gebaeude-handy-produktion.png"), fullPage: false });

  // 2. Gebäude Mobile Anlagen
  await go("#gebaeude/anlagen", "gebaeude");
  const gbAnl = await page.evaluate(() => document.querySelectorAll("#gebaeude-mobil .gb-karte").length);
  ok(gbAnl === 5, `Mobile Gebäude Anlagen: cards=${gbAnl}`);
  await page.screenshot({ path: path.join(OUT, "gebaeude-handy-anlagen.png"), fullPage: false });

  // 3. Flotte Mobile Akkordeon + fixe Startleiste
  await go("#flotte", "flotte");
  const flMob = await page.evaluate(() => ({
    steps: document.querySelectorAll(".send-block").length,
    barVis: getComputedStyle(document.getElementById("send-leiste-mobil")).display !== "none",
  }));
  ok(flMob.steps === 3 && flMob.barVis, `Mobile Flotte Akkordeon: steps=${flMob.steps}, barVis=${flMob.barVis}`);
  await page.screenshot({ path: path.join(OUT, "flotte-handy-akkordeon.png"), fullPage: false });

  // 4. Weltraum Mobile inline navigation in Sonnensystem header
  await go("#weltraum", "weltraum");
  const wrMob = await page.evaluate(() => ({
    inBox: !!document.querySelector("#wr-system-box #wr-navigation"),
    sekBtns: !!document.getElementById("wr-sek-zurueck") && !!document.getElementById("wr-sek-vor"),
    sysBtns: !!document.getElementById("wr-zurueck") && !!document.getElementById("wr-vor"),
  }));
  ok(wrMob.inBox && wrMob.sekBtns && wrMob.sysBtns, "Mobile Weltraum: Inline-Navigation im Sonnensystem-Kopf");
  await page.screenshot({ path: path.join(OUT, "weltraum-handy-nav.png"), fullPage: false });

  // 5. Übersicht & Missionen am Handy eingeklappt
  await go("#uebersicht", "uebersicht");
  ok(await page.evaluate(() => !document.getElementById("ue-details").open), "Mobile Übersicht: Details & Spielstand eingeklappt");
  await go("#missionen", "missionen");
  ok(await page.evaluate(() => !document.getElementById("tutorial-box").open && !document.getElementById("mission-liste").open), "Mobile Missionen: Tutorial & Alle Missionen eingeklappt");

  ok(errs.length === 0, "Mobile 0 Konsolen-/Seitenfehler" + (errs.length ? " (" + errs.join("; ") + ")" : ""));
  await ctx.close();
}

(async () => {
  const browser = await chromium.launch({ executablePath: CHROME, headless: true });
  try {
    await runDesktop(browser);
    await runMobile(browser);
  } finally {
    await browser.close();
  }
  console.log(`\nErgebnis: ${total - fail}/${total} bestanden, ${fail} fehlgeschlagen.`);
  process.exit(fail ? 1 : 0);
})();
