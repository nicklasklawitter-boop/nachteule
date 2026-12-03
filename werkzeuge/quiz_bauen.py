"""Baut quiz/bwl.json: Multiple-Choice aus den Vault-Kapitel-Quizzen + eigene Fragen aus bwl_quiz_extra.json.

Aufruf (im Ordner Nachteule-App):
    python3 werkzeuge/quiz_bauen.py
Danach Versionsnummer in sw.js und app.js hochzählen und hochladen.
"""
import hashlib
import json
import os
import sys

HIER = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HIER)
from vault_quiz import lade_kapitel  # noqa: E402

ORDNER = os.path.join(HIER, "..")
TITEL = {
    1: "Einige Appetithäppchen", 2: "Fragen und Modelle", 3: "Planung", 4: "Absatz",
    5: "Produktion", 6: "Information & Motivation", 7: "Organisation",
    8: "Unternehmenstypen & Finanzierung", 9: "Rechnungswesen", 10: "Steuern",
}
extra = json.load(open(os.path.join(HIER, "bwl_quiz_extra.json"), encoding="utf-8"))

kapitel = []
for nr in range(1, 11):
    fragen = lade_kapitel(nr) + extra.get(str(nr), [])
    for f in fragen:
        if f["typ"] == "auswahl":
            assert 0 <= f["richtig"] < len(f["optionen"]), f
        elif f["typ"] == "wahrfalsch":
            assert isinstance(f["richtig"], bool), f
        elif f["typ"] == "luecke":
            assert "___" in f["satz"] and f["antworten"], f
        elif f["typ"] == "freitext":
            assert f["musterantwort"] and f["stichworte"], f
        else:
            raise ValueError(f)
        # Feste ID aus dem Fragetext: bleibt gleich, auch wenn sich die Reihenfolge ändert
        text = f.get("frage") or f.get("aussage") or f.get("satz")
        f["id"] = f"bwl{nr}-" + hashlib.sha1(text.encode("utf-8")).hexdigest()[:8]
    ids = [f["id"] for f in fragen]
    assert len(ids) == len(set(ids)), f"Doppelte Frage in Kapitel {nr}"
    kapitel.append({"nr": nr, "titel": TITEL[nr], "notiz": f"bwl-{nr}", "fragen": fragen})

os.makedirs(os.path.join(ORDNER, "quiz"), exist_ok=True)
with open(os.path.join(ORDNER, "quiz", "bwl.json"), "w", encoding="utf-8") as f:
    json.dump({"fach": "BWL", "kapitel": kapitel}, f, ensure_ascii=False, indent=1)
    f.write("\n")
for k in kapitel:
    typen = {}
    for q in k["fragen"]:
        typen[q["typ"]] = typen.get(q["typ"], 0) + 1
    print(f"Kapitel {k['nr']:>2}: {len(k['fragen'])} Fragen", typen)
