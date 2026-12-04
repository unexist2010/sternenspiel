/*
 * Sternenspiel – Einstellungen für den Betrieb (0.32.0).
 * GOOGLE_CLIENT_ID: OAuth-Client-ID (Typ „Webanwendung“) aus der Google Cloud Console, z. B.
 *   "1234567890-abc123def456.apps.googleusercontent.com"
 * Leer = Google-Sicherung „noch nicht eingerichtet“ (alles andere funktioniert lokal wie bisher).
 * Anleitung: docs/GOOGLE-SYNC-EINRICHTUNG.md
 */
(function (g) {
  "use strict";
  var SS = (g.SS = g.SS || {});
  SS.CONFIG = {
    GOOGLE_CLIENT_ID: "212106452111-j14r6ot1qnqel9rrhbfr2v4pnkkuv45f.apps.googleusercontent.com",
    // Hochladen höchstens alle … ms (gesammelt); beim Verstecken/Schließen des Tabs sofort
    SYNC_INTERVALL_MS: 45000,
    SYNC_DATEINAME: "sternenspiel-save.json"
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
