// 0.36.0 (Sandro pt167u, FEST) – KI-Stärke nach Startbahn-Kapazität + 6-Stunden-Sperre nach Spionage + „(veraltet)“-Bericht.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const { ladeSpiel } = require("./lade-spiel");
const ROOT = path.join(__dirname, "..");
const D0 = Date.UTC(2026, 11, 12, 0, 0, 0), TAG = 86400000, H = 3600000;
const T0 = D0 + 12 * H; // 12:00 UTC
const J = (o) => JSON.parse(JSON.stringify(o));
const kost = (SS, id) => { const c = SS.DATEN.schiffNachId(id).kosten; return (c.metall || 0) + (c.silizium || 0) + (c.rohoel || 0); }; // Rohstoffwert wie ki.js
const sum = (o) => Object.values(o || {}).reduce((s, n) => s + n, 0);

/** Spieler mit Kampfflotte auf dem Hauptplaneten; slots = Startbahn-Kapazität (A-Stufe × 10). */
function welt(schiffe, stufeA, punkte = 2000) {
  const SS = ladeSpiel(), z = SS.kern.zustand.neuerSpielstand({ jetzt: T0, name: "T", zufall: () => 0.5 });
  z.punkte = punkte; z.planeten[0].schiffe = { ...schiffe };
  z.planeten[0].startplaetze.forEach((sp) => { sp.stufe = 0; }); z.planeten[0].startplaetze[0].stufe = stufeA;
  return { SS, z, KI: SS.kern.ki, p: z.planeten[0] };
}

// ---------- 1) Flottenkraft nach Startbahn-Kapazität ----------
test("Kapazität < Flotte: 5.000 Schlachtschiffe bei 50 Startplätzen zählen wie 50 Schlachtschiffe", () => {
  const A = welt({ schlachtschiff: 5000 }, 5), B = welt({ schlachtschiff: 50 }, 5);
  assert.equal(A.SS.kern.bau.kapazitaet(A.p), 50);
  assert.equal(A.KI.flottenkraft(A.z), 50 * kost(A.SS, "schlachtschiff"));
  assert.equal(A.KI.flottenkraft(A.z), B.KI.flottenkraft(B.z));
  assert.equal(A.KI.flottenkraftRoh(A.z).anzahl, 5000, "Rohwert unverändert (nur Diagnose)");
});

test("Kapazität > Flotte: es zählt die echte Flotte (keine Hochrechnung)", () => {
  const { SS, KI, z } = welt({ korvette: 30, schlachtschiff: 5 }, 10); // 100 Plätze, 35 Schiffe
  assert.equal(KI.flottenkraft(z), 30 * kost(SS, "korvette") + 5 * kost(SS, "schlachtschiff"));
  const leer = welt({}, 10); assert.equal(leer.KI.flottenkraft(leer.z), 0);
  const keine = welt({ korvette: 40 }, 0); assert.equal(keine.KI.flottenkraft(keine.z), 0, "ohne Startplätze kann nichts starten");
});

test("Gemischte Flotte: gewichteter Durchschnitt je Kampfschiff × Kapazität (4.000 Drohnen + 1.000 Schlachtschiffe, 50 Plätze)", () => {
  const { SS, KI, z } = welt({ kleine_drohne: 4000, schlachtschiff: 1000, kleiner_frachter: 900 }, 5);
  const avg = (4000 * kost(SS, "kleine_drohne") + 1000 * kost(SS, "schlachtschiff")) / 5000;
  assert.equal(KI.flottenkraft(z), Math.round(avg * 50), "Frachter zählen nicht, Mischung = Durchschnitt");
  // Unterwegs zählt für die Anzahl, die Kapazität kommt vom größten Planeten (nicht Summe)
  z.flotten.push({ id: "f1", schiffe: { schlachtschiff: 1000 } });
  const p2 = SS.kern.zustand.neuerPlanet(false); p2.startplaetze[0].stufe = 3; z.planeten.push(p2);
  const avg2 = (4000 * kost(SS, "kleine_drohne") + 2000 * kost(SS, "schlachtschiff")) / 6000;
  assert.equal(KI.flottenkraft(z), Math.round(avg2 * 50), "größte Startbahn = 50 (nicht 50+30)");
  p2.startplaetze[0].stufe = 8; // 80 > 50
  assert.equal(KI.startKapazitaet(z), 80); assert.equal(KI.flottenkraft(z), Math.round(avg2 * 80));
});

test("KI-Soll folgt der wirksamen Flottenkraft: 50 Plätze reine Schlachtschiffe vs. reine Drohnen", () => {
  const BS = welt({ schlachtschiff: 5000 }, 5), DR = welt({ kleine_drohne: 5000 }, 5), KI = BS.KI;
  const pirat = { id: "x", ki: { art: "pirat", faktor: 0.7, seit: 0, tfSeit: null } };
  const wBS = KI.militaerWert(pirat, 100000, KI.flottenkraft(BS.z)).kampf, wDR = KI.militaerWert(pirat, 100000, KI.flottenkraft(DR.z)).kampf;
  assert.ok(wBS > wDR * 30, "Schlachtschiff-Spieler trifft stärkere Piraten: " + wBS + " vs " + wDR);
  const echt = KI.militaerWert(pirat, 1e9, 5000 * kost(BS.SS, "schlachtschiff")).kampf;
  assert.ok(wBS < echt / 50, "gegenüber der alten Summe (5.000 BS) massiv gedämpft: " + wBS + " vs " + echt);
});

test("Migration z.ki.v=6 → 7: zu starke NPCs werden einmalig auf das neue Soll gekappt, nie erhöht; idempotent", () => {
  const { SS, KI, z } = welt({ schlachtschiff: 5000 }, 5);
  KI.tick(z, T0);
  const pir = KI.npcs(z, "pirat")[0], rest = KI.npcs(z).filter((n) => n !== pir);
  pir.schiffe = { schlachtschiff: 2000, kleine_drohne: 4000 }; pir.verteidigung = { raketenbatterie: 800 };
  const klein = KI.npcs(z, "siedler")[0]; klein.verteidigung = { raketenbatterie: 1 };
  z.ki.v = 6;
  const z2 = J(z); // wie beim Laden
  const pre = J(KI.npcs(z2).map((n) => [n.schiffe, n.verteidigung]));
  KI.tick(z2, T0 + 1000);
  assert.equal(z2.ki.v, 7);
  const n2 = KI.npcs(z2).find((n) => n.id === pir.id), soll = KI.sollVon(z2, n2, z2.ki.spieltag);
  assert.ok(sum(n2.schiffe) < 6000 && sum(n2.schiffe) <= sum(soll.schiffe), "Piraten-Flotte gekappt: " + sum(n2.schiffe));
  assert.ok((n2.verteidigung.raketenbatterie || 0) <= (soll.verteidigung.raketenbatterie || 0));
  KI.npcs(z2).forEach((n, i) => Object.keys(n.schiffe).forEach((id) => assert.ok(n.schiffe[id] <= (pre[i][0][id] || 0) + 0, "nie erhöht: " + id)));
  const nach = J(KI.npcs(z2).map((n) => [n.schiffe, n.verteidigung]));
  KI.tick(z2, T0 + 2000); assert.deepEqual(J(KI.npcs(z2).map((n) => [n.schiffe, n.verteidigung])), nach, "idempotent");
  assert.equal(z2.ki.fk, KI.flottenkraft(z2), "z.ki.fk = neue wirksame FK");
});

test("Flotte verloren → KI sofort runter, konsistent mit der neuen FK (auch Startbahn verkleinert FK nicht, größere Flotte schon)", () => {
  const { SS, KI, z, p } = welt({ korvette: 60 }, 10, 3000);
  KI.tick(z, T0); for (let d = 1; d <= 15; d++) KI.tick(z, T0 + d * TAG);
  const vorher = sum(KI.npcs(z, "pirat").map((n) => sum(n.schiffe)));
  assert.ok(vorher > 0);
  const fk0 = z.ki.fk; assert.equal(fk0, KI.flottenkraft(z));
  p.schiffe = { korvette: 5 };
  KI.tick(z, T0 + 15 * TAG + 1000);
  assert.ok(z.ki.fk < fk0 && z.ki.fk === KI.flottenkraft(z));
  assert.ok(sum(KI.npcs(z, "pirat").map((n) => sum(n.schiffe))) < vorher * 0.5);
});

// ---------- 2) 6-Stunden-Sperre nach Spionage ----------
/** Welt, in der der Pirat sicher Nachholbedarf hat; Spionage um 22:00 UTC, damit innerhalb der 6 h ein neuer Welt-Tag beginnt. */
function sperrWelt(master) {
  const w = welt({ korvette: 60 }, 10, 3000);
  const { z, KI, SS } = w;
  if (master) z.einstellungen.master = true; else z.forschung.spionage = 0;
  const t = D0 + 22 * H;
  KI.tick(z, t - 6 * TAG); for (let d = -5; d <= 0; d++) KI.tick(z, t + d * TAG - H); // Welt einschwingen
  const pir = KI.npcs(z, "pirat")[0]; pir.schiffe = {}; pir.verteidigung = { raketenbatterie: 1 }; // Defizit zum Soll
  return { ...w, pir, t, TP: SS.kern.testphase };
}

test("Spionage friert den KI-Planeten 6 h ein: kein Wachstum über den Tageswechsel, Drift bleibt wie im Spionage-Moment", () => {
  const { z, KI, TP, p, pir, t } = sperrWelt(false);
  const ctrl = J(z);                                  // Kontrolle ohne Spionage
  const b1 = TP.spionage(z, pir, t, p);
  assert.ok(pir.ki.sperre && pir.ki.sperre.bis === t + 6 * H && KI.gesperrt(pir, t + 5 * H) && !KI.gesperrt(pir, t + 6 * H));
  const d0 = KI.driftFaktor(z, pir, t), schiffe0 = J(pir.schiffe), vert0 = J(pir.verteidigung), roh0 = J(pir.rohstoffe);
  // Tageswechsel (00:00 UTC) innerhalb der Sperre
  const t2 = D0 + TAG + 1 * H; // 01:00 am Folgetag, 3 h nach dem Spionieren
  KI.tick(z, t2);
  assert.equal(z.ki.spieltag, ctrl.ki.spieltag + 1, "Welt-Tag lief");
  assert.deepEqual(J(pir.schiffe), schiffe0, "kein Wachstum (Schiffe)"); assert.deepEqual(J(pir.verteidigung), vert0, "kein Wachstum (Verteidigung)"); assert.deepEqual(J(pir.rohstoffe), roh0, "kein Wachstum (Lager)");
  assert.equal(KI.driftFaktor(z, pir, t2), d0, "Drift unverändert, obwohl ein neuer Kalendertag begonnen hat");
  const ohne = J(ctrl); const pc = ohne.ki.npc.find((n) => n.id === pir.id);
  assert.notEqual(KI.driftFaktor(ohne, pc, t2), KI.driftFaktor(ohne, pc, t), "ohne Sperre würde der Drift am nächsten Tag wechseln");
  // zweite Spionage in der Sperre: gleiche Zahlen, Sperre nicht verlängert
  const bis = pir.ki.sperre.bis, b2 = TP.spionage(z, pir, t2, p);
  assert.equal(pir.ki.sperre.bis, bis, "keine Verlängerung");
  assert.deepEqual(J(b2.schiffe), J(b1.schiffe)); assert.deepEqual(J(b2.verteidigung), J(b1.verteidigung)); assert.deepEqual(J(b2.rohstoffe), J(b1.rohstoffe)); assert.equal(b2.punkte, b1.punkte);
});

test("Nach Ablauf der 6 h wird das verpasste Wachstum beim nächsten Tick nachgeholt (gleicher Stand wie ohne Sperre)", () => {
  const { z, KI, TP, p, pir, t } = sperrWelt(false);
  const ctrl = J(z); TP.spionage(z, pir, t, p);
  KI.tick(ctrl, D0 + TAG + 1 * H); KI.tick(z, D0 + TAG + 1 * H);
  const cpir = KI.npcs(ctrl).find((n) => n.id === pir.id);
  assert.ok(sum(cpir.schiffe) + sum(cpir.verteidigung) > 1, "Kontrolle ist gewachsen");
  assert.equal(sum(pir.schiffe), 0);
  assert.equal(pir.ki.sperre.verpasst, 1);
  KI.tick(z, t + 6 * H + 1000);                       // 04:00 Folgetag: Sperre abgelaufen, gleicher Welt-Tag
  assert.equal(pir.ki.sperre, undefined, "Sperre gelöst");
  assert.deepEqual(J(pir.schiffe), J(cpir.schiffe)); assert.deepEqual(J(pir.verteidigung), J(cpir.verteidigung)); assert.deepEqual(J(pir.rohstoffe), J(cpir.rohstoffe));
  // Nach der Auflösung wächst der Planet wieder normal
  KI.tick(z, D0 + 2 * TAG + H); KI.tick(ctrl, D0 + 2 * TAG + H);
  assert.deepEqual(J(KI.npcs(z).find((n) => n.id === pir.id).schiffe), J(KI.npcs(ctrl).find((n) => n.id === pir.id).schiffe));
});

test("Schrumpfen gilt trotz Sperre (Spieler verliert Flotte → KI sofort runter); Sperre übersteht Speichern/Laden", () => {
  const { z, KI, TP, p, pir, t } = sperrWelt(false);
  pir.schiffe = { kleine_drohne: 80 }; pir.verteidigung = { raketenbatterie: 400 };
  TP.spionage(z, pir, t, p);
  const roundtrip = z.ki && SS_migrate(z);
  function SS_migrate(zz) { return ladeSpiel().kern.zustand.migriere(J(zz)); }
  assert.ok(roundtrip.ki.npc.find((n) => n.id === pir.id).ki.sperre, "Sperre bleibt beim Laden erhalten");
  const v0 = sum(pir.schiffe) + sum(pir.verteidigung);
  p.schiffe = { korvette: 2 };
  KI.tick(z, t + H);
  assert.ok(sum(pir.schiffe) + sum(pir.verteidigung) < v0, "gekappt trotz Sperre");
});

test("Angriff trifft genau das, was der (genaue) Bericht zeigt – Welt-Tag zwischen Bericht und Angriff ändert nichts", () => {
  const { z, KI, TP, p, pir, t } = sperrWelt(true);
  pir.schiffe = { kleine_drohne: 3 }; pir.verteidigung = { raketenbatterie: 2 };
  const b = TP.spionage(z, pir, t, p);
  assert.equal(b.sichtbar.genau, true);
  KI.tick(z, D0 + TAG + 2 * H); // neuer Welt-Tag innerhalb der 6 h
  const gegner = { schiffe: J(pir.schiffe), verteidigung: J(pir.verteidigung) };
  const bericht = { schiffe: J(b.schiffe), verteidigung: J(b.verteidigung) };
  assert.deepEqual(gegner.verteidigung, bericht.verteidigung);
  Object.keys(bericht.schiffe).forEach((id) => assert.ok(gegner.schiffe[id] >= bericht.schiffe[id]));
  const f = { id: "f9", schiffe: { korvette: 3 }, anzahl: 3, herkunft: p.id };
  const k = TP.angriff(z, f, pir, D0 + TAG + 2 * H);
  assert.ok(k.sieger, "Kampf wurde mit den eingefrorenen Werten gerechnet");
  assert.equal(b.einschaetzung.sieger, k.sieger, "Einschätzung im Bericht = tatsächlicher Ausgang");
});

// ---------- 3) „(veraltet)“ ----------
test("Spionagebericht: nach 6 h „(veraltet)“, vorher keine Restzeit-Anzeige und keine Marke", () => {
  const { z, KI, TP, p, pir, t } = sperrWelt(false);
  const b = TP.spionage(z, pir, t, p);
  assert.equal(KI.berichtVeraltet(b, t + 6 * H - 1), false); assert.equal(KI.berichtVeraltet(b, t + 6 * H), true);
  const SS = ladeSpiel(), UI = SS.ui.nachrichten;
  const jetzt = Date.now(), mk = (zeit) => ({ id: "n1", kat: "spionage", zeit, titel: "Spionagebericht Piratennest", text: "Bericht", koord: { sektor: 1, system: 50, planet: 3 }, gelesen: false,
    daten: { zeit, name: "Piratennest", koordinaten: { sektor: 1, system: 50, planet: 3 }, truemmer: { orbit: { metall: 0, silizium: 0 }, boden: { metall: 0, silizium: 0 } }, rohstoffe: {}, schiffe: {}, verteidigung: {}, sichtbar: null } });
  const frisch = UI.detail(mk(jetzt - 1 * H)), alt = UI.detail(mk(jetzt - 7 * H));
  assert.ok(!/veraltet/.test(frisch), "frisch: keine Marke");
  assert.ok(!/(noch|Restzeit|gültig|läuft ab)/i.test(frisch), "keine Gültigkeits-/Restzeitanzeige");
  assert.match(alt, /\(veraltet\)/);
  assert.match(UI.zeile(mk(jetzt - 7 * H), "spionage"), /\(veraltet\)/);
  assert.ok(!/veraltet/.test(UI.zeile(mk(jetzt - 1 * H), "spionage")));
});

test("Konstanten, Version 0.36.0", () => {
  const SS = ladeSpiel(), html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
  assert.equal(SS.BALANCE.SPIONAGE.SPERRE_STUNDEN, 6);
  assert.equal(SS.VERSION, "0.36.0");
  assert.equal(JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8")).version, "0.36.0");
  assert.match(html, /data-version="0\.36\.0"/); assert.ok(!/\?v=0\.35\.1/.test(html));
});
