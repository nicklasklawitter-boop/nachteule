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

## BWL-Quiz (`quiz/bwl.json`)

Lernpfad mit 10 Kapiteln. Jede Lektion hat 8 gemischte Fragen: Auswahl, Wahr/Falsch, Lücke und eine eigene Antwort (Freitext mit Musterantwort und Stichwort-Check). Falsche Fragen kommen am Ende nochmal, es gibt XP und bis zu 3 Sterne.

- Auswahl-Fragen kommen aus den Kapitel-Quizzen im Vault.
- Wahr/Falsch, Lücke und Freitext stehen in `werkzeuge/bwl_quiz_extra.json`. Dort kannst du eigene Fragen ergänzen.
- Danach neu bauen und hochladen:

```bash
python3 werkzeuge/quiz_bauen.py
```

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
