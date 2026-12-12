// 0.35.1 (Sandro t162u) – Jeder Planet hat sein EIGENES Lager: Bestand, Produktion, Kosten, Energie je Planet; Transport nur per Flotte.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const { ladeSpiel, speicherAttrappe, altformat } = require("./lade-spiel");
const ROOT = path.join(__dirname, "..");
const T0 = Date.UTC(2026, 11, 12, 12, 0, 0);
const J = (o) => JSON.parse(JSON.stringify(o));
const RS = ["metall", "silizium", "rohoel", "kunststoff_t1", "kunststoff_t2", "kunststoff_t3", "antimaterie"];

/** Spielstand mit Hauptplanet + echter Kolonie (per Kolonisieren-Flug im Master-Modus gegründet, danach Master aus). */
function mitKolonie() {
  const SS = ladeSpiel(), FL = SS.kern.flotte;
  const z = SS.kern.zustand.neuerSpielstand({ jetzt: T0, name: "T", zufall: () => 0.5 });
  z.einstellungen.master = true; z.forschung.astrophysik = 3;
  const hp = z.planeten[0];
  hp.schiffe = { kolonieschiff: 1, kleiner_frachter: 4, korvette: 1 };
  hp.startplaetze.forEach((s) => (s.stufe = 5));
  const h = z.heimat, planet = [7, 8, 10, 11, 3].filter((p) => p !== h.planet)[0];
  const ziel = { sektor: h.sektor, system: h.system, planet };
  const r = FL.senden(z, hp, { schiffe: { kolonieschiff: 1, kleiner_frachter: 1 }, ziel, mission: "kolonisieren" }, T0);
  assert.ok(r.ok, r.grund);
  assert.equal(z.planeten.length, 2);
  z.einstellungen.master = false;
  return { SS, z, FL, hp, kol: z.planeten[1], ziel };
}

test("Neues Spiel: Hauptplanet startet mit dem Startbestand; z.rohstoffe ist nur ein nicht gespeicherter Alias", () => {
  const SS = ladeSpiel();
  const z = SS.kern.zustand.neuerSpielstand({ jetzt: T0, name: "T", zufall: () => 0.5 });
  const hp = z.planeten[0];
  RS.forEach((r) => assert.equal(hp.rohstoffe[r], SS.BALANCE.STARTBESTAND[r] || 0, r));
  assert.ok(z.rohstoffe === hp.rohstoffe, "Alias zeigt auf das Hauptplaneten-Lager");
  assert.ok(!("rohstoffe" in J(z)), "nicht im gespeicherten Spielstand");
  assert.ok(!Object.keys(z).includes("rohstoffe"));
});

test("Kolonie: eigenes, frisches Start-Lager – nie eine Kopie oder Referenz des Hauptlagers", () => {
  const { SS, z, hp, kol } = mitKolonie();
  assert.ok(kol.rohstoffe !== hp.rohstoffe, "anderes Objekt");
  RS.forEach((r) => assert.equal(kol.rohstoffe[r], SS.BALANCE.STARTBESTAND_KOLONIE[r] || 0, r));
  assert.notDeepEqual(J(kol.rohstoffe), J(hp.rohstoffe), "Start-Lager unterscheiden sich (Rohöl)");
  // Unabhängigkeit: Bestand des einen ändern lässt den anderen unberührt
  const k0 = J(kol.rohstoffe), h0 = J(hp.rohstoffe);
  hp.rohstoffe.metall += 12345; hp.rohstoffe.rohoel = 1;
  assert.deepEqual(J(kol.rohstoffe), k0);
  kol.rohstoffe.silizium += 777; kol.rohstoffe.metall = 0;
  assert.equal(hp.rohstoffe.silizium, h0.silizium); assert.equal(hp.rohstoffe.metall, h0.metall + 12345);
  // zwei Kolonien teilen sich auch nichts
  const a = SS.kern.zustand.neuerPlanet(false), b = SS.kern.zustand.neuerPlanet(false);
  assert.ok(a.rohstoffe !== b.rohstoffe); a.rohstoffe.metall = 1; assert.equal(b.rohstoffe.metall, SS.BALANCE.STARTBESTAND_KOLONIE.metall);
});

test("Produktion wird je Planet aus den EIGENEN Gebäuden im EIGENEN Lager gebucht", () => {
  const { SS, z, hp, kol } = mitKolonie(), P = SS.kern.produktion;
  hp.gebaeude.metallmine = 6; hp.gebaeude.solarfarm = 8; kol.gebaeude.metallmine = 0; kol.gebaeude.solarfarm = 0;
  const h0 = hp.rohstoffe.metall, k0 = kol.rohstoffe.metall;
  const rh = P.raten(z, hp, 1), rk = P.raten(z, kol, 1);
  assert.ok(rh.netto.metall > rk.netto.metall, "Hauptplanet mit Minen produziert mehr als die Kolonie ohne");
  P.tick(z, T0 + 3600000);
  assert.ok(Math.abs((hp.rohstoffe.metall - h0) - rh.netto.metall) < rh.netto.metall * 0.05 + 1, "Hauptplanet: " + (hp.rohstoffe.metall - h0) + " vs " + rh.netto.metall);
  assert.ok(Math.abs((kol.rohstoffe.metall - k0) - rk.netto.metall) < rk.netto.metall * 0.05 + 1, "Kolonie: " + (kol.rohstoffe.metall - k0) + " vs " + rk.netto.metall);
  // Mine nur auf der Kolonie → nur deren Lager wächst schneller
  kol.gebaeude.metallmine = 10; kol.gebaeude.solarfarm = 12;
  const h1 = hp.rohstoffe.metall, k1 = kol.rohstoffe.metall, rh2 = P.raten(z, hp, 1), rk2 = P.raten(z, kol, 1);
  assert.ok(rk2.netto.metall > rk.netto.metall);
  P.tick(z, T0 + 2 * 3600000);
  assert.ok(Math.abs((hp.rohstoffe.metall - h1) - rh2.netto.metall) < rh2.netto.metall * 0.05 + 1);
  assert.ok((kol.rohstoffe.metall - k1) > (hp.rohstoffe.metall - h1), "Kolonie holt mit eigenen Minen mehr heraus");
});

test("Energie je Planet: Solarfarm der Kolonie versorgt nur die Kolonie", () => {
  const { SS, z, hp, kol } = mitKolonie(), P = SS.kern.produktion;
  hp.gebaeude.solarfarm = 0; hp.gebaeude.metallmine = 5; kol.gebaeude.solarfarm = 10; kol.gebaeude.metallmine = 5;
  const eh = P.raten(z, hp, 1), ek = P.raten(z, kol, 1);
  assert.ok(ek.strom.bilanz > eh.strom.bilanz, "Energiebilanz hängt am eigenen Planeten: " + ek.strom.bilanz + " vs " + eh.strom.bilanz);
  assert.ok(ek.netto.metall > eh.netto.metall, "Hauptplanet ohne Strom produziert weniger");
});

test("Baukosten kommen vom Lager des Planeten, auf dem gebaut wird (Bau, Werft, Verteidigung, Abbruch erstattet dorthin)", () => {
  const { SS, z, hp, kol } = mitKolonie(), Bau = SS.kern.bau, WF = SS.kern.werft, VT = SS.kern.verteidigung;
  Object.keys(z.forschung).forEach((k) => { z.forschung[k] = 20; }); // Voraussetzungen erfüllt – es geht nur ums Lager
  hp.rohstoffe.metall = 1e6; hp.rohstoffe.silizium = 1e6; hp.rohstoffe.rohoel = 1e6;
  kol.rohstoffe.metall = 0; kol.rohstoffe.silizium = 0; kol.rohstoffe.rohoel = 0;
  const au = { art: "gebaeude", id: "metallmine" };
  assert.equal(Bau.pruefe(z, kol, au).ok, false, "Kolonie ist arm, obwohl der Hauptplanet reich ist");
  assert.equal(Bau.pruefe(z, hp, au).ok, true);
  const h0 = hp.rohstoffe.metall, r1 = Bau.starte(z, hp, au, T0);
  assert.ok(r1.ok, r1.grund);
  assert.ok(hp.rohstoffe.metall < h0); assert.equal(kol.rohstoffe.metall, 0, "Kolonie-Lager unberührt");
  // Kolonie bekommt Rohstoffe → baut von ihrem Lager
  kol.rohstoffe.metall = 5000; kol.rohstoffe.silizium = 5000; const hh = hp.rohstoffe.metall;
  const r2 = Bau.starte(z, kol, au, T0);
  assert.ok(r2.ok, r2.grund);
  assert.ok(kol.rohstoffe.metall < 5000); assert.equal(hp.rohstoffe.metall, hh, "Hauptlager unberührt");
  Bau.abbrechen(z, kol);
  assert.equal(kol.rohstoffe.metall, 5000, "Abbruch erstattet ins Lager der Kolonie"); assert.equal(hp.rohstoffe.metall, hh);
  // Werft
  hp.gebaeude.werft = 3; kol.gebaeude.werft = 3; kol.rohstoffe.metall = 0; kol.rohstoffe.silizium = 0; kol.rohstoffe.rohoel = 0;
  assert.equal(WF.pruefe(z, kol, "kleine_drohne", 1).ok, false);
  const w0 = hp.rohstoffe.metall, w = WF.starte(z, hp, "kleine_drohne", 2, T0);
  assert.ok(w.ok, w.grund); assert.ok(hp.rohstoffe.metall < w0); assert.equal(kol.rohstoffe.metall, 0);
  WF.abbrechen(z, hp, 0, T0 + 1); assert.equal(hp.rohstoffe.metall, w0, "Werft-Erstattung → Lager des Planeten");
  // Verteidigung
  hp.gebaeude.verteidigungswerft = 2; kol.gebaeude.verteidigungswerft = 2;
  assert.equal(VT.pruefe(z, kol, "raketenbatterie", 1).ok, false);
  const v0 = hp.rohstoffe.metall, v = VT.starte(z, hp, "raketenbatterie", 1, T0);
  assert.ok(v.ok, v.grund); assert.ok(hp.rohstoffe.metall < v0); assert.equal(kol.rohstoffe.metall, 0);
  assert.ok(WF.maxBezahlbar(z, SS.DATEN.schiffNachId("kleine_drohne"), kol) === 0 && WF.maxBezahlbar(z, SS.DATEN.schiffNachId("kleine_drohne"), hp) > 0);
});

test("Forschung wird vom Lager des Planeten bezahlt, auf dem sie gestartet wird (Einrichtung dort nötig); Abbruch erstattet dorthin", () => {
  const { SS, z, hp, kol } = mitKolonie(), FO = SS.kern.forschung;
  hp.gebaeude.forschungseinrichtung = 1; kol.gebaeude.forschungseinrichtung = 0;
  hp.rohstoffe.metall = 1e6; hp.rohstoffe.silizium = 1e6; hp.rohstoffe.rohoel = 1e6;
  assert.equal(FO.pruefe(z, "energie", kol).ok, false, "Kolonie ohne Forschungseinrichtung");
  kol.gebaeude.forschungseinrichtung = 1; kol.rohstoffe.metall = 0; kol.rohstoffe.silizium = 0; kol.rohstoffe.rohoel = 0;
  assert.equal(FO.pruefe(z, "energie", kol).ok, false, "Kolonie hat die Rohstoffe nicht, der Hauptplanet schon");
  const h0 = J(hp.rohstoffe), r = FO.starte(z, "energie", T0, hp);
  assert.ok(r.ok, r.grund);
  assert.ok(hp.rohstoffe.metall + hp.rohstoffe.silizium + hp.rohstoffe.rohoel < h0.metall + h0.silizium + h0.rohoel);
  assert.equal(kol.rohstoffe.metall + kol.rohstoffe.silizium + kol.rohstoffe.rohoel, 0);
  FO.abbrechen(z);
  assert.deepEqual(J(hp.rohstoffe), h0, "Erstattung auf den Startplaneten"); assert.equal(kol.rohstoffe.metall, 0);
});

test("Transport: Rohstoffe wandern nur per Flotte – Kosten/Ladung vom Startplaneten, Entladen im Lager des Zielplaneten", () => {
  const { SS, z, FL, hp, kol } = mitKolonie();
  hp.rohstoffe.metall = 50000; hp.rohstoffe.rohoel = 5000; kol.rohstoffe.metall = 100; kol.rohstoffe.rohoel = 100;
  hp.schiffe = { kleiner_frachter: 3 };
  const ziel = kol.koordinaten;
  const r = FL.senden(z, hp, { schiffe: { kleiner_frachter: 3 }, ziel, mission: "transportieren", ladung: { metall: 3000 } }, T0);
  assert.ok(r.ok, r.grund);
  assert.equal(hp.rohstoffe.metall, 50000 - 3000);
  assert.equal(hp.rohstoffe.rohoel, 5000 - r.rohoel, "Treibstoff vom Startplaneten");
  assert.equal(kol.rohstoffe.metall, 100, "noch nichts angekommen");
  const f = z.flotten[0];
  FL.faellige(z, f.ankunft + 1);
  assert.equal(kol.rohstoffe.metall, 3100, "Ladung im Lager der Kolonie");
  assert.equal(hp.rohstoffe.metall, 47000);
  FL.faellige(z, z.flotten[0].rueckkehr + 1);
  assert.equal(z.flotten.length, 0); assert.equal(hp.schiffe.kleiner_frachter, 3);
  assert.equal(kol.rohstoffe.metall, 3100); assert.equal(hp.rohstoffe.metall, 47000, "nichts ist zurückgeflossen");
  // zu wenig im Startlager → abgelehnt, auch wenn das andere Lager reich wäre
  kol.rohstoffe.metall = 1e6; hp.rohstoffe.metall = 10;
  const r2 = FL.pruefe(z, hp, { schiffe: { kleiner_frachter: 3 }, ziel, mission: "transportieren", ladung: { metall: 3000 } });
  assert.equal(r2.ok, false);
  // Kolonie sendet zurück an den Hauptplaneten
  kol.schiffe = { kleiner_frachter: 1 }; kol.rohstoffe.rohoel = 1000;
  const r3 = FL.senden(z, kol, { schiffe: { kleiner_frachter: 1 }, ziel: z.heimat, mission: "transportieren", ladung: { metall: 500 } }, T0);
  assert.ok(r3.ok, r3.grund); assert.equal(kol.rohstoffe.metall, 1e6 - 500);
  FL.faellige(z, z.flotten[0].ankunft + 1); assert.equal(hp.rohstoffe.metall, 510);
});

test("Kolonisieren: Ladung des Kolonieschiffs landet im eigenen Lager der neuen Kolonie, Hauptlager nur belastet", () => {
  const SS = ladeSpiel(), FL = SS.kern.flotte;
  const z = SS.kern.zustand.neuerSpielstand({ jetzt: T0, name: "T", zufall: () => 0.5 });
  z.einstellungen.master = true; z.forschung.astrophysik = 3;
  const hp = z.planeten[0]; hp.schiffe = { kolonieschiff: 1, kleiner_frachter: 2 }; hp.startplaetze.forEach((s) => (s.stufe = 5));
  hp.rohstoffe.metall = 20000;
  const h = z.heimat, planet = [7, 8, 10, 11, 3].filter((p) => p !== h.planet)[0];
  const r = FL.senden(z, hp, { schiffe: { kolonieschiff: 1, kleiner_frachter: 2 }, ziel: { sektor: h.sektor, system: h.system, planet }, mission: "kolonisieren", ladung: { metall: 4000 } }, T0);
  assert.ok(r.ok, r.grund);
  const k = z.planeten[1];
  assert.equal(k.rohstoffe.metall, SS.BALANCE.STARTBESTAND_KOLONIE.metall + 4000);
  assert.equal(hp.rohstoffe.metall, 16000);
});

test("Missions-Belohnung (Rohstoffe + Einheiten) geht ins Lager/auf den Planeten, für den sie abgeholt wird (Standard Hauptplanet)", () => {
  const { SS, z, hp, kol } = mitKolonie(), M = SS.kern.missionen;
  const m = SS.DATEN.missionen[0], b = m.belohnung;
  M.sicher(z);
  m.ziele.forEach((zl) => { hp.gebaeude[zl.id] = zl.stufe; });
  assert.ok(M.erfuellt(z, m));
  const h0 = J(hp.rohstoffe), k0 = J(kol.rohstoffe);
  const r = M.abholen(z, m.id, T0, kol);
  assert.ok(r.ok, r.grund);
  assert.ok(b.metall > 0);
  assert.equal(kol.rohstoffe.metall, k0.metall + b.metall); assert.equal(hp.rohstoffe.metall, h0.metall, "Hauptlager unberührt");
  // ohne Planetenangabe → Hauptplanet
  const m2 = SS.DATEN.missionen[1], b2 = m2.belohnung;
  m2.ziele.forEach((zl) => { hp.gebaeude[zl.id] = Math.max(hp.gebaeude[zl.id] || 0, zl.stufe); });
  const h1 = hp.rohstoffe.metall, k1 = kol.rohstoffe.metall;
  assert.ok(M.abholen(z, m2.id, T0).ok);
  assert.equal(hp.rohstoffe.metall, h1 + (b2.metall || 0)); assert.equal(kol.rohstoffe.metall, k1);
});

test("Migration: Altspielstand mit gemeinsamem Lager → Hauptplanet behält alles, Kolonie bekommt ein eigenes kleines Start-Lager (idempotent)", () => {
  const { SS, z, hp, kol } = mitKolonie();
  hp.rohstoffe.metall = 987654; hp.rohstoffe.silizium = 55555; hp.rohstoffe.rohoel = 4444; hp.rohstoffe.kunststoff_t1 = 321;
  const alt = altformat(J(z)); alt.version = 13;
  assert.ok(alt.rohstoffe && alt.planeten.every((p) => !("rohstoffe" in p)), "Altformat: ein gemeinsames Lager");
  const m = SS.kern.zustand.migriere(alt);
  assert.equal(m.version, SS.BALANCE.SPIELSTAND_VERSION);
  const mh = m.planeten[0], mk = m.planeten[1];
  assert.deepEqual(J(mh.rohstoffe), { ...J(hp.rohstoffe) }, "Hauptplanet unverändert");
  assert.deepEqual(J(mk.rohstoffe), J(SS.kern.zustand.neuerPlanet(false).rohstoffe), "Kolonie: Start-Lager");
  assert.ok(mk.rohstoffe !== mh.rohstoffe);
  assert.ok(!("rohstoffe" in J(m)), "kein gemeinsames Lager mehr im gespeicherten Stand");
  assert.ok((m.nachrichten || []).some((n) => /eigenes Lager/.test(n.titel || "")), "Info-Nachricht");
  // Idempotent + JSON-Rundreise (Speichern/Drive-Sync) verändert nichts
  const m2 = SS.kern.zustand.migriere(J(m));
  assert.deepEqual(J(m2.planeten.map((p) => p.rohstoffe)), J(m.planeten.map((p) => p.rohstoffe)));
  assert.equal((m2.nachrichten || []).filter((n) => /eigenes Lager/.test(n.titel || "")).length, 1, "Hinweis nur einmal");
});

test("Migration: Kolonie mit identischem Lager oder demselben Objekt wie der Hauptplanet wird getrennt; verschiedene Lager bleiben", () => {
  const { SS, z, hp, kol } = mitKolonie();
  hp.rohstoffe.metall = 5000; hp.rohstoffe.silizium = 4000;
  const identisch = J(z); identisch.planeten[1].rohstoffe = J(identisch.planeten[0].rohstoffe);
  const m = SS.kern.zustand.migriere(identisch);
  assert.deepEqual(J(m.planeten[1].rohstoffe), J(SS.kern.zustand.neuerPlanet(false).rohstoffe));
  assert.equal(m.planeten[0].rohstoffe.metall, 5000);
  // dasselbe Objekt (Speicherstand im Speicher)
  const geteilt = J(z); geteilt.planeten[1].rohstoffe = geteilt.planeten[0].rohstoffe;
  const m2 = SS.kern.zustand.migriere(geteilt);
  assert.ok(m2.planeten[1].rohstoffe !== m2.planeten[0].rohstoffe);
  m2.planeten[1].rohstoffe.metall += 1; assert.equal(m2.planeten[0].rohstoffe.metall, 5000);
  // bewusst verschiedene Lager bleiben unangetastet
  const ok = J(z); ok.planeten[1].rohstoffe.metall = 777;
  const m3 = SS.kern.zustand.migriere(ok);
  assert.equal(m3.planeten[1].rohstoffe.metall, 777); assert.equal(m3.planeten[0].rohstoffe.metall, 5000);
});

test("Speichern/Laden (Profil, Drive-Sync nutzt dasselbe JSON): beide Planeten-Lager bleiben getrennt erhalten", () => {
  const SS = ladeSpiel(), PR = SS.kern.profile, sp = speicherAttrappe();
  const a = PR.erstelle(sp, { name: "Zwei", jetzt: T0, zufall: () => 0.5 });
  const z = a.zustand, p2 = SS.kern.zustand.neuerPlanet(false); p2.id = "k1"; p2.koordinaten = { sektor: 1, system: 50, planet: 4 }; p2.kolonie = true; p2.name = "Kolo";
  z.planeten.push(p2); z.planeten[0].rohstoffe.metall = 11111; p2.rohstoffe.metall = 222;
  PR.speichereZustand ? PR.speichereZustand(sp, a.profil.id, z, T0) : null;
  const roh = J(z), b = SS.kern.zustand.migriere(roh);
  assert.equal(b.planeten[0].rohstoffe.metall, 11111); assert.equal(b.planeten[1].rohstoffe.metall, 222);
  assert.ok(SS.kern.zustand.istGueltig(roh));
});

test("Quelltext: Spiellogik und Oberfläche lesen/schreiben nie mehr ein gemeinsames z.rohstoffe (nur zustand.js für Altformat/Alias)", () => {
  const dateien = [];
  ["js/kern", "js/ui"].forEach((d) => fs.readdirSync(path.join(ROOT, d)).forEach((f) => { if (f.endsWith(".js")) dateien.push(path.join(d, f)); }));
  dateien.forEach((f) => {
    if (f === path.join("js/kern", "zustand.js")) return;
    fs.readFileSync(path.join(ROOT, f), "utf8").split("\n").forEach((zeile, i) => {
      const code = zeile.replace(/\/\/.*$/, "").replace(/\/\*.*?\*\//g, "");
      assert.ok(!/\b(z|zz|zustand)\.rohstoffe\b/.test(code), f + ":" + (i + 1) + " " + zeile.trim());
    });
  });
});

test("0.35.1: Version in SS.VERSION, package.json und index.html (inkl. Cache-Schutz); Spielstand v14", () => {
  const SS = ladeSpiel(), html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
  assert.equal(SS.VERSION, "0.35.1");
  assert.equal(SS.BALANCE.SPIELSTAND_VERSION, 14);
  assert.equal(JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8")).version, "0.35.1");
  assert.match(html, /data-version="0\.35\.1"/);
  assert.ok(!/\?v=0\.35\.0/.test(html), "kein alter Cache-Stempel");
  assert.ok(html.includes("js/kern/zustand.js?v=0.35.1") && html.includes("js/ui/app.js?v=0.35.1"));
});
