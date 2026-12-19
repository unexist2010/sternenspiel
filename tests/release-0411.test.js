"use strict";
// 0.41.1 Hotfix (Sandro pt194u): Spielstände aus 0.40.0 (und unvollständige Cloud-Stände) werden nie als „beschädigt“ abgelehnt.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { ladeSpiel, speicherAttrappe } = require("./lade-spiel");
const SS = ladeSpiel();
const PR = SS.kern.profile, B = SS.BALANCE;

// Spielstand im Format 0.40.0: zwei Planeten, Verteidigung ohne antimateriekanone/empwerfer, keine vertHangar/vertAnsicht
function stand040() {
  const z = JSON.parse(JSON.stringify(SS.kern.zustand.neuerSpielstand({ jetzt: Date.UTC(2026, 11, 15), name: "Sandro" })));
  const p0 = z.planeten[0];
  p0.gebaeude.verteidigungswerft = 6; p0.gebaeude.werft = 8;
  p0.verteidigung = { raketenbatterie: 120, laserturm: 40, plasmaturm: 3, schildkuppel: 1 };
  p0.schiffe = { kleine_drohne: 55, korvette: 12 };
  p0.rohstoffe.metall = 123456; p0.rohstoffe.silizium = 65432;
  const p1 = JSON.parse(JSON.stringify(p0)); p1.id = "kolonie-1"; p1.name = "Kolonie"; p1.verteidigung = { raketenbatterie: 7 }; p1.rohstoffe = { metall: 500, silizium: 300, rohoel: 100 };
  z.planeten.push(p1);
  z.einstellungen = { master: false, werftHangar: "t2", werftAnsicht: "hangar" };
  z.punkte = 4321;
  return z;
}
function einlegen(z) {
  const sp = speicherAttrappe(), id = "p1";
  sp.setItem(B.PROFIL_INDEX_SCHLUESSEL, JSON.stringify({ version: 1, profile: [{ id, name: "Sandro", erstellt: 1, zuletztGespielt: 1 }] }));
  sp.setItem(PR.spielstandSchluessel(id), JSON.stringify(z));
  return { sp, id };
}

test("Version 0.41.1", () => { assert.equal(SS.VERSION, "0.41.1"); });

test("0.40.0-Stand lädt über profile/speicher, Werte bleiben, neue Felder ergänzt", () => {
  const alt = stand040(), { sp, id } = einlegen(alt);
  const r = PR.ladeProfil(sp, id);
  assert.equal(r.fehler, null); assert.ok(r.zustand);
  const z = r.zustand;
  assert.equal(z.version, B.SPIELSTAND_VERSION);
  assert.equal(z.planeten.length, 2);
  assert.equal(z.planeten[0].verteidigung.raketenbatterie, 120);
  assert.equal(z.planeten[0].verteidigung.plasmaturm, 3);
  assert.equal(z.planeten[0].verteidigung.antimateriekanone || 0, 0);
  assert.equal(z.planeten[0].verteidigung.empwerfer || 0, 0);
  assert.equal(z.planeten[1].verteidigung.raketenbatterie, 7);
  assert.equal(SS.kern.verteidigung.anzahl(z.planeten[0], "antimateriekanone"), 0);
  assert.ok(SS.kern.kampf.simuliere(z, z.planeten[0], { angreifer: { korvette: 5 } }).sieger);
  assert.equal(z.planeten[1].verteidigung.empwerfer || 0, 0);
  assert.equal(z.planeten[0].schiffe.korvette, 12);
  assert.equal(z.planeten[0].rohstoffe.metall, 123456);
  assert.equal(z.planeten[1].rohstoffe.metall, 500);
  assert.equal(z.punkte, 4321);
  assert.equal(z.einstellungen.werftHangar, "t2");
  assert.equal(z.einstellungen.vertHangar, undefined);
});

test("Unvollständiger Stand (fehlende zeit/version/Lager) wird repariert statt abgelehnt", () => {
  const alt = stand040(); delete alt.zeit.letzterTick; delete alt.version; delete alt.planeten[0].rohstoffe;
  const { sp, id } = einlegen(alt);
  const r = PR.ladeProfil(sp, id);
  assert.equal(r.fehler, null); assert.ok(r.zustand);
  assert.ok(isFinite(r.zustand.zeit.letzterTick));
  assert.equal(r.zustand.planeten[0].verteidigung.raketenbatterie, 120);
});

test("Kaputter Hauptstand → Sicherung vor Abgleich wird geladen; Nicht-Spielstand bleibt abgelehnt", () => {
  const { sp, id } = einlegen(stand040());
  sp.setItem(PR.spielstandSchluessel(id) + "_vor_sync", sp.getItem(PR.spielstandSchluessel(id)));
  sp.setItem(PR.spielstandSchluessel(id), "{}");
  const r = PR.ladeProfil(sp, id);
  assert.ok(r.zustand); assert.equal(r.ausSicherung, true);
  const sp2 = speicherAttrappe(); sp2.setItem("x", "{}");
  assert.ok(SS.kern.speicher.lade(sp2, "x").fehler);
});
