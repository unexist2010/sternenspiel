"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { ladeSpiel } = require("./lade-spiel");

const ROOT = path.resolve(__dirname, "..");

test("0.42.1: Version & alle 34 individuellen Schutzplanen-Assets vorhanden", () => {
  const SS = ladeSpiel();
  assert.equal(SS.VERSION, "0.42.1");
  assert.equal(typeof SS.DATEN.planeBild, "function");

  const alle = [];
  for (const h of SS.DATEN.hangars) for (const q of h.quer) alle.push(q);
  for (const h of SS.DATEN.verteidigungHangars) for (const q of h.quer) alle.push(q);
  assert.equal(alle.length, 34, "23 Schiffe + 11 Verteidigungsanlagen = 34 Einheiten");

  for (const q of alle) {
    const rel = SS.DATEN.planeBild(q.id);
    assert.equal(rel, `assets/hangar/planen/${q.id}.webp`);
    assert.ok(fs.existsSync(path.join(ROOT, rel)), `Fehlende Plane: ${rel}`);
    assert.ok(Array.isArray(q.plane) && q.plane.length === 4, `Fehlende plane-Box bei ${q.id}`);
  }
});

test("0.42.1: Mobile Gebäude Produktion hat Ölverbrennung oben rechts und alle Kunststoffwerke T1–T3 unten in einer Reihe", () => {
  const SS = ladeSpiel();
  const prod = SS.DATEN.gebaeudeMobil.produktion;
  assert.deepEqual(Array.from(prod.reihe), [
    "metallmine", "siliziummine", "bohrstation", "oelverbrennung",
    "solarfarm", "kunststoffwerk_t1", "kunststoffwerk_t2", "kunststoffwerk_t3"
  ]);
  assert.ok(prod.lage.oelverbrennung.cx > 80 && prod.lage.oelverbrennung.oben < 35);
  assert.ok(prod.lage.kunststoffwerk_t1.oben > 45 && prod.lage.kunststoffwerk_t2.oben > 45 && prod.lage.kunststoffwerk_t3.oben > 45);
});

test("0.42.1: Desktop Gebäude-Umschalter im Rahmen ist statisch oben integriert", () => {
  const css = fs.readFileSync(path.join(ROOT, "css/style.css"), "utf8");
  assert.match(css, /\.kp-rahmen \.gebaeude-tabs\s*\{[^}]*position:\s*static/);
});

test("0.42.1: Weltraum Mobile rendert Glas-Steuerleiste ohne Nachbarsystem-Vorschläge (#wr-fenster)", () => {
  const SS = ladeSpiel();
  const z = SS.kern.zustand.neuerSpielstand({ name: "Tester", planet: "Terra", jetzt: Date.now() });
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[c]));
  const ui = SS.ui.weltraum({
    zustand: () => z,
    hp: () => z.planeten[0],
    teile: () => [],
    esc,
    breit: () => false,
    box: (titel, inhalt, extra, attr) => `<section class="box ${extra || ""}"${attr || ""}><h2>${titel}</h2>${inhalt}</section>`
  });
  const html = ui.seite();
  assert.ok(html.includes('class="wr-mobil-nav"'), "Mobile Glas-Nav vorhanden");
  assert.ok(!html.includes('id="wr-fenster"'), "Mobile Nachbarsystem-Vorschläge entfernt");
});
