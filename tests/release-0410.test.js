"use strict";
// 0.41.1 (Sandro t193u): Verteidigungs-Stellungen (D1, D2, S), Antimaterie-Kanone & EMP-Werfer.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const { ladeSpiel } = require("./lade-spiel");
const SS = ladeSpiel();
const D = SS.DATEN;
const KA = SS.kern.kampf;
const KB = SS.ui.kampfbericht;
const WURZEL = path.join(__dirname, "..");
const arr = (a) => JSON.parse(JSON.stringify(a));

function esc(s) { return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }
function box(titel, inhalt, rechts, extra) { return "<section class=\"box\"" + (extra || "") + "><div class=\"box-kopf\"><span>" + titel + "</span>" + (rechts || "") + "</div><div class=\"box-inhalt\">" + inhalt + "</div></section>"; }
function stand(einst) {
  const z = SS.kern.zustand.neuerSpielstand({ jetzt: Date.UTC(2026, 11, 19), name: "T" });
  z.planeten[0].gebaeude.verteidigungswerft = 10;
  Object.assign(z.einstellungen, einst || {});
  return z;
}
function vert(z) { return SS.ui.verteidigung({ esc, box, kostenHtml: () => "<span class=\"kosten\"></span>", infoKnopf: () => "", zustand: () => z, hp: () => z.planeten[0] }); }

test("Version 0.41.1 überall konsistent", () => {
  assert.equal(SS.VERSION, "0.41.1");
  const html = fs.readFileSync(path.join(WURZEL, "index.html"), "utf8");
  assert.match(html, /data-version="0\.41\.1"/);
  assert.match(html, /js\/data\/verteidigung\.js\?v=0\.41\.1/);
  assert.equal(JSON.parse(fs.readFileSync(path.join(WURZEL, "package.json"), "utf8")).version, "0.41.1");
  assert.match(fs.readFileSync(path.join(WURZEL, "CHANGELOG.md"), "utf8"), /^## \[0\.41\.[01]\]/m);
});

test("11 Verteidigungsanlagen inkl. Antimaterie-Kanone und EMP-Werfer mit 400×400 PNGs", () => {
  assert.equal(D.VERTEIDIGUNG_ANZAHL_SOLL, 11);
  assert.equal(D.verteidigung.length, 11);
  const am = D.verteidigungNachId("antimateriekanone");
  const emp = D.verteidigungNachId("empwerfer");
  assert.ok(am && emp);
  assert.equal(am.name, "Antimaterie-Kanone");
  assert.equal(am.huelle, "verbund");
  assert.equal(am.ignoriertEnergie, true);
  assert.equal(am.zielPrioritaet, "groesste");
  assert.ok(am.angriff >= 12000 && am.angriff <= 15000);
  assert.equal(emp.name, "EMP-Werfer");
  assert.equal(emp.huelle, "verbund");
  assert.equal(emp.empWerfer, true);
  assert.equal(emp.angriff, 0);
  for (const d of [am, emp]) {
    assert.ok(D.verteidigungPngFreigegeben.includes(d.id));
    const datei = path.join(WURZEL, d.bild);
    assert.ok(fs.existsSync(datei), datei);
    const b = fs.readFileSync(datei);
    assert.equal(b.readUInt32BE(16), 400);
    assert.equal(b.readUInt32BE(20), 400);
  }
});

test("Verteidigungs-Hangars D1/D2/S: alle 11 Anlagen genau einmal, WebP vorhanden, Koordinaten im Bild", () => {
  assert.deepEqual(arr(D.verteidigungHangars.map((h) => h.id)), ["d1", "d2", "s"]);
  assert.deepEqual(arr(D.verteidigungHangars.map((h) => h.tab)), ["D1", "D2", "S"]);
  const alle = D.verteidigungHangars.flatMap((h) => h.quer.map((q) => q.id));
  assert.equal(alle.length, 11);
  assert.equal(new Set(alle).size, 11);
  assert.deepEqual(arr([...alle].sort()), arr(D.verteidigung.map((d) => d.id).sort()));
  const imBild = (l) => { const [x, y, w, hh] = l.hit; return l.cx > 0 && l.cx < 100 && l.oben > 0 && l.oben < 100 && x >= 0 && y >= 0 && x + w <= 100.01 && y + hh <= 100.01 && l.oben < l.boden; };
  for (const h of D.verteidigungHangars) {
    h.quer.forEach((q) => assert.ok(imBild(q), h.id + " quer " + q.id));
    assert.deepEqual(arr([...h.quadrat.reihe].sort()), arr(h.quer.map((q) => q.id).sort()));
    Object.keys(h.quadrat.lage).forEach((id) => assert.ok(imBild(h.quadrat.lage[id]), h.id + " quadrat " + id));
    for (const quadrat of [false, true]) {
      const datei = path.join(WURZEL, D.verteidigungHangarBild(h, quadrat));
      assert.ok(fs.existsSync(datei), datei);
      const b = fs.readFileSync(datei);
      assert.equal(b.toString("ascii", 0, 4) + b.toString("ascii", 8, 12), "RIFFWEBP", datei);
      assert.ok(b.length < 260 * 1024, datei + " " + b.length);
    }
  }
});

test("Verteidigungs-Seite: Stellung ist Standard (D1), max:1 Bereits gebaut, Liste & Retro bleiben Liste", () => {
  const z = stand();
  z.planeten[0].verteidigung = { raketenbatterie: 5, schildkuppel: 1 };
  const htmlD1 = vert(z).seite();
  assert.match(htmlD1, /id="vert-hangar" data-tier="d1"/);
  assert.match(htmlD1, /data-aktion="vert-ansicht" data-wert="hangar"/);
  assert.match(htmlD1, /assets\/hangar\/verteidigung-d1\.webp/);
  assert.match(htmlD1, /media="\(max-width: 1023px\)" srcset="assets\/hangar\/verteidigung-d1-quadrat\.webp"/);
  assert.match(htmlD1, /<b data-def-anzahl="raketenbatterie">5<\/b>/);

  const htmlS = vert(stand({ vertHangar: "s" }));
  z.einstellungen.vertHangar = "s";
  const sHtml = vert(z).seite();
  assert.match(sHtml, /id="vert-hangar" data-tier="s"/);
  assert.match(sHtml, /Bereits gebaut \(max\. 1\)/);
  assert.doesNotMatch(sHtml, /data-def-menge="schildkuppel"/);
  assert.match(sHtml, /data-def-menge="festungsschild"/);

  const liste = vert(stand({ vertAnsicht: "liste" })).seite();
  assert.doesNotMatch(liste, /id="vert-hangar"/);
  assert.equal((liste.match(/<article class="schiff-zeile schiff-kachel def-kachel/g) || []).length, 11);

  const retro = vert(stand()).seite({ liste: true });
  assert.doesNotMatch(retro, /vert-hangar|vert-ansicht/);
  assert.equal((retro.match(/<article class="schiff-zeile schiff-kachel def-kachel/g) || []).length, 11);
});

test("Kampf – Antimaterie-Kanone: zielt auf größte Schiffe zuerst, ignoriert Energiehülle, kein Titan-Oneshot", () => {
  const z = stand();
  z.planeten[0].verteidigung = { antimateriekanone: 5 };
  const b = KA.simuliere(z, z.planeten[0], { angreifer: { titan: 1, kleine_drohne: 50 } });
  const r1 = b.phasen[1].runden[0];
  const titanR1 = r1.gruppen.angreifer.find((x) => x.id === "titan");
  const drohneR1 = r1.gruppen.angreifer.find((x) => x.id === "kleine_drohne");
  // Alle 5 Schüsse treffen den Titan, 0 treffen Kleine Drohnen
  assert.equal(drohneR1.metall, drohneR1.metallMax, "Kleine Drohnen bleiben unversehrt, solange Titan lebt");
  assert.equal(drohneR1.verloren, 0);
  // Energiehülle des Titan bleibt komplett unberührt (Schilddurchdringung)
  assert.equal(titanR1.energie, titanR1.energieMax, "Energiehülle wird ignoriert");
  // Metallschaden = 5 * 14.000 * 1.5 = 105.000 (spürbar, aber kein Oneshot bei 750.000 Metallhülle)
  assert.equal(titanR1.metallMax - titanR1.metall, 105000);
  assert.equal(titanR1.rest, 1, "Kein Titan-Oneshot");

  // Spillover: 5 Antimaterie-Kanonen gegen 1 Schlachtschiff (11.250 Metall) + 50 Korvetten
  const b2 = KA.simuliere(z, z.planeten[0], { angreifer: { schlachtschiff: 1, korvette: 50 } });
  const r1b = b2.phasen[1].runden[0];
  const ssR1 = r1b.gruppen.angreifer.find((x) => x.id === "schlachtschiff");
  const korvR1 = r1b.gruppen.angreifer.find((x) => x.id === "korvette");
  assert.equal(ssR1.rest, 0, "Schlachtschiff wird zuerst vernichtet");
  assert.ok(korvR1.metall < korvR1.metallMax, "Übrige Schüsse gehen auf nächstgrößte Schiffe über");
});

test("Kampf – EMP-Werfer: Runde 2 Deaktivierung (≤ 5.000), Koloss/Titan immun, Runde 3 Aufladung, nur 1× pro Gefecht", () => {
  const z = stand();
  // 1 EMP-Werfer (15 Ziele, ≤ 5.000 Grund-Energiehülle) + 1 Salvenwerfer (kleiner Schaden, damit R2 & R3 stattfinden)
  z.planeten[0].verteidigung = { empwerfer: 1, raketenbatterie: 1 };
  // 5 Träger (Grund-Schild 4.500 ≤ 5.000) + 2 Kolosse (Grund-Schild 20.000 > 5.000)
  // Angreifer braucht genug Feuerkraft? Nein, wir wollen dass EMP-Werfer R1 überlebt und Kampf mind. 3 Runden läuft.
  // 5 Träger (Angriff 600) + 1 Koloss (8000): Schaden auf 1 EMP-Werfer + 1 Salvenwerfer wäre zu hoch → 20 EMP-Werfer + 20 Salvenwerfer!
  z.planeten[0].verteidigung = { empwerfer: 20, raketenbatterie: 20 };
  const b = KA.simuliere(z, z.planeten[0], { angreifer: { traeger: 5, schlachtschiff: 5, koloss: 1 } });
  const boden = b.phasen[1];
  assert.ok(boden.runden.length >= 3, "Bodenkampf läuft mind. 3 Runden (" + boden.runden.length + ")");

  // Protokoll: EMP-Werfer hat genau 1× in Runde 2 gefeuert, Träger & Schlachtschiff getroffen, NICHT Koloss
  const ewLogs = (boden.emp || []).filter((e) => e.art === "empwerfer");
  assert.ok(ewLogs.length >= 2, "EMP-Werfer-Treffer protokolliert");
  assert.ok(ewLogs.every((e) => e.runde === 2), "Nur in Runde 2");
  assert.ok(ewLogs.some((e) => e.ziel === "traeger"), "Träger (4.500) getroffen");
  assert.ok(ewLogs.some((e) => e.ziel === "schlachtschiff"), "Schlachtschiff (3.000) getroffen");
  assert.ok(!ewLogs.some((e) => e.ziel === "koloss"), "Koloss (20.000) immun gegen EMP-Werfer");

  // Runde 2: Träger-Energiehülle war zu Beginn von Runde 2 auf 0 gesetzt
  const trR2 = boden.runden[1].gruppen.angreifer.find((x) => x.id === "traeger");
  assert.equal(trR2.energieVorher, 0, "Träger-Schild zu Beginn Runde 2 auf 0");
  assert.equal(trR2.energie, 0, "Träger-Schild in Runde 2 auf 0");

  // Runde 3: Träger-Energiehülle der Überlebenden hat sich wieder aufgeladen!
  const trR3 = boden.runden[2].gruppen.angreifer.find((x) => x.id === "traeger");
  assert.ok(trR3 && trR3.energieVorher > 0, "Träger-Schild lädt sich zu Beginn von Runde 3 wieder auf");

  // Kampfbericht unterscheidet EMP-Werfer klar vom Titan-EMP
  const html = KB.html(b);
  assert.match(html, /EMP-Werfer \(Runde 2\)/);
  assert.doesNotMatch(html, /Verteidiger-Titan/);
});

test("Kampf – EMP-Werfer feuert NICHT, wenn alle EMP-Werfer in Runde 1 zerstört werden", () => {
  const z = stand();
  z.planeten[0].verteidigung = { empwerfer: 1 };
  const b = KA.simuliere(z, z.planeten[0], { angreifer: { schlachtschiff: 50 } });
  const boden = b.phasen[1];
  assert.equal(boden.runden.length, 1);
  assert.equal((boden.emp || []).filter((e) => e.art === "empwerfer").length, 0);
});
