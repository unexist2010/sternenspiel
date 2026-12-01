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
  const sp = { liste: [{ buchstabe: "A", stufe: 10 }, { buchstabe: "B", stufe: 2 }, { buchstabe: "C", stufe: 0 }], naechster: "C", naechsterFrei: false };
  // 0.28.0: Hangar-Komplex nach Raumflughafen-Stufe; Buchstaben der gebauten Startplätze an den Buchten
  const a = K.szene("anlagen", { stufen: { raumflughafen: 1, werft: 12 }, gesperrt: {}, startplaetze: sp });
  assert.ok(/raumflughafen-1\.webp/.test(a.svg) && />A<\/text>/.test(a.svg) && !/\+1</.test(a.svg), "Stufe 1: ein Hangar, nur A (kein „+n“, 0.28.1)");
  assert.ok(/werft-3\.webp/.test(a.svg), "Werft Stufe 12 → Wuchsstufe 3");
  assert.ok(/pad-forschungseinrichtung\.webp/.test(a.svg) && !/pad-werft\.webp/.test(a.svg), "Pad nur auf leeren Plätzen");
  const b = K.szene("anlagen", { stufen: { raumflughafen: 10 }, gesperrt: {}, startplaetze: sp });
  assert.ok(/raumflughafen-3\.webp/.test(b.svg) && />A<\/text>/.test(b.svg) && />B<\/text>/.test(b.svg) && (b.svg.match(/kp-marke/g) || []).length === 3, "Stufe 10: A, B + Schloss für C");
  const c = K.szene("anlagen", { stufen: {}, gesperrt: { raumflughafen: true }, startplaetze: sp });
  assert.ok(/pad-raumflughafen\.webp/.test(c.svg) && !/raumflughafen-\d\.webp/.test(c.svg), "leerer Raumflughafen = Pad");
});

test("Planetenkarte 0.26.0: Bitmap-Sprites, SVG nur als Ersatz", () => {
  const SS = ladeSpiel(), K = SS.ui.planetenkarte;
  const fs = require("fs"), path = require("path");
  K.bilder().forEach((u) => { const f = path.join(__dirname, "..", u.split("?")[0]); assert.ok(fs.existsSync(f), "Asset fehlt: " + f); });
  const b = K.szene("produktion", { stufen: { metallmine: 16 }, gesperrt: {} });
  assert.ok(/bg-produktion\.webp/.test(b.svg) && /metallmine-4\.webp/.test(b.svg) && /assets\/szene\//.test(b.svg));
  K.hd = true;
  const hd = K.szene("anlagen", { stufen: { werft: 3 }, gesperrt: {} });
  assert.ok(/assets\/szene\/hd\/bg-anlagen\.webp/.test(hd.svg) && /hd\/werft-1\.webp/.test(hd.svg) && /kp-hd/.test(hd.svg), "HD-Bilder (0.28.1)");
  K.hd = false;
  assert.ok(!/\/hd\//.test(K.szene("anlagen", { stufen: {}, gesperrt: {} }).svg), "Standardbilder ohne HD");
  delete K.hd;
  K.nurSvg = true;
  const f = K.szene("produktion", { stufen: { metallmine: 16 }, gesperrt: {} });
  assert.ok(!/\.webp/.test(f.svg) && f.plaetze.length === 8, "Ersatz-SVG ohne Bilddateien");
  K.nurSvg = false;
});
