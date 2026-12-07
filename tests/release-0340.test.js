// 0.34.0 (Sandro t146u) – gemeinsames Universum, eigener Startplanet je Spieler, Migration, Konto-Bindung, Namens-Cookie.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const { ladeSpiel, speicherAttrappe } = require("./lade-spiel");
const ROOT = path.join(__dirname, "..");
const T0 = Date.UTC(2026, 11, 7, 8, 0, 0), TAG = 86400000;

const ident = (n) => [n.id, n.name, n.ki.art, n.sektor + ":" + n.system + ":" + n.planet, n.ki.faktor].join("|");
function spieler(SS, name, jetzt, punkte, id) {
  const PR = SS.kern.profile, sp = speicherAttrappe();
  const r = PR.erstelle(sp, { name, jetzt, zufall: () => 0.5 });
  const z = r.zustand; z.punkte = punkte; SS.kern.ki.tick(z, jetzt);
  return z;
}

test("Gleiche NPCs für zwei Spieler (Identität, Position, relativer Faktor) – auch nach mehreren Spieltagen", () => {
  const SS = ladeSpiel(), KI = SS.kern.ki;
  const a = spieler(SS, "Sandro", T0, 2000), b = spieler(SS, "Sandra", T0 + 3 * 3600000, 40000);
  for (let d = 1; d <= 12; d++) { KI.tick(a, T0 + d * TAG); KI.tick(b, T0 + d * TAG + 7200000); }
  assert.equal(KI.weltTag(a, a.ki.spieltag), 12); assert.equal(KI.weltTag(b, b.ki.spieltag), 12);
  const ia = KI.npcs(a).map(ident), ib = KI.npcs(b).map(ident);
  const soll = KI.universum(12).length;
  assert.ok(soll >= 11 + 12 * 2, "Universum wächst je Welt-Tag: " + soll);
  // verdrängt werden höchstens die NPCs auf den eigenen Planeten → sonst identisch
  const gemeinsam = ia.filter((x) => ib.includes(x));
  assert.ok(gemeinsam.length >= soll - 2, gemeinsam.length + " von " + soll);
  assert.deepEqual(ia.filter((x) => !ib.includes(x)).length <= 1 && ib.filter((x) => !ia.includes(x)).length <= 1, true);
  assert.ok(KI.npcs(a).every((n) => n.id.startsWith("u1-")));
  assert.equal(a.ki.saat, SS.BALANCE.UNIVERSUM.SAAT); assert.equal(b.ki.saat, SS.BALANCE.UNIVERSUM.SAAT);
});

test("Späterer Einstieg: gleicher Welt-Tag → gleiche NPC-Menge (Universum hängt nur von der Saat ab)", () => {
  const SS = ladeSpiel(), KI = SS.kern.ki;
  const a = spieler(SS, "Früh", T0, 1000), b = spieler(SS, "Spät", T0 + 20 * TAG, 1000);
  for (let d = 1; d <= 5; d++) { KI.tick(a, T0 + d * TAG); KI.tick(b, T0 + (20 + d) * TAG); }
  const ids = (z) => KI.npcs(z).map((n) => n.id + "@" + n.system + ":" + n.planet).sort();
  const ua = ids(a), ub = ids(b);
  assert.ok(ua.filter((x) => ub.includes(x)).length >= ua.length - 2);
});

test("Verschiedene, deterministische Startkoordinaten je Spieler – nie auf einem NPC", () => {
  const SS = ladeSpiel(), Z = SS.kern.zustand, KI = SS.kern.ki;
  const a = spieler(SS, "Sandro", T0, 0), b = spieler(SS, "Sandra", T0, 0);
  assert.notEqual(Z.heimKoordinate("x").system + 0, undefined);
  assert.ok(!(a.heimat.system === b.heimat.system && a.heimat.planet === b.heimat.planet), "verschiedene Heimat");
  assert.deepEqual({ ...Z.heimKoordinate("g:123|abc") }, { ...Z.heimKoordinate("g:123|abc") }, "deterministisch");
  const npc0 = new Set(KI.universum(0).map((u) => u.system + ":" + u.planet));
  const alle = new Set();
  for (let i = 0; i < 60; i++) { const k = Z.heimKoordinate("name:spieler" + i + "|id" + i); assert.ok(!npc0.has(k.system + ":" + k.planet)); assert.ok(k.system >= 44 && k.system <= 56 && k.system !== 50); alle.add(k.system + ":" + k.planet); }
  assert.ok(alle.size >= 45, "gut verteilt: " + alle.size);
  [a, b].forEach((z) => assert.ok(KI.npcs(z).every((n) => !(n.system === z.heimat.system && n.planet === z.heimat.planet))));
});

test("Spielerplanet verdrängt NPC auf gleicher Koordinate (z. B. Kolonie)", () => {
  const SS = ladeSpiel(), KI = SS.kern.ki;
  const z = spieler(SS, "Kolonist", T0, 1000);
  const opfer = KI.npcs(z, "siedler")[0];
  const kol = SS.kern.zustand.neuerPlanet(false); kol.koordinaten = { sektor: opfer.sektor, system: opfer.system, planet: opfer.planet }; kol.name = "Neu";
  z.planeten.push(kol);
  KI.tick(z, T0 + TAG);
  assert.ok(!KI.npcs(z).some((n) => n.id === opfer.id), "NPC verdrängt");
  assert.ok(KI.npcs(z).every((n) => !(n.system === opfer.system && n.planet === opfer.planet)));
});

test("Stärke bleibt individuell: gleiche Identität, Punkte/Soll nach Spielerpunkten + Flottenkraft", () => {
  const SS = ladeSpiel(), KI = SS.kern.ki;
  const a = spieler(SS, "Klein", T0, 500), b = spieler(SS, "Gross", T0, 50000);
  b.planeten[0].schiffe = { fregatte: 200 }; KI.tick(b, T0);
  const na = KI.npcs(a, "pirat")[0], nb = KI.npcs(b).find((n) => n.id === na.id);
  assert.ok(nb, "gleicher Pirat bei beiden");
  assert.equal(na.ki.faktor, nb.ki.faktor);
  assert.ok(KI.punkte(b, nb, T0) > KI.punkte(a, na, T0) * 10);
  const wa = KI.militaerWert(na, KI.punkte(a, na, T0), KI.flottenkraft(a)), wb = KI.militaerWert(nb, KI.punkte(b, nb, T0), KI.flottenkraft(b));
  assert.ok(wb.kampf > wa.kampf, "Militär folgt Flottenkraft");
});

test("Migration alter Stand (zufällige KI): Heimat bleibt, NPCs ersetzt, Flug zurückgerufen + erstattet, Spionage veraltet – idempotent", () => {
  const SS = ladeSpiel(), KI = SS.kern.ki, S = SS.kern.speicher;
  const z = SS.kern.zustand.neuerSpielstand({ jetzt: T0, name: "Sandro", heimSchluessel: "" }); // alter Stand: 1:50:x
  z.punkte = 3000;
  KI.tick(z, T0);
  // in einen Alt-Stand (0.33.x) verwandeln: zufällige Saat, ki-IDs, ohne uv
  delete z.ki.uv; z.ki.saat = 12345; z.ki.start = z.ki.spieltag - 20;
  z.ki.npc.forEach((n, i) => { n.id = "ki-" + (i + 1); n.name = "Alt " + (i + 1); n.system = 30 + i * 3; n.planet = 4; n.schiffe = { kleine_drohne: 7 }; });
  const heimat = JSON.stringify(z.heimat), ziel = z.ki.npc[0];
  z.planeten[0].schiffe = { kleine_drohne: 5 };
  z.flotten.push({ id: "f9", herkunft: z.planeten[0].id, start: { sektor: 1, system: z.heimat.system, planet: z.heimat.planet }, ziel: { sektor: ziel.sektor, system: ziel.system, planet: ziel.planet },
    mission: "angriff", schiffe: { kleine_drohne: 3 }, anzahl: 3, abflug: T0 - 600000, ankunft: T0 + 600000, rueckkehr: null, phase: "hin", rohoel: 400 });
  const bericht = { zeit: T0 - 1000, gegner: ziel.id, name: ziel.name, koordinaten: { sektor: ziel.sektor, system: ziel.system, planet: ziel.planet }, art: "siedler" };
  z.letzterSpionagebericht = bericht; SS.kern.nachrichten.spionage(z, JSON.parse(JSON.stringify(bericht)));
  // speichern + laden wie im Browser
  const sp = speicherAttrappe(); const g = SS.kern.zustand.migriere(JSON.parse(JSON.stringify(z))); // wie beim Laden (ohne Tick)
  assert.equal(g.ki.uv, undefined);
  const oel = g.rohstoffe.rohoel;
  const info = KI.universumPruefen(g, T0 + 1000);
  assert.ok(info.ersetzt >= 11 && info.zurueckgerufen === 1 && info.erstattet === 400 && info.veraltet === 2, JSON.stringify(info));
  assert.equal(g.rohstoffe.rohoel, oel + 400, "Rohöl voll erstattet");
  SS.kern.produktion.tick(g, T0 + 1000);
  assert.equal(JSON.stringify(g.heimat), heimat, "Heimat bleibt");
  assert.equal(g.ki.uv, SS.BALANCE.UNIVERSUM.VERSION);
  assert.ok(KI.npcs(g).length >= 11 && KI.npcs(g).every((n) => n.id.startsWith("u1-")), "alte NPCs ersetzt");
  const f = g.flotten.find((x) => x.id === "f9");
  assert.equal(f.phase, "rueck"); assert.ok(f.zurueckgerufen); assert.match(f.bericht, /gemeinsamen Universum/);
  assert.equal(g.letzterSpionagebericht.veraltet, true);
  const n = g.nachrichten.find((x) => x.kat === "spionage"); assert.ok(n.daten.veraltet); assert.match(n.titel, /^\[veraltet\]/);
  assert.ok(g.nachrichten.some((x) => x.titel === "Gemeinsames Universum"));
  // Welt-Tag bleibt (20 Tage gespielt) → Universum bis Tag 20
  assert.ok(KI.npcs(g).length >= KI.universum(20).length - g.planeten.length && KI.npcs(g).length <= KI.universum(20).length);
  // idempotent: zweiter Lauf + Speichern/Laden ändert nichts
  const vorher = JSON.stringify({ npc: g.ki.npc, flotten: g.flotten, n: g.nachrichten, oel: g.rohstoffe.rohoel });
  assert.equal(KI.universumPruefen(g, T0 + 2000), null);
  S.speichere(sp, g, T0 + 2000, "k"); const g2 = S.lade(sp, "k").zustand; KI.universumPruefen(g2, T0 + 3000); KI.tick(g2, T0 + 3000);
  assert.equal(JSON.stringify({ npc: g2.ki.npc, flotten: g2.flotten, n: g2.nachrichten, oel: g2.rohstoffe.rohoel }), vorher);
  assert.equal(g2.nachrichten.filter((x) => x.titel === "Gemeinsames Universum").length, 1);
});

test("Namens-Cookie: merken + vorausfüllen (Cookie zuerst, sonst localStorage)", () => {
  const SS = ladeSpiel(), PR = SS.kern.profile;
  const doc = { _c: {}, get cookie() { return Object.entries(this._c).map(([k, v]) => k + "=" + v).join("; "); }, set cookie(t) { const [kv] = t.split(";"); const i = kv.indexOf("="); this._c[kv.slice(0, i)] = kv.slice(i + 1); } };
  const sp = speicherAttrappe();
  assert.equal(PR.gemerkterName(doc, sp), "");
  assert.ok(PR.merkeName(doc, sp, "  Sandra Ö  "));
  assert.match(doc.cookie, /sternenspiel_name=Sandra%20%C3%96/);
  assert.equal(PR.gemerkterName(doc, sp), "Sandra Ö");
  assert.equal(PR.gemerkterName({ cookie: "" }, sp), "Sandra Ö", "Fallback localStorage");
  assert.equal(PR.gemerkterName({ cookie: "andere=1; sternenspiel_name=Sandro" }, speicherAttrappe()), "Sandro");
});

test("Konto-Bindung: fremde Profile werden nicht abgeglichen; eigene/ungebundene schon", () => {
  const SS = ladeSpiel(), PR = SS.kern.profile, K = SS.kern.sync, sp = speicherAttrappe();
  const sandro = { sub: "111", email: "sandro@example.com" }, sandra = { sub: "222", email: "sandra@example.com" };
  const a = PR.erstelle(sp, { name: "Sandro", jetzt: T0, konto: sandro }).profil;
  const b = PR.erstelle(sp, { name: "Lokal", jetzt: T0 + 1 }).profil;
  assert.equal(a.konto, "g:111"); assert.equal(PR.ladeIndex(sp).index.profile.find((p) => p.id === a.id).konto, "g:111");
  assert.ok(PR.gehoertZu(a, sandro)); assert.ok(!PR.gehoertZu(a, sandra)); assert.ok(!PR.gehoertZu(a, null)); assert.ok(PR.gehoertZu(b, sandra));
  assert.ok(PR.gehoertZu({ konto: "email:sandro@example.com" }, sandro), "alte E-Mail-Bindung passt zum Konto");
  assert.deepEqual(Object.keys(K.lokaleProfile(sp, sandra)), [b.id]);
  assert.deepEqual(Object.keys(K.lokaleProfile(sp, sandro)).sort(), [a.id, b.id].sort());
  assert.equal(PR.binde(sp, [a.id, b.id], sandra), 1, "nur das ungebundene Profil geht an Sandra");
  assert.deepEqual(Object.keys(K.lokaleProfile(sp, sandro)), [a.id]);
  // Bindung bleibt beim Weiterspielen erhalten
  const z = PR.ladeProfil(sp, a.id).zustand; PR.speichereProfil(sp, a.id, z, T0 + 5);
  assert.equal(PR.ladeIndex(sp).index.profile.find((p) => p.id === a.id).konto, "g:111");
});

test("0.34.0: Version in SS.VERSION, package.json und index.html (inkl. Cache-Schutz)", () => {
  const SS = ladeSpiel(), html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
  assert.equal(SS.VERSION, "0.34.0");
  assert.equal(JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8")).version, "0.34.0");
  assert.match(html, /data-version="0\.34\.0"/);
  assert.ok(!/\?v=0\.33/.test(html), "kein alter Cache-Stempel");
});

test("0.34.0: Startbildschirm – Google groß, lokal klein; gesperrte Fremdprofile; Name wird vorausgefüllt (app.js)", () => {
  const sui = fs.readFileSync(path.join(ROOT, "js/ui/sync-ui.js"), "utf8"), app = fs.readFileSync(path.join(ROOT, "js/ui/app.js"), "utf8");
  assert.match(sui, /sync-held/); assert.match(sui, /data-sync=\\"lokal-start\\"/); assert.match(sui, /sub: j\.sub/);
  assert.match(app, /PR\.gemerkterName\(document, speicher\)/); assert.match(app, /data-aktion=\\"entsperren\\"/); assert.match(app, /gesperrt\(pm\)/);
});
