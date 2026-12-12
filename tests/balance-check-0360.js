// 0.36.0 Balance-Check (kein Test, nur Ausgabe): 50 Startplätze – reine Schlachtschiffe / reine Drohnen / gemischt gegen Piraten & Rivalen.
// Aufruf: node tests/balance-check-0360.js
const { ladeSpiel } = require("./lade-spiel");
const T0 = Date.UTC(2026, 11, 12, 12, 0, 0);
function lauf(titel, schiffe, stufeA, art, faktor, punkte, alt, forschung = {}) {
  const SS = ladeSpiel(), KI = SS.kern.ki, TP = SS.kern.testphase, FL = SS.kern.flotte;
  const z = SS.kern.zustand.neuerSpielstand({ jetzt: T0, name: "T", zufall: () => 0.5 });
  Object.assign(z.forschung, forschung); z.punkte = punkte;
  const p = z.planeten[0]; p.schiffe = { ...schiffe }; p.startplaetze.forEach((s) => { s.stufe = 0; }); p.startplaetze[0].stufe = stufeA;
  const roh = KI.flottenkraftRoh(z), fk = alt ? Math.round(roh.fk) : KI.flottenkraft(z); // alt = Regel bis 0.35.1 (Summe aller Kampfschiffe)
  const npc = { id: "x", name: "Test", sektor: 1, system: 50, planet: 3, schiffe: {}, verteidigung: {}, rohstoffe: {}, solarsatelliten: 0, truemmer: { orbit: { metall: 0, silizium: 0 }, boden: { metall: 0, silizium: 0 } }, ki: { art, faktor, seit: 0, tfSeit: null, forschung: {} } };
  // Zielbestand der KI (Spielerpunkte hoch → nur die FK begrenzt) – plus Start-Wache
  const soll = KI.zielBestand(npc, punkte, fk);
  npc.schiffe = soll.schiffe; npc.verteidigung = soll.verteidigung; KI.startWache({ ki: { npc: [npc] }, planeten: z.planeten }) ;
  const sb = FL.startbahnen(z, p), eig = {}; Object.keys(sb.startplatz).forEach((id) => { eig[id] = sb.startplatz[id]; });
  const f = { id: "f1", schiffe: J(eig), anzahl: Object.values(eig).reduce((a, b) => a + b, 0), herkunft: p.id };
  const feind = Object.values(npc.schiffe).reduce((a, b) => a + b, 0) + " Schiffe, " + Object.values(npc.verteidigung).reduce((a, b) => a + b, 0) + " Verteidigung";
  const vorher = f.anzahl, kampf = TP.angriff(z, f, npc, T0);
  const verl = (kampf.angreifer || []).reduce((s, x) => s + x.verloren, 0);
  console.log(`${alt ? "ALT " : "NEU "}${titel.padEnd(52)} | ${art} f=${faktor} | FK roh ${(roh.fk / 1e6).toFixed(1)} Mio → wirksam ${(fk / 1e6).toFixed(1)} Mio | KI: ${feind} | Sieger: ${kampf.sieger} | eigene Verluste: ${verl}/${vorher}`);
}
const J = (o) => JSON.parse(JSON.stringify(o));
const P = 100000;
for (const [art, fk] of [["pirat", 0.35], ["pirat", 0.7], ["pirat", 0.9], ["rivale", 1.0]]) {
  lauf("5.000 Schlachtschiffe, 50 Startplätze", { schlachtschiff: 5000 }, 5, art, fk, P, true);
  lauf("5.000 Schlachtschiffe, 50 Startplätze", { schlachtschiff: 5000 }, 5, art, fk, P);
  lauf("5.000 Kl. Drohnen, 50 Startplätze", { kleine_drohne: 5000 }, 5, art, fk, P);
  lauf("4.000 Drohnen + 1.000 Schlachtschiffe, 50 Plätze", { kleine_drohne: 4000, schlachtschiff: 1000 }, 5, art, fk, P);
  lauf("50 Schlachtschiffe, 50 Startplätze (Referenz)", { schlachtschiff: 50 }, 5, art, fk, P);
  console.log("");
}
