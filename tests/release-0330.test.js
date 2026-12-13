// 0.33.0 (Sandro pt123u): Aufklärer entfernt (Migration), neue Voraussetzungen der ersten Kampfschiffe, Waffen-Technologie günstig,
// Siedler-Lager −⅓ (+ einmaliges Kappen), Balance-Check Piraten-Startwache.
const test = require("node:test");
const assert = require("node:assert/strict");
const { ladeSpiel, altformat } = require("./lade-spiel");
const T0 = Date.UTC(2026, 11, 4, 8, 0, 0);
const sum = (o) => Object.values(o || {}).reduce((s, n) => s + n, 0);
const J = (x) => JSON.parse(JSON.stringify(x));
const vor = (D, id) => ({ werft: D.schiffNachId(id).vor.werft, ...Object.fromEntries(D.schiffNachId(id).vor.forschung.map((v) => [v.id, v.stufe])) });
function neu() { const SS = ladeSpiel(); return { SS, D: SS.DATEN, z: SS.kern.zustand.neuerSpielstand({ jetzt: T0, name: "T" }) }; }

test("Voraussetzungen: Kl. Drohne, Mittlere Drohne, Schwere Drohne (Waffen-Technologie in den ersten drei Kampfschiffen)", () => {
  const { D } = neu();
  assert.deepEqual(vor(D, "kleine_drohne"), { werft: 1, verbrennung: 1, computer: 1, waffen: 1 });
  assert.deepEqual(vor(D, "mittlere_drohne"), { werft: 3, verbrennung: 4, computer: 3, laser: 4, waffen: 2 });
  assert.deepEqual(vor(D, "schwere_drohne"), { werft: 3, impuls: 2, computer: 3, panzerung: 2, waffen: 3 });
  assert.equal(D.schiffNachId("aufklaerer"), null, "Aufklärer entfernt");
  assert.equal(D.schiffe.length, D.SCHIFFE_ANZAHL_SOLL);
  assert.equal(D.schiffe.filter((s) => s.gruppe === "kampf")[0].id, "kleine_drohne", "Kl. Drohne = kleinstes Kampfschiff");
});

test("Waffen-Technologie: keine Voraussetzungen außer Forschungseinrichtung 1, Stufe 1 unter 1.000, Faktor 2 bleibt", () => {
  const { SS, D, z } = neu(), FO = SS.kern.forschung, f = D.forschungNachId("waffen");
  assert.equal(f.vor.length, 0);
  assert.deepEqual(J(FO.kosten(f, 1)), { metall: 600, silizium: 200 });
  assert.ok(sum(FO.kosten(f, 1)) < 1000);
  assert.deepEqual(J(FO.kosten(f, 2)), { metall: 1200, silizium: 400 }); assert.deepEqual(J(FO.kosten(f, 3)), { metall: 2400, silizium: 800 });
  z.rohstoffe.metall = 1e6; z.rohstoffe.silizium = 1e6; z.rohstoffe.rohoel = 1e6;
  assert.equal(FO.pruefe(z, "waffen").ok, false, "ohne Forschungseinrichtung nicht");
  z.planeten[0].gebaeude.forschungseinrichtung = 1;
  assert.equal(FO.pruefe(z, "waffen").ok, true, "ab Forschungseinrichtung 1");
});

test("Werft: Kl. Drohne braucht jetzt Waffen 1; Mittlere Drohne Werft 3 + Verbrennung 4 + Computer 3 + Laser 4 + Waffen 2", () => {
  const { SS, z } = neu(), WF = SS.kern.werft, p = z.planeten[0];
  Object.assign(z.rohstoffe, { metall: 1e9, silizium: 1e9, rohoel: 1e9 });
  p.gebaeude.werft = 1; Object.assign(z.forschung, { verbrennung: 1, computer: 1 });
  assert.equal(WF.pruefe(z, p, "kleine_drohne", 1).ok, false);
  z.forschung.waffen = 1; assert.equal(WF.pruefe(z, p, "kleine_drohne", 1).ok, true);
  p.gebaeude.werft = 2; Object.assign(z.forschung, { verbrennung: 3, computer: 2, laser: 2 });
  assert.equal(WF.pruefe(z, p, "mittlere_drohne", 1).ok, false, "alte Voraussetzungen reichen nicht mehr");
  p.gebaeude.werft = 3; Object.assign(z.forschung, { verbrennung: 4, computer: 3, laser: 4 });
  assert.equal(WF.pruefe(z, p, "mittlere_drohne", 1).ok, false, "Waffen 2 fehlt");
  z.forschung.waffen = 2; assert.equal(WF.pruefe(z, p, "mittlere_drohne", 1).ok, true);
});

test("Migration Aufklärer → Kl. Drohnen: Planet, Hangar, Flotte im Flug, Werftauftrag (erstattet); idempotent", () => {
  const { SS, z } = neu(), D = SS.DATEN, p = z.planeten[0];
  const alt = altformat(J(z));
  alt.planeten[0].schiffe = { aufklaerer: 10, kleine_drohne: 2, kleiner_frachter: 1 };
  alt.planeten[0].hangar = { schiffe: { aufklaerer: 1 } };
  alt.flotten = [{ id: "f1", schiffe: { aufklaerer: 3, kleiner_frachter: 1 }, anzahl: 4, ziel: { sektor: 1, system: 50, planet: 3 }, mission: "angriff", abflug: T0, ankunft: T0 + 1e6, rueckkehr: null, phase: "hin", herkunft: p.id }];
  const jetzt = Date.now();
  alt.planeten[0].werftauftraege = [
    { art: "schiff", id: "aufklaerer", name: "Aufklärer", menge: 4, fertig: 1, stueckMs: 1e9, stueckKosten: { metall: 1500, silizium: 150, rohoel: 500 }, start: jetzt, ende: jetzt + 4e9 },
    { art: "schiff", id: "kleine_drohne", name: "Kleine Drohne", menge: 1, fertig: 0, stueckMs: 1e9, stueckKosten: { metall: 2500, silizium: 500 }, start: jetzt + 4e9, ende: jetzt + 5e9 }];
  const m0 = alt.rohstoffe.metall, o0 = alt.rohstoffe.rohoel;
  const z2 = SS.kern.zustand.migriere(alt), p2 = z2.planeten[0];
  assert.equal(p2.schiffe.aufklaerer, undefined);
  assert.equal(p2.schiffe.kleine_drohne, 2 + Math.round(10 * 2150 / 3000), "10 Aufklärer → 7 Kl. Drohnen (Wert 2.150 : 3.000), + 2 vorhandene");
  assert.equal(p2.schiffe.kleiner_frachter, 1);
  assert.equal(p2.hangar.schiffe.kleine_drohne, 1, "1 Aufklärer → mindestens 1 Kl. Drohne");
  const f = z2.flotten[0]; assert.deepEqual(J(f.schiffe), { kleine_drohne: 2, kleiner_frachter: 1 }); assert.equal(f.anzahl, 3);
  assert.equal(z2.rohstoffe.metall, m0 + 3 * 1500); assert.equal(z2.rohstoffe.rohoel, o0 + 3 * 500, "3 offene Stück voll erstattet");
  assert.equal(p2.werftauftraege.length, 1); assert.equal(p2.werftauftraege[0].id, "kleine_drohne");
  assert.ok(p2.werftauftraege[0].start <= jetzt + 1e9, "späterer Auftrag rückt auf");
  const z3 = SS.kern.zustand.migriere(J(z2));
  assert.deepEqual(J(z3.planeten[0].schiffe), J(p2.schiffe), "zweites Laden ändert nichts");
  assert.equal(z3.rohstoffe.metall, z2.rohstoffe.metall);
  assert.equal(D.schiffe.some((s) => s.id === "aufklaerer"), false);
});

test("Migration Testgegner: Aufklärer des Gegners werden Kl. Drohnen", () => {
  const { SS } = neu(), TP = SS.kern.testphase;
  const g = TP.bereinige([{ id: "alpha", name: "Alpha", sektor: 1, system: 50, planet: 5, schiffe: { kleine_drohne: 3, aufklaerer: 1 }, verteidigung: {} }])[0];
  assert.deepEqual(J(g.schiffe), { kleine_drohne: 4 });
});

test("Siedler-Lager: 1.000 + 150 × P^0,8; ≈ 2.000 Beute bei ~46 P; Piraten/Rivalen unverändert", () => {
  const { SS } = neu(), KI = SS.kern.ki, L = SS.BALANCE.KI_LAGER;
  assert.deepEqual(J(L.MIN), { siedler: 1000, pirat: 3000, rivale: 6000, soeldner: 6000 }); assert.deepEqual(J(L.JE_PUNKT), { siedler: 150, pirat: 450, rivale: 800, soeldner: 1200 });
  const lag = (art, p) => KI.lager({ ki: { art } }, p);
  assert.equal(lag("siedler", 46), Math.floor(1000 + 150 * Math.pow(46, 0.8)));
  const beute = Math.floor(lag("siedler", 46) * 0.5);
  assert.ok(beute >= 1900 && beute <= 2300, "Beute bei 46 P ≈ 2.000: " + beute);
  for (const p of [20, 46, 100, 150, 300]) assert.ok(lag("pirat", p) > 2 * lag("siedler", p), "Pirat reicher bei gleichen Punkten: " + p);
  assert.equal(lag("pirat", 100), Math.floor(3000 + 450 * Math.pow(100, 0.8)));
});

test("Migration z.ki.v=6: Siedler-Lager über dem neuen Soll wird einmalig gekappt, Piraten bleiben", () => {
  const { SS, z } = neu(), KI = SS.kern.ki;
  z.punkte = 150; KI.tick(z, T0);
  const s = KI.npcs(z, "siedler")[0], pi = KI.npcs(z, "pirat")[0] || KI.npcs(z, "rivale")[0];
  s.rohstoffe = { metall: 50000, silizium: 30000, rohoel: 20000 }; const p0 = J(pi.rohstoffe); z.ki.v = 5;
  const z2 = SS.kern.zustand.migriere(J(z)); SS.kern.produktion.tick(z2, T0 + 1000);
  assert.equal(z2.ki.v, 8);
  const s2 = KI.npcs(z2).find((x) => x.id === s.id), soll = KI.sollVon(z2, s2, z2.ki.spieltag);
  for (const id of ["metall", "silizium", "rohoel"]) assert.ok(s2.rohstoffe[id] <= soll.rohstoffe[id], id + " gekappt");
  assert.ok(sum(s2.rohstoffe) < 20000, "Siedler-Lager gekappt: " + sum(s2.rohstoffe));
  assert.deepEqual(J(KI.npcs(z2).find((x) => x.id === pi.id).rohstoffe), p0, "Pirat/Rivale unverändert");
  s2.rohstoffe.metall = 1; const z3 = SS.kern.zustand.migriere(J(z2)); SS.kern.produktion.tick(z3, T0 + 2000);
  assert.ok(KI.npcs(z3).find((x) => x.id === s.id).rohstoffe.metall >= 1, "kein zweites Kappen nötig, Wachstum bleibt");
});

test("Balance: 1 Kl. Drohne schlägt die Piraten-Startwache (1 Salvenwerfer) ohne Verlust, 2 Kl. Frachter verlieren, Frühe Siedler ungeschützt", () => {
  const { SS, z } = neu(), KI = SS.kern.ki, K = SS.kern.kampf, TP = SS.kern.testphase;
  z.punkte = 100;
  const pirat = { ki: { art: "pirat", faktor: 0.5, seit: 0, tfSeit: null } };
  const soll = KI.zielBestand(pirat, 50, 0);
  assert.equal(soll.verteidigung.raketenbatterie, 1);
  const kp = TP.kampfPlanet({ id: "p", schiffe: soll.schiffe, verteidigung: soll.verteidigung }, {});
  const kd = K.simuliere(kp.z, kp.p, { angreifer: { kleine_drohne: 1 }, angreiferZustand: z });
  assert.equal(kd.sieger, "angreifer"); assert.equal(kd.angreifer[0].verloren, 0, "keine Verluste");
  assert.equal(K.simuliere(kp.z, kp.p, { angreifer: { kleiner_frachter: 2 }, angreiferZustand: z }).sieger, "verteidiger");
  const sied = KI.zielBestand({ ki: { art: "siedler", faktor: 0.5 } }, 46, 0);
  assert.equal(sum(sied.verteidigung), 0, "Siedler bei ~46 P ohne Verteidigung");
});
