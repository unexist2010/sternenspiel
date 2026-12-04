// 0.16.0 – Weltraum-Ansicht (Sektor → Sonnensystem → Planet): Belegung, Fenster, Deeplinks, Alpha/Beta.
const test = require("node:test");
const assert = require("node:assert/strict");
const { ladeSpiel } = require("./lade-spiel");
const T0 = Date.UTC(2026, 9, 31, 8, 0, 0);

function setup() {
  const SS = ladeSpiel();
  const z = SS.kern.zustand.neuerSpielstand({ jetzt: T0, name: "Test" });
  SS.kern.testphase.legeTestphaseAn(z, T0);
  return { SS, z, WR: SS.ui.weltraum, W: SS.DATEN.weltraum };
}

test("Menü Weltraum aktiv, 12 Positionen + Fenster mit 5 Sonnensystemen im Sektor", () => {
  const { SS, z, WR, W } = setup();
  assert.equal(SS.DATEN.menuePunkt("weltraum").platzhalter, false);
  const b = WR.belegung(z, z.heimat.system);
  assert.equal(b.length, 12);
  assert.deepEqual([...b.map((r) => r.position)], [1,2,3,4,5,6,7,8,9,10,11,12]);
  for (const n of [1, 30, 60, 61, 300]) {
    const f = WR.fenster(n), sk = W.sektor(W.sektorVonSystem(n));
    assert.equal(f.length, 5); assert.ok(f.includes(n));
    assert.ok(f.every((x) => x >= sk.systemVon && x <= sk.systemBis));
  }
});

test("Alpha/Beta erscheinen als Gegner, Heimat + Testkolonie als eigen, Rest leer", () => {
  const { z, WR } = setup();
  const b = WR.belegung(z, z.heimat.system);
  const gegner = b.filter((r) => r.art === "gegner").map((r) => r.koord).sort();
  assert.deepEqual([...gegner], [...z.gegner].map((x) => x.sektor + ":" + x.system + ":" + x.planet).sort());
  assert.equal(b.filter((r) => r.art === "eigen").length, 2);
  assert.equal(b.filter((r) => r.art === "leer").length, 8);
});

test("Spionage-Sonde und Angriff auf Alpha über die Deeplink-Aufträge funktionieren", () => {
  const { SS, z, W } = setup();
  const FL = SS.kern.flotte, p = z.planeten[0], a = z.gegner[0];
  const koord = W.koordinatenText(a);
  assert.equal(SS.ui.weltraum.link("angriff", koord), "#flotte/senden/angriff/" + koord);
  p.schiffe.spionagesonde = (p.schiffe.spionagesonde || 0) + 1;
  const r = FL.senden(z, p, { schiffe: { spionagesonde: 1 }, ziel: W.leseKoordinaten(koord), mission: "spionieren", ladung: {} }, T0);
  assert.equal(r.ok, true, r.grund);
});

test("0.16.1: keine Eigennamen – Sektor N / System N; Alpha 5 + Beta 9 im Heimatsystem (Ausweichen bei Kollision)", () => {
  const SS = ladeSpiel(), W = SS.DATEN.weltraum;
  assert.deepEqual([...W.universum().sektoren.map((s) => s.name)], ["Sektor 1", "Sektor 2", "Sektor 3", "Sektor 4", "Sektor 5"]);
  assert.equal(W.system(142).name, "System 142");
  assert.equal(W.planet(142, 7).name, "Planet 7");
  for (let hp = 1; hp <= 12; hp++) {
    const z = SS.kern.zustand.neuerSpielstand({ jetzt: T0, name: "T" });
    z.heimat.planet = hp; z.planeten[0].koordinaten && (z.planeten[0].koordinaten.planet = hp);
    SS.kern.testphase.legeTestphaseAn(z, T0);
    const [a, b] = z.gegner;
    for (const g of [a, b]) { assert.equal(g.system, z.heimat.system); assert.equal(g.sektor, z.heimat.sektor); assert.notEqual(g.planet, hp); }
    assert.notEqual(a.planet, b.planet);
    if (hp !== 5 && hp !== 9 && hp !== 3) { assert.equal(a.planet, 5); assert.equal(b.planet, 9); }
  }
});

// 0.31.0 (Sandro pt112u): Galaxieansicht „Hybrid 1“ (breit) – Orbit + Zielliste, gleiche Klassen/Datenattribute wie die Tabelle
test("0.31.0 Hybrid 1: breit → Orbit mit 12 Planeten, Expedition, Fluglinien; schmal → klassische Tabelle", () => {
  const { SS, z, W } = setup();
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const g = SS.kern.testphase.alleGegner(z).filter((x) => x.system === z.heimat.system)[0];
  SS.kern.testphase.spionage(z, g, T0, z.planeten[0]);
  const st = SS.kern.flotte.herkunftKoord(z, z.planeten[0]), zk = { sektor: g.sektor, system: g.system, planet: g.planet };
  z.flotten = [{ id: "fa", mission: "angriff", start: st, ziel: zk, phase: "hin", abflug: T0, ankunft: T0 + 60000, schiffe: { kleine_drohne: 1 }, anzahl: 1 },
    { id: "fs", mission: "spionieren", start: st, ziel: zk, phase: "hin", abflug: T0, ankunft: T0 + 30000, schiffe: { spionagesonde: 1 }, anzahl: 1 },
    { id: "fr", mission: "sammeln", start: st, ziel: Object.assign({}, zk, { system: zk.system + 1 }), phase: "rueck", abflug: T0, ankunft: T0, rueckkehr: T0 + 9000, schiffe: { wracksammler: 1 }, anzahl: 1 }];
  let breit = true;
  const h = { esc, box: (t, i) => "<section>" + t + i + "</section>", zustand: () => z, hp: () => z.planeten[0], teile: () => [], breit: () => breit, hd: () => false, leiste: () => "<nav class=\"ue-leiste\"></nav>", rohstoffe: () => "" };
  const ui = SS.ui.weltraum(h), html = ui.seite();
  const n = (re) => (html.match(re) || []).length;
  assert.equal(n(/class="gx-pl /g), 12, "12 Planeten im Orbit");
  assert.equal(n(/<tr class="wr-/g), 13, "12 Zeilen + Expedition");
  assert.ok(/id="gx-szene"/.test(html) && /id="wr-tabelle"/.test(html) && /id="wr-flotten-chip"/.test(html) && /id="wr-fenster"/.test(html));
  assert.ok(/class="gx-expo[^"]*" data-gx-pos="13"/.test(html) && /mini-galaxie\.webp/.test(html), "Expedition als kleine Galaxie, anklickbar (data-gx-pos 13)");
  assert.ok(!/gx-expo[^>]*>[^<]*Expedition/.test(html), "Galaxie ohne Beschriftung");
  assert.ok(new RegExp("sonne-" + W.system(z.heimat.system).stern.id + "\\.webp").test(html), "Sonne passend zum Stern");
  assert.equal(n(/<line class="gx-linie gx-angriff"/g), 1); assert.equal(n(/<line class="gx-linie gx-sonde"/g), 1); assert.equal(n(/<line class="gx-linie gx-rueck"/g), 1);
  assert.ok(/stroke-dasharray="7 6"/.test(html) && /stroke-dasharray="3 7"/.test(html), "Sonde gestrichelt, Rückkehr gepunktet");
  assert.ok(/data-live="flug-rest:fa"/.test(html), "Countdown-Chip live");
  assert.ok(new RegExp('data-gx-pos="' + g.planet + '"[^>]*>[\\s\\S]*?gx-zielzahl gx-angriff"[^>]*>2<').test(html), "Ziel-Badge zählt 2 Flüge (Angriff hat Vorrang)");
  assert.ok(/data-aktion="wr-spionage"/.test(html) && /class="gx-urteil v-/.test(html), "Spionage-Knopf + Einschätzung aus Bericht");
  breit = false;
  const klassisch = ui.seite();
  assert.ok(!/gx-szene/.test(klassisch) && /class="tabelle wr-tabelle"/.test(klassisch), "schmal: klassische Ansicht");
});
