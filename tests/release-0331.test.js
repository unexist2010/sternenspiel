"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { ladeSpiel } = require("./lade-spiel");
const SS = ladeSpiel();

function esc(s) { return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }
function box(titel, inhalt, rechts, extra) {
  return "<section class=\"box\"" + (extra || "") + "><div class=\"box-kopf\"><span>" + titel + "</span>" + (rechts || "") + "</div><div class=\"box-inhalt\">" + inhalt + "</div></section>";
}
function helfer(z, p) {
  return { esc, box, kostenHtml: () => "", infoKnopf: () => "", zustand: () => z, hp: () => p };
}
function stand(opt) {
  const z = SS.kern.zustand.neuerSpielstand({ jetzt: Date.UTC(2026, 11, 4), name: "T" });
  const p = z.planeten[0];
  p.gebaeude.werft = opt.werft || 1;
  p.gebaeude.verteidigungswerft = opt.vw || 1;
  if (opt.forschung) Object.assign(z.forschung, opt.forschung);
  if (opt.einst) Object.assign(z.einstellungen, opt.einst);
  return z;
}
function werftHtml(z) { return SS.ui.werft(helfer(z, z.planeten[0])).seite({ liste: true }); } // 0.40.0: Kachel-Liste (Retro / „Liste“)
function vertHtml(z) { return SS.ui.verteidigung(helfer(z, z.planeten[0])).seite({ liste: true }); } // 0.41.0: Kachel-Liste (Retro / „Liste“)

test("Werft: Klassen sind einklappbare details mit Kopf und Anzahl", () => {
  const html = werftHtml(stand({}));
  for (const id of ["kampf", "hilf", "spezial"]) {
    assert.match(html, new RegExp('<details class="box klassen-gruppe" id="werft-gruppe-' + id + '" data-gruppe="' + id + '" open>'));
  }
  assert.match(html, /<summary class="box-kopf"><span>Kampfschiffe<\/span><span class="box-zahl">13<\/span><\/summary>/);
  assert.match(html, /<summary class="box-kopf"><span>Hilfsschiffe<\/span>/);
  assert.match(html, /<summary class="box-kopf"><span>Spezial<\/span>/);
  assert.match(html, /data-aktion="werft-filter"/);
  assert.doesNotMatch(html, /data-aktion="werft-filter" checked/);
  assert.match(html, /Nicht baubare ausblenden/);
  assert.match(html, /data-schiff="kleine_drohne"/);
  assert.match(html, /data-schiff="kleiner_frachter"/);
});

test("Werft: eingeklappte Klasse und Filter werden aus dem Spielstand gelesen", () => {
  const z = stand({ einst: { werftGruppenZu: { kampf: true }, werftNurBaubar: true }, forschung: { energie: 1 } });
  const html = werftHtml(z);
  assert.match(html, /id="werft-gruppe-kampf" data-gruppe="kampf">/); // ohne open
  assert.doesNotMatch(html, /id="werft-gruppe-kampf"[^>]* open/);
  assert.match(html, /id="werft-gruppe-hilf"[^>]* open/);
  assert.match(html, /data-aktion="werft-filter" checked/);
  assert.match(html, /Kampfschiffe<\/span><span class="box-zahl">0 baubar<\/span>/);
  assert.match(html, /Spezial<\/span><span class="box-zahl">1 baubar<\/span>/);
  assert.doesNotMatch(html, /data-schiff="kleine_drohne"/);
  assert.match(html, /data-schiff="solarsatellit"/);
  assert.match(html, /Kein Schiff dieser Klasse ist derzeit baubar/);
});

test("Werft: Filter blendet im Master nichts aus (Voraussetzungen werden ignoriert)", () => {
  const z = stand({ einst: { werftNurBaubar: true, master: true } });
  const html = werftHtml(z);
  assert.match(html, /data-schiff="kleine_drohne"/);
  assert.match(html, /data-schiff="titan"/);
  assert.match(html, /Kampfschiffe<\/span><span class="box-zahl">13 baubar<\/span>/);
});

test("Verteidigung: gleiche Klassen- und Filterlogik", () => {
  const z = stand({ einst: { vertGruppenZu: { geschuetz: true }, vertNurBaubar: true } });
  const html = vertHtml(z);
  assert.match(html, /id="vert-gruppe-geschuetz" data-def-gruppe="geschuetz">/);
  assert.match(html, /id="vert-gruppe-schild"[^>]* open/);
  assert.match(html, /data-aktion="vert-filter" checked/);
  // Salvenwerfer (id raketenbatterie) braucht nur VW 1 (Maschinen-Nest seit 0.33.2 entfernt)
  assert.match(html, /Bodengeschütze<\/span><span class="box-zahl">\d+ baubar<\/span>/);
  assert.match(html, /data-def="raketenbatterie"/);
  assert.match(html, /Salvenwerfer/);
  assert.doesNotMatch(html, /data-def="maschinennest"/);
  assert.doesNotMatch(html, /Raketenbatterie/);
});

test("Migration setzt Filter- und Klapp-Felder, bestehende Werte bleiben", () => {
  const alt = SS.kern.zustand.neuerSpielstand({ jetzt: Date.UTC(2026, 11, 4), name: "A" });
  delete alt.einstellungen.werftNurBaubar;
  delete alt.einstellungen.vertNurBaubar;
  delete alt.einstellungen.werftGruppenZu;
  delete alt.einstellungen.vertGruppenZu;
  SS.kern.zustand.migriere(alt);
  assert.equal(alt.einstellungen.werftNurBaubar, false);
  assert.equal(alt.einstellungen.vertNurBaubar, false);
  assert.deepEqual(JSON.parse(JSON.stringify(alt.einstellungen.werftGruppenZu)), {});
  assert.deepEqual(JSON.parse(JSON.stringify(alt.einstellungen.vertGruppenZu)), {});
  alt.einstellungen.werftNurBaubar = true;
  alt.einstellungen.werftGruppenZu.kampf = true;
  SS.kern.zustand.migriere(alt);
  assert.equal(alt.einstellungen.werftNurBaubar, true);
  assert.equal(alt.einstellungen.werftGruppenZu.kampf, true);
});
