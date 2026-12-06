// 0.33.3 (Sandro pt141u): finale Bilder der 8 Bodenverteidigungsanlagen (assets/verteidigung/<id>.png, 400×400 wie die Schiffe).
// Orbitalverteidigungsplattform bleibt unverändert bei den 6 Stufenbildern.
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const { ladeSpiel } = require("./lade-spiel");
const ROOT = path.join(__dirname, "..");
const BODEN = ["raketenbatterie", "laserturm", "pulslaser", "magnetkanone", "ionengeschuetz", "plasmaturm", "schildkuppel", "festungsschild"];

function pngGroesse(datei) {
  const b = fs.readFileSync(datei);
  assert.equal(b.slice(1, 4).toString("latin1"), "PNG", datei + " ist keine PNG-Datei");
  return { b: b.readUInt32BE(16), h: b.readUInt32BE(20) };
}

test("0.33.3: Version in SS.VERSION, package.json und index.html", () => {
  const SS = ladeSpiel();
  assert.equal(SS.VERSION, "0.33.3");
  assert.equal(JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8")).version, "0.33.3");
  assert.match(fs.readFileSync(path.join(ROOT, "index.html"), "utf8"), /data-version="0\.33\.3"/);
});

test("0.33.3: alle 8 Bodenanlagen zeigen assets/verteidigung/<id>.png (existiert, 400×400, mehr als 20 KB)", () => {
  const D = ladeSpiel().DATEN;
  assert.deepEqual(Array.from(D.verteidigungPngFreigegeben).sort(), BODEN.slice().sort()); // vm-Kontext: Array.from wegen anderem Array-Prototyp
  for (const id of BODEN) {
    const d = D.verteidigungNachId(id);
    assert.ok(d, id);
    assert.equal(d.bild, "assets/verteidigung/" + id + ".png");
    assert.equal(D.verteidigungBild(d), d.bild);
    const datei = path.join(ROOT, d.bild);
    assert.ok(fs.existsSync(datei), "Bild fehlt: " + d.bild);
    const g = pngGroesse(datei);
    assert.equal(g.b, 400, id + " Breite"); assert.equal(g.h, 400, id + " Höhe");
    assert.ok(fs.statSync(datei).size > 20000, id + " Datei zu klein (Platzhalter?)");
  }
});

test("0.33.3: Orbitalverteidigungsplattform behält ihre Stufenbilder, Maschinen-Nest hat kein Bild", () => {
  const D = ladeSpiel().DATEN;
  const o = D.verteidigungNachId("orbitalverteidigungsplattform");
  assert.equal(o.bild, "assets/schiffe/orbitalverteidigungsplattform.svg");
  const erwartet = [[1, 1], [2, 2], [4, 3], [7, 4], [11, 5], [21, 6]];
  for (const [n, st] of erwartet) assert.equal(D.verteidigungBild(o, n), "assets/schiffe/orbitalverteidigungsplattform-" + st + ".png");
  for (let i = 1; i <= 6; i++) assert.ok(fs.existsSync(path.join(ROOT, "assets/schiffe/orbitalverteidigungsplattform-" + i + ".png")));
  assert.equal(D.verteidigungNachId("maschinennest"), null);
  assert.equal(D.verteidigung.length, 9);
});

test("0.33.3: Seite Verteidigung zeigt 200×200-Bild wie die Werft, Schildkuppel und Festungsschild sind verschiedene Dateien", () => {
  const src = fs.readFileSync(path.join(ROOT, "js/ui/seite-verteidigung.js"), "utf8");
  assert.match(src, /class=\\"anlage-bild schiff-bild\\" src=\\"" \+ D\.verteidigungBild\(d, n\)/);
  assert.match(src, /width=\\"200\\" height=\\"200\\"/);
  const a = fs.readFileSync(path.join(ROOT, "assets/verteidigung/schildkuppel.png"));
  const b = fs.readFileSync(path.join(ROOT, "assets/verteidigung/festungsschild.png"));
  assert.notDeepEqual(a, b);
});

