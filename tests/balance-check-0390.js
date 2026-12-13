// 0.39.0 Balance-Check (kein Test, nur Ausgabe): erwartete Stärke je NPC-Gruppe für eine Beispielflotte.
// Spalten: Militärwert (Rohstoff-Äquivalent) in % der wirksamen Flottenkraft FK, Schiffe/Verteidigung, Lager, und ein Testkampf (Beispielflotte als Angreifer).
// Aufruf: node tests/balance-check-0390.js
const { ladeSpiel } = require("./lade-spiel");
const T0 = Date.UTC(2026, 11, 13, 12, 0, 0);
const J = (o) => JSON.parse(JSON.stringify(o));
const SS0 = ladeSpiel(), KI0 = SS0.kern.ki, B = SS0.BALANCE;
const kost = (d) => (d.kosten.metall || 0) + (d.kosten.silizium || 0) + (d.kosten.rohoel || 0);
const wertVon = (SS, s) => Object.entries(s.schiffe).reduce((a, [id, n]) => a + n * kost(SS.DATEN.schiffNachId(id)), 0) + Object.entries(s.verteidigung).reduce((a, [id, n]) => a + n * kost(SS.DATEN.verteidigungNachId(id)), 0);
const mio = (x) => (x / 1e6).toFixed(1).padStart(7) + " Mio";

function spieler(SS, schiffe, stufeA, punkte, forschung = {}) {
  const z = SS.kern.zustand.neuerSpielstand({ jetzt: T0, name: "T", zufall: () => 0.5 });
  Object.assign(z.forschung, forschung); z.punkte = punkte;
  const p = z.planeten[0]; p.schiffe = { ...schiffe }; p.startplaetze.forEach((s) => { s.stufe = 0; }); p.startplaetze[0].stufe = stufeA;
  return z;
}
function gruppe(art, f, punkte, fk, SS, z, kampf) {
  const KI = SS.kern.ki, TP = SS.kern.testphase, FL = SS.kern.flotte;
  const npc = { id: "x", name: "Test", sektor: 1, system: 50, planet: 3, schiffe: {}, verteidigung: {}, rohstoffe: {}, solarsatelliten: 0, truemmer: { orbit: { metall: 0, silizium: 0 }, boden: { metall: 0, silizium: 0 } }, ki: { art, faktor: f, seit: 0, tfSeit: null } };
  const pkt = Math.round(punkte * f), soll = KI.zielBestand(npc, pkt, fk);
  npc.schiffe = soll.schiffe; npc.verteidigung = soll.verteidigung; npc.rohstoffe = soll.rohstoffe;
  KI.startWache({ ki: { npc: [npc] }, planeten: z.planeten });
  const w = wertVon(SS, npc), lag = Object.values(soll.rohstoffe).reduce((a, b) => a + b, 0), anz = Object.values(npc.schiffe).reduce((a, b) => a + b, 0) + " Schiffe, " + Object.values(npc.verteidigung).reduce((a, b) => a + b, 0) + " Vert.";
  let ergebnis = "";
  if (kampf) {
    const p = z.planeten[0], sb = FL.startbahnen(z, p), eig = {}; Object.keys(sb.startplatz).forEach((id) => { eig[id] = sb.startplatz[id]; });
    const fl = { id: "f1", schiffe: J(eig), anzahl: Object.values(eig).reduce((a, b) => a + b, 0), herkunft: p.id }, vor = fl.anzahl;
    const k = TP.angriff(z, fl, J(npc), T0), verl = (k.angreifer || []).reduce((s, x) => s + x.verloren, 0);
    ergebnis = ` | Kampf: ${k.sieger} (eigene Verluste ${verl}/${vor})`;
  }
  return `${art.padEnd(9)} f=${f.toFixed(2)} | Militär ${mio(w)} = ${(w / fk * 100).toFixed(0).padStart(4)} % FK | ${anz} | Lager ${mio(lag)} (Beute 50 %)${ergebnis}`;
}
const BEISPIELE = [
  ["5.000 Schlachtschiffe, 50 Startplätze (FK = 50 × Wert)", { schlachtschiff: 5000 }, 5, 100000],
  ["4.000 Drohnen + 1.000 Schlachtschiffe, 50 Plätze", { kleine_drohne: 4000, schlachtschiff: 1000 }, 5, 100000],
  ["50 Schlachtschiffe, 50 Startplätze", { schlachtschiff: 50 }, 5, 100000],
  ["200 Korvetten, 20 Startplätze (Mittelspiel)", { korvette: 200 }, 2, 20000],
];
const GRUPPEN = [["pirat", [0.35, 0.7, 0.9]], ["rivale", [0.9, 1.0, 1.1]], ["soeldner", [0.9, 1.0, 1.1]]];
console.log("Konstanten:", JSON.stringify({ PIRAT_FK: B.KI_STAERKE.PIRAT_FK, RIVALE_FK: B.KI_STAERKE.RIVALE_FK, SOELDNER_FK: B.KI_STAERKE.SOELDNER_FK, LAGER: B.KI_LAGER.JE_PUNKT }), "\n");
for (const [titel, schiffe, stufe, punkte] of BEISPIELE) {
  const SS = ladeSpiel(), z = spieler(SS, schiffe, stufe, punkte), fk = SS.kern.ki.flottenkraft(z);
  console.log(`== ${titel} | Spielerpunkte ${punkte} | wirksame FK ${mio(fk)} ==`);
  for (const [art, fs] of GRUPPEN) for (const f of fs) console.log("  " + gruppe(art, f, punkte, fk, SS, z, titel.startsWith("5.000") || titel.startsWith("50 ")));
  console.log("");
}
// Söldner im Universum
const U = KI0.soeldnerAlle();
console.log("Söldner-Lager im Universum (Welt-Tag, Koordinate):", U.map((u) => `${u.name} T${u.tag} [${u.sektor}:${u.system}:${u.planet}]`).join(" · "));
