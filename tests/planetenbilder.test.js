// 0.29.0 (Sandro pt106u/pt107u): Planetenbild + Raumhintergrund je Planet – zufällig, unbenutzte zuerst, auch Heimatplanet; Migration v13.
const test = require("node:test");
const assert = require("node:assert/strict");
const { ladeSpiel } = require("./lade-spiel");
const T0 = Date.UTC(2026, 11, 1, 8, 0, 0);

test("Daten: 10 Planetenbilder, 4 Hintergründe, Pfade", () => {
  const SS = ladeSpiel(), D = SS.DATEN;
  assert.equal(D.planetenbilder.length, 10); assert.equal(D.raumhintergruende.length, 4);
  assert.equal(SS.BALANCE.PLANETENBILDER, 10); assert.equal(SS.BALANCE.RAUMHINTERGRUENDE, 4);
  assert.equal(D.planetBildPfad(4), "assets/planeten/bild/planet-04.webp");
  assert.equal(D.planetBildPfad(10, true), "assets/planeten/bild/klein/planet-10.webp");
  assert.equal(D.planetBildPfad(99), "assets/planeten/bild/planet-01.webp", "ungültig → Bild 1");
  assert.equal(D.hintergrundPfad(3, true), "assets/hintergrund/raum/hd/raum-3.webp");
  const fs = require("fs"), path = require("path");
  for (let i = 1; i <= 10; i++) for (const k of [false, true]) assert.ok(fs.existsSync(path.join(__dirname, "..", D.planetBildPfad(i, k))), D.planetBildPfad(i, k));
  for (let i = 1; i <= 4; i++) for (const k of [false, true]) assert.ok(fs.existsSync(path.join(__dirname, "..", D.hintergrundPfad(i, k))), D.hintergrundPfad(i, k));
});

test("Heimatplanet bekommt zufälliges Bild + Hintergrund (nicht fest)", () => {
  const SS = ladeSpiel(), seen = new Set(), bgs = new Set();
  for (let i = 0; i < 80; i++) {
    const z = SS.kern.zustand.neuerSpielstand({ jetzt: T0 });
    const p = z.planeten[0];
    assert.ok(p.bild >= 1 && p.bild <= 10 && p.hintergrund >= 1 && p.hintergrund <= 4);
    seen.add(p.bild); bgs.add(p.hintergrund);
  }
  assert.ok(seen.size >= 6, "verschiedene Heimatbilder: " + seen.size);
  assert.ok(bgs.size >= 3, "verschiedene Hintergründe: " + bgs.size);
  assert.equal(SS.kern.zustand.neuerSpielstand({ jetzt: T0 }).eingehendeAngriffe.length, 0);
});

test("Zuteilung: erst alle 10 verschieden, danach aus allen; vorhandene bleiben", () => {
  const SS = ladeSpiel(), Z = SS.kern.zustand;
  const z = Z.neuerSpielstand({ jetzt: T0 });
  for (let i = 0; i < 9; i++) { const p = Z.neuerPlanet(false); p.id = "k" + i; z.planeten.push(p); Z.bildZuteilen(z, p); }
  assert.deepEqual([...new Set(z.planeten.map((p) => p.bild))].sort((a, b) => a - b), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  const elf = Z.neuerPlanet(false); elf.id = "k11"; z.planeten.push(elf); Z.bildZuteilen(z, elf, () => 0.999);
  assert.equal(elf.bild, 10, "11. Planet: aus allen 10");
  const vor = { b: elf.bild, h: elf.hintergrund }; Z.bildZuteilen(z, elf, () => 0); assert.deepEqual({ b: elf.bild, h: elf.hintergrund }, vor);
  // Zufall steuerbar: unbenutzte in Reihenfolge, Hintergrund unabhängig
  const z2 = Z.neuerSpielstand({ jetzt: T0 }); z2.planeten[0].bild = 1;
  const q = Z.neuerPlanet(false); q.id = "q"; z2.planeten.push(q); Z.bildZuteilen(z2, q, () => 0);
  assert.equal(q.bild, 2); assert.equal(q.hintergrund, 1);
});

test("Kolonie gründen teilt ein unbenutztes Bild zu", () => {
  const SS = ladeSpiel(), Z = SS.kern.zustand;
  const z = Z.neuerSpielstand({ jetzt: T0 });
  z.forschung.astrophysik = 6;
  const h = SS.kern.flotte.herkunftKoord(z, z.planeten[0]);
  const ziel = { sektor: h.sektor, system: h.system, planet: h.planet === 1 ? 2 : 1 };
  const r = SS.kern.kolonie.gruende(z, { ziel, schiffe: { kolonieschiff: 1 }, ladung: {}, herkunft: z.planeten[0].id, mission: "kolonisieren" });
  assert.ok(r.planet, r.fehler);
  assert.ok(r.planet.bild >= 1 && r.planet.bild <= 10); assert.notEqual(r.planet.bild, z.planeten[0].bild);
  assert.ok(r.planet.hintergrund >= 1 && r.planet.hintergrund <= 4);
});

test("Migration v12 → v13: alte Planeten bekommen Bild/Hintergrund, Werte bleiben danach stabil; Angriffs-Haken", () => {
  const SS = ladeSpiel(), Z = SS.kern.zustand;
  const z = Z.neuerSpielstand({ jetzt: T0 });
  const k = Z.neuerPlanet(false); k.id = "kol"; k.koordinaten = { sektor: 1, system: 2, planet: 3 }; k.name = "Alt"; z.planeten.push(k);
  const alt = JSON.parse(JSON.stringify(z)); alt.version = 12; alt.planeten.forEach((p) => { delete p.bild; delete p.hintergrund; }); delete alt.eingehendeAngriffe;
  const m = Z.migriere(alt);
  assert.equal(m.version, SS.BALANCE.SPIELSTAND_VERSION);
  assert.ok(m.planeten.every((p) => p.bild >= 1 && p.bild <= 10 && p.hintergrund >= 1 && p.hintergrund <= 4));
  assert.notEqual(m.planeten[0].bild, m.planeten[1].bild);
  assert.equal(m.eingehendeAngriffe.length, 0);
  const m2 = Z.migriere(JSON.parse(JSON.stringify(m)));
  assert.equal(JSON.stringify(m2.planeten.map((p) => [p.bild, p.hintergrund])), JSON.stringify(m.planeten.map((p) => [p.bild, p.hintergrund])));
  // ungültige Werte werden neu gezogen
  const kaputt = JSON.parse(JSON.stringify(m)); kaputt.planeten[0].bild = 42; kaputt.planeten[0].hintergrund = "x";
  const m3 = Z.migriere(kaputt); assert.ok(m3.planeten[0].bild >= 1 && m3.planeten[0].bild <= 10 && m3.planeten[0].hintergrund >= 1);
  // Angriffswarnung: nur ausstehende auf eigene Planeten
  m.eingehendeAngriffe = [{ id: "a1", planet: "kol", von: "Piraten", anzahl: 9, ankunft: T0 + 60000 }, { id: "a2", planet: "fremd", ankunft: T0 + 1000 }, { id: "a3", planet: "kol", ankunft: T0 - 1 }];
  assert.equal(Z.eingehendeAngriffe(m, T0).map((a) => a.id).join(), "a1");
  const m4 = Z.migriere(JSON.parse(JSON.stringify(m))); assert.equal(m4.eingehendeAngriffe.length, 3);
});
