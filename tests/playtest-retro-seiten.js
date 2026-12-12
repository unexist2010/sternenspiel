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

const masterAus = (page) => page.evaluate(() => { const z = window.SS.app.zustand; z.forschung = z.forschung || {}; window.SS.DATEN.forschung.forEach((f) => { z.forschung[f.id] = Math.max(z.forschung[f.id] || 0, 6); }); z.planeten[0].gebaeude.werft = Math.max(z.planeten[0].gebaeude.werft || 0, 6); z.planeten[0].gebaeude.forschungseinrichtung = Math.max(z.planeten[0].gebaeude.forschungseinrichtung || 0, 6); if (window.SS.kern.bau.istMaster(z)) window.SS.kern.bau.masterSetzen(z, false, Date.now()); window.SS.app.route(true); });
PRUEF.forschung = async (page, ok, shot, geheZu) => {
  await geheZu("#forschung", "forschung"); await masterAus(page); await sleep(300);
  ok(await page.evaluate(() => document.body.classList.contains("retro-an")), "Forschung im Retro-Rahmen " + await page.evaluate(() => document.body.className + " " + location.hash + " " + localStorage.getItem("sternenspiel-ansicht")));
  ok(await page.isVisible("#forschung-box") && await page.locator("#retro-forschung [data-gruppe]").count() > 0 && await page.locator("#retro-forschung .forschung-kachel").count() > 0, "Forschung: Auftrag-Kasten, Gruppen, Forschungen (Tutorial-Ziele vorhanden)");
  const k = page.locator('#retro-forschung button[data-aktion="forschen"]:not([disabled])').first();
  ok(await k.count() === 1, "Forschen-Knopf aktiv");
  await k.click(); await sleep(400);
  ok(await page.evaluate(() => !!window.SS.app.zustand.forschungsauftrag), "Forschung gestartet");
  await shot("forschung", true);
  await page.click('#retro-forschung [data-aktion="forschung-abbrechen"]'); await sleep(300); if (await page.isVisible("#dialog")) { await page.click("#dialog-ok"); await sleep(300); }
  ok(await page.evaluate(() => !window.SS.app.zustand.forschungsauftrag), "Forschung abgebrochen");
};
PRUEF.werft = async (page, ok, shot, geheZu) => {
  await geheZu("#werft", "werft"); await masterAus(page); await sleep(300);
  ok(await page.locator('#retro-werft button[data-aktion="schiff-bauen"]:not([disabled])').count() > 0, "Werft: mindestens ein Bauen-Knopf aktiv " + await page.evaluate(() => [...document.querySelectorAll("#retro-werft .grund")].map((g) => g.textContent).slice(0, 3).join(" / ")));
  ok(await page.evaluate(() => document.body.classList.contains("retro-an")) && await page.isVisible("#werft-info"), "Werft im Retro-Rahmen (Tutorial-Ziel #werft-info)");
  const vor = await page.evaluate(() => (window.SS.app.zustand.planeten[0].werftauftraege || []).length);
  await page.locator('#retro-werft button[data-aktion="schiff-bauen"]:not([disabled])').first().click(); await sleep(400);
  ok(await page.evaluate((v) => (window.SS.app.zustand.planeten[0].werftauftraege || []).length === v + 1, vor), "Schiff in Auftrag gegeben");
  await shot("werft", true);
  await page.locator('#retro-werft [data-aktion="werft-abbrechen"]').last().click(); await sleep(300); if (await page.isVisible("#dialog")) { await page.click("#dialog-ok"); await sleep(300); }
  ok(await page.evaluate((v) => (window.SS.app.zustand.planeten[0].werftauftraege || []).length === v, vor), "Werft-Auftrag abgebrochen");
};
PRUEF.verteidigung = async (page, ok, shot, geheZu) => {
  await geheZu("#verteidigung", "verteidigung"); await masterAus(page); await sleep(300);
  ok(await page.locator('#retro-verteidigung button[data-aktion="def-bauen"]:not([disabled])').count() > 0, "Verteidigung: mindestens ein Bauen-Knopf aktiv");
  ok(await page.evaluate(() => document.body.classList.contains("retro-an")), "Verteidigung im Retro-Rahmen");
  const vor = await page.evaluate(() => (window.SS.app.zustand.planeten[0].verteidigungsauftraege || []).length);
  await page.locator('#retro-verteidigung button[data-aktion="def-bauen"]:not([disabled])').first().click(); await sleep(400);
  ok(await page.evaluate((v) => (window.SS.app.zustand.planeten[0].verteidigungsauftraege || []).length === v + 1, vor), "Verteidigung in Auftrag gegeben");
  await shot("verteidigung", true);
  await page.locator('#retro-verteidigung [data-aktion="def-abbrechen"]').last().click(); await sleep(300); if (await page.isVisible("#dialog")) { await page.click("#dialog-ok"); await sleep(300); }
  ok(await page.evaluate((v) => (window.SS.app.zustand.planeten[0].verteidigungsauftraege || []).length === v, vor), "Verteidigungs-Auftrag abgebrochen");
};

PRUEF.weltraum = async (page, ok, shot, geheZu) => {
  await geheZu("#weltraum", "weltraum"); await masterAus(page); await sleep(300);
  ok(await page.evaluate(() => document.body.classList.contains("retro-an") && !document.body.classList.contains("vollbild-karte")) && await page.isVisible("#wr-tabelle"), "Weltraum im Retro-Rahmen als Systemtabelle");
  // System mit KI-Gegner suchen und Spionage schicken
  const sys = await page.evaluate(() => { const z = window.SS.app.zustand, n = window.SS.kern.ki.npcs(z)[0]; return n && n.koordinaten ? n.koordinaten.system : null; });
  if (sys) await geheZu("#weltraum/system/" + sys, "weltraum");
  await shot("weltraum");
  const vor = await page.evaluate(() => (window.SS.app.zustand.flotten || []).length);
  const k = page.locator('#retro-weltraum [data-aktion="wr-spionage"]').first();
  ok(await k.count() === 1, "Spionage-Knopf in der Tabelle (Tutorial-Ziel)");
  if (await k.count()) { await k.click(); await sleep(500); }
  ok(await page.evaluate((v) => (window.SS.app.zustand.flotten || []).length === v + 1, vor), "Spionage aus dem Weltraum sendet eine Sonde · " + await page.textContent("#meldung"));
};
PRUEF.flotte = async (page, ok, shot, geheZu) => {
  await geheZu("#flotte", "flotte"); await masterAus(page); await sleep(300);
  ok(await page.evaluate(() => document.body.classList.contains("retro-an")) && await page.isVisible("#senden"), "Flotte im Retro-Rahmen mit Sendeformular (#senden)");
  ok(await page.locator("#retro-flotte #box-unterwegs").count() === 1, "Flotten unterwegs sichtbar (Ersatz für die Flottenleiste)");
  await shot("flotte", true);
  // Transport zur Kolonie: 1 Schiff, Ziel = 2. Planet
  const ziel = await page.evaluate(() => { const z = window.SS.app.zustand; return z.planeten[1] ? window.SS.DATEN.weltraum.koordinatenText(window.SS.kern.flotte.herkunftKoord(z, z.planeten[1])) : null; });
  if (ziel) {
    await geheZu("#flotte/senden/transportieren/" + ziel, "flotte");
    const inp = page.locator('#inhalt input[data-send-menge]').first();
    await inp.fill("1"); await inp.dispatchEvent("input"); await sleep(200);
    const vor = await page.evaluate(() => (window.SS.app.zustand.flotten || []).length);
    await page.locator('#inhalt [data-aktion="send-los"]').first().click(); await sleep(500);
    ok(await page.evaluate((v) => (window.SS.app.zustand.flotten || []).length === v + 1, vor), "Flotte senden (Transport zur Kolonie) funktioniert · " + await page.textContent("#meldung"));
  } else ok(true, "keine Kolonie – Senden übersprungen");
};
PRUEF.nachrichten = async (page, ok, shot, geheZu) => {
  const nid = await page.evaluate(() => { const z = window.SS.app.zustand, KI = window.SS.kern.ki; KI.tick(z, Date.now()); const n = KI.npcs(z, "pirat")[0] || KI.npcs(z)[0]; window.SS.kern.testphase.spionage(z, n, Date.now(), z.planeten[0]);
    const m = z.nachrichten.find((x) => x.kat === "spionage"), d = 7 * 3600000; m.zeit -= d; if (m.daten) m.daten.zeit -= d; return m.id; });
  await geheZu("#nachrichten/spionage", "nachrichten");
  ok(await page.evaluate(() => document.body.classList.contains("retro-an")), "Nachrichten im Retro-Rahmen");
  ok(/\(veraltet\)/.test(await page.textContent("#retro-nachrichten")), "Liste: alter Spionagebericht mit „(veraltet)“");
  await shot("nachrichten");
  await geheZu("#nachrichten/spionage/" + nid, "nachrichten");
  ok(/\(veraltet\)/.test(await page.textContent("#nachricht-detail")), "Bericht: „(veraltet)“ im Detail");
  await shot("nachrichten-bericht", true);
  await page.click('#nachricht-loeschen'); await sleep(400);
  ok(await page.evaluate((id) => !window.SS.app.zustand.nachrichten.some((x) => x.id === id), nid), "Nachricht löschen funktioniert");
};
PRUEF.missionen = async (page, ok, shot, geheZu) => {
  await geheZu("#missionen", "missionen");
  ok(await page.evaluate(() => document.body.classList.contains("retro-an")) && (await page.textContent("#retro-missionen")).length > 100, "Missionen im Retro-Rahmen");
  await shot("missionen", true);
};
PRUEF.rangliste = async (page, ok, shot, geheZu) => {
  await geheZu("#rangliste", "rangliste");
  ok(await page.evaluate(() => document.body.classList.contains("retro-an")) && await page.locator("#retro-rangliste table tr").count() > 3, "Rangliste im Retro-Rahmen mit Tabelle");
  await shot("rangliste", true);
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
