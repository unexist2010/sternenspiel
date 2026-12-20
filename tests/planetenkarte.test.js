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
  const spKlein = { liste: [{ buchstabe: "A", stufe: 2 }, { buchstabe: "B", stufe: 0 }], naechster: "B", naechsterFrei: false };
  const spMittel = { liste: [{ buchstabe: "A", stufe: 5 }, { buchstabe: "B", stufe: 0 }], naechster: "B", naechsterFrei: false };
  const sp = { liste: [{ buchstabe: "A", stufe: 10 }, { buchstabe: "B", stufe: 2 }, { buchstabe: "C", stufe: 0 }], naechster: "C", naechsterFrei: false };
  // Anlagen v3: 5 Zustände (0 Leer, 1 Baustelle, 2 Klein [1–3], 3 Mittel [4–7], 4 Groß [8+]), ohne Pad-Overlay
  const a = K.szene("anlagen", { stufen: { raumflughafen: 1, werft: 5 }, gesperrt: {}, startplaetze: spKlein });
  assert.ok(/raumflughafen-2\.webp/.test(a.svg) && />A<\/text>/.test(a.svg) && !/\+1</.test(a.svg), "Startplatz-Summe 2 → Klein (-2.webp) mit A");
  assert.ok(/werft-3\.webp/.test(a.svg), "Werft Stufe 5 → Mittel (-3.webp)");
  assert.ok(!/pad-forschungseinrichtung\.webp/.test(a.svg) && !/forschungseinrichtung-\d\.webp/.test(a.svg), "Stufe 0 Leer ohne Pad-Overlay");
  const b = K.szene("anlagen", { stufen: { raumflughafen: 1 }, gesperrt: {}, startplaetze: spMittel });
  assert.ok(/raumflughafen-3\.webp/.test(b.svg) && />A<\/text>/.test(b.svg), "Startplatz-Summe 5 → Mittel B2 (-3.webp)");
  const bGross = K.szene("anlagen", { stufen: { raumflughafen: 1 }, gesperrt: {}, startplaetze: sp });
  assert.ok(/raumflughafen-4\.webp/.test(bGross.svg) && />A<\/text>/.test(bGross.svg) && />B<\/text>/.test(bGross.svg) && (bGross.svg.match(/kp-marke/g) || []).length === 3, "Startplatz-Summe 12 → Groß B3 (-4.webp): A, B + Schloss für C");
  const c = K.szene("anlagen", { stufen: {}, gesperrt: { raumflughafen: true }, startplaetze: sp });
  assert.ok(!/pad-raumflughafen\.webp/.test(c.svg) && !/raumflughafen-\d\.webp/.test(c.svg), "leerer Raumflughafen ohne Pad-Overlay");
});

test("Planetenkarte 0.26.0: Bitmap-Sprites, SVG nur als Ersatz", () => {
  const SS = ladeSpiel(), K = SS.ui.planetenkarte;
  const fs = require("fs"), path = require("path");
  K.bilder().forEach((u) => { const f = path.join(__dirname, "..", u.split("?")[0]); assert.ok(fs.existsSync(f), "Asset fehlt: " + f); });
  const b = K.szene("produktion", { stufen: { metallmine: 16 }, gesperrt: {} });
  assert.ok(/bg-produktion\.webp/.test(b.svg) && /metallmine-4\.webp/.test(b.svg) && /assets\/szene\//.test(b.svg));
  K.hd = true;
  const hd = K.szene("anlagen", { stufen: { werft: 3 }, gesperrt: {} });
  assert.ok(/assets\/szene\/hd\/bg-anlagen\.webp/.test(hd.svg) && /hd\/werft-2\.webp/.test(hd.svg) && /kp-hd/.test(hd.svg), "HD-Bilder (Anlagen v3)");
  K.hd = false;
  assert.ok(!/\/hd\//.test(K.szene("anlagen", { stufen: {}, gesperrt: {} }).svg), "Standardbilder ohne HD");
  delete K.hd;
  K.nurSvg = true;
  const f = K.szene("produktion", { stufen: { metallmine: 16 }, gesperrt: {} });
  assert.ok(!/\.webp/.test(f.svg) && f.plaetze.length === 8, "Ersatz-SVG ohne Bilddateien");
  K.nurSvg = false;
});

test("Planetenkarte Produktion v5: 5-Stufen-Zuordnung (0 Leer, 1 Baustelle, 2 Klein, 3 Mittel, 4 Groß)", () => {
  const SS = ladeSpiel(), K = SS.ui.planetenkarte;
  assert.strictEqual(K.wuchsProduktion(0, false), 0, "Stufe 0 nicht im Bau → 0 (Leer)");
  assert.strictEqual(K.wuchsProduktion(0, true), 1, "Stufe 0 im Bau → 1 (Baustelle)");
  assert.strictEqual(JSON.stringify([1, 2, 3, 4, 5, 7, 8, 15, 40].map((n) => K.wuchsProduktion(n, false))), "[2,2,2,3,3,3,4,4,4]");
  assert.strictEqual(K.wuchsProduktion(2, true), 2, "bereits gebaute Stufe im Ausbau bleibt bei Gebäude-Kachel");
  const mix = K.szene("produktion", {
    stufen: { metallmine: 5, siliziummine: 2, bohrstation: 0, oelverbrennung: 0, solarfarm: 10, kunststoffwerk_t1: 4, kunststoffwerk_t2: 0, kunststoffwerk_t3: 8 },
    gesperrt: {},
    imBau: { bohrstation: true, kunststoffwerk_t2: true }
  });
  assert.ok(/bg-produktion\.webp/.test(mix.svg), "v5 Basiskarte geladen");
  assert.ok(!/pad-oelverbrennung\.webp/.test(mix.svg) && !/oelverbrennung-\d\.webp/.test(mix.svg), "Stufe 0 Leer ohne Pad-Overlay");
  assert.ok(/bohrstation-1\.webp/.test(mix.svg) && /kunststoffwerk_t2-1\.webp/.test(mix.svg), "Stufe 0 im Bau → Baustelle (-1.webp)");
  assert.ok(/siliziummine-2\.webp/.test(mix.svg), "Stufe 2 → Klein (-2.webp)");
  assert.ok(/metallmine-3\.webp/.test(mix.svg) && /kunststoffwerk_t1-3\.webp/.test(mix.svg), "Stufe 4–7 → Mittel (-3.webp)");
  assert.ok(/solarfarm-4\.webp/.test(mix.svg) && /kunststoffwerk_t3-4\.webp/.test(mix.svg), "Stufe 8+ → Groß (-4.webp)");
});

test("Planetenkarte Anlagen v3: 5-Stufen-Zuordnung (0 Leer, 1 Baustelle, 2 Klein, 3 Mittel, 4 Groß)", () => {
  const SS = ladeSpiel(), K = SS.ui.planetenkarte;
  const mix = K.szene("anlagen", {
    stufen: { forschungseinrichtung: 0, geologiestation: 0, werft: 2, verteidigungswerft: 5, raumflughafen: 9 },
    gesperrt: {},
    imBau: { geologiestation: true }
  });
  assert.ok(/bg-anlagen\.webp/.test(mix.svg), "v3 Anlagen-Basiskarte geladen");
  assert.ok(!/pad-forschungseinrichtung\.webp/.test(mix.svg) && !/forschungseinrichtung-\d\.webp/.test(mix.svg), "Stufe 0 Leer ohne Pad-Overlay");
  assert.ok(/geologiestation-1\.webp/.test(mix.svg), "Stufe 0 im Bau → Baustelle (-1.webp)");
  assert.ok(/werft-2\.webp/.test(mix.svg), "Stufe 1–3 → Klein (-2.webp)");
  assert.ok(/verteidigungswerft-3\.webp/.test(mix.svg), "Stufe 4–7 → Mittel (-3.webp)");
  assert.ok(/raumflughafen-4\.webp/.test(mix.svg), "Stufe 8+ → Groß (-4.webp)");
  const bau = K.szene("anlagen", {
    stufen: { raumflughafen: 0 },
    gesperrt: {},
    imBau: { raumflughafen: true }
  });
  assert.ok(/raumflughafen-1\.webp/.test(bau.svg), "Raumflughafen 0→1 im Bau zeigt Baustelle (-1.webp)");
});

test("Planetenkarte Raumflughafen wächst mit Startplatz-Stufen (1–3 Klein, 4–7 Mittel, 8+ Groß)", () => {
  const SS = ladeSpiel(), K = SS.ui.planetenkarte;
  const sp = (stufen) => ({ liste: stufen.map((s, i) => ({ buchstabe: String.fromCharCode(65 + i), stufe: s })) });
  const klein = K.szene("anlagen", { stufen: { raumflughafen: 1 }, gesperrt: {}, startplaetze: sp([2]) });
  const mittel = K.szene("anlagen", { stufen: { raumflughafen: 1 }, gesperrt: {}, startplaetze: sp([5]) });
  const gross = K.szene("anlagen", { stufen: { raumflughafen: 1 }, gesperrt: {}, startplaetze: sp([10, 3]) });
  assert.ok(/raumflughafen-2\.webp/.test(klein.svg), "Startplatz-Summe 2 → Klein (-2.webp)");
  assert.ok(/raumflughafen-3\.webp/.test(mittel.svg), "Startplatz-Summe 5 → Mittel B2 (-3.webp)");
  assert.ok(/raumflughafen-4\.webp/.test(gross.svg), "Startplatz-Summe 13 → Groß B3 (-4.webp)");
});
