"use strict";
// 0.42.0 (Sandro t184u/t185u/t189u): Werft-Hangars – PC Konzept C (Querbild + Glaskarten), Handy Konzept 1 (Quadratbild + Karten darunter).
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const { ladeSpiel } = require("./lade-spiel");
const SS = ladeSpiel();
const D = SS.DATEN;
const WURZEL = path.join(__dirname, "..");
const arr = (a) => JSON.parse(JSON.stringify(a)); // Arrays aus dem vm-Kontext in diesen Realm holen

const SOLL = {
  t1: ["kleine_drohne", "kleiner_frachter", "mittlere_drohne", "schwere_drohne"],
  t2: ["korvette", "mittlerer_frachter", "fregatte", "zerstoerer"],
  t3: ["kreuzer", "grosser_frachter", "bomber", "schlachtkreuzer"],
  t4: ["schlachtschiff", "traeger", "massengutfrachter"],
  t5: ["koloss", "titan"],
  ts: ["spionagesonde", "solarsatellit", "treibstofftanker", "wracksammler", "bodensammler", "kolonieschiff"],
};

function esc(s) { return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }
function box(titel, inhalt, rechts, extra) { return "<section class=\"box\"" + (extra || "") + "><div class=\"box-kopf\"><span>" + titel + "</span>" + (rechts || "") + "</div><div class=\"box-inhalt\">" + inhalt + "</div></section>"; }
function stand(einst) {
  const z = SS.kern.zustand.neuerSpielstand({ jetzt: Date.UTC(2026, 11, 16), name: "T" });
  z.planeten[0].gebaeude.werft = 3; Object.assign(z.einstellungen, einst || {});
  return z;
}
function werft(z) { return SS.ui.werft({ esc, box, kostenHtml: () => "<span class=\"kosten\"></span>", infoKnopf: () => "", zustand: () => z, hp: () => z.planeten[0] }); }

test("Version 0.42.0 überall gleich", () => {
  assert.equal(SS.VERSION, "0.42.0");
  const html = fs.readFileSync(path.join(WURZEL, "index.html"), "utf8");
  assert.match(html, /data-version="0\.42\.0"/);
  assert.match(html, /js\/data\/hangar\.js\?v=0\.42\.0/);
  assert.equal(JSON.parse(fs.readFileSync(path.join(WURZEL, "package.json"), "utf8")).version, "0.42.0");
});

test("Hangars: Tier-Aufteilung nach Sandro, alle 23 Schiffe genau einmal", () => {
  assert.deepEqual(arr(D.hangars.map((h) => h.id)), ["t1", "t2", "t3", "t4", "t5", "ts"]);
  assert.deepEqual(arr(D.hangars.map((h) => h.tab)), ["T1", "T2", "T3", "T4", "T5", "S"]);
  for (const h of D.hangars) assert.deepEqual(arr(h.quer.map((q) => q.id)), SOLL[h.id], h.id + " (PC von links nach rechts)");
  const alle = D.hangars.flatMap((h) => h.quer.map((q) => q.id));
  assert.equal(alle.length, 23);
  assert.equal(new Set(alle).size, 23);
  assert.deepEqual(arr([...alle].sort()), arr(D.schiffe.map((s) => s.id).sort()));
  assert.equal(D.schiffe.length, D.SCHIFFE_ANZAHL_SOLL);
  assert.equal(D.hangarFuerSchiff("titan").id, "t5");
  assert.equal(D.hangarFuerSchiff("solarsatellit").id, "ts");
});

test("Hangars: Handy-Anordnung enthält dieselben Schiffe, Raster passt (2×2, 3, 2, 3×2)", () => {
  const raster = { 4: "r2", 3: "r3", 2: "r2", 6: "r3x2" };
  for (const h of D.hangars) {
    assert.deepEqual(arr([...h.quadrat.reihe].sort()), [...SOLL[h.id]].sort(), h.id);
    assert.equal(h.raster, raster[h.quer.length], h.id);
    for (const id of h.quadrat.reihe) assert.ok(h.quadrat.lage[id], h.id + " " + id);
  }
});

test("Hangars: Lagen und Klickflächen liegen im Bild, Bilder (WebP) vorhanden und klein", () => {
  const imBild = (l) => { const [x, y, w, hh] = l.hit; return l.cx > 0 && l.cx < 100 && l.oben > 0 && l.oben < 100 && x >= 0 && y >= 0 && x + w <= 100.01 && y + hh <= 100.01 && l.oben < l.boden; };
  for (const h of D.hangars) {
    h.quer.forEach((q) => assert.ok(imBild(q), h.id + " quer " + q.id));
    Object.keys(h.quadrat.lage).forEach((id) => assert.ok(imBild(h.quadrat.lage[id]), h.id + " quadrat " + id));
    for (const quadrat of [false, true]) {
      const datei = path.join(WURZEL, D.hangarBild(h, quadrat));
      assert.ok(fs.existsSync(datei), datei);
      const b = fs.readFileSync(datei);
      assert.equal(b.toString("ascii", 0, 4) + b.toString("ascii", 8, 12), "RIFFWEBP", datei);
      assert.ok(b.length < 260 * 1024, datei + " " + b.length);
    }
  }
});

test("Werft-Seite: Hangar ist Standard (T1), Karten mit echten Feldern, Werft-Aufträge bleiben", () => {
  const z = stand();
  Object.assign(z.forschung, { verbrennung: 4, computer: 3, laser: 4, waffen: 2 });
  z.planeten[0].schiffe = { kleine_drohne: 7 };
  z.planeten[0].werftauftraege = [{ id: "kleine_drohne", name: "Kleine Drohne", menge: 4, fertig: 1, start: 0, ende: 1, stueckMs: 1 }];
  const html = werft(z).seite();
  assert.match(html, /id="werft-hangar" data-tier="t1"/);
  assert.match(html, /id="werft-box"/);
  assert.match(html, /data-aktion="werft-ansicht" data-wert="hangar"/);
  assert.match(html, /assets\/hangar\/hangar-t1\.webp/);
  assert.match(html, /media="\(max-width: 1023px\)" srcset="assets\/hangar\/hangar-t1-quadrat\.webp"/);
  for (const id of ["kleine_drohne", "kleiner_frachter", "mittlere_drohne"]) {
    assert.match(html, new RegExp('input class="wh-eingabe"[^>]*data-menge="' + id + '"'));
    assert.match(html, new RegExp('data-aktion="schiff-bauen" data-id="' + id + '"'));
    assert.match(html, new RegExp('data-aktion="hangar-fokus" data-id="' + id + '"'));
    assert.match(html, new RegExp('data-kosten-fuer="' + id + '"'));
  }
  assert.match(html, /<b data-schiff-anzahl="kleine_drohne">7<\/b><small class="wh-plus">\+3<\/small>/);
  assert.doesNotMatch(html, /data-menge="schwere_drohne"/, "gesperrtes Schiff ohne Mengenfeld/Preis");
  assert.doesNotMatch(html, /Konzept 1|KONZEPT|Beispielwerte/i);
  assert.match(html, /wh-karte gesperrt" data-hangar-schiff="schwere_drohne"/); // Werft 3, Forschung fehlt
  assert.match(html, /🔒 fehlt:/);
});

test("Werft-Seite: gemerkter Tab und Liste; Retro (liste:true) bleibt die bisherige Kachel-Liste", () => {
  const zTs = stand({ werftHangar: "ts", master: true });
  assert.match(werft(zTs).seite(), /data-tier="ts"[\s\S]*Spezial-Hangar/);
  assert.match(werft(stand({ werftHangar: "quatsch" })).seite(), /data-tier="t1"/);
  const liste = werft(stand({ werftAnsicht: "liste" })).seite();
  assert.doesNotMatch(liste, /id="werft-hangar"/);
  assert.equal((liste.match(/<article class="schiff-zeile schiff-kachel/g) || []).length, 23);
  assert.match(liste, /data-aktion="werft-ansicht" data-wert="liste"/);
  const retro = werft(stand()).seite({ liste: true });
  assert.doesNotMatch(retro, /werft-hangar|werft-ansicht/);
  assert.equal((retro.match(/<article class="schiff-zeile schiff-kachel/g) || []).length, 23);
});

test("Kartenmitten (PC): unter dem Schiff, ohne Überlappung, im Bild", () => {
  const W = werft(stand());
  for (const h of D.hangars) {
    const n = h.quer.length, w = { 2: 30, 3: 30, 4: 23.2, 6: 15.6 }[n], m = W.kartenMitten(h.quer.map((q) => q.cx), w, 0.9);
    for (let i = 0; i < n; i++) {
      assert.ok(m[i] - w / 2 >= 0 && m[i] + w / 2 <= 100, h.id + " im Bild");
      if (i) assert.ok(m[i] - m[i - 1] >= w + 0.85, h.id + " keine Überlappung");
    }
  }
});
