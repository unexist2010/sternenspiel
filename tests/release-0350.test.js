// 0.35.0 (Sandro t157u, t158u, t159u) – Kapitel-Tutorial, Missionen als Aufbau-Tutorial, Planetenbild-Stift.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const { ladeSpiel, speicherAttrappe } = require("./lade-spiel");
const ROOT = path.join(__dirname, "..");
const T0 = Date.UTC(2026, 11, 7, 8, 0, 0);

function neu(SS, name = "Tester") {
  const r = SS.kern.profile.erstelle(speicherAttrappe(), { name, jetzt: T0, zufall: () => 0.5 });
  return r.zustand;
}
const gleich = (a, b, m) => assert.deepEqual(JSON.parse(JSON.stringify(a)), b, m); // vm-Kontext: andere Prototypen
const RS = ["metall", "silizium", "rohoel", "kunststoff_t1", "kunststoff_t2", "kunststoff_t3"];

// ---------- Missionen: Daten ----------
test("Missionen: 12–20 Missionen, eindeutige IDs, jede mit Titel, Text, ≥1 Ziel und Belohnung; kein Kriegsbanner/Premium", () => {
  const SS = ladeSpiel(), L = SS.DATEN.missionen;
  assert.ok(L.length >= 12 && L.length <= 20, String(L.length));
  assert.equal(new Set(L.map((m) => m.id)).size, L.length);
  L.forEach((m) => { assert.ok(m.titel && m.text && m.ziele.length >= 1, m.id); assert.ok(Object.keys(m.belohnung).length >= 1, m.id); });
  assert.ok(L.some((m) => m.ziele.length >= 3), "mindestens eine Mission mit mehreren Zielen");
  const txt = fs.readFileSync(path.join(ROOT, "js/data/missionen.js"), "utf8").replace(/KEIN Kriegsbanner[^\n]*/, "");
  assert.ok(!/kriegsbanner|premium/i.test(txt));
});

test("Missionen: alle Ziel-IDs existieren, Reihenfolge folgt den echten Abhängigkeiten (Forschung.vor, Schiff/Verteidigung.vor, Forschungseinrichtung)", () => {
  const SS = ladeSpiel(), D = SS.DATEN, L = D.missionen;
  const bis = { gebaeude: {}, forschung: {} };
  const hat = (typ, id, st) => (bis[typ][id] || 0) >= st;
  L.forEach((m) => {
    m.ziele.forEach((x) => {
      if (x.typ === "gebaeude") assert.ok(D.gebaeudeNachId(x.id), x.id);
      if (x.typ === "forschung" || x.typ === "forschungStart") {
        const f = D.forschungNachId(x.id); assert.ok(f, x.id);
        assert.ok(hat("gebaeude", "forschungseinrichtung", 1) || m.ziele.some((y) => y.id === "forschungseinrichtung"), m.id + ": Forschung vor Forschungseinrichtung");
        if (x.typ === "forschung") f.vor.forEach((gr) => assert.ok(gr.some((v) => hat("forschung", v.id, v.stufe) || m.ziele.some((y) => y.typ === "forschung" && y.id === v.id && y.stufe >= v.stufe)), m.id + ": " + x.id + " braucht " + JSON.stringify(gr)));
      }
      if (x.typ === "schiff") {
        const s = D.schiffNachId(x.id); assert.ok(s, x.id);
        const imZiel = (id, st) => m.ziele.some((y) => y.id === id && y.stufe >= st);
        assert.ok(hat("gebaeude", "werft", s.vor.werft) || imZiel("werft", s.vor.werft), m.id + ": " + x.id + " braucht Werft " + s.vor.werft);
        (s.vor.forschung || []).forEach((v) => assert.ok(hat("forschung", v.id, v.stufe) || imZiel(v.id, v.stufe), m.id + ": " + x.id + " braucht " + v.id + " " + v.stufe));
      }
      if (x.typ === "verteidigung") { const d = D.verteidigungNachId(x.id); assert.ok(d, x.id); assert.ok(hat("gebaeude", "verteidigungswerft", d.vor.verteidigungswerft) || m.ziele.some((y) => y.id === "verteidigungswerft"), m.id); }
    });
    // nach der Mission gilt alles als erreicht
    m.ziele.forEach((x) => { if (x.typ === "gebaeude" || x.typ === "forschung") bis[x.typ][x.id] = Math.max(bis[x.typ][x.id] || 0, x.stufe); });
  });
  const pos = (f) => L.findIndex(f);
  const reihe = [pos((m) => m.ziele.some((x) => x.id === "metallmine")), pos((m) => m.ziele.some((x) => x.id === "solarfarm")), pos((m) => m.ziele.some((x) => x.id === "kunststoffwerk_t1")),
    pos((m) => m.ziele.some((x) => x.id === "forschungseinrichtung")), pos((m) => m.ziele.some((x) => x.typ === "schiff")), pos((m) => m.ziele.some((x) => x.typ === "verteidigung")),
    pos((m) => m.ziele.some((x) => x.typ === "spionage")), pos((m) => m.ziele.some((x) => x.typ === "expedition")), pos((m) => m.ziele.some((x) => x.typ === "planeten"))];
  gleich([...reihe].sort((a, b) => a - b), reihe, "Minen → Strom → Kunststoff → Forschung → Schiff → Verteidigung → Spionage → Expedition → Kolonie");
  assert.ok(reihe.every((i) => i >= 0));
});

test("Missionen-Belohnung bescheiden (t158u): Rohstoffe ≤ 35 % der Zielkosten, früh höchstens 2 Rohstoffarten, nur 3 Einheiten-Belohnungen (je 1 Stück, erst ab der Werft)", () => {
  const SS = ladeSpiel(), D = SS.DATEN, BA = SS.kern.bau, FO = SS.kern.forschung;
  const st = { g: {}, f: {} };
  let einheiten = 0, werftIdx = D.missionen.findIndex((m) => m.ziele.some((x) => x.id === "werft"));
  D.missionen.forEach((m, i) => {
    let kosten = 0;
    m.ziele.forEach((x) => {
      const add = (k, n = 1) => RS.forEach((r) => { kosten += (k[r] || 0) * n; });
      if (x.typ === "gebaeude") { for (let n = (st.g[x.id] || 0) + 1; n <= x.stufe; n++) add(BA.gebaeudeKosten(D.gebaeudeNachId(x.id), n)); st.g[x.id] = Math.max(st.g[x.id] || 0, x.stufe); }
      if (x.typ === "forschung" || x.typ === "forschungStart") { const s = x.stufe || 1; for (let n = (st.f[x.id] || 0) + 1; n <= s; n++) add(FO.kosten(D.forschungNachId(x.id), n)); st.f[x.id] = Math.max(st.f[x.id] || 0, s); }
      if (x.typ === "schiff") add(D.schiffNachId(x.id).kosten, x.anzahl);
      if (x.typ === "verteidigung") add(D.verteidigungNachId(x.id).kosten, x.anzahl);
    });
    const b = m.belohnung, rs = RS.reduce((s, r) => s + (b[r] || 0), 0);
    if (kosten > 0) assert.ok(rs <= kosten * 0.35, m.id + ": " + rs + " von " + kosten);
    else assert.ok(rs <= 2000, m.id + " ohne Baukosten: kleines Paket");
    if (i < 9) assert.ok(RS.filter((r) => b[r]).length <= 2 && !b.schiffe && !b.verteidigung, m.id + ": früh nur 1–2 Rohstoffpakete");
    ["schiffe", "verteidigung"].forEach((k) => Object.keys(b[k] || {}).forEach((id) => { einheiten += 1; assert.equal(b[k][id], 1); assert.ok(i >= werftIdx, m.id); }));
  });
  assert.equal(einheiten, 3);
  const L = SS.DATEN.missionNachId;
  gleich(L("m10").belohnung.schiffe, { kleine_drohne: 1 });
  gleich(L("m11").belohnung.verteidigung, { raketenbatterie: 1 });
  gleich(L("m14").belohnung.schiffe, { spionagesonde: 1 });
});

// ---------- Missionen: Logik ----------
test("Missionen: neue Spieler starten mit m01 aktiv; Ziele live; Abholen nur in Reihenfolge und wenn erfüllt; Belohnung landet im Lager", () => {
  const SS = ladeSpiel(), M = SS.kern.missionen, z = neu(SS);
  gleich(z.missionen.status, {});
  assert.equal(M.aktuelle(z).id, "m01");
  assert.equal(M.abholen(z, "m01", T0).ok, false);
  assert.equal(M.abholen(z, "m02", T0).ok, false);
  const hp = z.planeten[0]; hp.gebaeude.metallmine = 2; hp.gebaeude.siliziummine = 2;
  const l = M.liste(z); assert.equal(l[0].zustand, "bereit"); assert.equal(l[1].zustand, "gesperrt");
  gleich(l[0].ziele.map((x) => x.ok), [true, true]);
  assert.ok(M.bereit(z));
  const vor = z.rohstoffe.metall, r = M.abholen(z, "m01", T0);
  assert.ok(r.ok); assert.equal(z.rohstoffe.metall, vor + 60); assert.equal(r.naechste.id, "m02");
  assert.equal(z.missionen.status.m01, "abgeholt");
  assert.equal(M.abholen(z, "m01", T0).ok, false, "nicht doppelt");
});

test("Missionen: Einheiten-Belohnung (m10 Kleine Drohne) landet auf dem Hauptplaneten; Erfüllt-Meldung kommt genau einmal (Nachricht + Tick-Rückgabe)", () => {
  const SS = ladeSpiel(), M = SS.kern.missionen, z = neu(SS);
  ["m01", "m02", "m03", "m04", "m05", "m06", "m07", "m08", "m09"].forEach((id) => { z.missionen.status[id] = "abgeholt"; });
  const hp = z.planeten[0];
  assert.equal(M.aktuelle(z).id, "m10");
  const n0 = z.nachrichten.length;
  gleich(M.pruefe(z, T0), []);
  hp.schiffe = { kleine_drohne: 1 };
  const t = SS.kern.produktion.tick(z, T0 + 1000);
  assert.equal(t.missionen.length, 1); assert.equal(t.missionen[0].id, "m10");
  assert.equal(z.nachrichten.length, n0 + 1);
  gleich(M.pruefe(z, T0 + 2000), [], "nur einmal");
  assert.ok(M.abholen(z, "m10", T0 + 3000).ok);
  assert.equal(hp.schiffe.kleine_drohne, 2);
  assert.match(M.belohnungText(SS.DATEN.missionNachId("m11").belohnung), /1× Salvenwerfer/);
});

test("Missionen: Zieltypen forschungStart, startplatz, spionage, expedition, planeten", () => {
  const SS = ladeSpiel(), M = SS.kern.missionen, z = neu(SS), hp = z.planeten[0];
  const st = (x) => M.zielStand(z, x).ok;
  assert.equal(st({ typ: "forschungStart", id: "energie" }), false);
  z.forschungsauftrag = { id: "energie", stufe: 1 }; assert.equal(st({ typ: "forschungStart", id: "energie" }), true);
  assert.equal(st({ typ: "startplatz", buchstabe: "A", stufe: 1 }), false);
  hp.startplaetze[0].stufe = 1; assert.equal(st({ typ: "startplatz", buchstabe: "A", stufe: 1 }), true);
  assert.equal(st({ typ: "spionage" }), false);
  z.nachrichten.push({ kat: "spionage", id: "x" }); assert.equal(st({ typ: "spionage" }), true);
  assert.equal(st({ typ: "expedition" }), false);
  z.flotten.push({ mission: "expedition", schiffe: { kleiner_frachter: 1 } }); assert.equal(st({ typ: "expedition" }), true);
  assert.equal(st({ typ: "planeten", anzahl: 2 }), false);
  assert.equal(M.zielStand(z, { typ: "schiff", id: "kleiner_frachter", anzahl: 1 }).ist, 1, "Schiffe unterwegs zählen mit");
});

test("Migration bestehender Spieler: schon erfüllte Missionen werden ohne Belohnung abgehakt („uebersprungen“), die erste offene ist aktiv", () => {
  const SS = ladeSpiel(), M = SS.kern.missionen, z = neu(SS), hp = z.planeten[0];
  delete z.missionen; delete z.tutorial;
  Object.assign(hp.gebaeude, { metallmine: 6, siliziummine: 5, solarfarm: 5, bohrstation: 3, kunststoffwerk_t1: 1, forschungseinrichtung: 1 });
  z.forschung.energie = 1;
  const vor = JSON.stringify(z.rohstoffe);
  SS.kern.zustand.migriere(z);
  gleich(Object.keys(z.missionen.status), ["m01", "m02", "m03", "m04", "m05", "m06"]);
  assert.ok(Object.values(z.missionen.status).every((s) => s === "uebersprungen"));
  assert.equal(JSON.stringify(z.rohstoffe), vor, "keine Nachzahlung");
  assert.equal(M.aktuelle(z).id, "m07");
  const l = M.liste(z); assert.equal(l[0].zustand, "uebersprungen");
  SS.kern.zustand.migriere(z); assert.equal(Object.keys(z.missionen.status).length, 6, "idempotent");
});

// ---------- Tutorial ----------
test("Tutorial: vier Kapitel; „Aufbau“ ohne Flotte/Weltraum/Spionage, Forschung + Werft dort nur als Hinweis mit Sandros Text", () => {
  const SS = ladeSpiel(), T = SS.kern.tutorial, K = T.kapitel();
  gleich(T.REIHENFOLGE, ["start", "forschung", "werft", "universum"]);
  const start = K.start.map((s) => s.seite);
  assert.ok(!start.some((x) => /flotte|weltraum|nachrichten|rangliste/.test(x)));
  assert.equal(start[0], "uebersicht"); assert.equal(start[start.length - 1], "missionen");
  assert.ok(start.includes("gebaeude/produktion") && start.includes("gebaeude/anlagen"));
  const texte = K.start.map((s) => s.text);
  assert.ok(texte.includes("Hier kommen später die Forschungen – dazu kommen wir zurück, sobald du deine erste Forschungseinrichtung gebaut hast."));
  assert.ok(texte.includes("Hier bauen wir später Schiffe, sobald du die nötigen Gebäude (Schiffswerft) hast."));
  assert.ok(K.universum.some((s) => /Spionage/.test(s.titel)) && K.universum.some((s) => s.seite === "weltraum"));
  Object.values(K).forEach((l) => l.forEach((s) => { assert.ok(s.titel && s.text.length < 330, s.titel); }));
});

test("Tutorial Raumflughafen-Kapitel nutzt die echten Werte (BALANCE.STARTPLAETZE, Raumflughafen-Kosten) und erklärt Kapazität, Hangar und Schutz", () => {
  const SS = ladeSpiel(), S = SS.BALANCE.STARTPLAETZE, K = SS.kern.tutorial.kapitel().werft.map((s) => s.text).join(" ");
  const z = (n) => SS.format.zahl(n);
  assert.match(K, new RegExp(S.MAX_ANZAHL + " Startplätze \\(A bis Z\\) mit je " + S.STUFE_MAX + " Stufen"));
  assert.ok(K.includes("Platz für " + S.KAPAZITAET_JE_STUFE[0] + " Schiffe"));
  assert.ok(K.includes("A Stufe 10 = " + z(S.KAPAZITAET_JE_STUFE[0] * 10)));
  const k1 = SS.kern.bau.startplatzKosten("A", 1);
  assert.ok(K.includes(z(k1.metall) + " Metall, " + z(k1.silizium) + " Silizium, " + z(k1.rohoel) + " Rohöl"));
  const rf = SS.DATEN.gebaeudeNachId("raumflughafen").kosten;
  assert.ok(K.includes(z(rf.metall) + " Metall"));
  assert.ok(K.includes("B: " + z(S.FREISCHALT_PUNKTE[1])));
  ["Hangar", "gleichzeitig", "nie zerstört", "Spionagebericht", "Verteidigungsflotte", "Nur X Startplätze frei"].forEach((w) => assert.ok(K.includes(w), w));
  assert.ok(SS.kern.tutorial.kapitel().werft.length >= 8);
});

test("Tutorial: Persistenz je Spieler – nur „nicht mehr anzeigen“ beendet ein Kapitel endgültig; ✕ und „nochmal anzeigen“ lassen es offen", () => {
  const SS = ladeSpiel(), T = SS.kern.tutorial, z = neu(SS);
  gleich(z.tutorial.k, { start: "offen", forschung: "offen", werft: "offen", universum: "offen" });
  assert.equal(T.automatisch(z, {}), "start");
  T.starte(z, "start"); assert.equal(T.schritt(z).seite, "uebersicht");
  T.schliesse(z); assert.equal(z.tutorial.k.start, "offen"); assert.equal(T.automatisch(z, {}), "start", "nächster Spielstart: wieder");
  assert.equal(T.automatisch(z, { start: true }), null, "gleiche Sitzung: nicht erneut");
  T.starte(z, "start"); while (T.weiter(z)); assert.ok(T.letzter(z));
  assert.equal(T.weiter(z), false, "am Ende entscheiden nur die zwei Knöpfe");
  T.beende(z, true); assert.equal(z.tutorial.k.start, "offen");
  T.starte(z, "start"); T.beende(z, false); assert.equal(z.tutorial.k.start, "fertig");
  assert.equal(T.automatisch(z, {}), null);
  // Spielstand-Rundreise (Google-Sicherung speichert das ganze z)
  const z2 = SS.kern.zustand.migriere(JSON.parse(JSON.stringify(z)));
  assert.equal(z2.tutorial.k.start, "fertig");
});

test("Tutorial: Kapitel schalten sich durch Fortschritt frei (Forschung/Werft beim ersten Besuch, Universum mit dem ersten Schiff)", () => {
  const SS = ladeSpiel(), T = SS.kern.tutorial, z = neu(SS), hp = z.planeten[0];
  T.starte(z, "start"); T.beende(z, false);
  assert.equal(T.beimBesuch(z, "forschung", {}), null);
  assert.equal(T.sperren(z).forschung, T.HINWEIS_FORSCHUNG); assert.equal(T.sperren(z).werft, T.HINWEIS_WERFT);
  hp.gebaeude.forschungseinrichtung = 1;
  assert.equal(T.sperren(z).forschung, undefined, "Forschung jetzt normal klickbar");
  assert.equal(T.beimBesuch(z, "forschung", {}), "forschung");
  assert.equal(T.beimBesuch(z, "forschung", { forschung: true }), null);
  hp.gebaeude.werft = 1;
  assert.equal(T.sperren(z).werft, undefined);
  assert.equal(T.beimBesuch(z, "werft", {}), null, "noch kein Schiff baubar");
  z.forschung.energie = 1; // Solarsatellit zählt nicht
  assert.equal(T.werftFrei(z), false);
  Object.assign(z.forschung, { verbrennung: 1, computer: 1, waffen: 1 });
  assert.equal(T.beimBesuch(z, "werft", {}), "werft");
  assert.equal(T.automatisch(z, {}), null, "Universum erst mit Schiff");
  hp.schiffe = { kleine_drohne: 1 };
  assert.equal(T.automatisch(z, {}), "universum");
  hp.solarsatelliten = 3; hp.schiffe = {}; assert.equal(T.universumFrei(z), false, "Solarsatelliten zählen nicht");
});

test("Tutorial „Aufbau“: Menü ausgegraut bis auf erklärte + nächsten Punkt; besucht() schaltet weiter", () => {
  const SS = ladeSpiel(), T = SS.kern.tutorial, z = neu(SS);
  T.starte(z, "start");
  let s = T.sperren(z);
  assert.ok(!s.uebersicht && s.gebaeude && s.flotte && s.weltraum && s.missionen && s.forschung);
  T.weiter(z); s = T.sperren(z); assert.ok(!s.gebaeude, "nächster Punkt frei");
  assert.equal(T.besucht(z, "flotte"), false);
  assert.equal(T.besucht(z, "gebaeude/produktion"), true); assert.equal(T.schritt(z).seite, "gebaeude/produktion");
  assert.equal(T.besucht(z, "gebaeude/anlagen"), true);
  assert.equal(T.text(z, T.schritte(z)[4]), T.HINWEIS_FORSCHUNG);
  z.planeten[0].gebaeude.forschungseinrichtung = 1;
  assert.notEqual(T.text(z, T.schritte(z)[4]), T.HINWEIS_FORSCHUNG, "Spieler mit Einrichtung bekommt die passende Fassung");
});

test("Bestehende Spielstände (ohne z.tutorial): alle Kapitel „offen“ → sehen das Tutorial beim nächsten Start (t158u, kein einmaliges Angebot)", () => {
  const SS = ladeSpiel(), z = neu(SS);
  delete z.tutorial; SS.kern.zustand.migriere(z);
  gleich(z.tutorial.k, { start: "offen", forschung: "offen", werft: "offen", universum: "offen" });
  assert.equal(SS.kern.tutorial.automatisch(z, {}), "start");
});

// ---------- UI-Verdrahtung (Quelltext) ----------
test("UI: Menüpunkt Missionen mit Symbol + Badge, Tutorial-Kapitel nur unter Missionen neu startbar, Stift + Bildauswahl in der Übersicht", () => {
  const SS = ladeSpiel(), app = fs.readFileSync(path.join(ROOT, "js/ui/app.js"), "utf8");
  assert.equal(SS.DATEN.menue[SS.DATEN.menue.length - 1].id, "missionen");
  assert.ok(SS.ui.symbole.menue("missionen").includes("<svg"));
  assert.match(app, /missionen-badge/); assert.match(app, /data-aktion === "mission-abholen"|a === "mission-abholen"/);
  assert.match(app, /TU\(\)\.spielstart\(\)/); assert.match(app, /TU\(\)\.besucht\(seitenSchluessel\(\)\)/);
  const z = neu(SS), h = { esc: (s) => String(s), box: (t, i, r, e) => "<section" + (e || "") + ">" + i + "</section>", kostenHtml: (k) => JSON.stringify(k), zustand: () => z };
  const html = SS.ui.missionen(h).seite();
  assert.match(html, /id="tutorial-box"/);
  SS.kern.tutorial.REIHENFOLGE.forEach((k) => assert.match(html, new RegExp("data-aktion=\"tutorial-start\" data-kapitel=\"" + k + "\"")));
  assert.match(html, /data-mission="m01" data-zustand="aktiv"/);
  const ue = fs.readFileSync(path.join(ROOT, "js/ui/seite-uebersicht.js"), "utf8");
  assert.match(ue, /class=\\"ue-stift\\"[^>]*data-aktion=\\"planetbild\\"/);
  assert.match(app, /function planetBildWahl\(\)/); assert.match(app, /p\.bild = nr; speichern\(true\)/);
  assert.equal(SS.DATEN.planetenbilder.length, 10);
});

test("Planetenbild: gewähltes Bild (planet.bild) bleibt über Speichern/Laden und Migration erhalten", () => {
  const SS = ladeSpiel(), z = neu(SS);
  z.planeten[0].bild = 7;
  const z2 = SS.kern.zustand.migriere(JSON.parse(JSON.stringify(z)));
  assert.equal(z2.planeten[0].bild, 7);
  assert.match(SS.DATEN.planetBildPfad(7, true), /klein\/planet-07\.webp$/);
});

// ---------- Avatare (t160u) ----------
test("Avatare: 8 Porträts (4 m / 4 w) mit Sandros Bezeichnungen, Dateien groß + klein vorhanden", () => {
  const SS = ladeSpiel(), A = SS.DATEN.avatare;
  gleich(A.map((a) => a.id + ":" + a.name), ["m1:Kommandant", "m2:Pilot", "m3:Ingenieur", "m4:Admiral", "w1:Wissenschaftlerin", "w2:Pilotin", "w3:Kolonistin", "w4:Admiralin"]);
  A.forEach((a) => { [false, true].forEach((k) => { const f = path.join(ROOT, SS.DATEN.avatarPfad(a.id, k)); assert.ok(fs.existsSync(f), f); assert.ok(fs.statSync(f).size < 60000, f); }); });
  assert.equal(SS.DATEN.avatarPfad("xx"), "assets/avatare/m1.webp");
});

test("Avatare: neue Spieler und alte Spielstände bekommen still M1; gewählter Avatar bleibt über Speichern/Laden (Drive-Sicherung = ganzer Spielstand)", () => {
  const SS = ladeSpiel(), z = neu(SS);
  assert.equal(z.avatar, "m1");
  delete z.avatar; const n0 = z.nachrichten.length; SS.kern.zustand.migriere(z);
  assert.equal(z.avatar, "m1"); assert.equal(z.nachrichten.length, n0, "still – keine Meldung");
  z.avatar = "kaputt"; SS.kern.zustand.migriere(z); assert.equal(z.avatar, "m1");
  z.avatar = "w3";
  const sp = speicherAttrappe(), r = SS.kern.profile.erstelle(sp, { name: "Sandra", jetzt: T0, zufall: () => 0.5 });
  r.zustand.avatar = "w2"; SS.kern.profile.speichereProfil(sp, r.profil.id, r.zustand, T0 + 1000);
  assert.equal(SS.kern.profile.ladeProfil(sp, r.profil.id).zustand.avatar, "w2");
  assert.equal(SS.kern.zustand.migriere(JSON.parse(JSON.stringify(z))).avatar, "w3");
});

test("Avatare: Übersicht zeigt das Porträt mit eigenem Stift (Auswahl beliebig oft änderbar)", () => {
  const ue = fs.readFileSync(path.join(ROOT, "js/ui/seite-uebersicht.js"), "utf8"), app = fs.readFileSync(path.join(ROOT, "js/ui/app.js"), "utf8");
  assert.match(ue, /id=\\"ue-avatar\\"/); assert.match(ue, /data-aktion=\\"avatar\\"/);
  assert.match(app, /function avatarWahl\(\)/); assert.match(app, /zustand\.avatar = w; speichern\(true\)/);
});

// ---------- Anlege-Formular (t161u) ----------
test("Anlege-Formular: Begrüßungstext, Avatar-Raster (8, M1 vorgewählt), umbenanntes Namensfeld, Planeten-Raster (10, Planet 01 vorgewählt)", () => {
  const html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8"), app = fs.readFileSync(path.join(ROOT, "js/ui/app.js"), "utf8");
  const form = html.slice(html.indexOf('id="form-neu"'), html.indexOf("</form>", html.indexOf('id="form-neu"')));
  assert.match(form, /Willkommen im Spiel! Erstelle jetzt deinen Avatar und gib ihm einen Namen\. Such dir außerdem das Design deines Planeten aus\./);
  assert.match(form, /Gebäuden und Anlagen aus, betreibst Forschung, baust Schiffe, greifst Gegner an und verteidigst dich/);
  assert.match(form, /Name deines Avatars \(Spielername\)/);
  assert.ok(form.indexOf('id="neu-avatare"') < form.indexOf('id="eingabe-name"') && form.indexOf('id="eingabe-name"') < form.indexOf('id="neu-planeten"') && form.indexOf('id="neu-planeten"') < form.indexOf('id="eingabe-planet"'), "Reihenfolge");
  assert.match(app, /kachel\("neu-avatar", a\.id, [^;]*a\.id === D\.AVATAR_STANDARD\)/);
  assert.match(app, /kachel\("neu-bild", b\.nr, [^;]*b\.nr === 1\)/);
  assert.match(app, /avatar: neuWahl\("neu-avatar"\), bild: Number\(neuWahl\("neu-bild"\)\)/);
});

test("Anlegen mit gewähltem Avatar + Planetenbild: landet im Spielstand; ungültige Werte → Standard", () => {
  const SS = ladeSpiel(), PR = SS.kern.profile, sp = speicherAttrappe();
  const a = PR.erstelle(sp, { name: "Wahl", jetzt: T0, zufall: () => 0.5, avatar: "w3", bild: 8 });
  assert.equal(a.zustand.avatar, "w3"); assert.equal(a.zustand.planeten[0].bild, 8);
  assert.equal(PR.ladeProfil(sp, a.profil.id).zustand.avatar, "w3");
  assert.equal(PR.ladeProfil(sp, a.profil.id).zustand.planeten[0].bild, 8);
  const b = PR.erstelle(sp, { name: "Standard", jetzt: T0, zufall: () => 0.5, avatar: "xx", bild: 99 });
  assert.equal(b.zustand.avatar, "m1"); assert.ok(b.zustand.planeten[0].bild >= 1 && b.zustand.planeten[0].bild <= 10);
  const c = PR.erstelle(sp, { name: "Eins", jetzt: T0, zufall: () => 0.5, avatar: "m1", bild: 1 });
  assert.equal(c.zustand.planeten[0].bild, 1);
});

test("0.35.0: Version in SS.VERSION, package.json und index.html (inkl. Cache-Schutz, neue Skripte eingebunden)", () => {
  const SS = ladeSpiel(), html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
  assert.equal(SS.VERSION, "0.35.0");
  assert.equal(JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8")).version, "0.35.0");
  assert.match(html, /data-version="0\.35\.0"/);
  assert.ok(!/\?v=0\.34/.test(html), "kein alter Cache-Stempel");
  ["js/data/avatare.js", "js/data/missionen.js", "js/kern/missionen.js", "js/kern/tutorial.js", "js/ui/seite-missionen.js", "js/ui/tutorial.js"].forEach((f) => assert.ok(html.includes(f + "?v=0.35.0"), f));
});
