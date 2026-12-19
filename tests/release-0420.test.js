"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { ladeSpiel } = require("./lade-spiel");

const ROOT = path.resolve(__dirname, "..");
const lies = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");

function helfer(SS, z) {
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[c]));
  return {
    esc,
    box: (t, inh, r, attr) => `<section class="box"${attr || ""}><div class="box-kopf"><span>${t}</span>${r || ""}</div><div class="box-inhalt">${inh}</div></section>`,
    kostenHtml: (k) => Object.keys(k).map((x) => `${x}:${k[x]}`).join(" "),
    infoKnopf: (art, id) => `<button class="info-knopf" data-info="${art}:${id}">i</button>`,
    zustand: () => z,
    hp: () => z.planeten[0],
    teile: () => [],
    breit: () => false
  };
}

test("Version 0.42.1 überall konsistent + PREMIUM_SIMULATOR false", () => {
  const SS = ladeSpiel();
  assert.equal(SS.VERSION, "0.42.1");
  assert.equal(SS.BALANCE.PREMIUM_SIMULATOR, false);
  assert.equal(JSON.parse(lies("package.json")).version, "0.42.1");
  const idx = lies("index.html");
  assert.match(idx, /data-version="0\.42\.1"/);
  assert.match(idx, /id="version-anzeige">0\.42\.1</);
  assert.match(lies("CHANGELOG.md"), /^## \[0\.42\.1\]/m);
});

test("Neue 0.42.1 WebP-Assets vorhanden und Koordinaten in hangar.js aktualisiert", () => {
  const SS = ladeSpiel(), D = SS.DATEN;
  const dateien = [
    "assets/hangar/hangar-t3.webp",
    "assets/hangar/hangar-t5.webp",
    "assets/hangar/verteidigung-d1.webp",
    "assets/hangar/verteidigung-d2.webp",
    "assets/hangar/schiff-plane.webp",
    "assets/hangar/gebaeude-produktion-quadrat.webp",
    "assets/hangar/gebaeude-anlagen-quadrat.webp"
  ];
  for (const d of dateien) {
    const b = fs.readFileSync(path.join(ROOT, d));
    assert.equal(b.toString("ascii", 0, 4) + b.toString("ascii", 8, 12), "RIFFWEBP", d);
  }
  assert.equal(D.schiffPlaneBild, "assets/hangar/schiff-plane.webp");
  assert.deepEqual(Array.from(D.hangarNachId("t3").quer.find((x) => x.id === "kreuzer").hit), [7, 37, 21, 37]);
  assert.deepEqual(Array.from(D.hangarNachId("t5").quer.find((x) => x.id === "titan").hit), [51, 14, 44, 57]);
  assert.deepEqual(Array.from(D.verteidigungHangarNachId("d1").quer.find((x) => x.id === "raketenbatterie").hit), [17, 15, 23, 19]);
  assert.deepEqual(Array.from(D.verteidigungHangarNachId("d2").quer.find((x) => x.id === "empwerfer").hit), [54, 36, 38, 43]);
  assert.equal(D.gebaeudeMobil.produktion.reihe.length, 8);
  assert.equal(D.gebaeudeMobil.anlagen.reihe.length, 5);
  assert.equal(D.hangarNachId("ts").name, "Spezial-Hangar");
  assert.equal(D.verteidigungHangarNachId("s").name, "Spezialverteidigung");
});

test("Werft: gesperrte Reiter mit 🔒, Fallback auf offenen Reiter, Schutzplane & verschlankte gesperrte Glaskarte", () => {
  const SS = ladeSpiel();
  const z = SS.kern.zustand.neuerSpielstand({ name: "Tester", planet: "Terra", jetzt: Date.now() });
  z.planeten[0].gebaeude.werft = 2;
  Object.assign(z.forschung, { verbrennung: 1, computer: 1, waffen: 1 }); // T1 teilweise offen (kleine_drohne), T2-T5 gesperrt
  z.einstellungen = { werftHangar: "t5" }; // gesperrter Reiter → Fallback auf T1
  const W = SS.ui.werft(helfer(SS, z));
  const html = W.seite();
  assert.match(html, /id="werft-hangar" data-tier="t1"/, "Fallback auf ersten offenen Reiter");
  assert.match(html, /data-tier="t5"[^>]*>T5<span class="wh-tab-lock"/, "Gesperrter Reiter T5 hat 🔒");
  assert.match(html, /class="wh-plane" src="assets\/hangar\/planen\/[a-z0-9_]+\.webp"[^>]*data-hangar-schiff="schwere_drohne"/, "Schutzplane auf gesperrtem Schiff");
  assert.doesNotMatch(html, /data-menge="schwere_drohne"/, "Kein Mengenfeld bei gesperrtem Schiff");
  assert.doesNotMatch(html, /data-kosten-fuer="schwere_drohne"/, "Keine Preise bei gesperrtem Schiff");
  assert.match(html, /data-menge="kleine_drohne"/, "Offenes Schiff hat Mengenfeld");
  assert.match(html, /Keine Schiffe im Bau<\/p>/, "Schlanke leere Auftragsbox");
  assert.ok(W.seiteInfo().titel.includes("Werft"), "seiteInfo für Seitenkopf-ⓘ vorhanden");

  // Master-Modus: alle Reiter offen, keine Schutzplane
  z.einstellungen.master = true;
  z.einstellungen.werftHangar = "t5";
  const htmlMaster = W.seite();
  assert.match(htmlMaster, /id="werft-hangar" data-tier="t5"/);
  assert.doesNotMatch(htmlMaster, /class="wh-plane"/);
});

test("Verteidigung: gesperrte Reiter (🔒), individuelle Schutzplanen, EMP-Badge, kein Simulator, Weitere Informationen eingeklappt", () => {
  const SS = ladeSpiel();
  const z = SS.kern.zustand.neuerSpielstand({ name: "Tester", planet: "Terra", jetzt: Date.now() });
  z.planeten[0].gebaeude.verteidigungswerft = 2; // D1 teilweise offen (raketenbatterie), D2 & S gesperrt
  z.einstellungen = { vertHangar: "d2" };
  const V = SS.ui.verteidigung(helfer(SS, z));
  const html = V.seite();
  assert.match(html, /id="vert-hangar" data-tier="d1"/, "Fallback auf D1");
  assert.match(html, /data-tier="d2"[^>]*>D2<span class="wh-tab-lock"/, "Gesperrter Reiter D2 hat 🔒");
  assert.match(html, /class="wh-plane" src="assets\/hangar\/planen\/[a-z0-9_]+\.webp"[^>]*data-hangar-def="pulslaser"/, "Individuelle Schutzplane auf gesperrter Verteidigung");
  assert.doesNotMatch(html, /data-def-menge="pulslaser"/, "Gesperrte Verteidigung ohne Mengenfeld/Preise");
  assert.match(html, /<span>Leichte Verteidigung<\/span>/, "Kein doppeltes 'Verteidigung'");
  assert.match(html, /Aktuelle Verteidigungsaufträge/, "Auftragsbox umbenannt");
  assert.match(html, /Keine Anlagen im Bau<\/p>/, "Schlanke leere Auftragsbox");
  assert.match(html, /<details class="box" id="vert-mehr-info">/, "Weitere Informationen eingeklappt");
  assert.doesNotMatch(html, /id="sim-box"/, "Kampf-Simulator ausgeblendet bei PREMIUM_SIMULATOR=false");

  // Listenansicht: EMP-Badge beim EMP-Werfer
  z.einstellungen.vertAnsicht = "liste";
  const listeHtml = V.seite();
  assert.match(listeHtml, /class="waffe-marke emp">EMP</, "EMP-Werfer hat EMP-Badge statt unbewaffnet");
  assert.ok(V.seiteInfo().titel.includes("Verteidigungswerft"));
});

test("Keine spielersichtbaren OGame-Verweise oder (0.17.0) mehr in Daten & UI", () => {
  const SS = ladeSpiel();
  const texte = []
    .concat(SS.DATEN.gebaeude.map((x) => (x.beschreibung || "") + " " + (x.info || "")))
    .concat(SS.DATEN.forschung.map((x) => (x.beschreibung || "") + " " + (x.info || "")))
    .concat(SS.DATEN.schiffe.map((x) => (x.beschreibung || "") + " " + (x.info || "")))
    .concat(SS.DATEN.verteidigung.map((x) => (x.beschreibung || "") + " " + (x.info || "")));
  for (const t of texte) {
    assert.doesNotMatch(t, /OGame/i, "Kein OGame in: " + t);
    assert.doesNotMatch(t, /0\.17\.0/, "Kein 0.17.0 in: " + t);
  }
  assert.doesNotMatch(lies("js/ui/app.js"), /OGame-Produktionsfaktor/);
});

test("Flotte: Konzept A (Filter, 3-teiliges Akkordeon, mobile Startleiste), Dropdown Vergangene Flüge & Berichte, keine doppelten Titel", () => {
  const SS = ladeSpiel();
  const z = SS.kern.zustand.neuerSpielstand({ name: "Tester", planet: "Terra", jetzt: Date.now() });
  z.planeten[0].schiffe.kleine_drohne = 5;
  z.letzteExpeditionen = [{ ziel: { sektor: 1, system: 1, planet: 13 }, halten: 1, art: "nichts", text: "Leerer Raum" }];
  const F = SS.ui.flotte(helfer(SS, z));
  const html = F.seite();
  assert.match(html, /id="send-step-1"[\s\S]*1\. Schiffe wählen/);
  assert.match(html, /id="send-step-2"[\s\S]*2\. Ziel &amp; Mission/);
  assert.match(html, /id="send-ladung"[\s\S]*3\. Fracht beladen/);
  assert.match(html, /id="send-leiste-mobil"/);
  assert.match(html, /data-aktion="send-filter" data-kat="kampf"/);
  assert.match(html, /<details class="box" id="flotte-vergangene"><summary class="box-kopf"><span>Vergangene Flüge &amp; Berichte<\/span>/);
  assert.doesNotMatch(html, /<summary[^>]*><span>Startplatz<\/span>[\s\S]*<div class="box-kopf"><span>Startplatz<\/span>/);
});

test("Weltraum Handy-Navigation direkt im Sonnensystem-Kopf & Missionen am Handy eingeklappt & Rangliste ohne doppelten Titel", () => {
  const SS = ladeSpiel();
  const z = SS.kern.zustand.neuerSpielstand({ name: "Tester", planet: "Terra", jetzt: Date.now() });
  const wrHtml = SS.ui.weltraum(helfer(SS, z)).seite();
  assert.match(wrHtml, /id="wr-system-box"[\s\S]*id="wr-sek-zurueck"[\s\S]*id="wr-sek-vor"[\s\S]*id="wr-zurueck"[\s\S]*id="wr-vor"/);
  assert.doesNotMatch(wrHtml, /<span>Navigation<\/span>/, "Keine sperrige Extra-Box Navigation oben");

  const miHtml = SS.ui.missionen(helfer(SS, z)).seite();
  assert.match(miHtml, /<details class="box mi-klapp" id="tutorial-box">/, "Tutorial am Handy eingeklappt");
  assert.match(miHtml, /<details class="box mi-klapp" id="mission-liste">/, "Alle Missionen am Handy eingeklappt");

  const rlHtml = SS.ui.rangliste(helfer(SS, z)).seite();
  assert.doesNotMatch(rlHtml, /<span>Rangliste<\/span>/, "Rangliste ohne doppelten Titel");
});

test("Tutorial: neuer Schritt 'Hilfe & Details (i)' im Kapitel Aufbau + Forschung/Werft verweisen auf #seiten-info", () => {
  const SS = ladeSpiel(), k = SS.kern.tutorial.kapitel();
  const idx = k.start.findIndex((s) => s.titel === "Gebäude · Produktion");
  assert.ok(idx >= 0);
  assert.equal(k.start[idx + 1].titel, "Hilfe & Details (i)");
  assert.equal(k.start[idx + 1].fokus, "#seiten-info");
  assert.ok(k.forschung.some((s) => s.fokus === "#seiten-info"));
  assert.ok(k.werft.some((s) => s.fokus === "#seiten-info"));
});
