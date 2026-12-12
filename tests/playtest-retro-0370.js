// Browser-Playtest 0.37.0 (Sandro pt169u): Retro-Ansicht Stufe 1 – Umschalter in beiden Übersichten, Retro-Rahmen, Retro-Übersicht, Einstellungen, Tutorial.
// Aufruf:  node tests/playtest-retro-0370.js                  → file:// (ohne Server)
//          LIVE_URL=https://unexist2010.github.io/sternenspiel/ node tests/playtest-retro-0370.js
//          PLAYTEST_BROWSER=firefox node tests/playtest-retro-0370.js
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

async function kontext(browser, g, tutorialAus) {
  const ctx = await browser.newContext({ viewport: g.viewport, hasTouch: g.hasTouch, deviceScaleFactor: g.deviceScaleFactor, isMobile: g.isMobile, locale: "de-DE", timezoneId: "Europe/Vienna" });
  if (tutorialAus) await ctx.addInitScript(() => { try { localStorage.setItem("sternenspiel-tutorial-aus", "1"); } catch (e) { /* about:blank */ } });
  const page = await ctx.newPage(), fehler = [];
  page.on("pageerror", (e) => fehler.push("pageerror: " + e.message));
  page.on("console", (m) => { if (m.type() === "error") fehler.push("console.error: " + m.text()); });
  page.on("request", (r) => { if (!r.url().startsWith(BASIS) && !r.url().startsWith("data:")) fehler.push("externe Anfrage: " + r.url()); });
  return { ctx, page, fehler };
}

async function lauf(browser, g) {
  console.log(`\n== ${g.name} ${g.viewport.width}×${g.viewport.height} ==`);
  const handy = g.name === "handy", suf = (handy ? "-handy" : "-desktop") + "-v0370.png";
  const { ctx, page, fehler } = await kontext(browser, g, true);
  const shot = async (n, voll) => { await page.evaluate(() => { document.getElementById("meldung").className = "meldung"; window.scrollTo(0, 0); }); await sleep(350); await page.screenshot({ path: path.join(OUT, "retro-" + n + suf), fullPage: !!voll }); };
  const geheZu = async (hash, seite) => { await page.evaluate((h) => { location.hash = h; }, hash); await page.waitForSelector(`#inhalt[data-seite="${seite}"]`); await sleep(350); };
  await page.goto(URL_); await page.evaluate(() => { localStorage.clear(); localStorage.setItem("sternenspiel-tutorial-aus", "1"); }); await page.reload();
  await page.fill("#eingabe-name", "Sandro"); await page.click("#knopf-neues-spiel");
  await page.waitForSelector('#inhalt[data-seite="uebersicht"]');
  if (await page.isVisible("#dialog")) await page.click("#dialog-ok");
  await geheZu("#flotte", "flotte"); await page.click("#knopf-testphase"); await page.click("#dialog-ok"); await sleep(400);
  // eine Spionagesonde unterwegs (Ereignis in der Übersicht)
  await page.evaluate(() => { const z = window.SS.app.zustand; z.flotten = z.flotten || []; z.flotten.push({ id: "pt-f1", mission: "spionieren", phase: "hin", start: Date.now() - 5000, ankunft: Date.now() + 102000, ziel: { sektor: 1, system: 5, planet: 7 }, zielName: "Piratennest", anzahl: 1, schiffe: {} }); });
  await geheZu("#uebersicht", "uebersicht");
  // 1) Grafik-Übersicht: Umschalter sichtbar
  ok(await page.isVisible(".ue-szene .ue-ansicht"), "Grafik-Übersicht: Umschalter sichtbar");
  ok(await page.evaluate(() => !document.body.classList.contains("retro-an")), "Standard = Grafik-Ansicht");
  const lage = await page.evaluate(() => { const a = document.querySelector(".ue-ansicht").getBoundingClientRect(), m = document.querySelector(".ue-mehr").getBoundingClientRect(), k = document.querySelector(".ue-leiste").getBoundingClientRect(); return { a: a.toJSON(), m: m.toJSON(), k: k.toJSON() }; });
  if (handy) ok(lage.a.bottom <= lage.k.top + 2, "Handy: Umschalter als eigene Zeile oben (über der Planetenleiste)");
  else ok(lage.a.bottom <= lage.m.top + 2 && lage.a.right > g.viewport.width - 40, "Desktop: Umschalter unten rechts über „Details & Spielstand“");
  await shot("umschalter-grafik");
  // 2) Umschalten auf Retro
  await page.click('.ue-ansicht [data-wert="retro"]'); await sleep(400);
  ok(await page.evaluate(() => document.body.classList.contains("retro-an")), "Klick → Retro-Ansicht aktiv");
  ok(await page.evaluate(() => localStorage.getItem("sternenspiel-ansicht")) === "retro", "Wahl gespeichert (localStorage)");
  ok(await page.isVisible("#retro-menue") && await page.isVisible("#retro-kopf") && !(await page.isVisible("#hauptleiste")), "Retro-Rahmen sichtbar, Symbolleiste versteckt");
  ok(await page.locator("#retro-menue .rm-blk").count() === 3, "Menü in drei Blöcken");
  ok(await page.isVisible("#retro-uebersicht .retro-schalter"), "Retro-Übersicht: Umschalter unter der Tabelle");
  const uhr1 = await page.textContent('[data-live="retro-uhr"]'), m1 = await page.textContent('[data-live="retro-bestand:metall"]');
  const f1 = await page.textContent('[data-live="flug-rest:pt-f1"]');
  await sleep(2300);
  const uhr2 = await page.textContent('[data-live="retro-uhr"]'), f2 = await page.textContent('[data-live="flug-rest:pt-f1"]');
  ok(uhr1 !== uhr2 && /\d\d:\d\d:\d\d$/.test(uhr2), "Serverzeit läuft live (" + uhr2 + ")");
  ok(f1 !== f2, "Ereignis-Countdown läuft (" + f1 + " → " + f2 + ")");
  ok(/\d/.test(m1), "Rohstoffe im Kopf (Metall " + m1 + ")");
  ok(await page.textContent("#retro-uebersicht").then((t) => /Piratennest/.test(t)), "Ereignis Spionage → Piratennest angezeigt");
  await shot("uebersicht", true);
  // 3) Neu laden → bleibt Retro
  await page.reload(); await page.waitForSelector(".profil-liste [data-aktion=\"spielen\"]"); await page.click(".profil-liste [data-aktion=\"spielen\"]");
  await page.waitForSelector('#inhalt[data-seite="uebersicht"]'); await sleep(400);
  ok(await page.evaluate(() => document.body.classList.contains("retro-an")), "nach Neuladen weiterhin Retro-Ansicht");
  // 4) Planetenwahl
  const anz = await page.locator("#retro-planet option").count();
  if (anz > 1) {
    const vorher = await page.evaluate(() => window.SS.app.zustand.aktiverPlanet || window.SS.app.zustand.planeten[0].id);
    const ziel = await page.evaluate(() => window.SS.app.zustand.planeten[1].id);
    await page.selectOption("#retro-planet", ziel); await sleep(400);
    ok(await page.evaluate(() => window.SS.app.zustand.aktiverPlanet) === ziel && ziel !== vorher, "Planetenwahl im Kopf wechselt den Planeten");
    await page.click(`#retro-uebersicht a[data-planet="${vorher}"]`); await sleep(400);
    ok(await page.evaluate(() => window.SS.app.zustand.aktiverPlanet) === vorher, "Klick auf Kolonie-Zelle wechselt zurück");
  } else ok(true, "nur ein Planet – Planetenwahl übersprungen");
  // 5) Noch nicht umgestellte Seite → Grafik-Seite, zurück → Retro
  const offen = await page.evaluate(() => ["gebaeude", "forschung", "werft", "verteidigung", "flotte", "weltraum", "nachrichten", "missionen", "rangliste"].find((id) => !window.SS.ui.ansicht.hatRetro(id)) || null);
  if (offen) {
    await page.click(`#retro-menue a[data-seite="${offen}"]`); await page.waitForSelector(`#inhalt[data-seite="${offen}"]`); await sleep(400);
    ok(await page.evaluate(() => !document.body.classList.contains("retro-an")) && await page.isVisible("#hauptleiste"), offen + " (noch nicht umgestellt) → normale Grafik-Seite");
    await page.click('#menue-liste a[data-seite="uebersicht"]'); await page.waitForSelector('#inhalt[data-seite="uebersicht"]'); await sleep(400);
  } else {
    await page.click('#retro-menue a[data-seite="gebaeude"]'); await page.waitForSelector('#inhalt[data-seite="gebaeude"]'); await sleep(400);
    ok(await page.evaluate(() => document.body.classList.contains("retro-an")), "alle Seiten umgestellt – Gebäude im Retro-Rahmen");
    await page.click('#retro-menue a[data-seite="uebersicht"]'); await page.waitForSelector('#inhalt[data-seite="uebersicht"]'); await sleep(400);
  }
  ok(await page.evaluate(() => document.body.classList.contains("retro-an")), "zurück zur Übersicht → wieder Retro");
  // 6) Einstellungen + Speichern
  await page.click('#retro-menue a[data-retro="einstellungen"]'); await sleep(500);
  ok(await page.isVisible("#retro-einstellungen") && await page.isVisible('#retro-einstellungen [data-aktion="laden"]'), "Einstellungen: Spielstand-Knöpfe");
  await shot("einstellungen");
  await page.click('#retro-menue [data-aktion="speichern"]'); await sleep(300);
  ok(/gespeichert/i.test(await page.textContent("#meldung")), "Speichern im Retro-Menü funktioniert");
  const mVor = await page.evaluate(() => window.SS.kern.bau.istMaster(window.SS.app.zustand));
  await page.click('#retro-einstellungen [data-aktion="retro-master"]'); await sleep(400);
  const mNach = await page.evaluate(() => window.SS.kern.bau.istMaster(window.SS.app.zustand));
  ok(mNach === !mVor && (await page.isVisible(".rk-master")) === mNach, "Master-Modus in den Einstellungen umschaltbar (Hinweis „MASTER an“ im Kopf)");
  await page.click('#retro-einstellungen [data-aktion="retro-master"]'); await sleep(400);
  // 7) Zurück zur Grafik-Ansicht über den Umschalter der Retro-Übersicht
  await page.click('#retro-menue a[data-seite="uebersicht"]'); await sleep(400);
  await page.click('#retro-uebersicht .retro-schalter [data-wert="standard"]'); await sleep(500);
  ok(await page.evaluate(() => !document.body.classList.contains("retro-an") && localStorage.getItem("sternenspiel-ansicht") === "standard") && await page.isVisible(".ue-szene"), "Retro-Umschalter → zurück zur Grafik-Ansicht");
  ok(fehler.length === 0, "keine Konsolenfehler " + fehler.slice(0, 3).join(" | "));
  await ctx.close();

  // 8) Tutorial in der Retro-Ansicht (neuer Spieler, Tutorial an)
  const t = await kontext(browser, g, false);
  await t.page.goto(URL_); await t.page.evaluate(() => { localStorage.clear(); localStorage.setItem("sternenspiel-ansicht", "retro"); }); await t.page.reload();
  await t.page.fill("#eingabe-name", "Tutti"); await t.page.click("#knopf-neues-spiel");
  await t.page.waitForSelector('#inhalt[data-seite="uebersicht"]'); await sleep(800);
  if (await t.page.isVisible("#dialog")) { await t.page.click("#dialog-ok"); await sleep(500); }
  ok(await t.page.evaluate(() => document.body.classList.contains("retro-an")), "Tutorial-Test: Spiel startet in Retro");
  ok(await t.page.isVisible("#tut-popup"), "Tutorial-Pop-up sichtbar");
  // bis ein Menüziel markiert ist weiterklicken (max. 4 Schritte)
  let ziel = false;
  for (let i = 0; i < 5 && !ziel; i++) {
    ziel = await t.page.evaluate(() => !!document.querySelector("#retro-menue .tut-ziel, #retro-res.tut-fokus"));
    if (!ziel) { const w = t.page.locator('#tut-popup [data-tut="weiter"]'); if (await w.count()) { await w.click(); await sleep(500); } }
  }
  ok(ziel, "Tutorial markiert Ziele im Retro-Rahmen (Menü/Rohstoffe)");
  await t.page.evaluate(() => { document.getElementById("meldung").className = "meldung"; window.scrollTo(0, 0); }); await sleep(300);
  await t.page.screenshot({ path: path.join(OUT, "retro-tutorial" + suf) });
  ok(t.fehler.length === 0, "Tutorial-Test: keine Konsolenfehler " + t.fehler.slice(0, 3).join(" | "));
  await t.ctx.close();
}

(async () => {
  const browser = await chromium.launch({ executablePath: CHROME, headless: true });
  for (const g of GERAETE) await lauf(browser, g);
  await browser.close();
  console.log(`\n${pruefungen - fehlschlaege}/${pruefungen} OK`); process.exit(fehlschlaege ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
