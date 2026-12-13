// 0.30.0 (Sandro pt111u): KI-Stärke nach Flottenkraft, Siedler ≤ 5 % Verteidigung / nur zivil, Beute-Deckel,
// KI-Forschung relativ zum Spieler, Flotten-Plätze = 1 + Computer-Technologie.
const test = require("node:test");
const assert = require("node:assert/strict");
const { ladeSpiel } = require("./lade-spiel");
const T0 = Date.UTC(2026, 9, 31, 8, 0, 0), TAG = 86400000;
const sum = (o) => Object.values(o || {}).reduce((s, n) => s + n, 0);
function welt(punkte, schiffe, forschung = {}) {
  const SS = ladeSpiel(), z = SS.kern.zustand.neuerSpielstand({ jetzt: T0, name: "T" });
  z.punkte = punkte; Object.assign(z.forschung, forschung); z.planeten[0].schiffe = { ...schiffe };
  z.planeten[0].startplaetze.slice(0, 4).forEach((sp) => { sp.stufe = 10; }); // 0.36.0: Startbahn nie der Engpass (A–D auf 10 → 2.350 Plätze)
  return { SS, z, KI: SS.kern.ki, D: SS.DATEN };
}
const kost = (d) => Object.values(d.kosten).reduce((a, b) => a + b, 0);
const wert = (SS, s) => sum(Object.fromEntries(Object.entries(s.schiffe).map(([id, n]) => [id, kost(SS.DATEN.schiffNachId(id)) * n]))) +
  sum(Object.fromEntries(Object.entries(s.verteidigung).map(([id, n]) => [id, kost(SS.DATEN.verteidigungNachId(id)) * n])));
const npc = (art, faktor) => ({ id: "x", ki: { art, faktor, seit: 0, tfSeit: null } });

test("Flottenkraft: nur Kampfschiffe (Planeten + unterwegs) × Rohstoffwert × Forschung; Verteidigung/Frachter zählen nicht", () => {
  const { SS, z, KI } = welt(500, { korvette: 10, kleiner_frachter: 20 });
  assert.equal(KI.flottenkraft(z), 10 * 16000);
  z.planeten[0].verteidigung = { raketenbatterie: 500 };
  assert.equal(KI.flottenkraft(z), 160000, "Verteidigung zählt nicht");
  z.flotten.push({ id: "f1", schiffe: { korvette: 5 } });
  assert.equal(KI.flottenkraft(z), 15 * 16000, "unterwegs zählt mit");
  z.forschung.waffen = 3; z.forschung.panzerung = 3;
  assert.ok(KI.flottenkraft(z) > 15 * 16000, "Forschung erhöht die Flottenkraft");
});

test("Gleiche Punkte, verschiedene Flotte: Flotten-Spieler trifft stärkere Piraten als Gebäude-Spieler", () => {
  const A = welt(1000, { korvette: 40 }), B = welt(1000, { kleine_drohne: 2 });
  const pa = A.KI.zielBestand(npc("pirat", 0.7), 700, A.KI.flottenkraft(A.z)), pb = B.KI.zielBestand(npc("pirat", 0.7), 700, B.KI.flottenkraft(B.z));
  assert.ok(wert(A.SS, pa) > 5 * wert(B.SS, pb), wert(A.SS, pa) + " vs " + wert(B.SS, pb));
  // Piraten schwächer als die Spielerflotte, Rivalen ungefähr gleich
  const fk = A.KI.flottenkraft(A.z);
  for (const f of [0.35, 0.6, 0.9]) assert.ok(wert(A.SS, A.KI.zielBestand(npc("pirat", f), 2000, fk)) <= fk * 0.6 + 5000, "Pirat ≤ 60 % FK (f=" + f + ")");
  const rv = wert(A.SS, A.KI.zielBestand(npc("rivale", 1.0), 2000, fk));
  assert.ok(rv >= fk * 1.0 && rv <= fk * 1.2 + 5000, "Rivale 100–120 % FK (0.39.0): " + rv + " / " + fk);
  assert.ok(wert(A.SS, A.KI.zielBestand(npc("rivale", 1.0), 2000, fk, true)) < rv * 0.6, "inaktiver Rivale halb so stark");
});

test("Siedler: Start ohne Verteidigung/Schiffe, später Verteidigung ≤ 5 % der Punkte und ≤ 15 % FK, Schiffe nur zivil", () => {
  const { SS, KI } = welt(150, {});
  const s0 = KI.zielBestand(npc("siedler", 0.6), 90, 3000);
  assert.equal(sum(s0.schiffe) + sum(s0.verteidigung), 0, "Start: nichts");
  for (const [pkt, fk] of [[500, 1e5], [2000, 1e6], [10000, 1e8]]) {
    const s = KI.zielBestand(npc("siedler", 0.8), pkt, fk);
    const dv = sum(Object.fromEntries(Object.entries(s.verteidigung).map(([id, n]) => [id, kost(SS.DATEN.verteidigungNachId(id)) * n])));
    assert.ok(dv <= pkt * 1000 * 0.05 + 1 && dv <= fk * 0.15 + 1, "Def " + dv + " @" + pkt);
    assert.ok(Object.keys(s.schiffe).every((id) => SS.DATEN.schiffNachId(id).gruppe !== "kampf"), "nur zivile Schiffe");
  }
});

test("Beute-Deckel: früher Angriff (2 Kl. Frachter + 1 Kl. Drohne) auf Siedler ≤ ~5–7k; Piraten/Rivalen mehr Lager", () => {
  const { SS, KI } = welt(150, {});
  const B = SS.kern.bergung, flotte = { kleiner_frachter: 2, kleine_drohne: 1 };
  const s1 = KI.zielBestand(npc("siedler", 0.6), 90, 3000), s2 = KI.zielBestand(npc("siedler", 1.0), 150, 3000);
  const b1 = B.beuteBerechnen(flotte, {}, s1.rohstoffe).summe, b2 = B.beuteBerechnen(flotte, {}, s2.rohstoffe).summe;
  assert.ok(b1 <= 5000, "Siedler unter uns: " + b1); assert.ok(b2 <= 7000, "Siedler gleichauf: " + b2);
  const L = (art) => KI.lager(npc(art, 0.8), 1000);
  assert.ok(L("pirat") > 1.8 * L("siedler") && L("rivale") > 1.5 * L("pirat"), "Pirat > Siedler, Rivale > Pirat");
  assert.ok(KI.lager(npc("siedler", 0.8), 1000) < 1000 * 1000 * 0.1, "Lager ≪ alter Wert (60 % der Punkte)");
});

test("KI-Forschung relativ zum Spieler: Siedler darunter + ohne Spionage, Piraten gleich/darunter, starke Rivalen +1; wirkt im Kampf", () => {
  const { SS, z, KI } = welt(1000, {}, { waffen: 4, schild: 4, panzerung: 4, spionage: 4 });
  const f = (art, fa) => KI.npcForschung(z, npc(art, fa));
  assert.equal(f("siedler", 0.95).spionage, undefined); assert.equal(f("siedler", 0.95).waffen, 3);
  assert.equal(f("pirat", 0.95).waffen, 4); assert.equal(f("pirat", 0.7).waffen, 3); assert.equal(f("pirat", 0.4).waffen, 2);
  assert.equal(f("rivale", 0.8).spionage, 4); assert.equal(f("rivale", 1.05).spionage, 5); assert.equal(f("rivale", 1.05).laser, undefined, "nichts erfinden");
  // Spionage-Differenz: starker Rivale +1 → geschätzt, Pirat −1 → genau
  const TP = SS.kern.testphase, g = { id: "r", name: "R", sektor: 1, system: 2, planet: 3, schiffe: { korvette: 3 }, verteidigung: { laserturm: 2 }, rohstoffe: { metall: 1000 }, ki: npc("rivale", 1.05).ki };
  z.ki = z.ki || { saat: 1, spieltag: 0, npc: [] };
  const b = TP.spionage(z, g, T0); assert.equal(b.spio.d, 1); assert.equal(b.sichtbar.genau, false); assert.ok(b.verteidigung);
  // Kampf: gleiche Einheiten, KI mit Forschung hält mehr aus
  const ohne = TP.kampfPlanet(g), mit = TP.kampfPlanet(g, KI.npcForschung(z, g));
  const s1 = SS.kern.kampf.simuliere(ohne.z, ohne.p, { angreifer: { korvette: 4 }, angreiferZustand: z });
  const s2 = SS.kern.kampf.simuliere(mit.z, mit.p, { angreifer: { korvette: 4 }, angreiferZustand: z });
  const verl = (s) => s.angreifer.reduce((a, x) => a + x.verloren, 0);
  assert.ok(verl(s2) >= verl(s1), "mit KI-Forschung mindestens so viele Verluste");
});

test("Flotten-Plätze = 1 + Computer-Technologie; Sonden zählen; Master unbegrenzt; Fehlermeldung", () => {
  const SS = ladeSpiel(), z = SS.kern.zustand.neuerSpielstand({ jetzt: T0, name: "T" });
  SS.kern.testphase.legeTestphaseAn(z, T0); z.einstellungen.master = false; z.rohstoffe.rohoel = 1e9;
  const FL = SS.kern.flotte, p = z.planeten[0], ziel = z.gegner[0];
  p.schiffe.spionagesonde = 5; z.forschung.computer = 0;
  assert.deepEqual([FL.slots(z).belegt, FL.slots(z).max], [0, 1]);
  assert.ok(FL.senden(z, p, { schiffe: { spionagesonde: 1 }, ziel, mission: "spionieren" }, T0).ok);
  const r = FL.senden(z, p, { schiffe: { spionagesonde: 1 }, ziel, mission: "spionieren" }, T0);
  assert.equal(r.ok, false); assert.match(r.grund, /Alle Flotten-Plätze belegt \(1\/1\) – Computer-Technologie/);
  z.forschung.computer = 2;
  assert.ok(FL.senden(z, p, { schiffe: { spionagesonde: 1 }, ziel, mission: "spionieren" }, T0).ok);
  assert.ok(FL.senden(z, p, { schiffe: { spionagesonde: 1 }, ziel, mission: "spionieren" }, T0).ok);
  assert.equal(FL.slots(z).voll, true); assert.equal(FL.slots(z).belegt, 3);
  z.einstellungen.master = true;
  assert.equal(FL.slots(z).max, null); assert.ok(FL.senden(z, p, { schiffe: { spionagesonde: 1 }, ziel, mission: "spionieren" }, T0).ok);
  assert.match(SS.DATEN.forschungNachId("computer").info, /1 Flotte/);
});

test("KI zieht sofort nach, wenn der Spieler Flotte verliert (kein Warten auf den nächsten Spieltag)", () => {
  const { SS, z, KI } = welt(2000, { korvette: 60 });
  KI.tick(z, T0); for (let d = 1; d <= 15; d++) KI.tick(z, T0 + d * TAG);
  const vorher = sum(KI.npcs(z, "pirat").map((n) => sum(n.schiffe)));
  assert.ok(vorher > 0);
  z.planeten[0].schiffe = { korvette: 5 };
  KI.tick(z, T0 + 15 * TAG + 1000);
  const nachher = sum(KI.npcs(z, "pirat").map((n) => sum(n.schiffe)));
  assert.ok(nachher < vorher * 0.5, vorher + " → " + nachher);
});

test("0.31.0 Start-Wache: Piraten/Rivalen haben von Anfang an 1 Salvenwerfer; 2 Kl. Frachter verlieren, +1 Kl. Drohne gewinnt; Migration v5", () => {
  const { SS, z, KI } = welt(150, { kleiner_frachter: 2, kleine_drohne: 1 });
  const TP = SS.kern.testphase, fk = KI.flottenkraft(z);
  for (const art of ["pirat", "rivale"]) {
    const s = KI.zielBestand(npc(art, 0.5), 75, 0);
    assert.equal(s.verteidigung.raketenbatterie, 1, art + " Start-Wache");
    const kp = TP.kampfPlanet({ id: "p", schiffe: s.schiffe, verteidigung: s.verteidigung }, {});
    assert.equal(SS.kern.kampf.simuliere(kp.z, kp.p, { angreifer: { kleiner_frachter: 2 }, angreiferZustand: z }).sieger, "verteidiger", "nur Frachter verlieren");
    const s2 = SS.kern.kampf.simuliere(kp.z, kp.p, { angreifer: { kleiner_frachter: 2, kleine_drohne: 1 }, angreiferZustand: z });
    assert.equal(s2.sieger, "angreifer", "+1 Kl. Drohne gewinnt");
  }
  assert.equal(KI.billigsteVerteidigung(KI.MIX.pirat.defListe), "raketenbatterie");
  assert.equal(sum(KI.zielBestand(npc("siedler", 0.5), 75, fk).verteidigung), 0, "Siedler bleiben früh ohne Verteidigung");
  // Piraten bleiben schwächer als die Spielerflotte
  const mw = wert(SS, KI.zielBestand(npc("pirat", 0.9), 300, 33000));
  assert.ok(mw < 33000 * 0.5, "Pirat " + mw);
  // Migration v5: alter Stand ohne Wache → Wache sofort da
  const w = welt(150, {}); w.KI.tick(w.z, T0);
  w.KI.npcs(w.z).filter((n) => n.ki.art !== "siedler").forEach((n) => { n.verteidigung = {}; }); w.z.ki.v = 4;
  const z2 = w.SS.kern.zustand.migriere(JSON.parse(JSON.stringify(w.z))); w.SS.kern.produktion.tick(z2, T0 + 1000);
  assert.equal(z2.ki.v, 8, "v5 → v8 (0.33.0 Siedler-Lager gekappt, 0.36.0 Startbahn-FK, 0.39.0 Söldner/anheben)");
  assert.ok(w.KI.npcs(z2).filter((n) => n.ki.art !== "siedler").every((n) => n.verteidigung.raketenbatterie >= 1));
});
