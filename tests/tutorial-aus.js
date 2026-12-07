// 0.35.0: Alte Playtests (vor dem Tutorial geschrieben) laufen ohne Tutorial-Pop-up und Menü-Sperre.
// Setzt localStorage["sternenspiel-tutorial-aus"] = "1" in jedem Kontext (js/ui/tutorial.js → testAus()).
"use strict";
module.exports = function tutorialAus(...typen) {
  const init = () => { try { localStorage.setItem("sternenspiel-tutorial-aus", "1"); } catch (e) { /* about:blank */ } };
  for (const typ of typen.filter(Boolean)) {
    if (typ.__tutorialAus) continue;
    const launch = typ.launch.bind(typ);
    typ.launch = async (...a) => {
      const b = await launch(...a), nc = b.newContext.bind(b);
      b.newContext = async (...o) => { const c = await nc(...o); await c.addInitScript(init); return c; };
      b.newPage = async (...o) => { const c = await b.newContext(...o); const p = await c.newPage(); return p; };
      return b;
    };
    typ.__tutorialAus = true;
  }
};
