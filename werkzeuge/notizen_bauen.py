"""Holt die BWL-Notizen aus dem Obsidian-Vault in die App (notizen/bwl.json).

Aufruf (im Ordner Nachteule-App):
    python3 werkzeuge/notizen_bauen.py

Danach in sw.js und app.js die Versionsnummer hochzählen und hochladen.
Das Skript trägt außerdem bei jedem BWL-Tag in lernplan.json ein, welche Notizen passen.
"""
import html
import json
import os
import re
import sys

VAULT = os.path.expanduser(
    "~/Library/Mobile Documents/com~apple~CloudDocs/Nicklas Claude und UnI/Notion – Studium"
)
if len(sys.argv) > 1:
    VAULT = sys.argv[1]
ORDNER = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")


def notion(page_id):
    return "https://www.notion.so/" + page_id.replace("-", "")


BWL_UEBERSICHT = notion("41427643-2ef0-8157-a443-ca4667904b04")
NOTION = {
    2: notion("41427643-2ef0-81d5-a7a8-decd5c20970d"),
    4: notion("41427643-2ef0-8177-9e8f-fc8585aaa62d"),
    5: notion("41427643-2ef0-8101-afe5-f21dcf048cc3"),
    6: notion("41427643-2ef0-814a-a4e6-d56f085fdfa6"),
    7: notion("41427643-2ef0-8176-afd4-e954b0fb5df5"),
    8: notion("41427643-2ef0-81db-996c-f665bf1af896"),
    9: notion("41b27643-2ef0-811f-86ec-f9474abda939"),
    10: notion("41b27643-2ef0-81cf-b608-fc10597083eb"),
    "glossar": notion("42827643-2ef0-81d5-982d-eb01e570438e"),
}


# ---------- kleines Markdown → HTML ----------
def inline(text):
    text = re.sub(r"!\[\[[^\]]*\]\]", "", text)  # eingebettete Dateien weglassen
    text = re.sub(r"\[\[([^\]|]+)\|([^\]]+)\]\]", r"\2", text)  # [[Ziel|Name]] → Name
    text = re.sub(r"\[\[([^\]]+)\]\]", r"\1", text)  # [[Ziel]] → Ziel
    text = html.escape(text, quote=False)
    text = re.sub(r"`([^`]+)`", r"<code>\1</code>", text)
    text = re.sub(r"\*\*(.+?)\*\*", r"<b>\1</b>", text)
    text = re.sub(r"(?<![\w*])\*(?!\s)(.+?)(?<!\s)\*(?![\w*])", r"<i>\1</i>", text)
    return text


LISTE = re.compile(r"^(\s*)([-*]|\d+\.)\s+(.*)$")


def einrueckung(s):
    return len(s.replace("\t", "    "))


def bloecke(zeilen):
    out = []
    i = 0
    absatz = []

    def absatz_ende():
        if absatz:
            out.append("<p>" + inline(" ".join(absatz)) + "</p>")
            absatz.clear()

    while i < len(zeilen):
        z = zeilen[i]
        s = z.strip()
        if not s:
            absatz_ende()
            i += 1
            continue
        # Überschriften
        m = re.match(r"^(#{2,6})\s+(.*)", s)
        if m:
            absatz_ende()
            ebene = min(len(m.group(1)) + 1, 6)
            out.append(f"<h{ebene}>{inline(m.group(2))}</h{ebene}>")
            i += 1
            continue
        if re.fullmatch(r"-{3,}|\*{3,}", s):
            absatz_ende()
            out.append("<hr>")
            i += 1
            continue
        # Callout oder Zitat
        if s.startswith(">"):
            absatz_ende()
            innen = []
            while i < len(zeilen) and zeilen[i].strip().startswith(">"):
                innen.append(re.sub(r"^\s*>\s?", "", zeilen[i]))
                i += 1
            kopf = re.match(r"^\[!(\w+)\][-+]?\s*(.*)", innen[0]) if innen else None
            if kopf:
                art, titel = kopf.group(1).lower(), kopf.group(2)
                rumpf = bloecke(innen[1:])
                t = f'<div class="callout-titel">{inline(titel)}</div>' if titel else ""
                out.append(f'<div class="callout callout-{art}">{t}{rumpf}</div>')
            else:
                out.append(f'<div class="callout">{bloecke(innen)}</div>')
            continue
        # Tabelle
        if s.startswith("|"):
            absatz_ende()
            reihen = []
            while i < len(zeilen) and zeilen[i].strip().startswith("|"):
                reihen.append(zeilen[i].strip())
                i += 1
            zellen = [[c.strip() for c in r.strip("|").split("|")] for r in reihen]
            zellen = [r for r in zellen if not all(re.fullmatch(r":?-{2,}:?", c or "--") for c in r)]
            if zellen:
                kopf, rest = zellen[0], zellen[1:]
                t = "<thead><tr>" + "".join(f"<th>{inline(c)}</th>" for c in kopf) + "</tr></thead><tbody>"
                for r in rest:
                    t += "<tr>" + "".join(f"<td>{inline(c)}</td>" for c in r) + "</tr>"
                out.append('<div class="tabelle"><table>' + t + "</tbody></table></div>")
            continue
        # Listen (auch verschachtelt)
        if LISTE.match(z):
            absatz_ende()
            stapel = []  # [einrückung, tag]
            while i < len(zeilen):
                z = zeilen[i]
                m = LISTE.match(z)
                if not m:
                    # eingerückte Fortsetzungszeile gehört zum letzten Punkt
                    if z.strip() and stapel and einrueckung(re.match(r"^\s*", z).group(0)) > stapel[-1][0]:
                        out.append(" " + inline(z.strip()))
                        i += 1
                        continue
                    break
                ebene = einrueckung(m.group(1))
                tag = "ol" if m.group(2)[0].isdigit() else "ul"
                while stapel and stapel[-1][0] > ebene:
                    out.append(f"</li></{stapel.pop()[1]}>")
                if stapel and stapel[-1][0] == ebene:
                    if stapel[-1][1] == tag:
                        out.append("</li>")
                    else:
                        out.append(f"</li></{stapel.pop()[1]}>")
                if not stapel or stapel[-1][0] < ebene:
                    out.append(f"<{tag}>")
                    stapel.append([ebene, tag])
                out.append("<li>" + inline(m.group(3)))
                i += 1
            while stapel:
                out.append(f"</li></{stapel.pop()[1]}>")
            continue
        absatz.append(s)
        i += 1
    absatz_ende()
    return "".join(out)


def latex_lesbar(formel):
    """Einfache LaTeX-Formeln in lesbaren Text umwandeln (die App hat keinen Formel-Renderer)."""
    ersatz = [(r"\tilde U", "Ũ"), (r"\cdot", "·"), (r"\le", "≤"), (r"\ge", "≥"), (r"\times", "×")]
    for alt, neu in ersatz:
        formel = formel.replace(alt, neu)
    formel = re.sub(r"\\sqrt\{([^}]*)\}", r"√(\1)", formel)
    formel = re.sub(r"_\{?([0-9])\}?", lambda m: "₀₁₂₃₄₅₆₇₈₉"[int(m.group(1))], formel)
    return formel.replace("{", "").replace("}", "").strip()


def aufraeumen(text):
    # $$ … $$ (Formelblock) → eigene Zeile mit lesbarer Formel
    text = re.sub(r"\$\$\s*(.*?)\s*\$\$", lambda m: "`" + latex_lesbar(m.group(1)) + "`", text, flags=re.S)
    text = re.sub(r"^---\n.*?\n---\n", "", text, count=1, flags=re.S)  # Kopfdaten
    zeilen = text.split("\n")
    titel = ""
    rein = []
    ueberspringen = False
    for z in zeilen:
        s = z.strip()
        if not titel and s.startswith("# "):
            titel = s[2:].strip()
            continue
        # Abschnitt „Material“ (PDF-Verweise) gibt es in der App nicht
        if re.match(r"^#{2,}\s.*Material", s):
            ueberspringen = True
            continue
        if ueberspringen == "callout":
            if s.startswith(">"):
                continue
            ueberspringen = False
        elif ueberspringen:
            if re.match(r"^#{1,}\s", s):
                ueberspringen = False
            else:
                continue
        if re.match(r"^>\s*\[!\w+\].*Material", s):
            ueberspringen = "callout"
            continue
        if "Zurück:" in s or s.startswith("→ Weiter zum"):
            continue
        if re.fullmatch(r"!?\[\[[^\]]+\.(pdf|png|jpe?g)\]\]", s):
            continue
        rein.append(z)
    return titel, "\n".join(rein)


def lade(pfad):
    with open(pfad, encoding="utf-8") as f:
        return aufraeumen(f.read())


notizen = []
vl = os.path.join(VAULT, "Vorlesungsnotizen")
for nr in range(1, 11):
    datei = next(f for f in os.listdir(vl) if f.startswith(f"BWL · Kapitel {nr} – "))
    titel, md = lade(os.path.join(vl, datei))
    notizen.append({
        "id": f"bwl-{nr}",
        "kurz": f"Kap. {nr}",
        "titel": titel.replace("BWL · ", ""),
        "notion": NOTION.get(nr, BWL_UEBERSICHT),
        "html": bloecke(md.split("\n")),
    })
titel, md = lade(os.path.join(VAULT, "Fächer", "Einführung in die BWL", "BWL Klausur-Glossar.md"))
notizen.append({
    "id": "bwl-glossar",
    "kurz": "Glossar",
    "titel": "Klausur-Glossar",
    "notion": NOTION["glossar"],
    "html": bloecke(md.split("\n")),
})

os.makedirs(os.path.join(ORDNER, "notizen"), exist_ok=True)
with open(os.path.join(ORDNER, "notizen", "bwl.json"), "w", encoding="utf-8") as f:
    json.dump({"fach": "BWL", "notizen": notizen}, f, ensure_ascii=False, indent=1)
    f.write("\n")

# ---------- Investition & Finanzierung (Finance-Lectures) ----------
FIN_NOTION = {
    1: notion("41427643-2ef0-81c8-9b02-f8739193e7ed"), 2: notion("41427643-2ef0-81c9-8c72-fcc564bcfbb4"),
    3: notion("41427643-2ef0-817d-be67-fdaec60868de"), 4: notion("41427643-2ef0-810b-be1c-d81cd2e41739"),
    5: notion("41427643-2ef0-81c6-a9d5-ffe87a21508d"), 6: notion("41b27643-2ef0-81a3-9283-d797d452b521"),
    7: notion("41b27643-2ef0-815b-a889-e82b0e35ed6d"), 8: notion("42327643-2ef0-8154-b6f5-eda6318c9bc6"),
    9: notion("42927643-2ef0-8149-bc3e-c8bb3374800b"),
}
fin = []
for nr in sorted(FIN_NOTION):
    datei = next(f for f in os.listdir(vl) if f.startswith(f"Finance · Lecture {nr} – "))
    titel, md = lade(os.path.join(vl, datei))
    fin.append({
        "id": f"fin-{nr}",
        "kurz": f"L {nr}",
        "titel": titel.replace("Finance · ", ""),
        "notion": FIN_NOTION[nr],
        "html": bloecke(md.split("\n")),
    })
with open(os.path.join(ORDNER, "notizen", "finance.json"), "w", encoding="utf-8") as f:
    json.dump({"fach": "fin", "notizen": fin}, f, ensure_ascii=False, indent=1)
    f.write("\n")
notizen += fin

# Lernplan: passende Notizen zu jedem BWL- und Finance-Tag
plan_pfad = os.path.join(ORDNER, "lernplan.json")
plan = json.load(open(plan_pfad, encoding="utf-8"))
for tag in plan["tage"]:
    if tag["fach"] == "Investition und Finanzierung":
        m = re.search(r"Lecture (\d+)(?:\s*[–-]\s*(\d+))?", tag["thema"])
        if m:
            von, bis = int(m.group(1)), int(m.group(2) or m.group(1))
            tag["notizen"] = [f"fin-{n}" for n in range(von, bis + 1)]
        else:
            tag["notizen"] = [n["id"] for n in fin]  # Wiederholungstage: alle Lectures
        continue
    if tag["fach"] != "BWL":
        continue
    m = re.search(r"Kapitel (\d+)(?:\s*[–-]\s*(\d+))?", tag["thema"])
    if m:
        von = int(m.group(1))
        bis = int(m.group(2) or von)
        tag["notizen"] = [f"bwl-{n}" for n in range(von, bis + 1)]
    else:
        tag["notizen"] = ["bwl-glossar"]
with open(plan_pfad, "w", encoding="utf-8") as f:
    json.dump(plan, f, ensure_ascii=False, indent=2)
    f.write("\n")

for n in notizen:
    print(n["id"], n["titel"], len(n["html"]), "Zeichen")
