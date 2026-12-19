// 0.33.2 (Sandro pt133u/pt135u): Maschinen-Nest entfernt (Migration 1:1 → Salvenwerfer),
// Anzeigename Raketenbatterie → Salvenwerfer (id bleibt raketenbatterie).
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { ladeSpiel, altformat } = require("./lade-spiel");
const T0 = Date.UTC(2026, 11, 5, 12, 0, 0);
const J = (x) => JSON.parse(JSON.stringify(x));
function neu() {
  const SS = ladeSpiel();
  return { SS, D: SS.DATEN, z: SS.kern.zustand.neuerSpielstand({ jetzt: T0, name: "T" }) };
}

test("0.33.2: Maschinen-Nest entfernt, 9 Anlagen, Salvenwerfer behält die id raketenbatterie, gatling bleibt", () => {
  const { D } = neu();
  assert.equal(D.verteidigung.length, 11);
  assert.equal(D.verteidigung.length, D.VERTEIDIGUNG_ANZAHL_SOLL);
  assert.equal(D.verteidigungNachId("maschinennest"), null);
  const s = D.verteidigungNachId("raketenbatterie");
  assert.ok(s);
  assert.equal(s.name, "Salvenwerfer");
  assert.equal(s.id, "raketenbatterie");
  assert.match(s.beschreibung, /Feuert Salven kleiner Raketen/);
  assert.doesNotMatch(s.info, /OGame/);
  assert.ok(D.waffentypNachId("gatling"), "Waffentyp gatling bleibt für Schiffe");
  assert.equal(D.verteidigungName("maschinennest"), "Maschinen-Nest");
  assert.equal(D.verteidigungName("raketenbatterie"), "Salvenwerfer");
});

test("Migration Maschinen-Nest → Salvenwerfer: Planet 1:1 dazuaddiert, Auftrag erstattet, idempotent", () => {
  const { SS, z } = neu(), p = z.planeten[0];
  const alt = altformat(J(z));
  alt.planeten[0].verteidigung = { maschinennest: 7, raketenbatterie: 3, laserturm: 2 };
  const jetzt = Date.now();
  alt.planeten[0].verteidigungsauftraege = [
    { art: "verteidigung", id: "maschinennest", name: "Maschinen-Nest", menge: 4, fertig: 1, stueckMs: 1e9, stueckKosten: { metall: 1500, silizium: 500 }, start: jetzt, ende: jetzt + 4e9 },
    { art: "verteidigung", id: "laserturm", name: "Laser-Turm", menge: 1, fertig: 0, stueckMs: 1e9, stueckKosten: { metall: 1500, silizium: 500 }, start: jetzt + 4e9, ende: jetzt + 5e9 }
  ];
  const m0 = alt.rohstoffe.metall, si0 = alt.rohstoffe.silizium;
  const z2 = SS.kern.zustand.migriere(alt), p2 = z2.planeten[0];
  assert.equal(p2.verteidigung.maschinennest, undefined);
  assert.equal(p2.verteidigung.raketenbatterie, 3 + 7, "7 Nester 1:1 auf 3 vorhandene Salvenwerfer");
  assert.equal(p2.verteidigung.laserturm, 2);
  // fertig: 1 schon gutgeschrieben zählt nicht extra (fertig=1, zeitFertig bleibt 1 weil stueckMs 1e9)
  // rest = 4 - 1 = 3 unfertige Stück erstattet
  assert.equal(z2.rohstoffe.metall, m0 + 3 * 1500);
  assert.equal(z2.rohstoffe.silizium, si0 + 3 * 500, "3 offene Stück voll erstattet");
  assert.equal(p2.verteidigungsauftraege.length, 1);
  assert.equal(p2.verteidigungsauftraege[0].id, "laserturm");
  assert.equal(p2.verteidigungsauftraege[0].name, "Laser-Turm");
  assert.ok(p2.verteidigungsauftraege[0].start <= jetzt + 1e9, "späterer Auftrag rückt auf");
  const z3 = SS.kern.zustand.migriere(J(z2));
  assert.deepEqual(J(z3.planeten[0].verteidigung), J(p2.verteidigung), "zweites Laden ändert nichts");
  assert.equal(z3.rohstoffe.metall, z2.rohstoffe.metall);
});

test("Migration: nach Zeit fertige, noch nicht gutgeschriebene Nester zählen als Bestand; zweiter Planet und KI", () => {
  const { SS, z } = neu();
  const alt = altformat(J(z));
  const jetzt = Date.now();
  // 2 von 5 Stück sind zeitlich fertig (stueckMs 1000, start vor 2500 ms), fertig-Zähler noch 0
  alt.planeten[0].verteidigung = { maschinennest: 1 };
  alt.planeten[0].verteidigungsauftraege = [
    { art: "verteidigung", id: "maschinennest", name: "Maschinen-Nest", menge: 5, fertig: 0, stueckMs: 1000, stueckKosten: { metall: 1500, silizium: 500 }, start: jetzt - 2500, ende: jetzt + 2500 }
  ];
  const kol = SS.kern.zustand.neuerPlanet(false);
  kol.id = "kolonie";
  kol.verteidigung = { maschinennest: 4, raketenbatterie: 1 };
  alt.planeten.push(kol);
  const m0 = alt.rohstoffe.metall;
  alt.ki = { v: 6, spieltag: 1, npc: [{ id: "n1", name: "Siedlung", sektor: 1, system: 2, planet: 3, schiffe: {}, verteidigung: { maschinennest: 8, raketenbatterie: 2 }, solarsatelliten: 0, rohstoffe: {}, ki: { art: "siedler", faktor: 0.5, seit: 0, tfSeit: null } }] };
  alt.letzterSpionagebericht = { name: "X", verteidigung: { maschinennest: 6, raketenbatterie: 1, laserturm: 2 } };
  alt.nachrichten = [{ id: "n1", kat: "spionage", titel: "S", text: "", zeit: T0, gelesen: true, von: "System", daten: { verteidigung: { maschinennest: 3 } } }];
  const z2 = SS.kern.zustand.migriere(alt);
  assert.equal(z2.planeten[0].verteidigung.raketenbatterie, 1 + 2, "1 Bestand + 2 zeitlich fertige aus dem Auftrag");
  assert.equal(z2.planeten[0].verteidigungsauftraege.length, 0);
  assert.equal(z2.rohstoffe.metall, m0 + 3 * 1500, "3 unfertige erstattet");
  const k2 = z2.planeten.find((p) => p.id === "kolonie");
  assert.equal(k2.verteidigung.raketenbatterie, 5);
  assert.equal(k2.verteidigung.maschinennest, undefined);
  const npc = z2.ki.npc[0];
  assert.deepEqual(J(npc.verteidigung), { raketenbatterie: 10 });
  assert.deepEqual(J(z2.letzterSpionagebericht.verteidigung), { raketenbatterie: 7, laserturm: 2 });
  assert.deepEqual(J(z2.nachrichten[0].daten.verteidigung), { raketenbatterie: 3 });
});

test("Migration Testgegner/NPC: Maschinen-Nest wird Salvenwerfer; KI-Erzeugung ohne Nest", () => {
  const { SS } = neu(), TP = SS.kern.testphase, KI = SS.kern.ki;
  const g = TP.bereinige([{ id: "beta", name: "Beta", sektor: 1, system: 50, planet: 5, schiffe: {}, verteidigung: { maschinennest: 2, laserturm: 2 } }])[0];
  assert.deepEqual(J(g.verteidigung), { raketenbatterie: 2, laserturm: 2 });
  const g2 = TP.bereinige([J(g)])[0];
  assert.deepEqual(J(g2.verteidigung), { raketenbatterie: 2, laserturm: 2 }, "bereinige ist idempotent");
  for (const art of ["siedler", "pirat", "rivale"]) {
    assert.ok(!KI.MIX[art].defListe.includes("maschinennest"), art + " ohne Maschinen-Nest");
    assert.ok(KI.MIX[art].defListe.includes("raketenbatterie"), art + " erzeugt Salvenwerfer");
  }
});
