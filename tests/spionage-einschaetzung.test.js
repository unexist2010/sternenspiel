// 0.29.1/0.30.0: Spionage nach Differenz (nicht nach Sondenzahl), Angriffs-Einschätzung, Migration v4,
// Tab „Flottenrückkehr“, Sonde in der Weltraum-Ansicht. KI-Balance nach Flottenkraft: tests/balance-0300.test.js.
const test = require("node:test");
const assert = require("node:assert/strict");
const { ladeSpiel } = require("./lade-spiel");
const T0 = Date.UTC(2026, 9, 31, 8, 0, 0), TAG = 86400000;
const J = (o) => JSON.parse(JSON.stringify(o));
const sum = (o) => Object.values(o || {}).reduce((s, n) => s + n, 0);
function setup(master = true) {
  const SS = ladeSpiel();
  const z = SS.kern.zustand.neuerSpielstand({ jetzt: T0, name: "Test" });
  SS.kern.testphase.legeTestphaseAn(z, T0);
  if (!master) z.einstellungen.master = false;
  return { SS, z, p: z.planeten[0], FL: SS.kern.flotte, TP: SS.kern.testphase };
}

test("0.30.0 Sichtbarkeit nach DIFFERENZ Gegner − eigene Spionage; Siedler/Testgegner/Master: alles", () => {
  const { SS, z, TP } = setup(false), S = SS.BALANCE.SPIONAGE;
  const g = J(z.gegner[0]); g.id = "ki-test"; g.ki = { art: "pirat", faktor: 0.8, seit: 0, tfSeit: null, forschung: { spionage: 5 } };
  z.ki = z.ki || { saat: 1, spieltag: 0, npc: [] };
  const erwartet = { "-3": "rfvA", "-2": "rfvA", "-1": "rfv", "0": "rfv", "1": "rfv~", "2": "rf~", "3": "r~", "4": "", "6": "" };
  for (const [d, e] of Object.entries(erwartet)) {
    z.forschung.spionage = 5 - Number(d);
    const b = TP.spionage(z, g, T0);
    assert.equal(b.spio.d, Number(d));
    assert.equal(b.rohstoffe !== null, e.includes("r"), "Rohstoffe d=" + d);
    assert.equal(b.schiffe !== null, e.includes("f"), "Flotte d=" + d);
    assert.equal(b.verteidigung !== null, e.includes("v"), "Verteidigung d=" + d);
    assert.equal(b.forschung !== null, e.includes("A"), "Forschung d=" + d);
    assert.equal(b.sichtbar.genau, Number(d) <= S.GENAU_BIS, "genau d=" + d);
    assert.equal(b.bodenbewegungen !== null, Number(d) <= 0, "Boden d=" + d);
    assert.ok(b.truemmer && b.truemmer.orbit, "Trümmer immer");
    if (!e.includes("v")) { assert.equal(b.einschaetzung.unsicher, true); assert.match(SS.ui.nachrichten.spionageHtml(b), /nicht aufgeklärt – Spionage des Gegners zu hoch/); }
  }
  // Testgegner ohne ki (wie Siedler): Spionage 0 → trotzdem alles
  z.forschung.spionage = 0;
  const t = TP.spionage(z, z.gegner[0], T0);
  assert.equal(t.spio.grund, "keine_spionage"); assert.ok(t.schiffe && t.verteidigung && t.rohstoffe && t.bodenbewegungen !== null);
  const s = J(g); s.ki = { art: "siedler", faktor: 0.5, seit: 0, tfSeit: null, forschung: { spionage: 9 } };
  assert.ok(TP.spionage(z, s, T0).verteidigung !== null, "Siedler: immer alles");
  // Master = volle Sicht
  z.einstellungen.master = true;
  const m = TP.spionage(z, g, T0);
  assert.equal(m.stufe, null); assert.ok(m.schiffe && m.verteidigung && m.bodenbewegungen !== null);
});

test("Mehrere Sonden bringen keine Zusatzinfos (1 vs. 5 Sonden → gleicher Bericht)", () => {
  const { z, p, FL } = setup(false);
  z.forschung.spionage = 2;
  const ohneZeit = (s) => { const x = J(s); delete x.zeit; delete x.einschaetzung; return x; };
  // Master für sofortige Flüge, Sicht über spionageStufe aber gleich: Master an → volle Sicht für beide
  z.einstellungen.master = true;
  FL.senden(z, p, { schiffe: { spionagesonde: 1 }, ziel: z.gegner[1], mission: "spionieren" }, T0);
  const a = ohneZeit(z.letzterSpionagebericht);
  FL.senden(z, p, { schiffe: { spionagesonde: 5 }, ziel: z.gegner[1], mission: "spionieren" }, T0 + 1000);
  const b = ohneZeit(z.letzterSpionagebericht);
  assert.deepEqual(b, a);
});

test("Einschätzung: starke Flotte → lohnt sich (mit Beute), keine Kampfschiffe → keine_flotte, schwach vs. Verteidigung → zu stark", () => {
  const { SS, z, p, TP } = setup();
  const b = TP.spionage(z, z.gegner[0], T0, p);
  assert.equal(b.einschaetzung.urteil, "lohnt", JSON.stringify(b.einschaetzung));
  assert.ok(b.einschaetzung.beuteSumme > 0 && b.einschaetzung.verlust <= b.einschaetzung.beuteSumme * 0.5);
  assert.ok(sum(b.einschaetzung.eigene) > 0 && !b.einschaetzung.eigene.spionagesonde, "ohne Sonden");
  // eigene Flotte = nur was auf die Startplätze passt
  const sb = SS.kern.flotte.startbahnen(z, p);
  assert.ok(sum(b.einschaetzung.eigene) <= sb.kapazitaet);
  const html = SS.ui.nachrichten.spionageHtml(b);
  assert.match(html, /Angriffs-Einschätzung: ✔ Lohnt sich/); assert.match(html, /id="spionage-rohstoffe"/); assert.match(html, /Metall <b>60/);
  // keine Kampfschiffe
  const leer = { id: "leer", name: "Leer", schiffe: { spionagesonde: 2, kleiner_frachter: 3 }, verteidigung: {}, startplaetze: p.startplaetze, gebaeude: p.gebaeude, flotte: p.flotte, koordinaten: p.koordinaten };
  assert.equal(TP.einschaetzung(z, b, leer).urteil, "keine_flotte");
  // zu stark: 1 Drohne gegen starke Verteidigung
  const stark = J(b); stark.verteidigung = { laserturm: 40, raketenbatterie: 40 };
  const schwach = J(p); schwach.schiffe = { kleine_drohne: 1 };
  assert.equal(TP.einschaetzung(z, stark, schwach).urteil, "zu_stark");
});

test("0.30.0 Migration z.ki.v=4: altes, zu starkes KI-Militär + zu volle Lager werden beim Laden aufs neue Soll gekappt", () => {
  const SS = ladeSpiel(), KI = SS.kern.ki;
  const z = SS.kern.zustand.neuerSpielstand({ jetzt: T0, name: "Test" });
  z.punkte = 150; KI.tick(z, T0);
  const n = KI.npcs(z, "siedler")[0];
  n.verteidigung = { raketenbatterie: 30, laserturm: 20 }; n.schiffe = { kleine_drohne: 12, kleiner_frachter: 4 }; n.rohstoffe = { metall: 90000, silizium: 60000, rohoel: 30000 }; z.ki.v = 3;
  const z2 = SS.kern.zustand.migriere(J(z));
  SS.kern.produktion.tick(z2, T0 + 1000);
  assert.equal(z2.ki.v, 4);
  const n2 = KI.npcs(z2).find((x) => x.id === n.id), soll = KI.sollVon(z2, n2, z2.ki.spieltag);
  for (const id of Object.keys(n2.verteidigung)) assert.ok(n2.verteidigung[id] <= (soll.verteidigung[id] || 0));
  for (const id of Object.keys(n2.schiffe)) assert.ok(n2.schiffe[id] <= (soll.schiffe[id] || 0));
  assert.equal(sum(n2.verteidigung) + sum(n2.schiffe), 0, "Spieler ohne Flotte → Siedler ohne Militär");
  assert.ok(sum(n2.rohstoffe) <= sum(soll.rohstoffe) && sum(n2.rohstoffe) < 20000, "Lager gekappt: " + sum(n2.rohstoffe));
  const r = SS.kern.rangliste.punkteGegner(z2, n2, T0);
  assert.ok(Math.abs(r.gesamt - KI.punkte(z2, n2, T0)) <= 2, "Gesamtpunkte = KI-Punkte (Rest = Gebäude/Forschung)");
  assert.equal(SS.ui.weltraum.belegung(z2, n2.system).find((x) => x.position === n2.planet).vernichtet, false, "KI ohne Militär ≠ vernichtet");
});

test("Nachrichten: Rückkehr im Tab „Flottenrückkehr“, alte Rückkehr-Meldungen werden umsortiert", () => {
  const { SS, z, p, FL } = setup();
  const N = SS.kern.nachrichten;
  assert.ok(N.katNachId("rueckkehr") && N.katNachId("spionage") && N.katNachId("kampf"));
  FL.senden(z, p, { schiffe: { kleiner_frachter: 1 }, ziel: z.planeten[1].koordinaten, mission: "transportieren", ladung: { metall: 10 } }, T0);
  assert.ok(z.nachrichten.some((n) => n.kat === "rueckkehr" && /^Rückkehr – /.test(n.titel)));
  const alt = J(z); alt.nachrichten.push({ id: "nx", kat: "flotte", zeit: T0, titel: "Spionieren [1:1:5]", text: "Flotte zurück von 1:1:5 (Spionieren)", gelesen: true });
  N.migriere(alt);
  assert.equal(alt.nachrichten.find((n) => n.id === "nx").kat, "rueckkehr");
});

test("Weltraum: Sonde unterwegs → Symbol an der Zielzeile (Hin- und Rückflug), danach weg", () => {
  const { SS, z, p, FL } = setup(false);
  z.forschung.spionage = 2;
  const g = z.gegner[0];
  const r = FL.senden(z, p, { schiffe: { spionagesonde: 1 }, ziel: g, mission: "spionieren" }, T0);
  assert.ok(r.ok, r.grund);
  const zeile = () => SS.ui.weltraum.belegung(z, g.system).find((x) => x.position === g.planet);
  assert.equal(zeile().sonden.length, 1); assert.equal(zeile().sonden[0].phase, "hin");
  const f = z.flotten[0];
  FL.faellige(z, f.ankunft + 1);
  if (z.flotten.length) assert.equal(zeile().sonden[0].phase, "rueck");
  FL.faellige(z, T0 + 3600000);
  assert.equal(zeile().sonden.length, 0);
  assert.ok(z.letzterSpionagebericht && z.letzterSpionagebericht.rohstoffe.metall === 60000);
});
