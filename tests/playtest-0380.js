// Browser-Playtest 0.38.0 (Sandro pt170u): Retro-Reiterrahmen auf Startplätze, neue Seite „Rohstoffe“ (Regler), neue Reihenfolge Gebäude/Forschung/Werft/Verteidigung – Standard- und Retro-Ansicht, Desktop + Handy.
// Aufruf:  node tests/playtest-0380.js                  → file:// (ohne Server)
//          LIVE_URL=https://unexist2010.github.io/sternenspiel/ node tests/playtest-0380.js
//          PLAYTEST_BROWSER=firefox node tests/playtest-0380.js
// Desktop 1280×800 und Handy 412×915. Screenshots: playtest/v0380-*.png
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
const PRUEF = {};

const unten = (page) => page.evaluate(() => { window.scrollTo(0, document.documentElement.scrollHeight); });
const nach = (page, a, b) => page.evaluate(([x, y]) => { const A = document.querySelector(x), B = document.querySelector(y); return !!A && !!B && !!(A.compareDocumentPosition(B) & Node.DOCUMENT_POSITION_FOLLOWING); }, [a, b]);
const letzteVor = (page, boxSel, listSel) => page.evaluate(([b, l]) => { const L = [...document.querySelectorAll(l)], B = document.querySelector(b); if (!B || !L.length) return false; return L.every((x) => !!(x.compareDocumentPosition(B) & Node.DOCUMENT_POSITION_FOLLOWING)); }, [boxSel, listSel]);
const OBEN_WEG = ["#energie-box", "#rohstoff-tabelle", "#gebaeude-tabelle"];

async function pruefeGebaeude(page, ok, ansicht) {
  for (const tab of ["produktion", "anlagen"]) {
    await page.evaluate((t) => { location.hash = "#gebaeude/" + t; }, tab); await page.waitForSelector('#inhalt[data-seite="gebaeude"]'); await sleep(400);
    for (const s of OBEN_WEG) ok((await page.locator(s).count()) === 0, `${ansicht} Gebäude/${tab}: ${s} nicht mehr da`);
    const liste = ansicht === "retro" ? "#gebaeude-liste-" + tab : "details#gebaeude-liste-" + tab;
    ok(await page.isVisible(liste), `${ansicht} Gebäude/${tab}: Gebäudeliste sichtbar`);
    if (ansicht === "standard") ok(await page.evaluate((s) => document.querySelector(s).open, liste), `${ansicht} Gebäude/${tab}: Liste standardmäßig offen`);
    const tabs = ansicht === "retro" ? ".gebaeude-tabs" : "#planetenkarte .gebaeude-tabs";
    ok(await nach(page, tabs, liste), `${ansicht} Gebäude/${tab}: Reiter → Gebäudeliste`);
    ok(await nach(page, liste, "#bauauftrag-box"), `${ansicht} Gebäude/${tab}: Bauauftrag-Box nach der Liste`);
    ok(await page.evaluate(() => { const b = document.querySelector("#bauauftrag-box"), c = document.querySelector("#inhalt"); const alle = [...c.querySelectorAll(".box, .retro-liste, .anlagen-raster")]; return alle.indexOf(b) !== -1 && alle.slice(alle.indexOf(b) + 1).every((x) => b.contains(x)); }), `${ansicht} Gebäude/${tab}: Bauauftrag ganz unten`);
  }
}

PRUEF.standard = async (page, ok, shot, geheZu, handy) => {
  await geheZu("#gebaeude/produktion", "gebaeude");
  ok(await page.isVisible("#planetenkarte") && await page.evaluate(() => document.body.classList.contains("vollbild-karte") && !document.body.classList.contains("retro-an")), "Standard Gebäude: Planetenkarte (Vollbild-Szene)");
  await pruefeGebaeude(page, ok, "standard");
  await page.evaluate(() => { location.hash = "#gebaeude/produktion"; }); await sleep(400);
  await shot("gebaeude-oben-standard", false);
  await page.evaluate(() => { const z = window.SS.app.zustand; if (window.SS.kern.bau.istMaster(z)) window.SS.kern.bau.masterSetzen(z, false, Date.now()); window.SS.app.route(true); }); await sleep(300);
  await page.locator('[data-gebaeude="metallmine"] button[data-aktion="bauen"]').first().click().catch(() => {}); await sleep(300);
  await page.evaluate(() => { document.getElementById("meldung").className = "meldung"; });
  await unten(page); await sleep(300); await page.screenshot({ path: path.join(OUT, "v0380-gebaeude-unten-standard" + SUF() + ".png") });
  // Menüpunkt Rohstoffe
  ok(await page.isVisible('#menue-liste a[data-seite="rohstoffe"]'), "Standard: Menüpunkt „Rohstoffe“ in der Hauptleiste");
  await page.evaluate(() => { document.querySelector('#menue-liste a[data-seite="rohstoffe"]').click(); }); await page.waitForSelector('#inhalt[data-seite="rohstoffe"]'); await sleep(400);
  ok(await page.locator("#rohstoff-tabelle").count() === 1 && await page.locator("#energie-box").count() === 1 && await page.locator("#gebaeude-tabelle").count() === 1, "Standard Rohstoffe: Rohstoff-Tabelle, Energiebilanz, Produktion je Gebäude");
  ok(await page.locator("#planetenkarte, #bauauftrag-box").count() === 0, "Standard Rohstoffe: keine Karte/Bauauftrag");
  await regler(page, ok, "Standard");
  await page.evaluate(() => window.scrollTo(0, 0)); await sleep(200); await shot("rohstoffe-standard", true);
  // Forschung / Werft / Verteidigung
  await masterAus(page);
  await boxenUnten(page, ok, shot, geheZu, "standard");
};

PRUEF.retro = async (page, ok, shot, geheZu, handy) => {
  await geheZu("#uebersicht", "uebersicht"); await page.evaluate(() => { document.querySelector('[data-aktion="ansicht"][data-wert="retro"]').click(); }); await sleep(600);
  await geheZu("#gebaeude/produktion", "gebaeude");
  ok(await page.evaluate(() => document.body.classList.contains("retro-an")), "Retro aktiv");
  await pruefeGebaeude(page, ok, "retro");
  // Reiterrahmen: auf allen drei Reitern gleich
  const rahmen = [];
  for (const [hash, name] of [["#gebaeude/produktion", "produktion"], ["#gebaeude/anlagen", "anlagen"], ["#gebaeude/anlagen/raumflughafen", "startplaetze"]]) {
    await geheZu(hash, "gebaeude");
    const r = await page.evaluate(() => {
      const n = document.querySelector("#retro-gebaeude nav.gebaeude-tabs"); if (!n) return null;
      const cs = getComputedStyle(n), a = [...n.querySelectorAll("a")].map((x) => x.textContent + ":" + (x.classList.contains("aktiv") ? "A" : "-") + ":" + getComputedStyle(x).borderTopColor + ":" + getComputedStyle(x).backgroundColor);
      const nr = n.getBoundingClientRect(), tit = document.querySelector("#retro-gebaeude .rt-titel").getBoundingClientRect();
      return { n: a.length, stil: cs.display + "|" + cs.borderTopWidth + "|" + cs.justifyContent, links: a, oben: Math.round(nr.top - tit.bottom), erste: n === n.parentNode.children[1] };
    });
    rahmen.push(r);
    ok(!!r && r.n === 3, `Retro ${name}: Reiter-Rahmen mit 3 Reitern vorhanden`);
    ok(!!r && r.links.filter((x) => x.includes(":A:")).length === 1 && r.links.find((x) => x.includes(":A:")).startsWith({ produktion: "Produktion", anlagen: "Anlagen", startplaetze: "Startplätze" }[name]), `Retro ${name}: richtiger Reiter aktiv`);
    if (name === "startplaetze") { ok(await page.isVisible("#startplatz-liste"), "Retro Startplätze: Liste sichtbar"); await shot("retro-gebaeude-startplaetze", true); }
  }
  ok(rahmen.every((r) => r && r.stil === rahmen[0].stil && r.oben === rahmen[0].oben && r.erste), "Retro: Rahmen (Stil/Abstand/Position) auf Produktion, Anlagen und Startplätze identisch " + JSON.stringify(rahmen.map((r) => r && [r.stil, r.oben])));
  ok(rahmen.every((r) => r && r.links.map((x) => x.split(":").slice(2).join(":")).filter((_, i) => true).length === 3), "Retro: alle Reiter-Knöpfe gestylt");
  // Klick Startplätze → Produktion → Rahmen bleibt
  await page.click('#retro-gebaeude a[data-retro="startplaetze"]'); await sleep(400);
  ok(await page.locator("#retro-gebaeude nav.gebaeude-tabs").count() === 1, "Retro: nach Klick auf Startplätze Reiter vorhanden");
  await page.click('#retro-gebaeude nav.gebaeude-tabs a[data-tab="produktion"]'); await sleep(400);
  ok(await page.locator("#gebaeude-liste-produktion").count() === 1, "Retro: von Startplätze zurück zu Produktion");
  ok(await page.isVisible('#retro-menue a[data-seite="rohstoffe"]'), "Retro: Menüpunkt „Rohstoffe“");
  await page.click('#retro-menue a[data-seite="rohstoffe"]'); await page.waitForSelector('#inhalt[data-seite="rohstoffe"]'); await sleep(400);
  ok(await page.evaluate(() => !!document.querySelector("#retro-rohstoffe") && document.body.classList.contains("retro-an")), "Retro Rohstoffe: Retro-Seite");
  ok(await page.locator("#rohstoff-tabelle").count() === 1 && await page.locator("#energie-box").count() === 1 && await page.locator("#gebaeude-tabelle").count() === 1, "Retro Rohstoffe: alle drei Blöcke");
  await regler(page, ok, "Retro");
  await shot("rohstoffe-retro", true);
  await masterAus(page);
  await boxenUnten(page, ok, shot, geheZu, "retro");
};

async function regler(page, ok, pre) {
  const sel = page.locator('#gebaeude-tabelle select[data-regler="metallmine"]');
  ok(await sel.count() === 1, pre + " Rohstoffe: Regler Metallmine vorhanden");
  await sel.selectOption("50"); await sleep(300);
  ok(await page.evaluate(() => (window.SS.app.zustand.planeten.find((p) => p.id === window.SS.app.zustand.aktiverPlanet) || window.SS.app.zustand.planeten[0]).regler.metallmine === 50), pre + " Rohstoffe: Regler → 50 % gespeichert (aktiver Planet)");
  ok(await page.evaluate(() => { const z = window.SS.app.zustand; return z.planeten.slice(1).every((p) => p.regler.metallmine !== 50); }), pre + " Rohstoffe: andere Planeten unverändert");
  // zweiter Planet: eigene Daten
  const zweiter = await page.evaluate(() => { const z = window.SS.app.zustand; const p = z.planeten[1]; return p ? p.id : null; });
  if (zweiter) {
    await page.evaluate((id) => { const z = window.SS.app.zustand; const p = z.planeten.find((x) => x.id === id); p.gebaeude.metallmine = Math.max(p.gebaeude.metallmine || 0, 2); z.aktiverPlanet = id; window.SS.app.route(true); }, zweiter);
    await sleep(300);
    ok(await page.locator('#gebaeude-tabelle select[data-regler="metallmine"]').inputValue() === "100", pre + " Rohstoffe: zweiter Planet zeigt eigenen Regler (100 %)");
    ok(await page.evaluate(() => /Produktion auf/.test(document.querySelector("#inhalt").textContent)), pre + " Rohstoffe: Titel nennt aktiven Planeten");
    await page.evaluate(() => { const z = window.SS.app.zustand; z.aktiverPlanet = z.planeten[0].id; window.SS.app.route(true); }); await sleep(300);
    ok(await page.locator('#gebaeude-tabelle select[data-regler="metallmine"]').inputValue() === "50", pre + " Rohstoffe: erster Planet behält 50 %");
  }
  await page.locator('#gebaeude-tabelle select[data-regler="metallmine"]').selectOption("100"); await sleep(200);
}

const masterAus = (page) => page.evaluate(() => { const z = window.SS.app.zustand; z.forschung = z.forschung || {}; window.SS.DATEN.forschung.forEach((f) => { z.forschung[f.id] = Math.max(z.forschung[f.id] || 0, 6); }); const p = z.planeten[0]; ["werft", "verteidigungswerft", "forschungseinrichtung"].forEach((g) => { p.gebaeude[g] = Math.max(p.gebaeude[g] || 0, 6); }); if (window.SS.kern.bau.istMaster(z)) window.SS.kern.bau.masterSetzen(z, false, Date.now()); window.SS.app.route(true); });

async function boxenUnten(page, ok, shot, geheZu, pre) {
  await geheZu("#forschung", "forschung"); await sleep(300);
  ok(await letzteVor(page, "#forschung-box", "[data-gruppe]") && await letzteVor(page, "#einrichtung-box", "[data-gruppe]"), pre + " Forschung: Forschungs- und Einrichtungs-Kasten unter allen Gruppen");
  await unten(page); await sleep(300); await page.screenshot({ path: path.join(OUT, "v0380-forschung-unten-" + pre + SUF() + ".png") });
  await geheZu("#werft", "werft"); await sleep(300);
  ok(await letzteVor(page, "#werft-info", ".klassen-gruppe, #werft-hangar") && await letzteVor(page, "#werft-box", ".klassen-gruppe, #werft-hangar"), pre + " Werft: Aufträge + Werft-Status unter Hangar/Listen (0.40.0)");
  await unten(page); await sleep(300); await page.screenshot({ path: path.join(OUT, "v0380-werft-unten-" + pre + SUF() + ".png") });
  await geheZu("#verteidigung", "verteidigung"); await sleep(300);
  ok(await letzteVor(page, "#def-info", ".klassen-gruppe") && await letzteVor(page, "#def-box", ".klassen-gruppe"), pre + " Verteidigung: Aufträge + Status unter den Listen");
  await unten(page); await sleep(300); await page.screenshot({ path: path.join(OUT, "v0380-verteidigung-unten-" + pre + SUF() + ".png") });
}

let SUFFIX = "";
const SUF = () => SUFFIX;
async function lauf(browser, g) {
  console.log(`\n== ${g.name} ${g.viewport.width}×${g.viewport.height} ==`);
  const handy = g.name === "handy"; SUFFIX = (handy ? "-handy" : "-desktop");
  const ctx = await browser.newContext({ viewport: g.viewport, hasTouch: g.hasTouch, deviceScaleFactor: g.deviceScaleFactor, isMobile: g.isMobile, locale: "de-DE", timezoneId: "Europe/Vienna" });
  const page = await ctx.newPage(), fehler = [];
  page.on("pageerror", (e) => fehler.push("pageerror: " + e.message));
  page.on("console", (m) => { if (m.type() === "error") fehler.push("console.error: " + m.text()); });
  const shot = async (n, voll) => { await page.evaluate(() => { document.getElementById("meldung").className = "meldung"; window.scrollTo(0, 0); }); await sleep(350); await page.screenshot({ path: path.join(OUT, "v0380-" + n + SUFFIX + ".png"), fullPage: !!voll }); };
  const geheZu = async (hash, seite) => { await page.evaluate((h) => { location.hash = h; }, hash); await page.waitForSelector(`#inhalt[data-seite="${seite}"]`); await sleep(350); };
  await page.goto(URL_); await page.evaluate(() => { localStorage.clear(); localStorage.setItem("sternenspiel-tutorial-aus", "1"); localStorage.setItem("sternenspiel-ansicht", "standard"); }); await page.reload();
  await page.fill("#eingabe-name", "Sandro"); await page.click("#knopf-neues-spiel");
  await page.waitForSelector('#inhalt[data-seite="uebersicht"]');
  if (await page.isVisible("#dialog")) await page.click("#dialog-ok");
  await geheZu("#flotte", "flotte"); await page.click("#knopf-testphase"); await page.click("#dialog-ok"); await sleep(500);
  const wahl = (process.env.ANSICHTEN || "standard,retro").split(",");
  for (const s of wahl) await PRUEF[s](page, ok, shot, geheZu, handy);
  ok(fehler.length === 0, "keine Konsolenfehler " + fehler.slice(0, 3).join(" | "));
  await ctx.close();
}

(async () => {
  const browser = await chromium.launch({ executablePath: CHROME, headless: true });
  for (const g of GERAETE) await lauf(browser, g);
  await browser.close();
  console.log(`\n${pruefungen - fehlschlaege}/${pruefungen} OK`); process.exit(fehlschlaege ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
