// 0.37.0 (Sandro pt169u, FEST) – umschaltbare Retro-Ansicht, Stufe 1: Einstellung + Umschalter (beide Layouts), Retro-Rahmen, Retro-Übersicht.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const { ladeSpiel, speicherAttrappe, skriptListe } = require("./lade-spiel");
const ROOT = path.join(__dirname, "..");
const T0 = Date.UTC(2026, 11, 12, 20, 0, 0);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

function helfer(SS, z) {
  const hp = () => z.planeten.find((p) => p.id === z.aktiverPlanet) || z.planeten[0];
  const planetName = (p) => (p === z.planeten[0] ? z.heimat.name : p.name || "Kolonie");
  const basis = { esc, zustand: () => z, hp, planetKoord: (p) => SS.kern.flotte.herkunftKoord(z, p), planetName, schildSymbol: () => "" };
  const ue = SS.ui.uebersicht(basis);
  return { ...basis, ue: () => ue, ueUi: ue, sync: () => "<p>Google</p>" };
}

test("Ansicht: Standard ist Grafik-Ansicht, Wahl wird gespeichert (je Gerät, localStorage)", () => {
  const SS = ladeSpiel(), A = SS.ui.ansicht, sp = speicherAttrappe();
  assert.equal(A.lesen(sp), "standard", "ohne Eintrag: Grafik-Ansicht");
  assert.equal(A.setzen(sp, "retro"), "retro");
  assert.equal(sp.getItem(A.KEY), "retro");
  assert.equal(A.lesen(sp), "retro", "nach „Neuladen“ (neues Lesen) bleibt Retro");
  assert.equal(A.setzen(sp, "standard"), "standard"); assert.equal(A.lesen(sp), "standard");
  sp.setItem(A.KEY, "quatsch"); assert.equal(A.lesen(sp), "standard", "ungültiger Wert → Standard");
  assert.equal(A.setzen(sp, "unbekannt"), "standard");
  const kaputt = { getItem() { throw new Error("privat"); }, setItem() { throw new Error("voll"); } };
  assert.equal(A.lesen(kaputt), "standard"); assert.equal(A.setzen(kaputt, "retro"), "retro", "Speicherfehler bricht nichts");
});

test("Ansicht ist NICHT im Spielstand (Google-Sicherung unberührt)", () => {
  const SS = ladeSpiel(), sp = speicherAttrappe();
  const z = SS.kern.zustand.neuerSpielstand({ jetzt: T0, name: "T", zufall: () => 0.5 });
  SS.ui.ansicht.setzen(sp, "retro");
  const json = JSON.stringify(z);
  assert.ok(!/"ansicht"|"retro"|sternenspiel-ansicht/.test(json), "kein Ansicht-Feld im Spielstand");
  assert.equal(SS.ui.ansicht.KEY, "sternenspiel-ansicht");
  assert.ok(!SS.ui.ansicht.KEY.startsWith("sternenspiel-profil"), "eigener Schlüssel, kein Profil-Schlüssel");
});

test("Stufe 1: nur Übersicht hat eine Retro-Fassung (andere Seiten: Grafik-Seite)", () => {
  const SS = ladeSpiel(), A = SS.ui.ansicht;
  assert.equal(A.hatRetro("uebersicht"), true);
  for (const id of ["gebaeude", "forschung", "werft", "verteidigung", "flotte", "weltraum", "nachrichten", "missionen", "rangliste"]) assert.equal(A.hatRetro(id), false, id);
});

test("Umschalter: zwei Knöpfe, aktive Ansicht markiert – in der Grafik-Übersicht vorhanden", () => {
  const SS = ladeSpiel();
  const s = SS.ui.ansicht.schalter("standard", "ue-ansicht");
  assert.match(s, /data-aktion="ansicht" data-wert="standard"[^>]*aria-pressed="true">Grafik-Ansicht/);
  assert.match(s, /data-aktion="ansicht" data-wert="retro"[^>]*aria-pressed="false">Retro-Ansicht/);
  const z = SS.kern.zustand.neuerSpielstand({ jetzt: T0, name: "Sandro", zufall: () => 0.5 });
  const h = helfer(SS, z), szene = h.ueUi.szene({ hd: false, rohstoffe: "" });
  assert.match(szene, /class="ansicht-schalter ue-ansicht"/, "Grafik-Übersicht hat den Umschalter");
  assert.ok(szene.indexOf("ue-ansicht") < szene.indexOf("ue-mehr"), "über „Details & Spielstand“");
});

test("Retro-Rahmen + Retro-Übersicht: Kopf (Planetenwahl, Rohstoffe live), Menü in drei Blöcken, Tabelle, Umschalter", () => {
  const SS = ladeSpiel();
  const z = SS.kern.zustand.neuerSpielstand({ jetzt: T0, name: "Sandro", zufall: () => 0.5 });
  const R = SS.ui.retro(helfer(SS, z));
  const kopf = R.kopf();
  assert.match(kopf, /<select id="retro-planet"/); assert.match(kopf, /★<\/option>/);
  for (const id of ["metall", "silizium", "rohoel", "kunststoff_t1"]) assert.match(kopf, new RegExp('data-live="retro-bestand:' + id + '"'));
  assert.match(kopf, /data-live="strom-kurz"/); assert.match(kopf, /id="retro-res"/);
  assert.match(kopf, new RegExp("v " + SS.VERSION.replace(/\./g, "\\.")));
  const m = R.menue("uebersicht");
  assert.equal((m.match(/class="rm-blk"/g) || []).length, 3, "drei Menü-Blöcke");
  for (const d of SS.DATEN.menue) assert.match(m, new RegExp('data-seite="' + d.id + '"'), d.id);
  assert.match(m, /data-seite="uebersicht" class="aktiv"/); assert.match(m, /Einstellungen/); assert.match(m, /data-aktion="speichern"/);
  assert.match(m, /data-aktion="ansicht" data-wert="standard"/);
  const u = R.uebersicht();
  assert.match(u, /Planet „/); assert.match(u, /data-live="retro-uhr"/); assert.match(u, /Ereignisse/); assert.match(u, /Kolonien/);
  assert.match(u, /Keine Flottenbewegungen/); assert.match(u, /data-live="punkte"/); assert.match(u, /Angriffsschild/);
  assert.match(u, /class="ansicht-schalter retro-schalter"/); assert.match(u, /data-wert="retro"[^>]*aria-pressed="true"/);
  assert.equal((u.match(/td class="kol/g) || []).length % 2, 0); assert.ok((u.match(/td class="kol/g) || []).length >= 8);
  const e = R.einstellungen();
  for (const a of ["speichern", "laden", "wechseln", "zuruecksetzen", "neues-spiel-alles", "avatar", "planetbild", "retro-master"]) assert.match(e, new RegExp('data-aktion="' + a + '"'), a);
  assert.match(e, /id="sync-spielstand"/);
});

test("Retro-Übersicht: Kolonie anklickbar, Flugbewegungen mit Live-Countdown, Serverzeit", () => {
  const SS = ladeSpiel();
  const z = SS.kern.zustand.neuerSpielstand({ jetzt: T0, name: "Sandro", zufall: () => 0.5 });
  const kol = SS.kern.zustand.neuerPlanet(false); kol.name = "Testkolonie"; kol.koordinaten = { sektor: 1, system: 2, planet: 3 }; z.planeten.push(kol);
  z.flotten = [{ id: "f1", mission: "spionieren", phase: "hin", start: Date.now() - 1000, ankunft: Date.now() + 60000, ziel: { sektor: 1, system: 5, planet: 7 }, zielName: "Piratennest", anzahl: 1, schiffe: { spionagesonde: 1 } }];
  const R = SS.ui.retro(helfer(SS, z)), u = R.uebersicht();
  assert.match(u, /data-planet="[^"]+"[^>]*>.*Testkolonie/);
  assert.match(u, /data-live="flug-rest:f1"/); assert.match(u, /Piratennest/);
  assert.match(SS.ui.ansicht.serverzeit(new Date(2026, 11, 12, 20, 58, 41).getTime()), /^Sa\. 12\.12\.2026 20:58:41$/);
  assert.equal(SS.ui.ansicht.uhr(3723000), "1:02:03");
});

test("Version 0.37.0 + Skript js/ui/retro.js geladen, Retro-Container in index.html", () => {
  const SS = ladeSpiel(), html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
  assert.equal(SS.VERSION, "0.37.0");
  assert.equal(JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8")).version, "0.37.0");
  assert.match(html, /data-version="0\.37\.0"/); assert.ok(!/\?v=0\.36\.0/.test(html));
  assert.ok(skriptListe().includes("js/ui/retro.js"));
  assert.match(html, /id="retro-kopf"/); assert.match(html, /id="retro-menue"/);
});
