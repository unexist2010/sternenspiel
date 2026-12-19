/*
 * Sternenspiel – Einführungs-Tutorial in Kapiteln, freigeschaltet durch Fortschritt (0.35.0, Sandro t157u + t158u + t159u).
 * Daten + Zustand, DOM-frei (Oberfläche: js/ui/tutorial.js). Kapitel:
 *   start      „Aufbau“            – automatisch bei Spielstart: Übersicht, Rohstoffe, Gebäude (Produktion + Anlagen),
 *                                    Forschung + Werft nur als ausgegrauter Hinweis, Abschluss Missionen.
 *   forschung  „Forschung“         – frei ab Forschungseinrichtung Stufe 1; startet beim ersten Besuch der Seite Forschung.
 *   werft      „Werft & Raumflughafen“ – frei ab Werft + erstem baubaren Schiff; startet beim ersten Besuch der Werft.
 *                                    Erklärt Raumflughafen, Startplätze A–Z, Kapazität, Hangar-Schutz (Zahlen aus BALANCE.STARTPLAETZE).
 *   universum  „Flotte & Universum“ – automatisch, sobald das erste Raumschiff existiert (nach „Aufbau“).
 * Zustand je Spieler (wandert mit der Google-Sicherung): z.tutorial = { k: { start|forschung|werft|universum: "offen"|"fertig" }, aktiv, schritt }
 *   „fertig“ NUR über „Tutorial beim nächsten Spielstart nicht mehr anzeigen“ am Kapitelende. Sonst „offen“ → beim nächsten
 *   Spielstart wieder (start/universum automatisch, forschung/werft beim ersten Besuch der Seite). Bestehende Spielstände: alles „offen“.
 * Jeder Schritt einzeln überspringbar; ✕ schließt das Kapitel für diese Sitzung. Neu abspielen: Menüpunkt „Missionen“.
 * Schritt: { seite (Routen-Schlüssel), hash?, menue, tab?, fokus?, titel, text, textFrei? }.
 */
(function (g) {
  "use strict";
  var SS = (g.SS = g.SS || {});
  SS.kern = SS.kern || {};
  var B = function () { return SS.BALANCE; };
  var zahl = function (n) { return SS.format ? SS.format.zahl(n) : String(n); };
  var REIHENFOLGE = ["start", "forschung", "werft", "universum"];
  var NAMEN = Object.freeze({ start: "Aufbau", forschung: "Forschung", werft: "Werft & Raumflughafen", universum: "Flotte & Universum" });
  var HINWEIS_FORSCHUNG = "Hier kommen später die Forschungen – dazu kommen wir zurück, sobald du deine erste Forschungseinrichtung gebaut hast.";
  var HINWEIS_WERFT = "Hier bauen wir später Schiffe, sobald du die nötigen Gebäude (Schiffswerft) hast.";

  function kostenText(k) {
    var n = { metall: "Metall", silizium: "Silizium", rohoel: "Rohöl" };
    return Object.keys(n).filter(function (r) { return k[r]; }).map(function (r) { return zahl(k[r]) + " " + n[r]; }).join(", ");
  }
  /** Kapitel-Schritte. Die Raumflughafen-Texte rechnen mit den echten Werten aus konstanten.js/gebaeude.js. */
  function baue() {
    var S = B().STARTPLAETZE, KJ = S.KAPAZITAET_JE_STUFE, FP = S.FREISCHALT_PUNKTE;
    var rf = SS.DATEN.gebaeudeNachId("raumflughafen");
    var start = [
      { seite: "uebersicht", menue: "uebersicht", titel: "Willkommen, Kommandant!",
        text: "Das ist die Übersicht deines Heimatplaneten mit laufenden Aufträgen, Nachrichten und Flotten. Mit dem Stift ✎ am Planeten kannst du sein Bild ändern." },
      { seite: "uebersicht", menue: "uebersicht", fokus: "#ressourcen-leiste", titel: "Deine Rohstoffe",
        text: "Oben siehst du Metall, Silizium, Rohöl und Strom – Bestand und Zuwachs pro Stunde. Fast alles kostet Rohstoffe. Tippe jetzt unten auf „Gebäude“." },
      { seite: "gebaeude/produktion", menue: "gebaeude", titel: "Gebäude · Produktion",
        text: "Hier stehen die Rohstoff-Gebäude: Metall- und Siliziummine, Bohrstation (Rohöl), Solarfarm (Strom) und das Kunststoffwerk. Tippe einen Bauplatz an, um zu bauen. Weiter mit „Anlagen“." },
      { seite: "gebaeude/produktion", menue: "gebaeude", fokus: "#seiten-info", titel: "Hilfe & Details (i)",
        text: "Das kleine ⓘ neben der Seitenüberschrift öffnet jederzeit Übersichten und Erklärungen zur aktuellen Seite. Jedes Gebäude, jede Forschung, jedes Schiff und jede Verteidigungsanlage hat außerdem ein eigenes ⓘ für alle Werte, Tabellen und Voraussetzungen." },
      { seite: "gebaeude/anlagen", menue: "gebaeude", tab: "anlagen", titel: "Gebäude · Anlagen",
        text: "Anlagen erzeugen nichts, schalten aber neue Bereiche frei: Forschungseinrichtung, Werft, Verteidigungswerft und Raumflughafen. Es läuft immer ein Bauauftrag je Planet, weitere kannst du einreihen." },
      { seite: "gebaeude/anlagen", menue: "gebaeude", fokus: "#menue-liste a[data-seite=\"forschung\"]", titel: "Forschung (noch gesperrt)", text: HINWEIS_FORSCHUNG,
        textFrei: "Deine Forschungseinrichtung steht schon – beim ersten Besuch der „Forschung“ erklären wir dir die Seite." },
      { seite: "gebaeude/anlagen", menue: "gebaeude", fokus: "#menue-liste a[data-seite=\"werft\"]", titel: "Werft (noch gesperrt)", text: HINWEIS_WERFT,
        textFrei: "Deine Werft steht schon – beim ersten Besuch der „Werft“ erklären wir dir Schiffe, Raumflughafen und Startplätze. Zum Schluss: „Missionen“." },
      { seite: "missionen", menue: "missionen", titel: "Missionen",
        text: "Missionen führen dich Schritt für Schritt weiter – mit kleinen Belohnungen. Neue Tutorial-Kapitel öffnen sich mit deinem Fortschritt: Forschung, Werft & Raumflughafen, Flotte & Universum." }
    ];
    var forschung = [
      { seite: "forschung", menue: "forschung", fokus: "#forschung-box", titel: "Forschung",
        text: "Unten auf der Seite siehst du die laufende Forschung und die Warteschlange. Es läuft immer nur eine Forschung gleichzeitig – unabhängig vom Bauauftrag." },
      { seite: "forschung", menue: "forschung", fokus: "#seiten-info", titel: "Forschungseinrichtung",
        text: "Über das ⓘ neben der Überschrift „Forschung“ siehst du jederzeit die Details deiner Forschungseinrichtung: Jede Stufe verkürzt die Forschungszeit (÷ 1 + Stufe). Während einer Forschung kann sie nicht ausgebaut werden." },
      { seite: "forschung", menue: "forschung", fokus: "#inhalt [data-gruppe]", titel: "Kategorien",
        text: "Oben sind die Forschungen in Bereiche geteilt: Grundlagen, Waffen & Verteidigung, Antriebe, Flotte & Spionage und Fortgeschritten. Die Zahl rechts zeigt, wie viele davon schon sichtbar sind." },
      { seite: "forschung", menue: "forschung", fokus: "#inhalt .forschung-kachel", titel: "Eine Forschung",
        text: "Jede Karte zeigt Stufe, Kosten, Dauer und Wirkung. 🔒 heißt: eine Voraussetzung fehlt – sie steht direkt auf der Karte. Weitere Forschungen erscheinen, sobald eine ihrer Voraussetzungen erfüllt ist." }
    ];
    var a1 = SS.kern.bau.startplatzKosten("A", 1);
    var werft = [
      { seite: "werft", menue: "werft", fokus: "#seiten-info", titel: "Deine Werft",
        text: "Oben stehen deine Schiffe in den Hangars T1–T5 und S: Schiff antippen, Anzahl eingeben und „Bauen“ (die Zahl über dem Schiff ist dein Bestand). Über das ⓘ neben „Werft“ siehst du Stufe, Bauzeit-Faktor und Startkapazität. Was einem Schiff noch fehlt, steht auf seiner Karte." },
      { seite: "werft", menue: "werft", titel: "Verteidigung",
        text: "Verteidigungsanlagen wie der Salvenwerfer entstehen in der Verteidigungswerft (Gebäude › Anlagen) und bleiben am Boden. Schiffe dagegen brauchen zum Starten einen Platz – den Raumflughafen." },
      { seite: "gebaeude/raumflughafen", hash: "gebaeude/anlagen/raumflughafen", menue: "gebaeude", titel: "Der Raumflughafen",
        text: "Der Raumflughafen wird einmal gebaut (" + kostenText(rf.kosten) + ") und trägt deine Startplätze. Ohne Startplatz kann kein Schiff abheben – zu Beginn hast du keinen." },
      { seite: "gebaeude/raumflughafen", hash: "gebaeude/anlagen/raumflughafen", menue: "gebaeude", fokus: "#startplatz-liste", titel: "Startplätze A–Z",
        text: "Es gibt " + S.MAX_ANZAHL + " Startplätze (A bis Z) mit je " + S.STUFE_MAX + " Stufen. Jede Stufe von A bietet Platz für " + KJ[0] + " Schiffe (A Stufe " + S.STUFE_MAX + " = " + zahl(KJ[0] * S.STUFE_MAX) + "), B " + KJ[1] + ", C " + KJ[2] + " je Stufe – jeder Buchstabe etwa doppelt so viel." },
      { seite: "gebaeude/raumflughafen", hash: "gebaeude/anlagen/raumflughafen", menue: "gebaeude", fokus: "#startplaetze-info", titel: "Ausbauen",
        text: "Startplatz A Stufe 1 kostet " + kostenText(a1) + "; jede Stufe ist ×" + String(S.KOSTEN_FAKTOR_STUFE).replace(".", ",") + " teurer. Der nächste Buchstabe wird baubar, wenn der vorige Stufe " + S.VORGAENGER_STUFE + " hat und deine Punkte reichen (B: " + zahl(FP[1]) + ", C: " + zahl(FP[2]) + ", D: " + zahl(FP[3]) + ")." },
      { seite: "gebaeude/raumflughafen", hash: "gebaeude/anlagen/raumflughafen", menue: "gebaeude", fokus: "#gesamtkapazitaet", titel: "Freie Startplätze",
        text: "Die Summe aller Startplätze ist deine Kapazität: so viele Schiffe können gleichzeitig vom Planeten unterwegs sein – egal wie groß. Ein Schiff belegt seinen Platz, bis es zurück, zerstört oder woanders stationiert ist." },
      { seite: "gebaeude/raumflughafen", hash: "gebaeude/anlagen/raumflughafen", menue: "gebaeude", titel: "Warum begrenzt?",
        text: "Jedes Schiff startet von einem Startplatz – mehr Schiffe als freie Plätze können nicht gleichzeitig abheben. Beim Senden heißt es dann „Nur X Startplätze frei“. Mehr Startplätze = größere Flotten auf einmal." },
      { seite: "gebaeude/raumflughafen", hash: "gebaeude/anlagen/raumflughafen", menue: "gebaeude", titel: "Der Hangar",
        text: "Schiffe, die nicht auf die Startplätze passen, stehen automatisch im Hangar – du musst nichts tun. Beim Senden kannst du trotzdem alle Schiffe auswählen; begrenzt ist nur die Zahl, die gleichzeitig fliegt." },
      { seite: "gebaeude/raumflughafen", hash: "gebaeude/anlagen/raumflughafen", menue: "gebaeude", titel: "Geschützt im Hangar",
        text: "Hangar-Schiffe sind sicher: sie kämpfen nicht, werden nie zerstört und erscheinen in keinem fremden Spionagebericht (dort steht höchstens „Bodenbewegungen erkennbar“). Solarsatelliten fliegen nicht und zählen nicht mit." },
      { seite: "gebaeude/raumflughafen", hash: "gebaeude/anlagen/raumflughafen", menue: "gebaeude", titel: "Startplätze verteidigen",
        text: "Die Schiffe auf den Startplätzen sind deine Verteidigungsflotte: bei einem Angriff starten sie automatisch, die stärksten Kampfschiffe zuerst (Preset unter „Flotte“). Sind alle Plätze durch eigene Flotten belegt, kämpfen nur Orbitalplattform und Bodenverteidigung." }
    ];
    var universum = [
      { seite: "flotte", menue: "flotte", titel: "Deine erste Flotte",
        text: "Glückwunsch zum ersten Schiff! Unter „Flotte“ siehst du, welche Schiffe auf den Startplätzen und welche im Hangar stehen, und schickst sie los." },
      { seite: "weltraum", menue: "weltraum", titel: "Weltraum",
        text: "Die Galaxie: Systeme mit Siedlern, Piraten, Rivalen, Söldnern (gold, stark) und anderen Spielern – alle teilen dasselbe Universum. Tippe einen Planeten an, um Details zu sehen." },
      { seite: "weltraum", menue: "weltraum", fokus: "#inhalt [data-aktion=\"wr-spionage\"]", titel: "Spionage",
        text: "Mit dem Auge 👁 schickst du eine Spionagesonde zu einem Planeten. Der Bericht zeigt Rohstoffe, Schiffe auf den Startplätzen und Verteidigung – und ob sich ein Angriff lohnt." },
      { seite: "flotte/senden", hash: "flotte/senden", menue: "flotte", fokus: "#senden", titel: "Flotte senden",
        text: "Hier stellst du eine Flotte zusammen: Schiffe wählen, Ziel-Koordinaten eingeben, Auftrag wählen und los. Der Flug kostet Rohöl und belegt Startplätze bis zur Rückkehr." },
      { seite: "nachrichten", menue: "nachrichten", titel: "Nachrichten",
        text: "Kampf-, Spionage-, Expeditions- und Flottenberichte landen hier. Koordinaten im Bericht führen direkt in den Weltraum." },
      { seite: "rangliste", menue: "rangliste", titel: "Rangliste",
        text: "Hier siehst du, wo du im Vergleich zu den anderen stehst. Weitere Ziele findest du jederzeit unter „Missionen“." }
    ];
    var k = { start: start, forschung: forschung, werft: werft, universum: universum };
    Object.keys(k).forEach(function (n) { k[n].forEach(Object.freeze); Object.freeze(k[n]); });
    return Object.freeze(k);
  }
  var cache = null;
  function kapitel() { return cache || (cache = baue()); }

  function sicher(z) {
    var t = z.tutorial;
    if (!t || typeof t !== "object") t = z.tutorial = {};
    if (!t.k || typeof t.k !== "object") t.k = {};
    REIHENFOLGE.forEach(function (n) { if (t.k[n] !== "fertig") t.k[n] = "offen"; });
    Object.keys(t.k).forEach(function (n) { if (REIHENFOLGE.indexOf(n) < 0) delete t.k[n]; });
    if (REIHENFOLGE.indexOf(t.aktiv) < 0) t.aktiv = null;
    var l = t.aktiv ? kapitel()[t.aktiv] : kapitel().start;
    t.schritt = Math.max(0, Math.min(l.length - 1, Math.floor(Number(t.schritt) || 0)));
    ["status", "t1", "t2"].forEach(function (x) { delete t[x]; }); // Entwurfsfelder
    return t;
  }
  var istMaster = function (z) { return !!(z.einstellungen && z.einstellungen.master); };
  var maxGeb = function (z, id) { return (z.planeten || []).reduce(function (s, p) { return Math.max(s, (p.gebaeude && p.gebaeude[id]) || 0); }, 0); };
  function forschungFrei(z) { return istMaster(z) || maxGeb(z, "forschungseinrichtung") >= 1; }
  function werftGebaut(z) { return istMaster(z) || maxGeb(z, "werft") >= 1; }
  /** Werft steht und mindestens ein fliegendes Schiff ist baubar (Voraussetzungen erfüllt, Rohstoffe egal). */
  function werftFrei(z) {
    if (!werftGebaut(z)) return false;
    var W = SS.kern.werft;
    return (z.planeten || []).some(function (p) { return ((p.gebaeude && p.gebaeude.werft) || 0) >= 1 && SS.DATEN.schiffe.some(function (s) { return s.id !== "solarsatellit" && W.sichtbar(z, s) && W.voraussetzungenOk(z, p, s); }); });
  }
  function universumFrei(z) { return !!(SS.kern.missionen && SS.kern.missionen.hatSchiffe(z)); }
  var FREI = { start: function () { return true; }, forschung: forschungFrei, werft: werftFrei, universum: universumFrei };
  function frei(z, n) { return !!(FREI[n] && FREI[n](z)); }

  function laeuft(z) { return !!(z && z.tutorial && REIHENFOLGE.indexOf(z.tutorial.aktiv) >= 0); }
  function aktiv(z) { return laeuft(z) ? z.tutorial.aktiv : null; }
  function schritte(z) { return laeuft(z) ? kapitel()[z.tutorial.aktiv] : []; }
  function schritt(z) { return laeuft(z) ? schritte(z)[z.tutorial.schritt] : null; }
  function naechster(z) { return laeuft(z) ? schritte(z)[z.tutorial.schritt + 1] || null : null; }
  function letzter(z) { return laeuft(z) && z.tutorial.schritt >= schritte(z).length - 1; }
  /** Text eines Schritts (Hinweis-Schritte: andere Fassung, wenn der Bereich schon frei ist). */
  function text(z, s) {
    if (s.textFrei && ((s.text === HINWEIS_FORSCHUNG && forschungFrei(z)) || (s.text === HINWEIS_WERFT && werftGebaut(z)))) return s.textFrei;
    return s.text;
  }
  /** Automatisch (Spielstart / Tick): Aufbau, danach Flotte & Universum sobald frei. gesehen = in dieser Sitzung schon gezeigte Kapitel. */
  function automatisch(z, gesehen) {
    sicher(z); gesehen = gesehen || {};
    var k = z.tutorial.k;
    if (k.start !== "fertig" && !gesehen.start) return "start";
    if (k.universum !== "fertig" && !gesehen.universum && universumFrei(z)) return "universum";
    return null;
  }
  /** Beim ersten Besuch einer Seite: Forschung / Werft-Kapitel. */
  function beimBesuch(z, seite, gesehen) {
    sicher(z); gesehen = gesehen || {};
    var n = seite === "forschung" ? "forschung" : seite === "werft" ? "werft" : null;
    return n && z.tutorial.k[n] !== "fertig" && !gesehen[n] && frei(z, n) ? n : null;
  }
  /** Menüpunkte, die gerade anklickbar sind: { id: true | "Hinweistext" }; fehlend = ausgegraut. null = alle frei. */
  function sperren(z) {
    var s = {};
    if (!forschungFrei(z)) s.forschung = HINWEIS_FORSCHUNG;
    if (!werftGebaut(z)) s.werft = HINWEIS_WERFT;
    if (aktiv(z) === "start") {
      var erlaubt = {};
      kapitel().start.slice(0, z.tutorial.schritt + 2).forEach(function (x) { erlaubt[x.menue] = true; });
      SS.DATEN.menue.forEach(function (m) { if (!erlaubt[m.id] && !s[m.id]) s[m.id] = "Dieser Bereich wird später im Tutorial erklärt – folge dem leuchtenden Menüpunkt oder überspringe den Schritt."; });
    }
    return s;
  }
  function besucht(z, seite) {
    var n = naechster(z), s = schritt(z); if (!n || n.seite !== seite || (s && s.seite === seite)) return false;
    z.tutorial.schritt += 1; return true;
  }
  function weiter(z) { if (!laeuft(z) || letzter(z)) return false; z.tutorial.schritt += 1; return true; }
  function starte(z, n) { sicher(z); z.tutorial.aktiv = REIHENFOLGE.indexOf(n) >= 0 ? n : "start"; z.tutorial.schritt = 0; }
  function schliesse(z) { sicher(z); z.tutorial.aktiv = null; z.tutorial.schritt = 0; }
  function beende(z, nochmal) { sicher(z); var n = z.tutorial.aktiv; if (n) z.tutorial.k[n] = nochmal ? "offen" : "fertig"; z.tutorial.aktiv = null; z.tutorial.schritt = 0; return n; }

  SS.kern.tutorial = { REIHENFOLGE: REIHENFOLGE, NAMEN: NAMEN, HINWEIS_FORSCHUNG: HINWEIS_FORSCHUNG, HINWEIS_WERFT: HINWEIS_WERFT,
    kapitel: kapitel, sicher: sicher, frei: frei, forschungFrei: forschungFrei, werftGebaut: werftGebaut, werftFrei: werftFrei, universumFrei: universumFrei,
    laeuft: laeuft, aktiv: aktiv, schritte: schritte, schritt: schritt, naechster: naechster, letzter: letzter, text: text,
    automatisch: automatisch, beimBesuch: beimBesuch, sperren: sperren, besucht: besucht, weiter: weiter, starte: starte, schliesse: schliesse, beende: beende };
})(typeof globalThis !== "undefined" ? globalThis : this);
