"""Baut die Quiz-Dateien für alle Fächer.

- quiz/bwl.json:     Auswahl-Fragen aus den Vault-Kapitel-Quizzen + eigene Fragen aus bwl_quiz_extra.json
- quiz/finance.json: alle Fragen aus finance_quiz.json

Aufruf (im Ordner Nachteule-App):
    python3 werkzeuge/quiz_bauen.py
Danach Versionsnummer in sw.js und app.js hochzählen und hochladen.
"""
import hashlib
import json
import os
import random
import sys

HIER = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HIER)
from vault_quiz import lade_kapitel  # noqa: E402

ORDNER = os.path.join(HIER, "..")


def lade(datei):
    return json.load(open(os.path.join(HIER, datei), encoding="utf-8"))


def pruefen_und_ids(fragen, praefix):
    for f in fragen:
        typ = f["typ"]
        if typ == "auswahl":
            assert 0 <= f["richtig"] < len(f["optionen"]), f
        elif typ == "wahrfalsch":
            assert isinstance(f["richtig"], bool), f
        elif typ == "luecke":
            assert "___" in f["satz"] and f["antworten"], f
        elif typ == "freitext":
            assert f["musterantwort"] and f["stichworte"], f
            if "stichwort_namen" in f:
                assert len(f["stichwort_namen"]) == len(f["stichworte"]), f
        else:
            raise ValueError(f)
        # Feste ID aus dem Fragetext: bleibt gleich, auch wenn sich die Reihenfolge ändert
        text = f.get("frage") or f.get("aussage") or f.get("satz")
        f["id"] = praefix + "-" + hashlib.sha1(text.encode("utf-8")).hexdigest()[:8]
    # Antwortreihenfolge mischen (fest pro Frage, damit die richtige Antwort nicht immer an derselben Stelle steht)
    for f in fragen:
        if f["typ"] == "auswahl":
            reihen = list(range(len(f["optionen"])))
            random.Random(f["id"]).shuffle(reihen)
            richtig_text = f["optionen"][f["richtig"]]
            f["optionen"] = [f["optionen"][i] for i in reihen]
            f["richtig"] = f["optionen"].index(richtig_text)
    ids = [f["id"] for f in fragen]
    assert len(ids) == len(set(ids)), f"Doppelte Frage bei {praefix}"
    for typ, mindestens in {"auswahl": 4, "wahrfalsch": 2, "luecke": 1, "freitext": 1}.items():
        assert sum(f["typ"] == typ for f in fragen) >= mindestens, f"{praefix}: zu wenig {typ}"
    return fragen


FAECHER = {
    "bwl": {
        "name": "BWL",
        "titel": {
            1: "Einige Appetithäppchen", 2: "Fragen und Modelle", 3: "Planung", 4: "Absatz",
            5: "Produktion", 6: "Information & Motivation", 7: "Organisation",
            8: "Unternehmenstypen & Finanzierung", 9: "Rechnungswesen", 10: "Steuern",
        },
        "fragen": lambda nr: lade_kapitel(nr) + lade("bwl_quiz_extra.json").get(str(nr), []),
        "praefix": lambda nr: f"bwl{nr}",
        "kurz": "Kap.",
    },
    "fin": {
        "name": "Investition & Finanzierung",
        "titel": {
            1: "Corporation & Financial Markets", 2: "Law of One Price", 3: "Time Value of Money",
            4: "Interest Rates", 5: "Valuing Bonds", 6: "Basics of Investments I",
            7: "Basics of Investments II", 8: "Basics of Investments III", 9: "Investment Decision Rules",
        },
        "fragen": lambda nr: lade("finance_quiz.json").get(str(nr), []),
        "praefix": lambda nr: f"fin{nr}",
        "kurz": "Lecture",
    },
}
DATEI = {"bwl": "bwl.json", "fin": "finance.json"}

os.makedirs(os.path.join(ORDNER, "quiz"), exist_ok=True)
for fach, cfg in FAECHER.items():
    kapitel = []
    for nr, titel in cfg["titel"].items():
        fragen = pruefen_und_ids(cfg["fragen"](nr), cfg["praefix"](nr))
        kapitel.append({"nr": nr, "titel": titel, "notiz": f"{fach}-{nr}", "fragen": fragen})
    with open(os.path.join(ORDNER, "quiz", DATEI[fach]), "w", encoding="utf-8") as f:
        json.dump({"fach": fach, "name": cfg["name"], "kurz": cfg["kurz"], "kapitel": kapitel}, f, ensure_ascii=False, indent=1)
        f.write("\n")
    gesamt = sum(len(k["fragen"]) for k in kapitel)
    print(f"{cfg['name']}: {len(kapitel)} Kapitel, {gesamt} Fragen")
