// 0.43.0: Neue Desktop-Planetenkarten Produktion v5 & Anlagen v3 (5 Ausbauzustände), Bild-Cache-Busting.
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs"), path = require("path");
const { ladeSpiel } = require("./lade-spiel");

test("0.43.0: Version konsistent", () => {
  const SS = ladeSpiel();
  assert.equal(SS.VERSION, "0.43.0");
  const lies = (f) => fs.readFileSync(path.join(__dirname, "..", f), "utf8");
  assert.equal(JSON.parse(lies("package.json")).version, "0.43.0");
  assert.ok(lies("index.html").includes('data-version="0.43.0"'));
});

test("0.43.0: Szenen-Bilder mit Versions-Cache-Buster, alle Kacheln vorhanden", () => {
  const SS = ladeSpiel(), K = SS.ui.planetenkarte;
  const s = K.szene("anlagen", { stufen: { werft: 9 }, gesperrt: {} }).svg;
  assert.ok(/bg-anlagen\.webp\?v=0\.43\.0/.test(s) && /werft-4\.webp\?v=0\.43\.0/.test(s));
  ["produktion", "anlagen"].forEach((tab) => K.ids(tab).forEach((id) => { for (let i = 1; i <= 4; i++) for (const d of ["", "hd/"]) assert.ok(fs.existsSync(path.join(__dirname, "..", "assets/szene", d + id + "-" + i + ".webp")), d + id + "-" + i); }));
});
