// Browser-Playtest 0.40.0 – Werft-Hangars (Sandro t189u): PC Konzept C (Querbild, Glaskarten im Bild), Handy Konzept 1 (Quadratbild, Karten darunter).
// Prüft je Gerät alle sechs Tabs (T1–T5, S): Bild geladen (PC quer / Handy quadratisch), 23 Schiffe genau einmal, Schiff anklicken → Cursor im Zahlenfeld,
// keine Überlappung (Karten, Plaketten), kein waagrechtes Scrollen, Bauen eines Schiffs (echte Baulogik + Werft-Aufträge), Sperre bei fehlender Voraussetzung,
// gemerkter Tab nach Neuladen, Umschalter Hangar ↔ Liste, Retro-Ansicht (bleibt Liste), keine Konsolenfehler.
// Aufruf:  node tests/playtest-hangar-0400.js        (SHOTS=/pfad → Screenshots dorthin, Standard: playtest/)
//          LIVE_URL=https://unexist2010.github.io/sternenspiel/ node tests/playtest-hangar-0400.js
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
  { name: "desktop-1920", viewport: { width: 1920, height: 1080 }, isMobile: false, hasTouch: false, deviceScaleFactor: 1 },
  { name: "handy-390", viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 3 },
];
const TIERS = ["t1", "t2", "t3", "t4", "t5", "ts"];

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
  const bildFertig = () => page.waitForFunction(() => { const i = document.querySelector("#werft-hangar img.wh-bild"); return i && i.complete && i.naturalWidth > 0; }, null, { timeout: 15000 });
  const shotHangar = async (n) => {
    await Z(() => { document.getElementById("meldung").className = "meldung"; });
    await page.addStyleTag({ content: ".hauptleiste, #hauptleiste, nav.hauptleiste { visibility: hidden !important; } header.kopf { position: static !important; }" }).catch(() => {}); // feste Menüleiste nicht über das Bild legen
    const el = page.locator("#werft-hangar"); await el.scrollIntoViewIfNeeded(); await sleep(250);
    await el.screenshot({ path: path.join(OUT, n + "-" + g.name + ".png") });
    await Z(() => [...document.querySelectorAll("style")].filter((s) => /hauptleiste, #hauptleiste/.test(s.textContent)).forEach((s) => s.remove()));
  };
  await page.goto(URL_); await Z(() => { localStorage.clear(); localStorage.setItem("sternenspiel-tutorial-aus", "1"); }); await page.reload();
  await page.fill("#eingabe-name", "Sandro"); await page.click("#knopf-neues-spiel");
  await page.waitForSelector('#inhalt[data-seite="uebersicht"]');
  if (await page.isVisible("#dialog")) await page.click("#dialog-ok");
  // Spielstand: Werft 8, Forschung 6 (reicht bis T3 + Spezial), T4/T5 gesperrt; ein paar Schiffe im Hangar
  await Z(() => {
    const z = window.SS.app.zustand, p = z.planeten[0];
    window.SS.DATEN.forschung.forEach((f) => { z.forschung[f.id] = 6; });
    p.gebaeude.werft = 8; p.gebaeude.forschungseinrichtung = 6;
    Object.assign(z.rohstoffe, { metall: 3e6, silizium: 3e6, rohoel: 2e6 });
    p.schiffe = Object.assign(p.schiffe || {}, { kleine_drohne: 40, kleiner_frachter: 9, mittlere_drohne: 18, korvette: 24, fregatte: 12, kreuzer: 5, spionagesonde: 14, kolonieschiff: 1 });
    p.solarsatelliten = 22;
    window.SS.app.route(true);
  });
  await geheZu("#werft", "werft");
  ok(await page.isVisible("#werft-hangar") && await page.isVisible("#werft-box") && await page.isVisible("#werft-info"), "Werft: Hangar + Werft-Aufträge + Werft-Status sichtbar");
  const alle = new Map();
  for (const t of TIERS) {
    await page.click(`[data-aktion="hangar-tier"][data-tier="${t}"]`); await page.waitForSelector(`#werft-hangar[data-tier="${t}"]`); await bildFertig(); await sleep(200);
    const r = await Z((hand) => {
      const box = (e) => { const b = e.getBoundingClientRect(); return { l: b.left, t: b.top, r: b.right, b: b.bottom, w: b.width, h: b.height }; };
      const ueber = (a, b, m = 0) => a.l < b.r - m && b.l < a.r - m && a.t < b.b - m && b.t < a.b - m;
      const H = document.getElementById("werft-hangar"), img = H.querySelector("img.wh-bild"), bu = box(H.querySelector(".wh-buehne"));
      const karten = [...H.querySelectorAll(".wh-karte")], kb = karten.map(box), marken = [...H.querySelectorAll(".wh-anzahl")], mb = marken.map(box);
      let kartenUeber = 0, markenUeber = 0, markeKarte = 0, ausserhalb = 0;
      kb.forEach((a, i) => kb.forEach((b, j) => { if (i < j && ueber(a, b)) kartenUeber++; }));
      mb.forEach((a, i) => mb.forEach((b, j) => { if (i < j && ueber(a, b)) markenUeber++; }));
      mb.forEach((a) => kb.forEach((b) => { if (ueber(a, b)) markeKarte++; }));
      kb.concat(mb).forEach((a) => { if (a.l < bu.l - 0.5 || a.r > bu.r + 0.5) ausserhalb++; });
      // Inhalt einer Karte läuft nicht über
      const zuBreit = karten.filter((k) => k.scrollWidth > k.clientWidth + 1).map((k) => k.getAttribute("data-hangar-schiff"));
      const reihenfolge = !hand ? karten.slice().sort((a, b) => a.getBoundingClientRect().left - b.getBoundingClientRect().left).map((k) => k.getAttribute("data-hangar-schiff")) : karten.slice().sort((a, b) => (Math.round(a.getBoundingClientRect().top / 10) - Math.round(b.getBoundingClientRect().top / 10)) || (a.getBoundingClientRect().left - b.getBoundingClientRect().left)).map((k) => k.getAttribute("data-hangar-schiff"));
      const spalten = new Set(kb.map((b) => Math.round(b.l))).size;
      const unterBild = kb.every((b) => b.t >= bu.b - 1);
      return { ids: karten.map((k) => k.getAttribute("data-hangar-schiff")), src: img.currentSrc, quadrat: Math.abs(bu.w - bu.h) < 2, quer: Math.abs(bu.w / bu.h - 16 / 9) < 0.02,
        kartenUeber, markenUeber, markeKarte, ausserhalb, zuBreit, reihenfolge, spalten, unterBild, imBild: H.querySelector(".wh-halle.n6") ? kb.every((b) => b.t < bu.b - 20 && b.t > bu.t + bu.h * 0.6) : kb.every((b) => b.b <= bu.b + 0.5 && b.t >= bu.t),
        ueberlauf: document.documentElement.scrollWidth - window.innerWidth };
    }, handy);
    r.ids.forEach((id) => alle.set(id, (alle.get(id) || 0) + 1));
    const H = await Z((t) => { const h = window.SS.DATEN.hangarNachId(t); return { reihe: h.quadrat.reihe, quer: h.quer.map((q) => q.id) }; }, t);
    if (handy) {
      ok(/-quadrat\.webp$/.test(r.src) && r.quadrat && r.unterBild, `${t}: Handy – quadratisches Bild, Karten unter dem Bild (${r.src.split("/").pop()})`);
      const erw = { 4: 2, 3: 3, 2: 2, 6: 3 }[r.ids.length];
      ok(r.reihenfolge.join() === H.reihe.join() && r.spalten === erw, `${t}: Karten in derselben Anordnung wie im Bild (${r.spalten} Spalten: ${r.reihenfolge.join(", ")})`);
    } else {
      ok(/hangar-t.\.webp$|hangar-ts\.webp$/.test(r.src) && r.quer && r.imBild, `${t}: PC – Querbild 16:9, Glaskarten unten im Bild (${r.src.split("/").pop()})`);
      ok(r.reihenfolge.join() === H.quer.join(), `${t}: Karten von links nach rechts wie die Schiffe (${r.reihenfolge.join(", ")})`);
    }
    ok(r.kartenUeber === 0 && r.markenUeber === 0 && r.markeKarte === 0 && r.ausserhalb === 0 && r.zuBreit.length === 0,
      `${t}: keine Überlappung (Karten ${r.kartenUeber}, Plaketten ${r.markenUeber}, Plakette/Karte ${r.markeKarte}, außerhalb ${r.ausserhalb}, Inhalt zu breit: ${r.zuBreit.join(",") || "–"})`);
    ok(r.ueberlauf <= 1, `${t}: kein waagrechtes Scrollen (${r.ueberlauf})`);
    // Schiff anklicken → Cursor im Zahlenfeld (jedes Schiff)
    const fokusFehler = [];
    for (const id of r.ids) {
      const pkt = await Z((i) => {
        const b = document.querySelector(`#werft-hangar .wh-klick[data-id="${i}"]`); b.scrollIntoView({ block: "center" }); const q = b.getBoundingClientRect();
        // freien Punkt der Klickfläche suchen (nicht unter Plakette/Karte)
        for (const fy of [0.45, 0.35, 0.55, 0.25, 0.65, 0.75]) for (const fx of [0.5, 0.4, 0.6, 0.3, 0.7]) {
          const x = q.left + q.width * fx, y = q.top + q.height * fy, e = document.elementFromPoint(x, y);
          if (e === b) return { x, y };
        }
        return null;
      }, id);
      if (!pkt) { fokusFehler.push(id + " (keine freie Klickstelle)"); continue; }
      await sleep(120);
      if (handy) await page.touchscreen.tap(pkt.x, pkt.y); else await page.mouse.click(pkt.x, pkt.y);
      await sleep(700); // sanftes Scrollen abwarten
      const f = await Z((i) => { const a = document.activeElement; const k = document.querySelector(`#werft-hangar .wh-kegel[data-hangar-schiff="${i}"]`); const rr = a && a.getBoundingClientRect();
        return { ok: !!a && a.matches(`input[data-menge="${i}"]`), kegel: !!k && k.classList.contains("aktiv"), sichtbar: !!rr && rr.top >= document.querySelector("header.kopf").getBoundingClientRect().bottom && rr.bottom <= document.getElementById("hauptleiste").getBoundingClientRect().top + 1 }; }, id);
      if (!f.ok || !f.kegel || !f.sichtbar) fokusFehler.push(id + JSON.stringify(f));
    }
    ok(fokusFehler.length === 0, `${t}: Schiff anklicken → Zahlenfeld fokussiert + Lichtkegel, Feld sichtbar (${r.ids.length} Schiffe) ${fokusFehler.join(" ")}`);
    await Z(() => { document.activeElement && document.activeElement.blur && document.activeElement.blur(); window.scrollTo(0, 0); });
    if (t === "t2") { await Z(() => { const b = document.querySelector('#werft-hangar .wh-klick[data-id="fregatte"]'); b.click(); }); await sleep(200); await shotHangar("hangar-t2-fokus"); await Z(() => document.activeElement.blur()); }
    await page.mouse.move(2, 2); await Z(() => [...document.querySelectorAll("#werft-hangar .aktiv, #werft-hangar .hover")].forEach((e) => { e.classList.remove("aktiv"); e.classList.remove("hover"); }));
    await shotHangar("hangar-" + t);
  }
  ok(alle.size === 23 && [...alle.values()].every((n) => n === 1), `Alle 23 Schiffe genau einmal in den Hangars (${alle.size})`);
  const fehlend = await Z((ids) => window.SS.DATEN.schiffe.map((s) => s.id).filter((i) => !ids.includes(i)), [...alle.keys()]);
  ok(fehlend.length === 0, "Kein Schiff fehlt " + fehlend.join(","));

  // Gesperrt: T5 (Werft 8 < nötig) → Bauen deaktiviert, Hinweis „fehlt“
  await page.click('[data-aktion="hangar-tier"][data-tier="t5"]'); await sleep(300);
  ok(!(await page.isEnabled('#werft-hangar button[data-aktion="schiff-bauen"][data-id="titan"]')) && /fehlt:/.test(await page.textContent('#werft-hangar .wh-karte[data-hangar-schiff="titan"]')), "T5: Titan gesperrt (Bauen deaktiviert, „fehlt: …“)");

  // Bauen: T1 Kleine Drohne × 3
  await page.click('[data-aktion="hangar-tier"][data-tier="t1"]'); await sleep(300);
  const vor = await Z(() => ({ q: (window.SS.app.zustand.planeten[0].werftauftraege || []).length, m: window.SS.app.zustand.rohstoffe.metall }));
  await page.fill('#werft-hangar input[data-menge="kleine_drohne"]', "3"); await sleep(150);
  ok(/7\.500/.test(await page.textContent('#werft-hangar [data-kosten-fuer="kleine_drohne"]')), "Kostenvorschau rechnet × Menge (3 × 2.500 Metall = 7.500)");
  await page.click('#werft-hangar button[data-aktion="schiff-bauen"][data-id="kleine_drohne"]'); await sleep(400);
  const nach = await Z(() => ({ q: (window.SS.app.zustand.planeten[0].werftauftraege || []).length, m: window.SS.app.zustand.rohstoffe.metall, a: (window.SS.app.zustand.planeten[0].werftauftraege || []).slice(-1)[0] }));
  ok(nach.q === vor.q + 1 && nach.a.id === "kleine_drohne" && nach.a.menge === 3 && vor.m - nach.m >= 7499, `Bauen: Auftrag 3× Kleine Drohne in der Werft-Warteschlange, Metall −${Math.round(vor.m - nach.m)}`);
  ok(/3× Kleine Drohne/.test(await page.textContent("#werft-box")) && /\+3/.test(await page.textContent('#werft-hangar .wh-anzahl[data-hangar-schiff="kleine_drohne"]')), "Werft-Aufträge zeigen den Auftrag, Plakette „40 +3“");
  ok(await page.isVisible('#werft-hangar [data-aktion="hangar-tier"][data-tier="t1"] .wh-tab-bau'), "Tab T1 zeigt Punkt „im Bau“");
  await shotHangar("hangar-t1-nach-bauen");
  // max-Knopf
  await page.click('#werft-hangar button[data-aktion="schiff-max"][data-id="kleiner_frachter"]'); await sleep(150);
  const maxV = Number(await page.inputValue('#werft-hangar input[data-menge="kleiner_frachter"]'));
  ok(maxV > 1, "max füllt die bezahlbare Höchstmenge ein (" + maxV + ")");
  // gemerkter Tab nach Neuladen + Spielstand
  await page.click('[data-aktion="hangar-tier"][data-tier="t3"]'); await sleep(300);
  await Z(() => window.SS.app.speichern && window.SS.app.speichern(true)); await page.reload();
  await page.click(`#profil-liste .profil:has(b:text-is("Sandro")) [data-aktion="spielen"]`); await page.waitForSelector("#bildschirm-spiel.aktiv"); await sleep(300);
  if (await page.isVisible("#dialog")) await page.click("#dialog-ok");
  await geheZu("#werft", "werft");
  ok(await page.isVisible('#werft-hangar[data-tier="t3"]') && (await Z(() => (window.SS.app.zustand.planeten[0].werftauftraege || []).length)) === nach.q, "Nach Neuladen: Tab T3 gemerkt, Werft-Auftrag noch da");
  // Hangar ↔ Liste
  await page.click('[data-aktion="werft-ansicht"][data-wert="liste"]'); await sleep(300);
  ok((await page.locator("article.schiff-kachel").count()) === 23 && (await page.locator("#werft-hangar").count()) === 0, "Umschalter „Liste“: bisherige 23 Kacheln");
  await page.click('[data-aktion="werft-ansicht"][data-wert="hangar"]'); await sleep(300);
  ok(await page.isVisible("#werft-hangar"), "Umschalter „Hangar“ zurück");
  // Retro-Ansicht: Werft bleibt Liste (funktionsfähig)
  await geheZu("#uebersicht", "uebersicht"); await Z(() => { document.querySelector('[data-aktion="ansicht"][data-wert="retro"]').click(); }); await sleep(400);
  await geheZu("#werft", "werft");
  ok(await Z(() => document.body.classList.contains("retro-an")) && (await page.locator("#retro-werft article.schiff-kachel").count()) === 23 && (await page.locator("#werft-hangar").count()) === 0, "Retro: Werft als Liste (23 Kacheln), kein Hangar");
  const rq = await Z(() => (window.SS.app.zustand.planeten[0].werftauftraege || []).length);
  await page.fill('#retro-werft input[data-menge="spionagesonde"]', "2"); await page.click('#retro-werft button[data-aktion="schiff-bauen"][data-id="spionagesonde"]'); await sleep(400);
  ok((await Z(() => (window.SS.app.zustand.planeten[0].werftauftraege || []).length)) === rq + 1, "Retro: Bauen funktioniert weiter");
  await Z(() => window.scrollTo(0, 0)); await page.screenshot({ path: path.join(OUT, "retro-werft-" + g.name + ".png") });
  ok((await Z(() => document.documentElement.scrollWidth - window.innerWidth)) <= 1, "Retro: kein waagrechtes Scrollen");
  await geheZu("#uebersicht", "uebersicht"); await Z(() => { const b = document.querySelector('[data-aktion="ansicht"][data-wert="standard"]'); if (b) b.click(); }); await sleep(300);
  ok(fehler.length === 0, "keine Konsolenfehler " + fehler.join(" | "));
  await ctx.close();
}
(async () => {
  const browser = await chromium.launch({ executablePath: CHROME, headless: true });
  for (const g of GERAETE) await lauf(browser, g);
  await browser.close();
  console.log(`\n${pruefungen - fehlschlaege}/${pruefungen} OK`); process.exit(fehlschlaege ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
