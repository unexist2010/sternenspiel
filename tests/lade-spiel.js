// Lädt die DOM-freien Spieldateien in einen frischen Node-vm-Kontext – in der Reihenfolge aus index.html
// (alle <script>-Einträge außer js/ui/app.js). So testen die Tests genau das, was der Browser lädt.
const vm = require("vm");
const fs = require("fs");
const path = require("path");
const WURZEL = path.join(__dirname, "..");

function skriptListe() {
  const html = fs.readFileSync(path.join(WURZEL, "index.html"), "utf8");
  return [...html.matchAll(/<script src="([^"?]+)(?:\?[^"]*)?"><\/script>/g)].map((m) => m[1]).filter((s) => s !== "js/ui/app.js");
}

// Standard: Formel-Tests rechnen mit OGame-Standard-Tempo (1×). ladeSpiel({ echt: true }) lädt die Live-Werte (0.24.0: 2×).
function ladeSpiel(opt = {}) {
  const ctx = { console, Intl, Date, Math, JSON };
  if (!opt.echt) ctx.SS_WIRTSCHAFT_TEST = { PRODUKTION_FAKTOR: 1, BAU_TEMPO: 1, FORSCHUNG_TEMPO: 1 };
  ctx.globalThis = ctx;
  vm.createContext(ctx);
  for (const datei of skriptListe()) {
    vm.runInContext(fs.readFileSync(path.join(WURZEL, datei), "utf8"), ctx, { filename: datei });
  }
  return ctx.SS;
}

function speicherAttrappe() {
  const daten = {};
  return {
    daten,
    getItem: (k) => (k in daten ? daten[k] : null),
    setItem: (k, v) => { daten[k] = String(v); },
    removeItem: (k) => { delete daten[k]; },
  };
}

/** Spielstand ins Altformat (vor 0.35.1) umschreiben: EIN gemeinsames Lager z.rohstoffe, keine Planeten-Lager. */
function altformat(o) {
  if (o.planeten && o.planeten[0] && o.planeten[0].rohstoffe) o.rohstoffe = JSON.parse(JSON.stringify(o.planeten[0].rohstoffe));
  (o.planeten || []).forEach((p) => { delete p.rohstoffe; });
  return o;
}

module.exports = { ladeSpiel, speicherAttrappe, skriptListe, altformat };
