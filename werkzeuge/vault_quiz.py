"""Liest die BWL-Kapitel-Quizze (Multiple Choice) aus dem Obsidian-Vault."""
import os, re

QUIZ_DIR = os.path.expanduser(
    "~/Library/Mobile Documents/com~apple~CloudDocs/Nicklas Claude und UnI/Notion – Studium/Kapitel-Quiz"
)


def sauber(t):
    t = re.sub(r"\[\[([^\]|]+)\|([^\]]+)\]\]", r"\2", t)
    t = re.sub(r"\[\[([^\]]+)\]\]", r"\1", t)
    return re.sub(r"\*+", "", t).strip()


def lade_kapitel(nr, quiz_dir=QUIZ_DIR):
    datei = next(f for f in os.listdir(quiz_dir) if f.startswith(f"BWL · Quiz Kapitel {nr} "))
    text = open(os.path.join(quiz_dir, datei), encoding="utf-8").read()
    fragen = []
    for blk in re.split(r"\n### ", text)[1:]:
        zeilen = blk.split("\n")
        frage = re.sub(r"^\d+\.\s*", "", zeilen[0]).strip()
        optionen = re.findall(r"- \[ \]\s+([a-d])\)\s*(.+)", blk)
        loesung = " ".join(z[1:].strip() for z in zeilen if z.startswith(">") and "[!success]" not in z)
        m = re.match(r"\*\*([a-d])\)\*\*\s*(.*)", loesung)
        if not optionen or not m:
            continue
        fragen.append({
            "typ": "auswahl",
            "frage": sauber(frage),
            "optionen": [sauber(o[1]) for o in optionen],
            "richtig": "abcd".index(m.group(1)),
            "erklaerung": sauber(m.group(2)),
        })
    return fragen
