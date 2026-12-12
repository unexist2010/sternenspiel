// Browser-Playtest 0.29.0 „Übersicht“ (Konzept A2, Sandro pt105u–pt107u): Planetenleiste (Kacheln, ★, Auftrag + Restzeit, aktiv/angegriffen),
// Wechsel per Klick / ‹ › / Q E, Angriffswarnung, „+ Kolonie gründen“, viele Planeten (Scrollen), Planetenbilder + Hintergründe (HD), Handy.
// Aufruf:  node tests/playtest-uebersicht.js   (LIVE_URL=… für die Live-Seite, SHOT_SUFFIX=-v0290 für Dateinamen)
// Geräte: 1280×720, 1920×1080 (HD) und Handy 412×915. Screenshots: playtest/uebersicht-*.png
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
const { chromium } = ladePlaywright();
require("./tutorial-aus")(chromium); // 0.35.0: ohne Tutorial
const CHROME = process.env.CHROME || ["/usr/bin/google-chrome", "/opt/google/chrome/chrome", "/usr/bin/chromium"].find((p) => fs.existsSync(p));
const LIVE = process.env.LIVE_URL || "";
const URL_ = LIVE || pathToFileURL(path.join(__dirname, "..", "index.html")).href;
const OUT = path.join(__dirname, "..", "playtest");
const EXTRA = process.env.SCREENS_DIR || "";
const SUFFIX = process.env.SHOT_SUFFIX || ""; // z. B. -v026
fs.mkdirSync(OUT, { recursive: true }); if (EXTRA) fs.mkdirSync(EXTRA, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let fehlschlaege = 0, pruefungen = 0;
function ok(bed, text) { pruefungen++; console.log((bed ? "OK   " : "FAIL ") + text); if (!bed) fehlschlaege++; }
const GERAETE = [
  { name: "desktop", viewport: { width: 1280, height: 720 }, isMobile: false, hasTouch: false, deviceScaleFactor: 1 },
  { name: "hd", viewport: { width: 1920, height: 1080 }, isMobile: false, hasTouch: false, deviceScaleFactor: 1 },
  { name: "handy", viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
];


async function lauf(browser, g) {
  console.log(`\n== ${g.name} ${g.viewport.width}×${g.viewport.height} ==`);
  const ctx = await browser.newContext({ viewport: g.viewport, hasTouch: g.hasTouch, isMobile: g.isMobile, deviceScaleFactor: g.deviceScaleFactor, locale: "de-DE", timezoneId: "Europe/Vienna" });
  const page = await ctx.newPage();
  const fehler = [];
  page.on("pageerror", (e) => fehler.push("pageerror: " + e.message));
  page.on("requestfailed", (r) => { if (!/favicon/.test(r.url())) fehler.push("fehlt: " + r.url().replace(/^.*sternenspiel\//, "")); }); // Favicon-Abbruch beim Neuladen ist harmlos
  page.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") fehler.push("console." + m.type() + ": " + m.text()); });
  const Z = (fn, arg) => page.evaluate(fn, arg);
  const shot = async (n, voll) => {
    await Z(() => { document.getElementById("meldung").className = "meldung"; window.scrollTo(0, 0); }); await sleep(600);
    await Z(() => Promise.all(Array.from(document.images).filter((i) => !i.complete).map((i) => new Promise((r) => { i.onload = i.onerror = r; }))));
    const datei = "uebersicht-" + n + (g.name === "desktop" ? "" : "-" + g.name) + SUFFIX + ".png";
    await page.screenshot({ path: path.join(OUT, datei), fullPage: !!voll });
    if (EXTRA) fs.copyFileSync(path.join(OUT, datei), path.join(EXTRA, datei));
    console.log("     → playtest/" + datei);
  };
  const aktiv = () => Z(() => SS.app.zustand.aktiverPlanet || SS.app.zustand.planeten[0].id);

  await page.goto(URL_); await Z(() => localStorage.clear()); await page.reload();
  await page.fill("#eingabe-name", "Sandro"); await page.click("#knopf-neues-spiel");
  await page.waitForSelector('#inhalt[data-seite="uebersicht"]');
  if (await page.isVisible("#dialog")) await page.click("#dialog-ok");
  await sleep(400);

  // 1. Ein Planet
  const r1 = await Z(() => { const z = SS.app.zustand, p = z.planeten[0], sz = document.querySelector("#inhalt .ue-szene");
    return { sz: !!sz, voll: document.body.classList.contains("vollbild-karte"), kacheln: document.querySelectorAll(".ue-kacheln .ue-pl[data-planet]").length,
      stern: !!document.querySelector(".ue-pl.akt .ue-stern"), pfeile: document.querySelectorAll(".ue-pf").length, bild: p.bild, hg: p.hintergrund,
      src: document.getElementById("ue-planet").getAttribute("src"), thumb: document.querySelector(".ue-pl.akt img").getAttribute("src"), bg: sz.querySelector(".ue-bg").style.backgroundImage, hd: sz.classList.contains("ue-hd"),
      geladen: document.getElementById("ue-planet").naturalWidth, hlSichtbar: getComputedStyle(document.getElementById("hauptleiste")).display !== "none",
      alteIds: ["uebersicht-punkte", "uebersicht-planet", "uebersicht-koordinaten", "schild-box", "rohoel-box"].every((id) => document.getElementById(id)),
      ueberlauf: document.scrollingElement.scrollWidth - innerWidth };
  });
  ok(r1.sz && r1.voll, "Übersicht = Vollbild-Szene (Kopf/Seitenmenü aus)");
  ok(r1.hlSichtbar, "Hauptleiste unten bleibt sichtbar");
  ok(r1.kacheln === 1 && r1.stern && r1.pfeile === 0, "1 Planet: eine Kachel mit ★, keine Pfeile");
  ok(r1.bild >= 1 && r1.bild <= 10 && r1.hg >= 1 && r1.hg <= 4, `Heimatplanet hat Bild ${r1.bild} und Hintergrund ${r1.hg}`);
  ok(r1.src.endsWith("planet-" + String(r1.bild).padStart(2, "0") + ".webp") && /\/klein\//.test(r1.thumb), "Planetenbild + 128er-Thumb passend zur ID");
  ok(r1.geladen === 1024, "Planetenbild geladen (1024 px)");
  ok(r1.bg.indexOf("raum-" + r1.hg + ".webp") >= 0 && (g.name === "hd") === r1.hd && (g.name === "hd") === /\/hd\//.test(r1.bg), "Hintergrund " + r1.hg + (r1.hd ? " in HD" : " Standard") + " (" + r1.bg + ")");
  ok(r1.alteIds, "bisherige Kästen (Punkte, Planet, Schild, Rohöl, Spielstand) unter der Szene vorhanden");
  ok(r1.ueberlauf <= 1, "kein waagrechtes Überlaufen der Seite (" + r1.ueberlauf + " px)");
  ok(await Z(() => !!document.querySelector(".ue-auftraege .ue-leer") && /Keine Flotte/.test(document.querySelector(".ue-flotten").textContent)), "leere Aufträge/Flotten mit Hinweis");
  await shot("1planet");
  await page.click(".ue-mehr"); await sleep(900);
  ok(await Z(() => location.hash === "#uebersicht" && window.scrollY > 100 && document.getElementById("inhalt").getAttribute("data-seite") === "uebersicht"), "„Details & Spielstand“ scrollt zu den Kästen (Adresse bleibt)");
  await Z(() => window.scrollTo(0, 0));

  // 2. Drei Planeten, Aufträge, Flotte, Angriff
  await Z(() => {
    const z = SS.app.zustand, Zu = SS.kern.zustand, t = Date.now(), h = SS.kern.flotte.herkunftKoord(z, z.planeten[0]);
    z.forschung.astrophysik = 6; // 3 Kolonien möglich
    [["Frosthafen", 9], ["Glutkern", 3]].forEach(([n, pos], i) => { const p = Zu.neuerPlanet(false); p.id = "kol" + (i + 1); p.name = n; p.koordinaten = { sektor: h.sektor, system: h.system + i + 1, planet: pos }; z.planeten.push(p); Zu.bildZuteilen(z, p); });
    const p0 = z.planeten[0];
    p0.bauauftrag = { art: "gebaeude", id: "metallmine", name: "Metallmine", stufe: 13, kosten: {}, start: t - 20 * 60000, ende: t + 46 * 60000 + 41000 };
    z.forschungsauftrag = { art: "forschung", id: "energie", name: "Energie-Technologie", stufe: 4, kosten: {}, start: t - 30 * 60000, ende: t + 12 * 60000, planet: p0.id };
    p0.werftauftraege = [{ id: "korvette", name: "Korvette", menge: 5, fertig: 2, stueckMs: 600000, stueckKosten: {}, start: t - 20 * 60000, ende: t + 8 * 60000 + 30000 }];
    z.planeten[1].bauauftrag = { art: "gebaeude", id: "siliziummine", name: "Siliziummine", stufe: 7, kosten: {}, start: t - 50 * 60000, ende: t + 80 * 60000 };
    z.flotten.push({ id: "fx1", mission: "transportieren", herkunft: p0.id, ziel: z.planeten[1].koordinaten, zielName: "Frosthafen", anzahl: 4, schiffe: { kleiner_frachter: 4 }, ladung: {}, phase: "hin", abflug: t - 600000, ankunft: t + 18 * 60000 + 40000, rueckkehr: t + 40 * 60000 });
    z.eingehendeAngriffe = [{ id: "a1", planet: p0.id, von: "Piraten (1:49:3)", anzahl: 14, ankunft: t + 4 * 60000 + 12000 }];
    SS.app.speichern(true); SS.app.route(true);
  });
  await sleep(1300);
  const r2 = await Z(() => ({ kacheln: document.querySelectorAll(".ue-kacheln .ue-pl[data-planet]").length, neu: (document.querySelector(".ue-pl.neu") || {}).textContent || "",
    alarm: !!document.querySelector(".ue-pl.akt.alarm .ue-warn"), warn: (document.getElementById("ue-warnung") || {}).textContent || "", schild: !!document.querySelector("#ue-warnung [data-aktion=\"schild-an\"]"),
    kurz: document.querySelector(".ue-pl.akt .ue-st [data-live]").textContent, mb: parseFloat(document.querySelector(".ue-pl.akt .ue-mb span").style.width), badges: document.querySelectorAll(".ue-pl.akt .ue-bd img").length,
    auf: Array.from(document.querySelectorAll(".ue-auftraege .ue-auf")).map((a) => a.getAttribute("data-auftrag")).join(","), rest: document.querySelector('.ue-auf[data-auftrag="bau"] .ue-t').textContent,
    flotte: document.querySelectorAll(".ue-flotten .ue-fz").length, zaehler: document.getElementById("ue-zaehler").textContent, pf: document.querySelectorAll(".ue-pf").length,
    bilder: SS.app.zustand.planeten.map((p) => p.bild) }));
  ok(r2.kacheln === 3 && r2.zaehler === "1 / 3" && (g.name === "handy" || r2.pf === 2), "3 Planeten: 3 Kacheln, Zähler 1 / 3, Pfeile ‹ ›");
  ok(new Set(r2.bilder).size === 3, "jede Kolonie eigenes Bild: " + r2.bilder.join(","));
  ok(/Kolonie/.test(r2.neu) && /1 frei/.test(r2.neu), "„+ Kolonie gründen (1 frei)“-Kachel");
  ok(r2.alarm && /Angriff auf/.test(r2.warn) && /14 Schiffe/.test(r2.warn) && r2.schild, "Angriff: rote Kachel mit „!“, Warnbanner mit Schild-Knopf");
  ok(/^\d+:\d\d$/.test(r2.kurz) && r2.mb > 0 && r2.badges === 2, `Kachel zeigt Restzeit ${r2.kurz}, Fortschritt ${r2.mb.toFixed(0)} %, 2 weitere Auftrags-Symbole`);
  ok(r2.auf === "bau,forschung,werft" && /^\d+:\d\d/.test(r2.rest), "Laufende Aufträge: Bau, Forschung, Werft mit Restzeit " + r2.rest);
  ok(r2.flotte === 2, "Flottenbewegungen: Angriff + Transport");
  await shot("3planeten-angriff");
  if (g.name === "handy") await shot("3planeten-angriff-ganz", true);

  // 3. Umschalten: E / Q / Pfeile / Klick
  const start = await aktiv();
  if (g.name !== "handy") {
    await page.keyboard.press("e"); await sleep(400);
    ok(await aktiv() === "kol1", "Taste E → nächster Planet (Frosthafen)");
    ok(await Z(() => document.querySelector(".ue-pl.akt").getAttribute("data-planet") === "kol1" && /Frosthafen/i.test(document.getElementById("ue-name").textContent)), "aktive Kachel + Planetname gewechselt");
    ok(await Z(() => !!document.querySelector('#ue-warnung a[data-planet]')), "Angriff auf anderen Planeten → „Hinwechseln“");
    await shot("3planeten-kolonie");
    await page.keyboard.press("q"); await page.keyboard.press("q"); await sleep(400);
    ok(await aktiv() === "kol2", "Taste Q zweimal → rundum zum letzten Planeten");
    await page.click('.ue-pf[data-aktion="ue-weiter"]'); await sleep(400);
    ok(await aktiv() === start, "Pfeil › → rundum zum Heimatplaneten");
    await page.click('.ue-pf[data-aktion="ue-vorher"]'); await sleep(400);
    ok(await aktiv() === "kol2", "Pfeil ‹ → letzter Planet");
    // Q/E nicht in Eingabefeldern
    await Z(() => { location.hash = "#flotte"; }); await sleep(400);
    await page.focus("#send-koord"); await page.keyboard.press("e"); await sleep(300);
    ok(await aktiv() === "kol2" && (await Z(() => document.getElementById("send-koord").value)).indexOf("e") >= 0, "Q/E im Eingabefeld schaltet nicht um");
    await Z(() => { document.getElementById("send-koord").value = ""; document.activeElement.blur(); location.hash = "#uebersicht"; }); await sleep(400);
  }
  await page.click('.ue-pl[data-planet="kol1"]'); await sleep(400);
  ok(await aktiv() === "kol1", "Klick auf Kachel wechselt den Planeten");
  await page.click(`.ue-pl[data-planet="${start}"]`); await sleep(400);

  // 4. Viele Planeten: Leiste scrollt (7 sichtbar), aktive Kachel sichtbar
  await Z(() => {
    const z = SS.app.zustand, Zu = SS.kern.zustand, h = SS.kern.flotte.herkunftKoord(z, z.planeten[0]);
    z.forschung.astrophysik = 18;
    ["Tiefsee", "Sturmauge", "Felsgrat", "Sandmeer", "Kristallhort", "Nebelrand"].forEach((n, i) => { const p = Zu.neuerPlanet(false); p.id = "kol" + (i + 3); p.name = n; p.koordinaten = { sektor: h.sektor, system: h.system + i + 3, planet: 4 + i }; z.planeten.push(p); Zu.bildZuteilen(z, p); });
    z.planeten[5].werftauftraege = [{ id: "korvette", name: "Korvette", menge: 2, fertig: 0, stueckMs: 600000, stueckKosten: {}, start: Date.now() - 60000, ende: Date.now() + 55 * 60000 }];
    z.eingehendeAngriffe = [{ id: "a2", planet: "kol2", von: "Piraten (1:56:8)", anzahl: 9, ankunft: Date.now() + 11 * 60000 + 47000 }];
    SS.app.speichern(true); SS.app.route(true);
  });
  await sleep(700);
  const r4 = await Z(() => { const k = document.querySelector(".ue-kacheln"), r = k.getBoundingClientRect(), ganz = Array.from(k.querySelectorAll(".ue-pl")).filter((a) => { const b = a.getBoundingClientRect(); return b.left >= r.left - 1 && b.right <= r.right + 1; }).length;
    return { n: k.querySelectorAll(".ue-pl[data-planet]").length, scroll: k.scrollWidth > k.clientWidth + 2, ganz, bilder: SS.app.zustand.planeten.map((p) => p.bild), alarm: !!document.querySelector('.ue-pl.alarm[data-planet="kol2"]') }; });
  ok(r4.n === 9 && r4.scroll, `9 Planeten: Leiste scrollt (${r4.ganz} Kacheln ganz sichtbar)`);
  ok(g.name === "handy" || r4.ganz <= 8, "Desktop: höchstens 7 Planeten + Kolonie-Kachel sichtbar");
  ok(new Set(r4.bilder).size === 9, "9 Planeten, 9 verschiedene Bilder: " + r4.bilder.join(","));
  ok(r4.alarm, "angegriffene Kolonie rot markiert");
  await shot("9planeten");
  await Z(() => { SS.app.zustand.aktiverPlanet = "kol8"; SS.app.route(true); }); await sleep(800);
  ok(await Z(() => { const k = document.querySelector(".ue-kacheln"), a = k.querySelector(".ue-pl.akt"), r = k.getBoundingClientRect(), b = a.getBoundingClientRect(); return b.left >= r.left - 1 && b.right <= r.right + 1 && k.scrollLeft > 0; }), "aktiver letzter Planet wird in die Leiste gescrollt");
  await shot("9planeten-letzter");
  ok(await Z(() => document.scrollingElement.scrollWidth - innerWidth <= 1), "kein waagrechtes Überlaufen mit 9 Planeten");
  ok(await Z(() => { const a = document.querySelector(".ue-leiste").getBoundingClientRect(), b = document.querySelector(".ue-rechts .kp-rohstoffe").getBoundingClientRect(), w = document.getElementById("ue-warnung").getBoundingClientRect(), l = document.querySelector(".ue-links").getBoundingClientRect();
    const ueber = (x, y) => x.left < y.right - 1 && y.left < x.right - 1 && x.top < y.bottom - 1 && y.top < x.bottom - 1;
    return !ueber(a, b) && !ueber(w, l) && !ueber(w, a); }), "Leiste, Rohstoffe, Warnung und linke Spalte überlappen nicht");

  // 5. Migration: alter Spielstand v12 ohne Bilder → bekommt Bilder beim Laden
  const r5 = await Z(() => {
    const z = JSON.parse(JSON.stringify(SS.app.zustand)); z.version = 12; z.planeten.forEach((p) => { delete p.bild; delete p.hintergrund; });
    const m = SS.kern.zustand.migriere(z); return m.version === SS.BALANCE.SPIELSTAND_VERSION && m.planeten.every((p) => p.bild >= 1 && p.hintergrund >= 1);
  });
  ok(r5, "Migration v12 → v13 im Browser: alle Planeten mit Bild/Hintergrund");
  ok(fehler.length === 0, "keine Konsolenfehler" + (fehler.length ? ": " + fehler.join(" | ") : ""));
  await ctx.close();
}

(async () => {
  const browser = await chromium.launch(CHROME ? { executablePath: CHROME } : {});
  try { for (const g of GERAETE) await lauf(browser, g); }
  finally { await browser.close(); }
  console.log(`\n${pruefungen - fehlschlaege}/${pruefungen} Prüfungen OK`);
  process.exit(fehlschlaege ? 1 : 0);
})();
