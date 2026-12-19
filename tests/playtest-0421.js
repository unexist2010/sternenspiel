#!/usr/bin/env node
"use strict";
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");

function ladePlaywright() {
  const kandidaten = [process.env.PLAYWRIGHT_CORE, "playwright-core", "playwright"].filter(Boolean);
  const pnpm = "/usr/local/lib/pnpm/5/.pnpm";
  if (fs.existsSync(pnpm)) for (const d of fs.readdirSync(pnpm).filter((d) => d.startsWith("playwright-core@")).sort().reverse()) kandidaten.push(path.join(pnpm, d, "node_modules/playwright-core"));
  for (const k of kandidaten) { try { return require(k); } catch (e) { /* */ } }
  throw new Error("playwright-core nicht gefunden");
}
const { chromium } = ladePlaywright();

const ROOT = path.resolve(__dirname, "..");
const SHOTS = process.env.SHOTS || "/workspace/sternenspiel-live-screenshots/release-0421";
fs.mkdirSync(SHOTS, { recursive: true });

const MIME = {
  ".html": "text/html; charset=utf-8", ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8", ".webp": "image/webp", ".png": "image/png",
  ".svg": "image/svg+xml", ".json": "application/json", ".ico": "image/x-icon"
};

function startServer() {
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      const clean = decodeURIComponent((req.url || "/").split("?")[0]);
      let fp = path.join(ROOT, clean === "/" ? "index.html" : clean);
      if (!fp.startsWith(ROOT) || !fs.existsSync(fp) || fs.statSync(fp).isDirectory()) {
        res.writeHead(404); res.end("404"); return;
      }
      res.writeHead(200, { "Content-Type": MIME[path.extname(fp)] || "application/octet-stream" });
      fs.createReadStream(fp).pipe(res);
    });
    srv.listen(0, "127.0.0.1", () => resolve(srv));
  });
}

async function waitImgs(page) {
  await page.evaluate(async () => {
    const imgs = Array.from(document.querySelectorAll("img"));
    await Promise.all(imgs.map((img) => img.complete ? Promise.resolve() : new Promise((r) => { img.onload = r; img.onerror = r; })));
  });
  await page.waitForTimeout(150);
}

async function initGame(page, baseUrl) {
  await page.goto(baseUrl, { waitUntil: "networkidle" });
  await page.waitForSelector("#eingabe-name");
  await page.fill("#eingabe-name", "Tester0421");
  await page.click("#knopf-neues-spiel");
  await page.waitForSelector("#bildschirm-spiel.aktiv");
  await page.waitForTimeout(250);
}


async function unlockUnit(page, kind, id) {
  await page.evaluate(() => { const b = document.getElementById("knopf-spieler-wechseln"); if (b) b.click(); });
  await page.waitForSelector("#bildschirm-start.aktiv");
  await page.evaluate(({ kind, id }) => {
    const k = Object.keys(localStorage).find((x) => x.startsWith("sternenspiel_spielstand_p_"));
    const z = JSON.parse(localStorage.getItem(k));
    const p = z.planeten[0];
    const u = kind === "ship" ? SS.DATEN.schiffNachId(id) : SS.DATEN.verteidigungNachId(id);
    p.gebaeude.werft = 1;
    p.gebaeude.verteidigungswerft = 1;
    z.forschung = {};
    if (u && u.vor) {
      if (u.vor.werft) p.gebaeude.werft = u.vor.werft;
      if (u.vor.verteidigungswerft) p.gebaeude.verteidigungswerft = u.vor.verteidigungswerft;
      if (u.vor.gebaeude) Object.keys(u.vor.gebaeude).forEach((g) => { p.gebaeude[g] = u.vor.gebaeude[g]; });
      if (Array.isArray(u.vor.forschung)) u.vor.forschung.forEach((f) => { z.forschung[f.id] = f.stufe; });
    }
    localStorage.setItem(k, JSON.stringify(z));
  }, { kind, id });
  await page.waitForSelector("#profil-liste button");
  await page.click("#profil-liste button.primaer, #profil-liste button");
  await page.waitForSelector("#bildschirm-spiel.aktiv");
  await page.waitForTimeout(200);
}

async function mutateSave(page, fn) {
  await page.evaluate(() => { const b = document.getElementById("knopf-spieler-wechseln"); if (b) b.click(); });
  await page.waitForSelector("#bildschirm-start.aktiv");
  await page.evaluate((fnStr) => {
    const k = Object.keys(localStorage).find((x) => x.startsWith("sternenspiel_spielstand_p_"));
    if (!k) throw new Error("Kein Spielstand-Key gefunden");
    const z = JSON.parse(localStorage.getItem(k));
    (new Function("z", fnStr))(z);
    localStorage.setItem(k, JSON.stringify(z));
  }, fn.toString().replace(/^[^{]*\{|\}[^}]*$/g, ""));
  await page.waitForSelector("#profil-liste button");
  await page.click("#profil-liste button.primaer, #profil-liste button");
  await page.waitForSelector("#bildschirm-spiel.aktiv");
  await page.waitForTimeout(200);
}

(async () => {
  const srv = await startServer();
  const baseUrl = `http://127.0.0.1:${srv.address().port}/`;
  const browser = await chromium.launch({ executablePath: "/usr/bin/google-chrome", headless: true });
  let pass = 0, fail = 0;
  const ok = (msg, cond) => { if (cond) { pass++; console.log("OK  ", msg); } else { fail++; console.error("FAIL", msg); } };

  try {
    // 1. DESKTOP (1366x768)
    const ctxD = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    await ctxD.addInitScript(() => { try { localStorage.setItem("sternenspiel-tutorial-aus", "1"); } catch (e) {} });
    const page = await ctxD.newPage();
    const errsD = [];
    page.on("console", (m) => { if (m.type() === "error") errsD.push(m.text()); });
    page.on("pageerror", (e) => errsD.push(String(e)));

    await initGame(page, baseUrl);
    await mutateSave(page, (z) => {
      const p = z.planeten[0];
      p.gebaeude.metallmine = 5; p.gebaeude.siliziummine = 4; p.gebaeude.solarfarm = 6;
      p.gebaeude.werft = 2; p.gebaeude.verteidigungswerft = 2; p.gebaeude.forschungseinrichtung = 4;
      p.rohstoffe.metall = 500000; p.rohstoffe.silizium = 400000; p.rohstoffe.rohoel = 300000;
    });

    // A) Gebäude Desktop: Produktion | Anlagen Umschalter oben im Rahmen!
    await page.goto(baseUrl + "#gebaeude", { waitUntil: "networkidle" });
    await page.waitForSelector("#planetenkarte-rahmen .gebaeude-tabs");
    const tabBox = await page.locator("#planetenkarte-rahmen .gebaeude-tabs").boundingBox();
    const mapBox = await page.locator("#planetenkarte-rahmen .kp-karte").boundingBox();
    ok("Desktop Gebäude: Umschalter Produktion|Anlagen sitzt sauber OBEN über der Karte", tabBox && mapBox && tabBox.y + tabBox.height <= mapBox.y + 4);
    await waitImgs(page); await page.screenshot({ path: path.join(SHOTS, "gebaeude-desktop-umschalter.png") });

    // B) Werft T1 partially locked
    await page.goto(baseUrl + "#werft", { waitUntil: "networkidle" });
    await page.waitForSelector(".wh-plane");
    const t1Planen = await page.locator(".wh-plane").evaluateAll((els) => els.map((e) => e.getAttribute("src")));
    ok("Werft T1: individuelle Planen assets/hangar/planen/<id>.webp geladen", t1Planen.length >= 1 && t1Planen.every((s) => s.startsWith("assets/hangar/planen/")));
    await waitImgs(page); await page.screenshot({ path: path.join(SHOTS, "werft-t1-gesperrt-desktop.png") });

    // C) Werft T3 partially locked (only grosser_frachter unlocked -> kreuzer, bomber, schlachtkreuzer wrapped in custom tarps!)
    await unlockUnit(page, "ship", "grosser_frachter");
    await page.goto(baseUrl + "#werft", { waitUntil: "networkidle" });
    await page.locator('[data-aktion="hangar-tier"][data-tier="t3"]').click();
    await page.waitForTimeout(300);
    await waitImgs(page); await page.screenshot({ path: path.join(SHOTS, "werft-t3-gesperrt-desktop.png") });

    // D) Werft T5 partially locked (koloss unlocked -> titan wrapped in custom tarp!)
    await unlockUnit(page, "ship", "koloss");
    await page.goto(baseUrl + "#werft", { waitUntil: "networkidle" });
    await page.locator('[data-aktion="hangar-tier"][data-tier="t5"]').click();
    await page.waitForTimeout(300);
    await waitImgs(page); await page.screenshot({ path: path.join(SHOTS, "werft-t5-gesperrt-desktop.png") });

    // E) Verteidigung D1 partially locked (raketenbatterie unlocked -> laserturm, ionengeschuetz, pulslaser wrapped!)
    await unlockUnit(page, "def", "raketenbatterie");
    await page.goto(baseUrl + "#verteidigung", { waitUntil: "networkidle" });
    await page.waitForSelector(".wh-plane");
    const d1Planen = await page.locator(".wh-plane").evaluateAll((els) => els.map((e) => e.getAttribute("src")));
    ok("Verteidigung D1: individuelle Planen geladen", d1Planen.length >= 2 && d1Planen.every((s) => s.startsWith("assets/hangar/planen/")));
    await waitImgs(page); await page.screenshot({ path: path.join(SHOTS, "vert-d1-gesperrt-desktop.png") });

    // F) Verteidigung D2 partially locked (magnetkanone unlocked -> plasmaturm, antimateriekanone, empwerfer wrapped!)
    await unlockUnit(page, "def", "magnetkanone");
    await page.goto(baseUrl + "#verteidigung", { waitUntil: "networkidle" });
    await page.locator('[data-aktion="vert-hangar-tier"][data-tier="d2"]').click();
    await page.waitForTimeout(300);
    await waitImgs(page); await page.screenshot({ path: path.join(SHOTS, "vert-d2-gesperrt-desktop.png") });

    // G) Verteidigung S partially locked (schildkuppel unlocked -> orbitalplattform, festungsschild wrapped!)
    await unlockUnit(page, "def", "schildkuppel");
    await page.goto(baseUrl + "#verteidigung", { waitUntil: "networkidle" });
    await page.locator('[data-aktion="vert-hangar-tier"][data-tier="s"]').click();
    await page.waitForTimeout(300);
    await waitImgs(page); await page.screenshot({ path: path.join(SHOTS, "vert-s-gesperrt-desktop.png") });

    ok("Desktop 0 Konsolen-/Seitenfehler", errsD.length === 0);
    if (errsD.length) console.error("Desktop errors:", errsD);
    await ctxD.close();

    // 2. MOBILE (390x844)
    const ctxM = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    await ctxM.addInitScript(() => { try { localStorage.setItem("sternenspiel-tutorial-aus", "1"); } catch (e) {} });
    const pm = await ctxM.newPage();
    const errsM = [];
    pm.on("console", (m) => { if (m.type() === "error") errsM.push(m.text()); });
    pm.on("pageerror", (e) => errsM.push(String(e)));

    await initGame(pm, baseUrl);
    await mutateSave(pm, (z) => {
      const p = z.planeten[0];
      p.gebaeude.metallmine = 5; p.gebaeude.siliziummine = 4; p.gebaeude.solarfarm = 6; p.gebaeude.bohrstation = 2;
      p.rohstoffe.metall = 500000; p.rohstoffe.silizium = 400000; p.rohstoffe.rohoel = 300000;
    });

    // H) Mobile Gebäude Produktion
    await pm.goto(baseUrl + "#gebaeude", { waitUntil: "networkidle" });
    await pm.waitForSelector("#gebaeude-mobil");
    const kartenIds = await pm.locator("#gebaeude-mobil .gb-karte").evaluateAll((els) => els.map((e) => e.getAttribute("data-gb-id")));
    ok("Mobile Gebäude Produktion: Ölverbrennung Pos. 4, Kunststoff T1–T3 Pos. 6–8",
      /Ölverbrenn|oelverbrennung/i.test(kartenIds[3] || "") && /Kunststoffwerk T1|kunststoffwerk_t1/i.test(kartenIds[5] || "") && /Kunststoffwerk T2|kunststoffwerk_t2/i.test(kartenIds[6] || "") && /Kunststoffwerk T3|kunststoffwerk_t3/i.test(kartenIds[7] || ""));
    await waitImgs(pm); await pm.screenshot({ path: path.join(SHOTS, "gebaeude-handy-produktion-neu.png"), fullPage: true });

    // I) Mobile Weltraum
    await pm.goto(baseUrl + "#weltraum", { waitUntil: "networkidle" });
    await pm.waitForSelector("#wr-system-box .wr-mobil-nav");
    const hatFenster = await pm.locator("#wr-fenster").count();
    ok("Mobile Weltraum: Nachbarsystem-Vorschläge (#wr-fenster) entfernt", hatFenster === 0);
    await waitImgs(pm); await pm.screenshot({ path: path.join(SHOTS, "weltraum-handy-neu.png") });

    ok("Mobile 0 Konsolen-/Seitenfehler", errsM.length === 0);
    if (errsM.length) console.error("Mobile errors:", errsM);
    await ctxM.close();
  } finally {
    await browser.close();
    srv.close();
  }

  console.log(`\nErgebnis: ${pass}/${pass + fail} bestanden, ${fail} fehlgeschlagen.`);
  process.exit(fail > 0 ? 1 : 0);
})();
