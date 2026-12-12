// Browser-Playtest 0.25.0/0.26.0 „Gebäude“ (Sandro pt85u): Hauptleiste unten, Sub-Tabs Produktion | Anlagen, Planetenkarte,
// Popup (Ausbauen/Einreihen/Warteschlange), Raumflughafen-Startplätze, Geologiestation, Umleitung alter Adressen.
// Aufruf:  node tests/playtest-gebaeude.js                  → file:// (ohne Server)
//          LIVE_URL=https://unexist2010.github.io/sternenspiel/ node tests/playtest-gebaeude.js
// Desktop 1366×768 und Handy 412×915. Screenshots: playtest/gebaeude-*.png (SCREENS_DIR=… zusätzlich dorthin)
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
  { name: "desktop", viewport: { width: 1366, height: 768 }, isMobile: false, hasTouch: false, deviceScaleFactor: 1 },
  { name: "handy", viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
];

async function lauf(browser, g) {
  console.log(`\n== ${g.name} ${g.viewport.width}×${g.viewport.height} ==`);
  const ctx = await browser.newContext({ viewport: g.viewport, hasTouch: g.hasTouch, isMobile: g.isMobile, deviceScaleFactor: g.deviceScaleFactor, locale: "de-DE", timezoneId: "Europe/Vienna" });
  const page = await ctx.newPage();
  const fehler = [];
  page.on("pageerror", (e) => fehler.push("pageerror: " + e.message));
  page.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") fehler.push("console." + m.type() + ": " + m.text()); });
  const shot = async (n, voll) => {
    await page.evaluate(() => { document.getElementById("meldung").className = "meldung"; }); await sleep(350);
    const datei = "gebaeude-" + n + (g.name === "handy" ? "-handy" : "") + SUFFIX + ".png";
    await page.screenshot({ path: path.join(OUT, datei), fullPage: !!voll });
    if (EXTRA) fs.copyFileSync(path.join(OUT, datei), path.join(EXTRA, datei));
  };
  const Z = (fn, arg) => page.evaluate(fn, arg);
  const unterseite = () => Z(() => document.getElementById("inhalt").getAttribute("data-unterseite"));
  const geheZu = async (hash) => { await Z((h) => { location.hash = h; }, hash); await sleep(300); };
  const klick = async (sel) => {
    try { await page.click(sel, { timeout: 8000 }); }
    catch (e) { await page.screenshot({ path: path.join(OUT, "gebaeude-fehler-" + g.name + ".png") }); throw e; }
    await sleep(250);
  };

  await page.goto(URL_); await Z(() => localStorage.clear()); await page.reload();
  await page.fill("#eingabe-name", "Sandro"); await page.click("#knopf-neues-spiel");
  await page.waitForSelector('#inhalt[data-seite="uebersicht"]');
  if (await page.isVisible("#dialog")) await page.click("#dialog-ok");

  // 0.26.0: Menüsymbole als Bitmap geladen
  await sleep(300);
  ok(await Z(() => Array.from(document.querySelectorAll("#menue-liste img.hl-bild")).filter((i) => i.complete && i.naturalWidth > 0).length === 11), "Menüsymbole (Bitmap, Konzept-Stil) geladen (0.38.0: 11 mit Rohstoffe)");
  // 1. Hauptleiste unten
  const menue = await Z(() => Array.from(document.querySelectorAll("#hauptleiste #menue-liste a")).map((a) => a.getAttribute("data-seite")));
  ok(JSON.stringify(menue) === JSON.stringify(["uebersicht", "gebaeude", "rohstoffe", "forschung", "werft", "verteidigung", "flotte", "weltraum", "rangliste", "nachrichten", "missionen"]), "Hauptleiste unten: 11 Punkte (0.38.0: + Rohstoffe), „Gebäude“ statt Ressourcen/Anlagen");
  ok(await Z(() => document.querySelectorAll("#menue-liste svg.hl-sym").length === 11), "jeder Menüpunkt mit Symbol");
  const leiste = await Z(() => { const r = document.getElementById("hauptleiste").getBoundingClientRect(); return { unten: Math.round(r.bottom), h: innerHeight }; });
  ok(Math.abs(leiste.unten - leiste.h) <= 1, "Hauptleiste klebt am unteren Rand");

  // 2. Alte Adressen
  await geheZu("#ressourcen");
  ok(await Z(() => document.getElementById("inhalt").getAttribute("data-seite")) === "rohstoffe", "#ressourcen → Seite Rohstoffe (0.38.0)");
  ok(await Z(() => location.hash) === "#rohstoffe", "Adresse umgeschrieben auf #rohstoffe");
  await geheZu("#anlagen");
  ok(await unterseite() === "anlagen" && await Z(() => location.hash) === "#gebaeude/anlagen", "#anlagen → Gebäude › Anlagen");
  await geheZu("#anlagen/raumflughafen");
  ok(await unterseite() === "raumflughafen", "#anlagen/raumflughafen → Startplatz-Seite");

  // 3. Produktion: Karte + bisherige Ressourcen-Inhalte
  await klick('#hauptleiste a[data-seite="gebaeude"]');
  await geheZu("#gebaeude/produktion");
  const plotsP = await Z(() => Array.from(document.querySelectorAll("#inhalt g.kp-platz[data-plot]")).map((x) => x.getAttribute("data-plot")).sort());
  ok(JSON.stringify(plotsP) === JSON.stringify(["bohrstation", "kunststoffwerk_t1", "kunststoffwerk_t2", "kunststoffwerk_t3", "metallmine", "oelverbrennung", "siliziummine", "solarfarm"]), "Produktion: 8 Bauplätze (" + plotsP.join(", ") + ")");
  ok(await Z(() => !document.getElementById("rohstoff-tabelle") && !document.getElementById("energie-box") && !document.getElementById("gebaeude-tabelle") && !!document.getElementById("bauauftrag-box")), "Produktion: nur Bauauftrag (Rohstoff-Bausteine liegen seit 0.38.0 auf #rohstoffe)");
  ok(await Z(() => document.querySelectorAll("#inhalt .kp-schild.leer").length === 8), "Frühphase: alle Plätze leer (+)");
  ok(await Z(() => document.querySelector('.kp-schild[data-plot="metallmine"]').classList.contains("leistbar")), "grüner Pfeil an der Metallmine (leistbar)");
  ok(await Z(() => !document.querySelector('.kp-schild[data-plot="kunststoffwerk_t3"]').classList.contains("leistbar")), "kein Pfeil am gesperrten Kunststoffwerk T3");
  await shot("produktion-fruehphase");

  // 4. Popup: Ausbauen + Einreihen
  await klick('.kp-schild[data-plot="metallmine"]');
  ok(await page.isVisible("#karte-popup"), "Klick auf Metallmine öffnet Popup");
  const glow = await Z(() => { const g = document.querySelector('g.kp-platz[data-plot="metallmine"]'); const s = getComputedStyle(g); return s.filter === "none" && s.outlineStyle === "none" && !document.querySelector(".kp-platz.gewaehlt, .kp-platz.aktiv"); });
  ok(glow, "keine Hervorhebung am gewählten Gebäude");
  ok(await Z(() => !document.querySelector('#karte-popup [data-modus="sofort"]').disabled), "Ausbauen aktiv (Rohstoffe reichen)");
  await klick('#karte-popup [data-modus="sofort"]');
  ok(await Z(() => { const a = SS.app.zustand.planeten[0].bauauftrag; return a && a.id === "metallmine" && a.stufe === 1; }), "Metallmine Stufe 1 im Bau");
  ok(await page.isVisible('.kp-hammer.aktiv[data-plot="metallmine"]'), "Hammer-Badge an der Metallmine");
  await sleep(1200);
  ok(/^\d\d:\d\d:\d\d$/.test(await Z(() => document.querySelector('.kp-hammer.aktiv .kp-uhr').textContent)), "Hammer zeigt Restzeit hh:mm:ss");
  ok(await page.isVisible("#karte-popup"), "Popup bleibt offen, Warteschlange sichtbar");
  await klick('#karte-popup [data-aktion="karte-zu"]'); // 0.28.0: Siliziummine liegt rechts unter dem Popup → erst schließen
  await klick('.kp-schild[data-plot="siliziummine"]');
  ok(await Z(() => document.querySelector("#karte-popup").getAttribute("data-gebaeude")) === "siliziummine", "Popup zeigt die Siliziummine");
  ok(await Z(() => document.querySelector('#karte-popup [data-modus="sofort"]').disabled && !document.querySelector('#karte-popup [data-modus="einreihen"]').disabled), "Ausbauen gesperrt (Bau läuft), Einreihen frei");
  await klick('#karte-popup [data-modus="einreihen"]');
  await klick('#karte-popup [data-aktion="karte-zu"]'); // Popup kann Nachbarn verdecken → erst schließen
  await klick('.kp-schild[data-plot="oelverbrennung"]');
  await klick('#karte-popup [data-modus="einreihen"]'); // ohne genug Rohstoffe einreihbar
  const schlange = await Z(() => (SS.app.zustand.planeten[0].bauschlange || []).map((q) => q.id));
  ok(JSON.stringify(schlange) === JSON.stringify(["siliziummine", "oelverbrennung"]), "Warteschlange: Siliziummine, Ölverbrennung (ohne Rohstoffe) – " + schlange.join(","));
  ok(await Z(() => document.querySelectorAll("#karte-popup .kp-schlange li").length === 3), "Popup-Warteschlange: laufend + 2 wartend");
  ok(await page.isVisible('.kp-hammer.wartet[data-plot="siliziummine"]'), "Hammer (wartend) an der Siliziummine");
  await klick("#karte-popup .kp-zu"); // Popup kann Nachbargebäude verdecken → erst schließen
  await klick('.kp-schild[data-plot="metallmine"]');
  await shot("produktion-popup");
  await klick("#karte-popup .kp-zu");
  ok(!(await page.isVisible("#karte-popup")), "Popup schließt mit ×");
  // Regler (früher Seite Ressourcen) weiterhin bedienbar – nach Fertigstellung der Mine
  await Z(() => { const p = SS.app.zustand.planeten[0]; p.bauauftrag.ende = Date.now() - 1; });
  await sleep(1500);
  ok(await Z(() => SS.app.zustand.planeten[0].gebaeude.metallmine === 1), "Metallmine fertig (Tick), Warteschlange rückt nach");
  await geheZu("#rohstoffe"); await sleep(300);
  ok(await Z(() => !!document.querySelector('#gebaeude-tabelle select[data-regler="metallmine"]')), "Produktionsregler der Metallmine vorhanden (Seite Rohstoffe)");
  await geheZu("#gebaeude/produktion"); await sleep(300);

  // 5. Tab-Wechsel
  await klick('.gebaeude-tabs a[data-tab="anlagen"]');
  ok(await unterseite() === "anlagen", "Sub-Tab Anlagen gewählt");
  const plotsA = await Z(() => Array.from(document.querySelectorAll("#inhalt g.kp-platz[data-plot]")).map((x) => x.getAttribute("data-plot")).sort());
  ok(JSON.stringify(plotsA) === JSON.stringify(["forschungseinrichtung", "geologiestation", "raumflughafen", "verteidigungswerft", "werft"]), "Anlagen: 5 Bauplätze (" + plotsA.join(", ") + ")");
  ok(await Z(() => !/laser|rakete_|plasma|schild|railgun|kuppel/i.test(Array.from(document.querySelectorAll("#inhalt [data-plot]")).map((x) => x.getAttribute("data-plot")).join(","))), "keine Verteidigungsgeschütze/Schilde auf der Karte");
  await klick('.gebaeude-tabs a[data-tab="produktion"]');
  ok(await unterseite() === "produktion", "zurück zu Produktion");
  await klick('.gebaeude-tabs a[data-tab="anlagen"]');

  // 6. Master: Raumflughafen + Startplätze, Geologiestation (0.27.0: Kopfzeile ist auf der Vollbild-Karte ausgeblendet)
  await Z(() => document.getElementById("knopf-master").click()); await sleep(300);
  if (await page.isVisible("#dialog")) await page.click("#dialog-ok");
  await klick('.kp-schild[data-plot="raumflughafen"]');
  await klick('#karte-popup [data-modus="sofort"]');
  ok(await Z(() => SS.app.zustand.planeten[0].gebaeude.raumflughafen === 1), "Raumflughafen gebaut (Master)");
  await klick('#karte-popup .kp-startplaetze button[data-buchstabe="A"]');
  ok(await Z(() => SS.app.zustand.planeten[0].startplaetze[0].stufe === 1), "Startplatz A aus dem Popup gebaut");
  for (let i = 0; i < 9; i++) await klick('#karte-popup .kp-startplaetze button[data-buchstabe="A"]');
  ok(await Z(() => SS.app.zustand.planeten[0].startplaetze[0].stufe === 10), "Startplatz A auf Stufe 10");
  ok(await Z(() => Array.from(document.querySelectorAll("#inhalt g.kp-marke text")).map((t) => t.textContent).join(",")).then((t) => t.startsWith("A")), "Startturm A mit Buchstabe auf der Karte");
  await klick('#karte-popup .kp-startplaetze button[data-buchstabe="B"]');
  ok(await Z(() => SS.app.zustand.planeten[0].startplaetze[1].stufe === 1), "Startplatz B gebaut (zweiter Turm)");
  for (const id of ["werft", "verteidigungswerft", "forschungseinrichtung", "geologiestation"]) {
    if (await page.isVisible("#karte-popup")) await klick("#karte-popup .kp-zu");
    await klick(`.kp-schild[data-plot="${id}"]`);
    for (let i = 0; i < (id === "werft" ? 8 : id === "forschungseinrichtung" ? 6 : 3); i++) await klick('#karte-popup [data-modus="sofort"]');
  }
  ok(await Z(() => SS.app.zustand.planeten[0].gebaeude.geologiestation === 3), "Geologiestation Stufe 3");
  await klick('#karte-popup [data-aktion="fund-test"]');
  ok(await Z(() => SS.app.zustand.planeten[0].geologie.funde.length === 1), "Geologie: Test-Fund aus dem Popup");
  await klick("#karte-popup .kp-zu");
  await klick('.kp-schild[data-plot="geologiestation"]');
  await klick('#karte-popup [data-aktion="liste-zeigen"]');
  ok(await Z(() => document.getElementById("gebaeude-liste-anlagen").open && document.getElementById("fund-log") && document.getElementById("fund-log").open), "Fund-Log in der Gebäudeliste geöffnet");
  await Z(() => window.scrollTo(0, 0));
  await klick("#karte-popup .kp-zu");
  await klick('.kp-schild[data-plot="forschungseinrichtung"]');
  await shot("anlagen-popup");
  await klick("#karte-popup .kp-zu");
  await Z(() => window.scrollTo(0, 0));
  await shot("anlagen");
  await klick('.kp-schild[data-plot="raumflughafen"]');
  await klick("#kp-startplaetze");
  ok(await unterseite() === "raumflughafen" && await Z(() => !!document.getElementById("startplatz-liste")), "Startplätze verwalten → Startplatz-Seite (A–Z)");
  await page.click("#knopf-master"); await sleep(300);
  if (await page.isVisible("#dialog")) await page.click("#dialog-ok");
  await geheZu("#gebaeude/produktion");
  await Z(() => { const z = SS.app.zustand, p = z.planeten[0]; Object.assign(p.gebaeude, { metallmine: 16, siliziummine: 12, bohrstation: 9, solarfarm: 14, oelverbrennung: 6, kunststoffwerk_t1: 5, kunststoffwerk_t2: 2 }); z.freigeschaltet.kunststoff_t2 = true; SS.app.route(true); });
  await shot("produktion");
  await Z(() => { const r = SS.app.zustand.rohstoffe; r.metall += 400000; r.silizium += 200000; r.rohoel += 100000; });
  await klick('.kp-schild[data-plot="solarfarm"]'); await klick('#karte-popup [data-modus="sofort"]'); await klick("#karte-popup .kp-zu");
  await klick('.kp-schild[data-plot="kunststoffwerk_t1"]'); await klick('#karte-popup [data-modus="einreihen"]'); await klick("#karte-popup .kp-zu");
  await klick('.kp-schild[data-plot="metallmine"]');
  ok(await Z(() => SS.app.zustand.planeten[0].bauauftrag.id === "solarfarm" && SS.app.zustand.planeten[0].bauschlange.length === 1), "ausgebaut: Solarfarm im Bau, Kunststoffwerk T1 eingereiht");
  await Z(() => window.scrollTo(0, 0));
  await shot("produktion-popup-ausgebaut");
  // 0.28.0: Szene aus sketch-v2 – Früh/Mittel/Voll in beiden Tabs (Master-Modus), Pads nur auf leeren Plätzen
  await klick("#karte-popup .kp-zu");
  await Z(() => document.getElementById("knopf-master").click()); await sleep(300);
  if (await page.isVisible("#dialog")) await page.click("#dialog-ok");
  const STAENDE = {
    frueh: { p: { metallmine: 2, siliziummine: 1, solarfarm: 2, bohrstation: 0, oelverbrennung: 0, kunststoffwerk_t1: 0, kunststoffwerk_t2: 0, kunststoffwerk_t3: 0 }, a: { forschungseinrichtung: 1, werft: 1, verteidigungswerft: 0, raumflughafen: 1, geologiestation: 0 }, sp: [1, 0, 0], frei: false },
    mittel: { p: { metallmine: 10, siliziummine: 7, solarfarm: 10, bohrstation: 5, oelverbrennung: 3, kunststoffwerk_t1: 2, kunststoffwerk_t2: 0, kunststoffwerk_t3: 0 }, a: { forschungseinrichtung: 10, werft: 5, verteidigungswerft: 5, raumflughafen: 5, geologiestation: 1 }, sp: [10, 1, 0], frei: false },
    voll: { p: { metallmine: 18, siliziummine: 16, solarfarm: 17, bohrstation: 15, oelverbrennung: 15, kunststoffwerk_t1: 15, kunststoffwerk_t2: 15, kunststoffwerk_t3: 15 }, a: { forschungseinrichtung: 16, werft: 15, verteidigungswerft: 15, raumflughafen: 15, geologiestation: 15 }, sp: [10, 10, 10], frei: true },
  };
  for (const [name, st] of Object.entries(STAENDE)) {
    await Z((st) => { const z = SS.app.zustand, p = z.planeten[0]; p.bauauftrag = null; p.bauschlange = []; Object.assign(p.gebaeude, st.p, st.a); st.sp.forEach((n, i) => { p.startplaetze[i].stufe = n; }); z.freigeschaltet.kunststoff_t2 = st.frei; z.freigeschaltet.kunststoff_t3 = st.frei; }, st);
    for (const tab of ["produktion", "anlagen"]) {
      await geheZu("#gebaeude/" + tab); await Z(() => { SS.app.route(true); window.scrollTo(0, 0); }); await sleep(500);
      const r = await Z((tab) => { const svg = document.querySelector("#inhalt .kp-szene"); const imgs = Array.from(svg.querySelectorAll("image")).map((i) => i.getAttribute("href"));
        return { pads: imgs.filter((h) => /\/pad-/.test(h)).length, tiles: imgs.filter((h) => /-[1-4]\.webp/.test(h)).length, bg: imgs.some((h) => /bg-/.test(h)) }; }, tab);
      const gebaut = Object.values(tab === "produktion" ? st.p : st.a).filter((n) => n > 0).length, alle = tab === "produktion" ? 8 : 5;
      ok(r.bg && r.tiles === gebaut && r.pads === alle - gebaut, `Szene ${name}/${tab}: ${r.tiles} Gebäude, ${r.pads} Pads (leer) – erwartet ${gebaut}/${alle - gebaut}`);
      await shot("szene-" + tab + "-" + name);
    }
  }
  ok(await Z(() => Array.from(document.querySelectorAll("#inhalt g.kp-marke text")).map((t) => t.textContent).join(",")) === "A,B,C", "Raumflughafen 15+: Buchten A, B, C beschriftet (kein „C+n“)");
  ok(await Z(() => !document.querySelector("#inhalt .kp-szene").classList.contains("kp-hd") && !/\/hd\//.test(document.querySelector("#inhalt .kp-szene").innerHTML)), g.name + ": Standardbilder (kein HD bei " + g.viewport.width + " px × DPR " + g.deviceScaleFactor + ")");
  ok(await Z(() => { const im = Array.from(document.querySelectorAll("#inhalt .kp-szene image")); return im.every((i) => getComputedStyle(i).filter === "none"); }), "keine Filter/Leuchten auf den Ausschnitten");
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
