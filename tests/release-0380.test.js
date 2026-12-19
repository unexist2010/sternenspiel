// 0.38.0 (Sandro pt170u) – Seite „Rohstoffe“, neue Reihenfolge Gebäude/Forschung/Werft/Verteidigung, Retro-Reiterrahmen auf Startplätze
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const { ladeSpiel } = require("./lade-spiel");
const ROOT = path.join(__dirname, "..");
const lies = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");
const VERSION = "0.41.0";

test("Version " + VERSION + " überall gleich", () => {
  const SS = ladeSpiel(), html = lies("index.html");
  assert.equal(SS.VERSION, VERSION);
  assert.equal(JSON.parse(lies("package.json")).version, VERSION);
  assert.match(html, new RegExp('data-version="' + VERSION.replace(/\./g, "\\.") + '"'));
  const vs = [...html.matchAll(/\?v=([0-9.]+)"/g)].map((m) => m[1]);
  assert.ok(vs.length > 40 && vs.every((v) => v === VERSION));
});

test("Menüpunkt „Rohstoffe“: nach Gebäude, Alias, Retro-Seite, Icon", () => {
  const SS = ladeSpiel(), ids = SS.DATEN.menue.map((m) => m.id);
  assert.equal(ids[ids.indexOf("gebaeude") + 1], "rohstoffe");
  assert.equal(SS.DATEN.menuePunkt("rohstoffe").name, "Rohstoffe");
  assert.equal(SS.DATEN.menueAlias.ressourcen, "rohstoffe");
  assert.ok(SS.ui.ansicht.hatRetro("rohstoffe"));
  assert.ok(fs.existsSync(path.join(ROOT, "assets/menue/rohstoffe.webp")));
  assert.match(lies("js/ui/symbole.js"), /rohstoffe:/);
});

test("Retro-Menü enthält „Rohstoffe“", () => {
  const SS = ladeSpiel();
  const h = { esc: (x) => String(x), zustand: () => ({ planeten: [], nachrichten: [], missionen: {} }), hp: () => ({}), planetKoord: () => ({}), planetName: () => "", ue: () => ({}), sync: () => null };
  const m = SS.ui.retro(h).menue("rohstoffe");
  assert.match(m, /data-seite="rohstoffe"[^>]*>Rohstoffe/);
  assert.match(m, /aktiv/);
});

test("Rohstoff-Bausteine nur auf der Seite „Rohstoffe“, nicht auf Gebäude", () => {
  const app = lies("js/ui/app.js");
  const geb = app.slice(app.indexOf("  function seiteGebaeude() {"), app.indexOf("/** Horizontale Kartenposition"));
  const gebRetro = app.slice(app.indexOf("  function seiteGebaeudeRetro()"), app.indexOf("// Alle übrigen Menüseiten"));
  for (const f of [geb, gebRetro]) { assert.doesNotMatch(f, /ressourcenTeile/); assert.doesNotMatch(f, /energie-box|rohstoff-tabelle|gebaeude-tabelle/); }
  const roh = app.slice(app.indexOf("  function seiteRohstoffe()"), app.indexOf("  function seiteGebaeude() {"));
  assert.match(roh, /r\.rohstoffe/); assert.match(roh, /r\.energie/); assert.match(roh, /r\.gebaeude/);
  assert.match(app, /id === "rohstoffe" \? seiteRohstoffe\(\)/);
  assert.match(app.slice(app.indexOf("function retroSeite")), /id === "rohstoffe" \? seiteRohstoffe\(\)/, "auch in Retro");
});

test("Gebäude: Reihenfolge Karte → Liste → Bauauftrag (Grafik + Retro)", () => {
  const app = lies("js/ui/app.js");
  const geb = app.slice(app.indexOf("  function seiteGebaeude() {"), app.indexOf("/** Horizontale Kartenposition"));
  assert.match(geb, /var unten = gebaeudeListe\(tab\) \+ [^;]*bauBox\(\);/);
  assert.ok(geb.indexOf("karte +") > 0);
  const retro = app.slice(app.indexOf("  function seiteGebaeudeRetro()"), app.indexOf("// Alle übrigen Menüseiten"));
  assert.match(retro, /return tabs \+ liste \+ [^;]*bauBox\(\);/);
  assert.match(app, /uiZustand\.listeOffen\[tab\] === false \? "" : " open"/, "Liste standardmäßig offen");
});

test("Retro-Reiterrahmen: eine Funktion für Produktion, Anlagen und Startplätze", () => {
  const app = lies("js/ui/app.js");
  assert.match(app, /function retroGebaeudeTabs\(aktiv\)/);
  assert.match(app, /inner = retroGebaeudeTabs\("startplaetze"\) \+ seiteRaumflughafen\(\)/);
  const f = app.slice(app.indexOf("function retroGebaeudeTabs"), app.indexOf("function seiteGebaeudeRetro"));
  assert.match(f, /gebaeude-tabs retro-tabs/);
  assert.match(f, /aktiv === "startplaetze"/);
  assert.match(f, /data-tab=/, "Tutorial-Ziel a[data-tab] bleibt");
});

test("Startplätze: Bauauftrag ganz unten", () => {
  const app = lies("js/ui/app.js"), f = app.slice(app.indexOf("function seiteRaumflughafen"), app.indexOf("// ---------- Forschung (Kapitel 3)"));
  assert.match(f, /startplatz-liste\\""\) \+ bauBox\(\)/);
});

test("Forschung/Werft/Verteidigung: Status-Kästen unter den Listen", () => {
  const app = lies("js/ui/app.js"), fo = app.slice(app.indexOf("  function seiteForschung()"), app.indexOf("// ---------- 0.37.x Retro-Ansicht"));
  assert.match(fo, /return hinweis \+ gruppen \+ "<div class=\\"zwei-spalten\\">" \+ forschungBox\(\) \+ einrichtung/);
  assert.match(lies("js/ui/seite-werft.js"), /return leiste \+ hinweis \+ gruppen \+ "<div class=\\"zwei-spalten\\">" \+ auftragBox\(true\) \+ info/);
  assert.match(lies("js/ui/seite-verteidigung.js"), /return leiste \+ gruppen \+ "<div class=\\"zwei-spalten\\">" \+ auftragBox\(true\) \+ info \+ "<\/div>" \+ waffenTabelle\(\) \+ simulator\(\)/);
});

test("Tutorial: Ziel-IDs bleiben, Texte nennen die neue Lage", () => {
  const SS = ladeSpiel(), T = SS.kern.tutorial, k = T.kapitel();
  const f = k.forschung.filter((s) => s.fokus === "#forschung-box" || s.fokus === "#einrichtung-box");
  assert.equal(f.length, 2); f.forEach((s) => assert.match(s.text, /unten/));
  assert.match(k.werft.find((s) => s.fokus === "#werft-info").text, /unten/);
  assert.match(lies("js/ui/tutorial.js"), /f\.scrollIntoView/);
  const app = lies("js/ui/app.js");
  for (const id of ["forschung-box", "einrichtung-box"]) assert.ok(app.includes('id=\\"' + id + '\\"') || lies("js/ui/app.js").includes(id));
  assert.match(lies("js/ui/seite-werft.js"), /werft-info/);
});

test("Regler gehören zu Planeten (Reglerwerte je Planet im Spielstand)", () => {
  const SS = ladeSpiel(), p = SS.kern.zustand.neuerPlanet(true);
  assert.ok(p.regler && typeof p.regler.metallmine === "number" && typeof p.regler.solarsatellit === "number");
  const q = SS.kern.zustand.neuerPlanet(false); q.regler.metallmine = 40;
  assert.equal(p.regler.metallmine, 100, "eigener Regler je Planet");
});
