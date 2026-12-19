// Browser-Playtest 0.41.0 – Verteidigungs-Stellungen (D1, D2, S): PC Konzept C (1366×768), Handy Konzept 1 (390×844).
// Aufruf: SHOTS=/workspace/sternenspiel-live-screenshots/verteidigung-0410 node tests/playtest-verteidigung-0410.js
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
const LIVE = process.env.LIVE_URL || "";
const URL_ = LIVE || pathToFileURL(path.join(__dirname, "..", "index.html")).href;
const OUT = process.env.SHOTS || path.join(__dirname, "..", "playtest");
fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let fehlschlaege = 0, pruefungen = 0;
function ok(bed, text) { pruefungen++; console.log((bed ? "OK   " : "FAIL ") + text); if (!bed) fehlschlaege++; }

const GERAETE = [
  { name: "desktop-1366", viewport: { width: 1366, height: 768 }, isMobile: false, hasTouch: false, deviceScaleFactor: 1 },
  { name: "handy-390", viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 3 },
];
const TIERS = ["d1", "d2", "s"];

async function lauf(browser, g) {
  console.log(`\n== ${g.name} ${g.viewport.width}×${g.viewport.height} ==`);
  const handy = g.isMobile;
  const ctx = await browser.newContext({ viewport: g.viewport, hasTouch: g.hasTouch, isMobile: g.isMobile, deviceScaleFactor: g.deviceScaleFactor, locale: "de-DE", timezoneId: "Europe/Vienna" });
  await ctx.addInitScript(() => { try { localStorage.setItem("sternenspiel-tutorial-aus", "1"); } catch (e) { /* */ } });
  const page = await ctx.newPage(), fehler = [];
  page.on("pageerror", (e) => fehler.push("pageerror: " + e.message));
  page.on("console", (m) => { if (m.type() === "error") fehler.push("console.error: " + m.text()); });
  page.on("requestfailed", (r) => { const f = r.failure(); if (!/favicon/.test(r.url()) && !(f && /ERR_ABORTED/.test(f.errorText))) fehler.push("requestfailed: " + r.url()); });
  const Z = (fn, arg) => page.evaluate(fn, arg);
  const geheZu = async (hash, seite) => { await Z((h) => { location.hash = h; }, hash); await page.waitForSelector(`#inhalt[data-seite="${seite}"]`); await sleep(350); };

  const shotHangar = async (n) => {
    await Z(() => { const m = document.getElementById("meldung"); if (m) m.className = "meldung"; });
    await page.addStyleTag({ content: ".hauptleiste, #hauptleiste, nav.hauptleiste { visibility: hidden !important; } header.kopf { position: static !important; }" }).catch(() => {});
    const el = page.locator("#vert-hangar"); await el.scrollIntoViewIfNeeded(); await sleep(200);
    await el.screenshot({ path: path.join(OUT, n + "-" + g.name + ".png") });
    await Z(() => [...document.querySelectorAll("style")].filter((s) => /hauptleiste, #hauptleiste/.test(s.textContent)).forEach((s) => s.remove()));
  };
  await page.goto(URL_); await Z(() => { localStorage.clear(); localStorage.setItem("sternenspiel-tutorial-aus", "1"); }); await page.reload();
  await page.fill("#eingabe-name", "Sandro"); await page.click("#knopf-neues-spiel");
  await page.waitForSelector('#inhalt[data-seite="uebersicht"]');
  if (await page.isVisible("#dialog")) await page.click("#dialog-ok");
  // Spielstand vorbereiten: Verteidigungswerft 10, Forschungen für D1/D2/S, Rohstoffe, einige Anlagen + Schildkuppel gebaut
  await Z(() => {
    const z = window.SS.app.zustand, p = z.planeten[0];
    p.gebaeude.verteidigungswerft = 10;
    Object.assign(z.forschung, { energie: 10, laser: 6, waffen: 8, schild: 6, ionen: 8, plasma: 9, computer: 6 });
    Object.assign(p.rohstoffe, { metall: 5000000, silizium: 5000000, rohoel: 2000000, kunststoff_t2: 50000, kunststoff_t3: 20000 });
    p.verteidigung = { raketenbatterie: 24, laserturm: 12, ionengeschuetz: 6, pulslaser: 8, magnetkanone: 5, plasmaturm: 4, antimateriekanone: 2, empwerfer: 3, schildkuppel: 1, orbitalverteidigungsplattform: 2 };
    z.einstellungen.vertHangar = "d1";
    z.einstellungen.vertAnsicht = "hangar";
    window.SS.app.route(true);
  });
  await geheZu("#verteidigung", "verteidigung");

  const gesehen = new Set();
  for (const tier of TIERS) {
    await page.click(`#vert-hangar-tabs button[data-tier="${tier}"]`);
    await sleep(400);
    const info = await Z(() => {
      const img = document.querySelector("#vert-hangar .wh-bild");
      const karten = Array.from(document.querySelectorAll("#vert-hangar .wh-karte")).map((el) => {
        const r = el.getBoundingClientRect();
        return { id: el.getAttribute("data-hangar-def"), x: r.left, y: r.top, w: r.width, h: r.height };
      });
      const badges = Array.from(document.querySelectorAll("#vert-hangar .wh-anzahl")).map((el) => {
        const r = el.getBoundingClientRect();
        return { id: el.getAttribute("data-hangar-def"), x: r.left, y: r.top, w: r.width, h: r.height };
      });
      let ovK = 0, ovB = 0;
      const schnitt = (a, b) => a.x < b.x + b.w - 2 && a.x + a.w > b.x + 2 && a.y < b.y + b.h - 2 && a.y + a.h > b.y + 2;
      for (let i = 0; i < karten.length; i++) for (let j = i + 1; j < karten.length; j++) if (schnitt(karten[i], karten[j])) ovK++;
      for (let i = 0; i < badges.length; i++) for (let j = i + 1; j < badges.length; j++) if (schnitt(badges[i], badges[j])) ovB++;
      return {
        tier: document.querySelector("#vert-hangar").getAttribute("data-tier"),
        complete: img && img.complete && img.naturalWidth > 0,
        nw: img ? img.naturalWidth : 0, nh: img ? img.naturalHeight : 0,
        ids: karten.map((k) => k.id), ovK, ovB,
        scrollX: document.documentElement.scrollWidth - window.innerWidth,
      };
    });
    ok(info.tier === tier, `${tier}: Tab aktiv`);
    ok(info.complete && (handy ? info.nw === 1024 && info.nh === 1024 : info.nw === 1280 && info.nh === 720), `${tier}: Bild geladen (${info.nw}×${info.nh})`);
    ok(info.ovK === 0 && info.ovB === 0, `${tier}: keine Überlappungen (Karten=${info.ovK}, Badges=${info.ovB})`);
    ok(info.scrollX <= 1, `${tier}: kein waagrechtes Scrollen (${info.scrollX})`);
    info.ids.forEach((id) => gesehen.add(id));

    // Fokustest: erste baubare Anlage im Tab anklicken → Input fokussiert
    const zielId = tier === "d1" ? "laserturm" : tier === "d2" ? "antimateriekanone" : "festungsschild";
    await page.click(`#vert-hangar button.wh-klick[data-id="${zielId}"]`);
    await sleep(250);
    const fok = await Z((id) => {
      const a = document.activeElement;
      const aktiv = document.querySelector(`.wh-karte[data-hangar-def="${id}"]`)?.classList.contains("aktiv");
      return { ok: a && a.matches(`input[data-def-menge="${id}"]`), aktiv };
    }, zielId);
    ok(fok.ok && fok.aktiv, `${tier}: Klick auf ${zielId} fokussiert Zahlenfeld & markiert Karte`);

    // Screenshot der Stellung
    await shotHangar(`vert-${tier}`);
  }
  ok(gesehen.size === 11, `Alle 11 Verteidigungsanlagen über D1/D2/S sichtbar (${gesehen.size})`);

  // Schildkuppel (max: 1, bereits gebaut) zeigt „Bereits gebaut“ in Tab S
  const gebautOk = await Z(() => /Bereits gebaut/.test(document.querySelector('.wh-karte[data-hangar-def="schildkuppel"]')?.textContent || ""));
  ok(gebautOk, "S: Schildkuppel (max 1) zeigt 'Bereits gebaut'");

  // Bauen in D2: 2× Antimaterie-Kanone in Auftrag geben
  await page.click('#vert-hangar-tabs button[data-tier="d2"]');
  await sleep(300);
  const qVor = await Z(() => (window.SS.app.zustand.planeten[0].verteidigungsauftraege || []).length);
  await page.fill('#vert-hangar input[data-def-menge="antimateriekanone"]', "2");
  await page.click('#vert-hangar button[data-aktion="def-bauen"][data-id="antimateriekanone"]');
  await sleep(350);
  const qNach = await Z(() => (window.SS.app.zustand.planeten[0].verteidigungsauftraege || []).length);
  ok(qNach === qVor + 1, "D2: Antimaterie-Kanone bauen legt Verteidigungs-Auftrag an");

  // Gemerkter Tab nach Neuladen
  await page.reload();
  await page.click('#profil-liste .profil:has(b:text-is("Sandro")) [data-aktion="spielen"]');
  await page.waitForSelector("#bildschirm-spiel.aktiv"); await sleep(300);
  if (await page.isVisible("#dialog")) await page.click("#dialog-ok");
  await geheZu("#verteidigung", "verteidigung");
  await page.waitForSelector("#vert-hangar");
  await sleep(300);
  ok((await Z(() => document.querySelector("#vert-hangar")?.getAttribute("data-tier"))) === "d2", "Gemerkter Tab (d2) nach Neuladen erhalten");

  // Umschalter Stellung ↔ Liste
  await page.click('[data-aktion="vert-ansicht"][data-wert="liste"]');
  await sleep(300);
  ok((await page.locator("article.def-kachel").count()) === 11 && (await page.locator("#vert-hangar").count()) === 0, "Liste: 11 Kacheln, kein Hangar");
  await page.click('[data-aktion="vert-ansicht"][data-wert="hangar"]');
  await sleep(300);
  ok((await page.locator("#vert-hangar").count()) === 1, "Zurück zu Stellung");

  // Retro-Ansicht: bleibt bei der Liste (11 Kacheln)
  await geheZu("#uebersicht", "uebersicht");
  await Z(() => { document.querySelector('[data-aktion="ansicht"][data-wert="retro"]').click(); });
  await sleep(350);
  await geheZu("#verteidigung", "verteidigung");
  ok(await Z(() => document.body.classList.contains("retro-an")) && (await page.locator("#retro-verteidigung article.def-kachel").count()) === 11 && (await page.locator("#vert-hangar").count()) === 0, "Retro: Verteidigung bleibt Liste (11 Kacheln)");
  await geheZu("#uebersicht", "uebersicht");
  await Z(() => { const b = document.querySelector('[data-aktion="ansicht"][data-wert="standard"]'); if (b) b.click(); });
  await sleep(250);

  ok(fehler.length === 0, "keine Konsolenfehler " + fehler.join(" | "));
  await ctx.close();
}

(async () => {
  const browser = await chromium.launch({ executablePath: CHROME, headless: true });
  for (const g of GERAETE) await lauf(browser, g);
  await browser.close();
  console.log(`\n${pruefungen - fehlschlaege}/${pruefungen} OK`);
  process.exit(fehlschlaege ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
