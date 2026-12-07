// 0.20.0 – KI-Grundlage: Siedler/Piraten/Rivalen, Wachstum, Belegung, Drift, TF-Alter.
const test = require("node:test");
const assert = require("node:assert/strict");
const { ladeSpiel } = require("./lade-spiel");
const T0 = Date.UTC(2026, 9, 31, 8, 0, 0), TAG = 86400000;

function setup(punkte = 5000) {
  const SS = ladeSpiel();
  const z = SS.kern.zustand.neuerSpielstand({ jetzt: T0, name: "Test" });
  z.punkte = punkte;
  SS.kern.ki.tick(z, T0);
  return { SS, z, KI: SS.kern.ki };
}

test("Start: 5 inaktive Rivalen, Alpha/Beta-Modell unberührt", () => {
  const { z, KI } = setup();
  const r = KI.npcs(z, "rivale");
  assert.equal(r.length, 5);
  assert.ok(r.every((n) => !KI.aktiv(n, T0)));
  assert.ok(KI.aktiv(r[0], T0 + 14 * TAG));
});

test("≤5 neue Planeten je Tag, ≤50 % Belegung je System, keine Nachbarpositionen, Nachholen beim Laden", () => {
  const { SS, z, KI } = setup();
  let vorher = KI.npcs(z).length;
  for (let d = 1; d <= 30; d++) {
    SS.kern.ki.tick(z, T0 + d * TAG);
    const n = KI.npcs(z).length; assert.ok(n - vorher <= 5); vorher = n;
  }
  // 0.20.1 (pt57u): 30 Tage offline → nur EIN Welt-Tag (heute), kein Nachziehen
  const st = z.ki.spieltag;
  SS.kern.ki.tick(z, T0 + 60 * TAG);
  assert.equal(z.ki.spieltag, st + 1);
  assert.ok(KI.npcs(z).length - vorher <= 5);
  const proSys = {};
  KI.npcs(z).forEach((n) => { (proSys[n.system] = proSys[n.system] || []).push(n); });
  for (const l of Object.values(proSys)) {
    assert.ok(l.filter((n) => n.ki.art !== "rivale").length <= 6);
    const pos = l.map((n) => n.planet).sort((a, b) => a - b);
    for (let i = 1; i < pos.length; i++) assert.ok(pos[i] - pos[i - 1] >= 2, "nicht in Reihe");
  }
  const pir = KI.npcs(z, "pirat").length, sie = KI.npcs(z, "siedler").length;
  assert.ok(sie > 0 && pir >= 1 && pir < sie * 0.2);
  // 0.34.0: gemeinsames Universum – keine KI auf eigenen Planeten (verdrängt), Universums-Mitte (System 50) bleibt frei
  assert.ok(KI.npcs(z).every((n) => !(n.system === z.heimat.system && n.planet === z.heimat.planet)));
  assert.ok(KI.npcs(z).every((n) => n.system !== 50));
});

test("Stärke folgt Spielerpunkten: max +10 %, Mehrheit schwächer, Siedler nur Verteidigung + zivil, Piraten mehr Beute (0.30.0)", () => {
  const { SS, z, KI } = setup(10000);
  SS.kern.ki.tick(z, T0 + 40 * TAG);
  const jt = T0 + 40 * TAG, l = KI.npcs(z);
  const p = l.map((n) => KI.punkte(z, n, jt));
  assert.ok(p.every((x) => x <= 10000 * 1.1 + 1));
  assert.ok(p.filter((x) => x < 10000).length / p.length > 0.7);
  assert.ok(p.filter((x) => x > 10000).length / p.length < 0.25);
  const s = KI.npcs(z, "siedler")[0], soll = KI.zielBestand(s, 10000, 2e6);
  const zivil = (soll.schiffe.kleiner_frachter || 0) + (soll.schiffe.mittlerer_frachter || 0) + (soll.schiffe.grosser_frachter || 0);
  const kampf = (soll.schiffe.kleine_drohne || 0);
  assert.ok(zivil > 0 && Object.keys(soll.verteidigung).length >= 3);
  const pr = KI.zielBestand({ ki: { art: "pirat", faktor: 0.6 } }, 10000, 2e6);
  assert.ok(pr.rohstoffe.metall > soll.rohstoffe.metall * 2, "Piraten lukrativer (Ausgleich für Verluste)");
  assert.equal(kampf, 0, "Siedler ohne Kampfschiffe");
});

test("Piraten: Siedler-TF wächst, ohne Kampfbericht/Flug, verschwindet nach 7 Tagen", () => {
  const { SS, z, KI } = setup();
  for (let d = 1; d <= 25; d++) SS.kern.ki.tick(z, T0 + d * TAG);
  assert.equal(z.kampfberichte.length, 0); assert.equal(z.flotten.length, 0);
  const s = KI.npcs(z, "siedler")[0];
  s.truemmer.orbit.metall = 5000; s.ki.tfSeit = null;
  const t = T0 + 26 * TAG; SS.kern.ki.tick(z, t);
  assert.equal(KI.tfAlterTage(s, t, z), 0);
  for (let d = 1; d <= 6; d++) SS.kern.ki.tick(z, t + d * TAG);
  assert.ok(s.truemmer.orbit.metall >= 5000, "Tag 7 noch da (wächst evtl.)");
  SS.kern.ki.tick(z, t + 7 * TAG);
  assert.ok(s.truemmer.orbit.metall === 0 || KI.tfAlterTage(s, t + 7 * TAG, z) === 0, "nach 7 Tagen weg");
  // Pirat-Überfall erzeugt TF irgendwo
  for (let d = 38; d <= 60; d++) SS.kern.ki.tick(z, T0 + d * TAG);
  assert.ok(KI.npcs(z, "siedler").some((n) => n.truemmer.orbit.metall > 0));
});

test("Spionage-Bericht driftet täglich leicht (±5 %), Weltraum zeigt Art + Punkte, Speichern/Laden behält KI", () => {
  const { SS, z, KI } = setup(20000);
  SS.kern.ki.tick(z, T0 + 20 * TAG);
  const n = KI.npcs(z, "pirat")[0];
  const fs = [0, 1, 2, 3, 4].map((d) => KI.driftFaktor(z, n, T0 + (20 + d) * TAG));
  assert.ok(fs.every((f) => f >= 0.95 && f <= 1.05));
  assert.ok(new Set(fs).size > 1);
  const b = SS.kern.testphase.spionage(z, n, T0 + 20 * TAG);
  assert.equal(b.art, "pirat"); assert.ok(b.punkte > 0);
  z.zeit.letzterTick = T0 + 20 * TAG;
  const zeile = SS.ui.weltraum.belegung(z, n.system).find((r) => r.position === n.planet);
  assert.equal(zeile.art, "gegner"); assert.equal(zeile.kiArt, "pirat"); assert.ok(zeile.punkte > 0);
  const z2 = SS.kern.zustand.migriere(JSON.parse(JSON.stringify(z)));
  assert.equal(KI.npcs(z2).length, KI.npcs(z).length);
  assert.equal(z2.ki.saat, z.ki.saat);
});

test("0.20.1 pt57u: Welt steht still an Offline-Tagen (keine Gründungen, Überfälle, Rivalen-Countdown)", () => {
  const { SS, z, KI } = setup();
  const n0 = KI.npcs(z).length, st0 = z.ki.spieltag;
  SS.kern.ki.tick(z, T0 + 3 * 3600000); // gleicher Tag → nichts
  assert.equal(KI.npcs(z).length, n0);
  SS.kern.ki.tick(z, T0 + 120 * TAG); // 120 Tage weg → genau 1 Welt-Tag
  assert.equal(z.ki.spieltag, st0 + 1);
  assert.ok(KI.npcs(z).length - n0 <= 5);
  const r = KI.npcs(z, "rivale")[0];
  assert.ok(!KI.aktiv(r, T0 + 120 * TAG, z), "Rivale bleibt inaktiv – nur 1 Spieltag vergangen");
  for (let d = 1; d <= 13; d++) SS.kern.ki.tick(z, T0 + (120 + d) * TAG);
  assert.ok(KI.aktiv(r, T0 + 133 * TAG, z), "nach 14 aktiven Tagen aktiv");
  // Alter Stand (0.20.0) ohne spieltag → migriert stetig
  delete z.ki.spieltag; z.ki.letzterTag = Math.floor((T0 + 133 * TAG) / TAG);
  SS.kern.ki.tick(z, T0 + 200 * TAG);
  assert.equal(z.ki.spieltag, Math.floor((T0 + 133 * TAG) / TAG) + 1);
});
