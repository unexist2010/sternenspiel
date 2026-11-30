// 0.25.0 (Sandro pt85u): Planetenkarte – Tab-Zuordnung, keine Verteidigung, Wuchsstufen, Startplatz-Türme.
const test = require("node:test");
const assert = require("node:assert");
const { ladeSpiel } = require("./lade-spiel");

test("Planetenkarte: Produktion 8 / Anlagen 5 Gebäude, alle aus gebaeude.js, keine Verteidigung", () => {
  const SS = ladeSpiel(), K = SS.ui.planetenkarte;
  assert.strictEqual(JSON.stringify(K.ids("produktion").slice().sort()), JSON.stringify(["bohrstation", "kunststoffwerk_t1", "kunststoffwerk_t2", "kunststoffwerk_t3", "metallmine", "oelverbrennung", "siliziummine", "solarfarm"]));
  assert.strictEqual(JSON.stringify(K.ids("anlagen").slice().sort()), JSON.stringify(["forschungseinrichtung", "geologiestation", "raumflughafen", "verteidigungswerft", "werft"]));
  const alle = K.ids("produktion").concat(K.ids("anlagen"));
  assert.strictEqual(alle.length, SS.DATEN.gebaeude.length, "jedes Gebäude genau einmal");
  SS.DATEN.gebaeude.forEach((d) => assert.ok(alle.includes(d.id), d.id + " fehlt auf der Karte"));
  assert.ok(!alle.some((id) => SS.DATEN.verteidigungNachId && SS.DATEN.verteidigungNachId(id)), "keine Verteidigungsanlage auf der Karte");
  assert.strictEqual(K.tabVon("geologiestation"), "anlagen");
  assert.strictEqual(K.tabVon("solarfarm"), "produktion");
});

test("Planetenkarte: Wuchsstufen und Szene", () => {
  const SS = ladeSpiel(), K = SS.ui.planetenkarte;
  assert.strictEqual(JSON.stringify([0, 1, 4, 5, 9, 10, 14, 15, 40].map(K.wuchs)), "[0,1,1,2,2,3,3,4,4]");
  const leer = K.szene("produktion", { stufen: {}, gesperrt: {} });
  assert.strictEqual(leer.plaetze.length, 8);
  assert.ok(leer.plaetze.every((p) => p.x > 0 && p.x < 100 && p.schildY >= 0 && p.schildY < 100));
  const a = K.szene("anlagen", { stufen: { raumflughafen: 1, werft: 12 }, gesperrt: {}, startplaetze: { liste: [{ buchstabe: "A", stufe: 10 }, { buchstabe: "B", stufe: 2 }, { buchstabe: "C", stufe: 0 }], naechster: "C", naechsterFrei: false } });
  assert.ok(/>A<\/text>/.test(a.svg) && />B<\/text>/.test(a.svg), "Starttürme A und B beschriftet");
  assert.strictEqual((a.svg.match(/turm-rakete\.webp/g) || []).length, 2, "zwei Raketen für zwei gebaute Startplätze");
  assert.ok(/werft-3\.webp/.test(a.svg), "Werft Stufe 12 → Wuchsstufe 3");
  assert.ok(/turm-leer\.webp/.test(a.svg), "nächster Turm (gesperrt) sichtbar");
  assert.ok(/pad-plus\.webp/.test(a.svg), "leere Plätze mit +");
});

test("Planetenkarte 0.26.0: Bitmap-Sprites, SVG nur als Ersatz", () => {
  const SS = ladeSpiel(), K = SS.ui.planetenkarte;
  const fs = require("fs"), path = require("path");
  K.bilder().forEach((u) => { const f = path.join(__dirname, "..", u.split("?")[0]); assert.ok(fs.existsSync(f), "Asset fehlt: " + f); });
  const b = K.szene("produktion", { stufen: { metallmine: 16 }, gesperrt: {} });
  assert.ok(/bg-produktion\.webp/.test(b.svg) && /metallmine-4\.webp/.test(b.svg));
  K.nurSvg = true;
  const f = K.szene("produktion", { stufen: { metallmine: 16 }, gesperrt: {} });
  assert.ok(!/\.webp/.test(f.svg) && f.plaetze.length === 8, "Ersatz-SVG ohne Bilddateien");
  K.nurSvg = false;
});
