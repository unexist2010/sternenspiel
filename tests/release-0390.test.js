// 0.39.0 (Sandro pt172u) – stärkere Gegner: Piraten 0,4–0,6 · Rivalen 1,0–1,2 · neue NPC-Gruppe „Söldner“ 0,8–1,2 (ki.v 8).
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const { ladeSpiel } = require("./lade-spiel");
const ROOT = path.join(__dirname, "..");
const lies = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");
const VERSION = "0.41.1";
const D0 = Date.UTC(2026, 11, 13, 0, 0, 0), TAG = 86400000, T0 = D0 + 12 * 3600000;
const J = (o) => JSON.parse(JSON.stringify(o));
const sum = (o) => Object.values(o || {}).reduce((s, n) => s + n, 0);

function welt(schiffe = { schlachtschiff: 5000 }, stufeA = 5, punkte = 100000) {
  const SS = ladeSpiel(), z = SS.kern.zustand.neuerSpielstand({ jetzt: T0, name: "T", zufall: () => 0.5 });
  z.punkte = punkte; z.planeten[0].schiffe = { ...schiffe };
  z.planeten[0].startplaetze.forEach((sp) => { sp.stufe = 0; }); z.planeten[0].startplaetze[0].stufe = stufeA;
  return { SS, z, KI: SS.kern.ki, B: SS.BALANCE };
}
const npc = (art, f) => ({ id: "x", name: "T", sektor: 1, system: 50, planet: 3, schiffe: {}, verteidigung: {}, rohstoffe: {}, solarsatelliten: 0, truemmer: { orbit: { metall: 0, silizium: 0 }, boden: { metall: 0, silizium: 0 } }, ki: { art, faktor: f, seit: 0, tfSeit: null } });
const kost = (d) => (d.kosten.metall || 0) + (d.kosten.silizium || 0) + (d.kosten.rohoel || 0);
const wert = (SS, s) => Object.entries(s.schiffe).reduce((a, [id, n]) => a + n * kost(SS.DATEN.schiffNachId(id)), 0) + Object.entries(s.verteidigung).reduce((a, [id, n]) => a + n * kost(SS.DATEN.verteidigungNachId(id)), 0);

test("Version " + VERSION + " überall gleich", () => {
  const SS = ladeSpiel(), html = lies("index.html");
  assert.equal(SS.VERSION, VERSION);
  assert.equal(J(JSON.parse(lies("package.json"))).version, VERSION);
  assert.match(html, new RegExp('data-version="' + VERSION.replace(/\./g, "\\.") + '"'));
  const vs = [...html.matchAll(/\?v=([0-9.]+)"/g)].map((m) => m[1]);
  assert.ok(vs.length > 40 && vs.every((v) => v === VERSION));
});

test("Konstanten: Piraten [0,4; 0,6], Rivalen [1,0; 1,2] (5 bleiben, 14 Tage), Söldner [0,8; 1,2], 6-h-Sperre unverändert", () => {
  const { B, KI } = welt(), S = B.KI_STAERKE;
  assert.deepEqual(J(S.PIRAT_FK), [0.4, 0.6]); assert.deepEqual(J(S.RIVALE_FK), [1.0, 1.2]); assert.deepEqual(J(S.SOELDNER_FK), [0.8, 1.2]);
  assert.equal(KI.K.RIVALEN, 5); assert.equal(KI.K.RIVALEN_AKTIV_TAGE, 14); assert.equal(KI.K.RIVALE_INAKTIV_FAKTOR, 0.5);
  assert.equal(B.SPIONAGE.SPERRE_STUNDEN, 6);
  assert.ok(S.SOELDNER_FK[0] >= 2 * S.PIRAT_FK[0] && S.SOELDNER_FK[1] >= 2 * S.PIRAT_FK[1], "Söldner = 2× Pirat (Untergrenze und Obergrenze)");
});

test("Flottenkraft-Formel unverändert: Ø-Wert × min(Anzahl, größte Startbahn)", () => {
  const A = welt({ schlachtschiff: 5000 }, 5), B = welt({ schlachtschiff: 50 }, 5);
  assert.equal(A.KI.flottenkraft(A.z), B.KI.flottenkraft(B.z));
  assert.equal(A.KI.flottenkraft(A.z), 50 * kost(A.SS.DATEN.schiffNachId("schlachtschiff")));
});

test("Stärke je Gruppe: Militär ≈ Faktor × FK (Piraten 40–60 %, Rivalen 100–120 %, Söldner 80–120 %), Söldner ≥ 2× Pirat bei gleichem Stärke-Faktor", () => {
  const { SS, z, KI } = welt(), fk = KI.flottenkraft(z), P = 100000;
  const w = (art, f) => wert(SS, KI.zielBestand(npc(art, f), P * f, fk));
  const tol = 0.06; // Ganzzahl-Rundung der Einheiten
  assert.ok(Math.abs(w("pirat", 0.35) / fk - 0.4) < tol && Math.abs(w("pirat", 0.9) / fk - 0.6) < tol, "Pirat " + w("pirat", 0.35) / fk + " / " + w("pirat", 0.9) / fk);
  assert.ok(Math.abs(w("rivale", 0.9) / fk - 1.0) < tol && Math.abs(w("rivale", 1.1) / fk - 1.2) < tol, "Rivale");
  assert.ok(Math.abs(w("soeldner", 0.9) / fk - 0.8) < tol && Math.abs(w("soeldner", 1.1) / fk - 1.2) < tol, "Söldner");
  // gleiche Position in der Spanne (t = 0 / 0,5 / 1): Söldner ≥ 2× Pirat
  for (const t of [0, 0.5, 1]) {
    const pir = w("pirat", 0.35 + 0.55 * t), soe = w("soeldner", 0.9 + 0.2 * t);
    assert.ok(soe >= 1.9 * pir, "t=" + t + ": Söldner " + soe + " vs 2× Pirat " + 2 * pir);
  }
  assert.ok(w("soeldner", 1.0) > w("pirat", 0.9) * 1.5, "mittlerer Söldner klar über dem stärksten Piraten");
});

test("Söldner: starke Verteidigung + Flotte, mehr Beute als Piraten und Rivalen, Start-Wache", () => {
  const { SS, z, KI, B } = welt(), fk = KI.flottenkraft(z), m = KI.MIX.soeldner;
  assert.ok(m.def >= 0.45 && m.schiffe >= 0.45 && m.zivil <= 0.1, "Mix: je ~50 % Verteidigung/Flotte, kaum Zivil");
  const s = KI.zielBestand(npc("soeldner", 1.0), 100000, fk);
  assert.ok(sum(s.schiffe) > 0 && sum(s.verteidigung) > 0);
  assert.ok(Object.keys(s.schiffe).every((id) => ["korvette", "fregatte", "zerstoerer", "kreuzer", "mittlerer_frachter", "grosser_frachter"].includes(id)));
  for (const p of [100, 1000, 100000]) { const L = (a) => KI.lager(npc(a, 1), p); assert.ok(L("soeldner") > 1.3 * L("rivale") && L("soeldner") > 2 * L("pirat"), "Lager @" + p); }
  const klein = KI.zielBestand(npc("soeldner", 1.0), 100, 0);
  assert.ok((klein.verteidigung.raketenbatterie || 0) >= B.KI_STAERKE.START_WACHE.soeldner && B.KI_STAERKE.START_WACHE.soeldner >= 2, "Start-Wache ≥ 2");
  assert.equal(KI.K.NACHWUCHS.soeldner, 0.2);
});

test("Universum: 3 Söldner am Welt-Tag 0, dann alle 12 Tage einer bis max. 8; abseits der Mitte, nie neben anderen NPCs; bisherige NPC-IDs unverändert", () => {
  const { KI } = welt(), A = KI.soeldnerAlle();
  assert.equal(A.length, KI.K.SOELDNER_MAX); assert.equal(KI.soeldner(0).length, 3); assert.equal(KI.soeldner(11).length, 3); assert.equal(KI.soeldner(12).length, 4); assert.equal(KI.soeldner(3650).length, 8);
  assert.equal(new Set(A.map((u) => u.id)).size, 8); assert.ok(A.every((u) => /^u1-s\d$/.test(u.id) && u.art === "soeldner" && u.name.startsWith("Söldnerlager")));
  const mitte = 50, fest = KI.universum(3650), keys = new Set(fest.map((u) => u.system + ":" + u.planet));
  A.forEach((u) => {
    const d = Math.abs(u.system - mitte); assert.ok(d >= 4 && d <= 25, u.name + " Abstand " + d);
    assert.ok(u.faktor >= 0.9 && u.faktor <= 1.1);
    assert.ok(!fest.some((x) => x.system === u.system && Math.abs(x.planet - u.planet) <= 1), u.name + " nicht neben NPC");
    assert.ok(!keys.has(u.system + ":" + u.planet));
  });
  assert.equal(new Set(A.map((u) => u.system)).size, 8, "höchstens eins je System");
  assert.equal(KI.universum(0).length, 11, "Tag 0: 5 Rivalen + 4 Siedler + 2 Piraten wie bisher");
  assert.ok(KI.universum(0).every((u) => /^u1-\d+$/.test(u.id)));
});

test("Neues Spiel: 3 Söldner + NPCs, z.ki.v = 8; nach 30 Tagen 5 Söldner; Rivalen 5; kein Angriff auf den Spieler", () => {
  const { z, KI } = welt({ korvette: 10 }, 1, 500);
  KI.tick(z, T0);
  assert.equal(z.ki.v, 8); assert.equal(KI.npcs(z, "soeldner").length, 3); assert.equal(KI.npcs(z, "rivale").length, 5);
  for (let i = 1; i <= 30; i++) KI.tick(z, T0 + i * TAG);
  assert.equal(KI.npcs(z, "soeldner").length, 5, "Welt-Tag 30: 3 + 2");
  assert.equal(z.eingehendeAngriffe.length, 0); assert.equal(z.flotten.length, 0);
  assert.ok(KI.npcs(z, "pirat").length >= 1);
  assert.ok(!/eingehendeAngriffe\.push|ki\.angriff/.test(lies("js/kern/ki.js")), "KI greift den Spieler nie an");
});

test("Migration z.ki.v=7 → 8: Söldner kommen dazu, Piraten/Rivalen/Söldner werden auf das neue Soll angehoben (nie gesenkt), Siedler unverändert, idempotent", () => {
  const { z, KI } = welt({ schlachtschiff: 5000 }, 5, 100000);
  KI.tick(z, T0);
  // alten Stand nachbauen: ohne Söldner, Militär auf altem (niedrigem) Niveau, v = 7
  z.ki.npc = z.ki.npc.filter((n) => n.ki.art !== "soeldner"); z.ki.v = 7;
  const pir = KI.npcs(z, "pirat")[0], riv = KI.npcs(z, "rivale")[0], sied = KI.npcs(z, "siedler")[0];
  pir.schiffe = { kleine_drohne: 1 }; pir.verteidigung = { raketenbatterie: 1 }; riv.schiffe = { kleine_drohne: 1 };
  const grossP = KI.npcs(z, "pirat")[1]; if (grossP) grossP.schiffe = { schlachtschiff: 100000 };
  const siedVor = J([sied.schiffe, sied.verteidigung]);
  const z2 = J(z); KI.tick(z2, T0 + 1000);
  assert.equal(z2.ki.v, 8); assert.equal(KI.npcs(z2, "soeldner").length, 3);
  const p2 = KI.npcs(z2).find((n) => n.id === pir.id), r2 = KI.npcs(z2).find((n) => n.id === riv.id), s2 = KI.npcs(z2).find((n) => n.id === sied.id);
  const sp = KI.sollVon(z2, p2, z2.ki.spieltag), sr = KI.sollVon(z2, r2, z2.ki.spieltag);
  assert.ok(sum(p2.schiffe) > 1 && sum(p2.schiffe) >= sum(sp.schiffe) * 0.9, "Pirat angehoben: " + sum(p2.schiffe) + " / " + sum(sp.schiffe));
  assert.ok(sum(r2.schiffe) > 1 && sum(r2.schiffe) >= sum(sr.schiffe) * 0.9, "Rivale angehoben");
  if (grossP) assert.equal(KI.npcs(z2).find((n) => n.id === grossP.id).schiffe.schlachtschiff, 100000, "über dem Soll → nicht gesenkt");
  assert.deepEqual(J([s2.schiffe, s2.verteidigung]), siedVor, "Siedler unverändert");
  KI.npcs(z2, "soeldner").forEach((n) => assert.ok(sum(n.verteidigung) >= 2, "Söldner voll aufgebaut"));
  const nach = J(KI.npcs(z2).map((n) => [n.id, n.schiffe, n.verteidigung]));
  KI.tick(z2, T0 + 2000); assert.deepEqual(J(KI.npcs(z2).map((n) => [n.id, n.schiffe, n.verteidigung])), nach, "idempotent");
});

test("Anzeige: Söldner mit Namen + Gold in Weltraum (beide Ansichten), Spionagebericht, Rangliste, Tutorial", () => {
  const wr = lies("js/ui/seite-weltraum.js");
  assert.match(wr, /soeldner: "#ffd24a"/); assert.match(wr, /soeldner: "Söldner"/); assert.match(wr, /"rivale", "soeldner", "leer"/, "Legende");
  assert.match(wr, /rivale: "Rivale", soeldner: "Söldner" \}\)\[r\.kiArt\]/, "Systemtabelle (Retro)");
  assert.match(lies("js/ui/seite-nachrichten.js"), /soeldner: "Söldner"/);
  assert.match(lies("js/kern/rangliste.js"), /soeldner: "Söldner"/);
  assert.match(lies("css/style.css"), /\.gx-art\.a-soeldner/); assert.match(lies("css/style.css"), /\.wr-ki-soeldner/);
  assert.match(lies("js/kern/tutorial.js"), /Söldnern/);
  const { SS, z, KI } = welt({ korvette: 10 }, 1, 500); KI.tick(z, T0);
  const li = SS.kern.rangliste.liste(z, "gesamt", T0);
  assert.ok(li.some((e) => e.art === "Söldner"), "Rangliste zeigt Söldner");
});
