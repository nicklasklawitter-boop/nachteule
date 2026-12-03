#!/bin/bash
# Doppelklick startet die Nachteule im Browser.
# Zum Beenden: dieses Terminal-Fenster schließen (oder ctrl + C).

cd "$(dirname "$0")"
PORT=8000

echo "🦉 Nachteule läuft auf http://localhost:$PORT"
echo "   Fenster offen lassen, solange du die App zeigst."
echo "   Zum Beenden: Fenster schließen."

# Browser kurz nach dem Serverstart öffnen
(sleep 1; open "http://localhost:$PORT") &

python3 -m http.server "$PORT"
