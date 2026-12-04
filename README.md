# 🦉 Nachteule – Lern-Erinnerungs-App (Prototyp)

Jeden Morgen erinnert dich die Eule, was heute dran ist, fragt Stoff vom Vortag ab und zählt die Tage bis zur Klausur.
**Live:** https://nicklasklawitter-boop.github.io/nachteule/

Reines HTML/CSS/JavaScript, kein Build-Schritt, kein Server-Code. Läuft offline und ist als App installierbar (PWA).

## Dateien

| Datei | Wofür |
|---|---|
| `index.html` | Aufbau der Seite, inkl. Eule als SVG |
| `style.css` | Aussehen (Nachtblau, Sprechblasen, Kacheln) |
| `app.js` | Logik: Morgennachricht, Quiz, Serie, Countdown, Woche, Demo-Datum |
| `lernplan.json` | **Dein Lernplan + Klausurtermine** – hier trägst du alles ein |
| `manifest.json` | Name, Farben, Icons für den Home-Bildschirm |
| `sw.js` | Service Worker: speichert alles fürs Offline-Nutzen |
| `icons/` | App-Icon (SVG + PNG für iPhone/Android) |

## Lernplan bearbeiten (`lernplan.json`)

Jeder Tag sieht so aus:

```json
{
  "datum": "2026-12-02",
  "fach": "BWL",
  "thema": "Kostenrechnung: fixe und variable Kosten",
  "aufgabe": "Kapitel lesen und 5 Übungsaufgaben rechnen",
  "notion": "https://www.notion.so/DEIN-ECHTER-LINK",
  "quiz": {
    "frage": "Welche Kosten sind typischerweise variabel?",
    "optionen": ["Miete", "Gehalt der Geschäftsführung", "Materialkosten pro Stück"],
    "richtig": 2,
    "erklaerung": "Variable Kosten ändern sich mit der Menge."
  }
}
```

- `fach` muss genau so heißen wie bei `klausuren` (z. B. `"Analysis + Lineare Algebra"`).
- `richtig` zählt ab **0**: 0 = erste Antwort, 1 = zweite, 2 = dritte.
- Das Quiz eines Tages wird **am nächsten Tag** als Wiederholung gezeigt.
- Platzhalter-Links (`PLATZHALTER-…`) durch deine echten Notion-Links ersetzen
  (in Notion: Seite öffnen → „Teilen“ → „Link kopieren“).
- Nach Änderungen in `sw.js` die Zeile `const CACHE = 'nachteule-v1';` hochzählen (`v2`, `v3` …),
  damit das iPhone die neue Version lädt.

## BWL-Notizen in der App (`notizen/bwl.json`)

Die BWL-Kapitel und das Klausur-Glossar kommen aus dem Obsidian-Vault und sind in der App auch offline lesbar.
Wenn du die Notizen im Vault änderst, hol sie so neu in die App:

```bash
python3 werkzeuge/notizen_bauen.py
```

Danach in `sw.js` (`VERSION`) und `app.js` (`APP_VERSION`) die Zahl um 1 erhöhen und hochladen.

## Fächer-Dashboard

Auf der Startseite stehen unter **🎓 Lernen** alle Fächer als Karten: Sterne, Lektionen, „% sicher“, fällige Fragen und Tage bis zur Klausur. Tippen öffnet die **Fach-Seite** mit zwei Reitern: **Lernpfad** (Sterne-Pfad) und **Lernzettel** (Zusammenfassungen offline).

| Fach | Quiz | Lernzettel |
|---|---|---|
| BWL | `quiz/bwl.json` (10 Kapitel, 151 Fragen) | `notizen/bwl.json` |
| Investition & Finanzierung | `quiz/finance.json` (9 Lectures, 101 Fragen) | `notizen/finance.json` |
| Informatik I, Wirtschaftsinformatik, Analysis + LinA | noch leer („Bald verfügbar“) | – |

Neues Fach füllen: Fragen-Datei in `werkzeuge/` anlegen, in `werkzeuge/quiz_bauen.py` (FAECHER) eintragen, in `quiz.js` (FAECHER) die `datei` ergänzen und in `sw.js` die Datei in DATEIEN aufnehmen.

Die Finance-Fragen stehen in `werkzeuge/finance_quiz.json` (von Claude aus den Lernzetteln geschrieben, bitte gegenlesen).

## Waldkarte mit Arthur (`wald.js`)

Der Lernpfad ist eine kleine Karte bei Nacht. Der Weg führt pro Kapitel durch eine Landschaft: Dorf, Wald, See, Fluss (mit Brücke), Berge, Burg, Mühle, Lager, Höhle, Sternwarte. Die Bilder sind einfache SVG-Formen und Animationen (Fenster flackern, Mühle dreht sich, Glühwürmchen).

- **Arthur** (die Eule) steht neben dem nächsten offenen Level und sagt etwas. Nach einer Lektion läuft er auf dem Weg weiter. Antippen: Arthur hüpft und sagt einen Spruch.
- **Schatzkiste** am Ende: zu (🔒, „noch X Level“), mit allen Leveln öffnet sie sich, und ein Pokal steigt heraus. Im Demo-Modus (Datum-Simulation an) zeigt ein Tippen auf die Kiste die Öffnung als Vorschau.

## Trophäenschrank (`schrank.js`)

12 Pokale auf 3 Regalen: erste Schritte (erste Lektion, 100 XP, Serien, Tagesziel), Können (Kapitel gemeistert, 3 Sterne, sichere Fragen) und große Pokale (Probeklausuren, Schatz pro Fach). Am Anfang ist der Schrank grau, staubig und voller Spinnweben. Mit jedem Pokal wird er sauberer, die Netze verschwinden und die Spinne zieht aus. Mit allen Pokalen glänzt er. Gewonnene Pokale bleiben gespeichert (`nachteule.trophaeen`). Im Demo-Menü kann man den Schrank in 5 Stufen durchschalten.

## Frage melden & Erklärungen

Nach jeder Antwort steht die Erklärung als „💡 Warum?“. Auch in der Auswertung der Probeklausur steht sie bei falschen Antworten. Mit „🚩 Frage melden“ wählt man einen Grund (Antwort stimmt nicht, unklar, Tippfehler, anderes) und schreibt optional einen Kommentar. Die gemeldeten Fragen stehen unter „Lernen“ und lassen sich als Text teilen. So kann Claude sie gezielt korrigieren.

## Präsentations-Modus mit Arthurs Tutorial (`praesentation.js`)

Im Demo-Menü: **🎬 Präsentations-Modus starten**. Die App sichert den echten Stand (alle `nachteule.*`-Einträge), stellt das Datum auf den 11.12.2026 und lädt einen Beispiel-Stand: BWL Kapitel 1–7 geschafft, Serie 9 🔥, Probeklausur 2,3, Schrank halb aufgeräumt. Dann erklärt Arthur die App in 14 Schritten. Ein Lichtkegel zeigt auf den jeweiligen Bereich, und die Fachseite mit Waldkarte öffnet sich von selbst. Das Tutorial läuft automatisch (Lesezeit nach Textlänge), lässt sich pausieren, vor- und zurückspulen und auch mit Pfeiltasten bzw. Presenter steuern. **⏹ Präsentation beenden** stellt den echten Stand wieder her.

## Fragen-Runde 2

`werkzeuge/fragen_runde2.py` hat pro BWL-Kapitel 9 und pro Finance-Lecture 11 Fragen ergänzt (BWL 241, Finance 198 Fragen). `quiz_bauen.py` mischt die Antwortreihenfolge fest pro Frage.

## 3 Level pro Kapitel

Jedes Kapitel hat drei Level (BWL: 30 Level / 90 Sterne, Finance: 27 Level / 81 Sterne):

| Level | Fragen | Mix |
|---|---|---|
| 🌱 1 · Grundlagen | 6 | 3 Auswahl, 2 Wahr/Falsch, 1 Lücke |
| 🌿 2 · Anwenden | 8 | 4 Auswahl, 2 Wahr/Falsch, 1 Lücke, 1 Freitext |
| 🌳 3 · Meistern | 10 | 5 Auswahl, 2 Wahr/Falsch, 1 Lücke, 2 Freitext |

Level 2 und 3 werden erst frei, wenn das Level davor geschafft ist (🔒). Kapitel sind frei wählbar. Neue und schwache Fragen kommen zuerst. Alter Fortschritt (ein Level pro Kapitel) zählt als Level 1. Nach einem Level führt „▶ Weiter zu Level …“ direkt zum nächsten.

## Klausur-Ampel, Probeklausur, Lern-Kalender (`fortschritt.js`)

- **Klausur-Ampel 🟢🟡🔴:** Auf jeder Fach-Karte und oben auf der Fach-Seite. Bereitschaft = halb „wie viel Stoff durch“, halb „wie sicher“ (Gedächtnis-Kästchen). Die **Prognose** rechnet dein Tempo der letzten 7 Tage bis zum Klausurtag hoch (Annahme: durchgearbeiteter Stoff erreicht mit Wiederholungen etwa 70 % Sicherheit). Ab 75 % grün, ab 50 % gelb.
- **🦉 Heute dran:** konkrete Empfehlung (erst fällige Fragen, sonst die nächsten Lektionen, verteilt auf die Tage bis zur Klausur mit 2 Tagen Puffer). Antippen startet sie direkt.
- **⏱️ Probeklausur:** 20 Fragen aus allen Kapiteln, 15 Minuten, ohne Rückmeldung zwischendurch. Am Ende Note (1,0–5,0), Auswertung pro Kapitel mit 📖-Link zum Lernzettel und Liste der falschen Antworten. Falsche Fragen landen in der Wiederholung. Beste Note wird gespeichert.
- **📅 Lern-Kalender:** Wärmebild der letzten 12 Wochen (je grüner, desto mehr XP). Tippen auf ein Kästchen zeigt den Tag. Für die Präsentation: Demo → „Beispiel-Lernverlauf einfüllen“.
- **Eulen-Reaktionen:** Die Eule aus der Morgennachricht freut sich, macht bei 3/5/7 richtigen in Folge einen Salto, schaut traurig bei Fehlern und reagiert am Ende auf Sterne bzw. Note.

## BWL-Quiz (`quiz/bwl.json`)

Lernpfad mit 10 Kapiteln. Jede Lektion hat 8 gemischte Fragen: Auswahl, Wahr/Falsch, Lücke und eine eigene Antwort (Freitext mit Musterantwort und Stichwort-Check). Falsche Fragen kommen am Ende nochmal, es gibt XP und bis zu 3 Sterne.

- Auswahl-Fragen kommen aus den Kapitel-Quizzen im Vault.
- Wahr/Falsch, Lücke und Freitext stehen in `werkzeuge/bwl_quiz_extra.json`. Dort kannst du eigene Fragen ergänzen.
- Danach neu bauen und hochladen:

```bash
python3 werkzeuge/quiz_bauen.py
```

### Lernprinzip wie Duolingo

- **Gedächtnis pro Frage:** Jede Frage liegt in einem Kästchen von 0 bis 5. Richtig → ein Kästchen höher, und sie kommt erst später wieder: nach 1, 2, 4, 7, dann 14 Tagen. Falsch → zurück auf 0, sie kommt noch am selben Tag wieder.
- **„🔁 Jetzt wiederholen“:** fällige Fragen aus allen Kapiteln, die schwächsten zuerst.
- **Tagesziel:** 10, 20, 30 oder 50 XP, umschalten mit Tippen. Erreicht = Lerntag, zählt für die Serie (auch an freien Tagen).
- **Stärke pro Kapitel:** Balken „… % sicher“ im Lernpfad. Lektionen nehmen zuerst neue und schwache Fragen.
- **Demo:** Mit der Datum-Simulation einen Tag weiterspringen, dann sieht man die fälligen Wiederholungen.

## Lokal testen

Am einfachsten: **Doppelklick auf `Nachteule starten.command`**. Es öffnet sich ein Terminal-Fenster und der Browser mit der App. Fenster offen lassen, zum Beenden schließen.

`index.html` nicht direkt per Doppelklick öffnen (dann lädt der Lernplan nicht). Alternativ im Ordner:

```bash
python3 -m http.server 8000
```

Dann im Browser `http://localhost:8000` öffnen.

## Änderungen hochladen

Im Ordner im Terminal:

```bash
git add -A && git commit -m "Lernplan aktualisiert" && git push
```

Nach 1–2 Minuten ist die neue Version online. Vorher in `sw.js` die Cache-Version hochzählen.

## Aufs iPhone bringen (kostenlos über GitHub Pages)

1. Auf github.com ein Konto anlegen (falls noch keins da ist).
2. Oben rechts **+ → New repository**, Name z. B. `nachteule`, **Public**, erstellen.
3. Auf der Repo-Seite **„uploading an existing file“** anklicken und **alle Dateien inkl. Ordner `icons`** hineinziehen → **Commit changes**.
4. **Settings → Pages** → bei „Branch“ `main` und `/ (root)` wählen → **Save**.
5. Nach 1–2 Minuten ist die App erreichbar unter `https://DEIN-NAME.github.io/nachteule/`.
6. Auf dem iPhone diesen Link in **Safari** öffnen → **Teilen-Symbol** → **„Zum Home-Bildschirm“** → **Hinzufügen**.
7. App einmal mit Internet öffnen. Danach läuft sie auch im Flugmodus.

## Tipps für die Live-Demo (3 Minuten)

1. Vorher: App einmal öffnen, dann **Flugmodus an** – zeigt, dass alles offline läuft.
2. Startbildschirm: Eule + Morgennachricht vorlesen.
3. Tagesaufgabe abhaken → Eule hüpft, Serie steigt.
4. Quiz: einmal falsch tippen (Erklärung erscheint), „Nochmal“, dann richtig.
5. Runterscrollen: Countdowns, Spruch antippen, Woche.
6. „Erinnerung aktivieren“ → Push-Vorschau zeigen.
7. Oben **Demo** → „Datum simulieren“ an → mit **›** einen Tag weiter: neues Thema, Quiz fragt jetzt das Thema von gestern ab.
8. Vor der Demo ggf. **Demo → Fortschritt zurücksetzen**.

## Ausblick (nicht gebaut)

- Offline-Karteikarten mit Anki-Wiederholungsprinzip (Spaced Repetition) direkt in der App.
- Echte Push-Benachrichtigungen jeden Morgen (braucht einen kleinen Server).
