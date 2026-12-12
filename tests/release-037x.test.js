// 0.37.1+ (Sandro pt169u) – Retro-Ansicht, weitere Stufen. Jede Stufe trägt hier ihre Seite(n) ein.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const { ladeSpiel } = require("./lade-spiel");
const ROOT = path.join(__dirname, "..");
const VERSION = "0.38.0";
const ALLE = ["uebersicht", "gebaeude", "forschung", "werft", "verteidigung", "flotte", "weltraum", "nachrichten", "missionen", "rangliste"];
const UMGESTELLT = ALLE; // 0.37.3: alle Seiten umgestellt

test("Version " + VERSION + " überall gleich", () => {
  const SS = ladeSpiel(), html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
  assert.equal(SS.VERSION, VERSION);
  assert.equal(JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8")).version, VERSION);
  assert.match(html, new RegExp('data-version="' + VERSION.replace(/\./g, "\\.") + '"'));
  const vs = [...html.matchAll(/\?v=([0-9.]+)"/g)].map((m) => m[1]);
  assert.ok(vs.length > 40 && vs.every((v) => v === VERSION), "alle ?v= = " + VERSION);
});

test("Umgestellte Seiten (Retro-Fassung) – der Rest zeigt noch die Grafik-Seite", () => {
  const SS = ladeSpiel(), A = SS.ui.ansicht;
  for (const id of ALLE) assert.equal(A.hatRetro(id), UMGESTELLT.includes(id), id);
});

test("Retro-Gebäude nutzt dieselben Bausteine (Bauen, Warteschlange, Abbrechen, Tutorial-Reiter)", () => {
  const app = fs.readFileSync(path.join(ROOT, "js/ui/app.js"), "utf8");
  const f = app.slice(app.indexOf("function seiteGebaeudeRetro"), app.indexOf("// Alle übrigen Menüseiten"));
  assert.match(f, /anlageKachel/); assert.match(f, /satellitKachel/); assert.match(f, /bauBox\(\)/); // 0.38.0: Rohstoff-Tabellen liegen auf der Seite „Rohstoffe“
  assert.match(f, /retroGebaeudeTabs\(tab\)/); assert.match(app, /class=\\"gebaeude-tabs/, "Tutorial-Ziel .gebaeude-tabs a[data-tab]");
  assert.match(app, /#gebaeude\/anlagen\/raumflughafen/, "Startplätze erreichbar");
  assert.match(app, /seiteRaumflughafen\(\)/);
});
