# Google-Sicherung einrichten (einmalig, ca. 10 Minuten)

Damit „Mit Google anmelden“ funktioniert, braucht das Spiel eine **OAuth-Client-ID** von Google.
Die bekommst du kostenlos in der Google Cloud Console. Danach trägst du sie an **einer** Stelle ein:
`js/config.js` → `GOOGLE_CLIENT_ID`. Mehr ist nicht nötig – kein Server, keine Kosten.

> Solange die Client-ID leer ist, zeigt der Google-Knopf „noch nicht eingerichtet“ und alles läuft wie bisher lokal.

## Was das Spiel bei Google darf

- Nur den Bereich **`drive.appdata`**: einen versteckten App-Ordner in deinem Google Drive, den nur das Sternenspiel sieht.
  Das Spiel kann **keine** deiner anderen Drive-Dateien lesen.
- Dazu `openid email profile`, damit das Spiel anzeigen kann, mit welchem Konto du angemeldet bist.
- Gespeichert wird eine einzige Datei `sternenspiel-save.json` (alle Spieler, ca. 60 KB).
- Den App-Ordner sieht man in Google Drive unter ⚙ Einstellungen → „Apps verwalten“ → Sternenspiel (dort auch „Daten löschen“).

## Schritt 1 – Projekt anlegen

1. Öffne <https://console.cloud.google.com/> und melde dich mit deinem Google-Konto an.
2. Oben links auf die Projektauswahl → **„Neues Projekt“**.
3. Name z. B. `Sternenspiel` → **Erstellen**. Danach das neue Projekt oben auswählen.

## Schritt 2 – Google Drive API einschalten

1. Menü ☰ → **„APIs & Dienste“ → „Bibliothek“**.
2. Nach **„Google Drive API“** suchen, öffnen → **„Aktivieren“**.

## Schritt 3 – OAuth-Zustimmungsbildschirm („Google Auth Platform“)

1. Menü ☰ → **„APIs & Dienste“ → „OAuth-Zustimmungsbildschirm“** (heißt neuerdings auch „Google Auth Platform“) → **„Jetzt starten“**.
2. **App-Informationen:** App-Name `Sternenspiel`, Support-E-Mail = deine Adresse → Weiter.
3. **Zielgruppe:** **„Extern“** → Weiter.
4. **Kontaktdaten:** deine E-Mail → Weiter → Richtlinie bestätigen → **Erstellen**.
5. Links **„Zielgruppe“**: Status bleibt **„Testen“**. Unter **„Testnutzer“** → **„+ Nutzer hinzufügen“** → deine Gmail-Adresse
   (und die von allen, die mitspielen sollen, max. 100) → Speichern.
6. Links **„Datenzugriff“** → **„Bereiche hinzufügen oder entfernen“** → `.../auth/drive.appdata` anhaken
   (Suche „drive.appdata“; Anzeige: „Eigene Konfigurationsdaten in Google Drive ansehen und verwalten“) → Aktualisieren → **Speichern**.
   `openid`, `email` und `profile` sind automatisch dabei.

Hinweis: `drive.appdata` ist ein **nicht-sensibler** Bereich – eine Prüfung durch Google ist **nicht** nötig.
Im Status „Testen“ dürfen sich nur die eingetragenen Testnutzer anmelden; Google zeigt beim Anmelden
„Google hat diese App nicht überprüft“ → **„Weiter“** klicken. Das ist normal.

## Schritt 4 – Client-ID erstellen

1. Links **„Clients“** (oder „APIs & Dienste → Anmeldedaten → + Anmeldedaten erstellen → OAuth-Client-ID“).
2. **Anwendungstyp: „Webanwendung“**, Name z. B. `Sternenspiel Web`.
3. **Autorisierte JavaScript-Quellen** → „+ URI hinzufügen“:
   - `https://unexist2010.github.io`  (ohne `/sternenspiel` und ohne `/` am Ende!)
   - `http://localhost:8080`  (nur falls du lokal mit einem Testserver spielst; Port nach Bedarf)
4. **Autorisierte Weiterleitungs-URIs:** leer lassen (wird nicht gebraucht).
5. **Erstellen** → die angezeigte **Client-ID** kopieren. Sie sieht so aus:
   `1234567890-abcdefghijklmnop.apps.googleusercontent.com`
   Das **Client-Secret brauchst du nicht** – bitte nirgends eintragen oder weitergeben.

Hinweis: Neue Einstellungen brauchen bei Google manchmal 5 Minuten bis zu ein paar Stunden, bis sie wirken.

## Schritt 5 – Client-ID eintragen

In `js/config.js`:

```js
GOOGLE_CLIENT_ID: "1234567890-abcdefghijklmnop.apps.googleusercontent.com",
```

Committen und pushen – nach ein paar Minuten ist es auf GitHub Pages live. (Oder die Client-ID einfach an Grok Bot schicken.)
Die Client-ID ist kein Geheimnis: Sie steht bei jeder Web-App öffentlich im Quelltext; geschützt wird über die
eingetragenen JavaScript-Quellen und die Testnutzer-Liste.

## So funktioniert es im Spiel

- **Startbildschirm:** „💾 Lokal spielen“ oder „G Mit Google anmelden“. Beim ersten Anmelden werden alle lokalen Spieler hochgeladen.
- **Pro Sitzung einmal verbinden:** Google verlangt für das Anmeldefenster einen Klick. Danach gleicht das Spiel automatisch ab:
  - beim Verbinden (neuerer Stand in der Cloud → wird geladen),
  - nach Spieler-Aktionen gesammelt alle 45 Sekunden,
  - sofort beim Verlassen/Verstecken des Tabs.
- Der Zugang gilt ca. 1 Stunde; danach zeigt der Chip „Anmeldung abgelaufen“/„Nicht verbunden“ – ein Klick auf „☁ Mit Google verbinden“, weiter geht's. Bis dahin wird lokal gespeichert.
- **Offline:** Es wird lokal weitergespeichert, der Chip zeigt „Offline“; sobald wieder Netz da ist, wird nachgeladen.
- **Konflikt** (auf zwei Geräten weitergespielt): Das Spiel zeigt beide Stände mit Zeit und Punkten – du wählst „Dieses Gerät behalten“ oder „Google-Stand laden“.
  Der überschriebene Stand bleibt als Sicherung im Browser (`…_vor_sync`).
- **Abmelden / Konto wechseln:** Übersicht → „Details & Spielstand“ → Google-Sicherung. Lokale Spielstände bleiben erhalten.

## Wenn etwas nicht geht

| Meldung | Ursache / Lösung |
|---|---|
| `Error 400: redirect_uri_mismatch` oder „origin not allowed“ | JavaScript-Quelle falsch – genau `https://unexist2010.github.io` eintragen, ein paar Minuten warten |
| `Error 403: access_denied` | Konto ist nicht als Testnutzer eingetragen (Schritt 3.5) |
| „Das Anmeldefenster wurde blockiert“ | Pop-ups für die Seite erlauben |
| „Ohne Zugriff auf den App-Ordner …“ | Beim Anmelden das Häkchen für Google Drive nicht entfernen |
| Chip „Fehler“ mit „Drive API has not been used …“ | Schritt 2 (Drive API aktivieren) fehlt |

## Warum nicht „Google Play“?

Google Play Games Services gibt es für Web-Spiele praktisch nicht (nur Android-Apps bzw. PC-Spiele über das Play-Games-SDK).
Für ein Browserspiel ist der offizielle Weg **Google Identity Services** (Anmeldung) + **Google Drive App-Ordner** (Speicher) – genau das nutzt das Sternenspiel.

## Seit 0.34.0: Spielstände gehören einem Google-Konto

- Beim ersten Abgleich wird jeder Spieler an die Google-Konto-ID (`sub`) gebunden.
- Auf einem Gerät, das gerade mit einem anderen Konto angemeldet ist, erscheinen fremde Spieler mit 🔒. Sie werden nicht hochgeladen und lassen sich erst nach der Anmeldung mit dem richtigen Konto spielen.
- Neue Geräte zeigen ohne Spieler groß „Mit Google anmelden“. Nach der Anmeldung wird der Spielstand automatisch geladen.
- **Neue Testnutzer** (z. B. Sandra) müssen weiterhin in der Google Cloud Console eingetragen sein, sonst meldet Google `403 access_denied`: Projekt `sternenspiel` → Google Auth Platform → Zielgruppe → Testnutzer → „Add users“ → E-Mail eintragen → Speichern.

