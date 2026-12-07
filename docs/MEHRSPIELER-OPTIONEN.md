# Mehrspieler: „Sandra sieht Sandros Spieler“ – Optionen (0.34.0, Sandro t146u)

**Stand:** nur untersucht, **nichts gebaut** (Sandro t146u: „NICHTS Serverseitiges bauen“). „Mitspieler“ im Spiel anzeigen kommt erst nach Sandros Wahl.

Seit 0.34.0 teilen alle Spieler dasselbe Universum: gleiche NPCs an gleichen Orten, jeder hat seinen eigenen Startplaneten (System 44–56).
Was fehlt, ist eine **gemeinsame Stelle**, an der jeder Spieler seinen öffentlichen Steckbrief ablegt und die anderen ihn lesen.
Die Google-Sicherung (Scope `drive.appdata`) hilft dabei nicht: der App-Ordner ist privat je Konto und lässt sich nicht teilen.

Öffentlicher Steckbrief (Vorschlag, für alle Optionen gleich): `{ name, koordinaten "1:47:4", punkte, aktualisiert }`.
Keine E-Mail-Adresse, kein Spielstand. Später vielleicht Flottenpunkte und Allianz.

| | (a) Statische Spielerliste im Repo | (b) Geteilte Drive-Datei | (c) Kleines Gratis-Backend (Firebase / Supabase) |
|---|---|---|---|
| **Wie** | `data/mitspieler.json` im Repo (GitHub Pages), Sandro trägt Spieler von Hand ein (Name, Koordinate, Punkte). Das Spiel lädt die Datei und zeigt „Mitspieler“ als eigene Planeten im Weltraum und in der Rangliste. | Ein Spieler (Sandro) legt eine Datei in seinem Drive an und teilt sie mit den Mitspielern. Jeder schreibt seinen Steckbrief hinein bzw. in eine eigene geteilte Datei. | Firestore (Firebase Spark) oder Supabase Free: Tabelle `spieler` mit einem Steckbrief je Google-Konto. Anmeldung mit demselben Google-Konto, Sicherheitsregeln: jeder darf nur seinen eigenen Eintrag schreiben, alle angemeldeten Spieler dürfen lesen. |
| **Aufwand** | Klein: ca. ½–1 Tag (Laden, Anzeige, Tests). Pflege jedes Mal von Hand (Commit). | Mittel–hoch: 2–4 Tage. Zusätzlicher Scope `drive.file` (wieder Google-Zustimmung), Teilen und Rechte je Mitspieler, gleichzeitiges Schreiben in eine Datei (Konflikte), Datei-ID muss verteilt werden. | Mittel: ca. 2–3 Tage (Projekt anlegen, Auth mit Google, Regeln, Lesen/Schreiben, Tests, Datenschutztext). Danach läuft es automatisch. |
| **Aktualität** | Nur so aktuell wie der letzte Commit (Punkte veralten). | Live bei jedem Abgleich (45 s). | Live (bei Firestore sogar Echtzeit-Updates möglich). |
| **Kosten** | 0 €. | 0 €. | 0 € im Gratis-Rahmen. Firebase Spark: 1 GiB, 50.000 Lesezugriffe und 20.000 Schreibzugriffe pro Tag, keine Zahlungsdaten nötig. Supabase Free: 500 MB, 50.000 aktive Nutzer im Monat, **pausiert nach 1 Woche ohne Aktivität**. |
| **Datenschutz** | Die Liste ist **öffentlich** (Repo und Pages für jeden lesbar). Nur Fantasienamen und Koordinaten eintragen, keine echten Namen oder E-Mails. Einwilligung der Mitspieler nötig. | Beim Teilen sehen sich die Mitspieler gegenseitig die **Google-E-Mail-Adressen** (Freigabe-Liste). Die Datei liegt in Sandros Drive, also ist er verantwortlich. Missbrauch ist schwer zu verhindern, weil jeder mit Schreibrecht alles ändern kann. | Neuer **Auftragsverarbeiter** (Google Firebase bzw. Supabase) → Datenschutzhinweis im Spiel und Einwilligung nötig (DSGVO). Es werden nur der Steckbrief und die Konto-ID gespeichert. Mit den Regeln kann niemand fremde Einträge ändern. Firebase speichert die Daten bei Google (Region wählbar, z. B. `europe-west`). Supabase hat EU-Regionen. |
| **Sicherheit** | Kein Schreibzugriff von außen, also sicher. | Schwach: jeder mit Schreibrecht kann fremde Steckbriefe überschreiben. | Gut, solange die Regeln stimmen (Konto-ID = Eintrag). |
| **Skaliert** | Nur für wenige Freunde. | Nur für wenige Freunde. | Ja (Hunderte Spieler im Gratis-Rahmen). |

## Empfehlung

- **Zum Ausprobieren mit Sandra:** **(a)**. Das ist in einem halben Tag fertig, ohne neue Zustimmung und ohne Backend. Sandro trägt Sandra ein, Sandra sieht Sandro. Die Punkte sind nur so aktuell wie der letzte Eintrag.
- **Wenn es ein echtes Mehrspieler-Spiel werden soll:** **(c) Firebase**. Gleiches Google-Konto, Spark-Plan ohne Zahlungsdaten, pausiert nicht, Sicherheitsregeln je Konto. Vorher braucht es einen kurzen Datenschutzhinweis und Sandros Freigabe.
- **(b) eher nicht.** Der Aufwand ist hoch, die Mitspieler sehen sich gegenseitig die E-Mail-Adressen, und der Schutz ist schwach.

Hinweis: Echte Kämpfe zwischen Spielern (Angriff auf Sandros Planet) brauchen in jedem Fall einen Server, der den Kampf entscheidet. (a)–(c) zeigen nur an.
