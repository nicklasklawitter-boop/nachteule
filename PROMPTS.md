# Verwendete Prompts – „Nachteule“

Werkzeug: Claude Code (Claude Desktop-App), Modell Claude Opus 5.5, Dezember 2026.

## Prompt 1 – Auftrag

> Baue mir einen Prototyp: „Nachteule“, eine Lern-Erinnerungs-Web-App für mein Studium (Wirtschaftsinformatik, Uni Münster, 1. Semester). Sie soll als PWA auf dem iPhone-Home-Bildschirm installierbar sein und offline laufen.
>
> ZWECK
> Jeden Morgen erinnert mich die Eule daran, was ich heute lernen muss, fragt Stoff vom Vortag ab und motiviert mich bis zur Klausur.
>
> FUNKTIONEN (alle in der Demo sichtbar)
> 1. Morgennachricht als Startbildschirm, als Sprechblase der Eule, z. B.:
>    „Guten Morgen, raus aus den Federn! Heute steht an: [Thema]. Noch [X] Tage bis zur Klausur in [Fach]. Du schaffst das, viel Erfolg beim Lernen!“
> 2. Quizfrage zum Thema vom VORTAG (Wiederholung, nicht zum heutigen, noch ungelernten Thema). Multiple Choice mit Feedback richtig/falsch und kurzer Erklärung.
> 3. Tagesaufgabe abhaken + Streak (Serie in Tagen), gespeichert in localStorage.
> 4. Button „Zu deinen Notizen“ öffnet den Link zur passenden Notion-Seite des heutigen Themas.
> 5. Countdown in Tagen bis zu jeder Klausur:
>    - BWL: 18.12.2026, 16:30
>    - Informatik I: 06.02.2027
>    - Investition und Finanzierung: 17.02.2027, 08:00
>    - Analysis + Lineare Algebra: 24.02.2027, 08:00
> 6. Wechselnde Motivationssprüche.
> 7. Kleine Wochenübersicht: was an den nächsten Tagen ansteht.
> 8. Button „Erinnerung aktivieren“: Push-Benachrichtigung jeden Morgen nur angedeutet (Hinweis, dass das in der fertigen Version per Push kommt). Kein Server, kein Backend.
>
> DATEN
> Lernplan als JSON-Datei (lernplan.json), pro Tag: Datum, Fach, Thema, Notion-Link, Quizfrage (Frage, Antwortoptionen, richtige Antwort, Erklärung). Lege 10 Beispieltage ab heute mit Platzhalter-Links an, die ich später ersetze. Für die Demo: ein Schalter, mit dem ich ein Datum simulieren kann.
>
> DESIGN
> - Grundfarbe dunkles Marineblau (Nacht-Stimmung), Nachrichten in weißen Sprechblasen
> - Freundlich und etwas verspielt im Stil von Lern-Apps, aber übersichtlich, mobil zuerst
> - Maskottchen und App-Icon: eine eigene Eule (KEINE Kopie eines bekannten Maskottchens): verspielt, braunes Gesicht, schwarz-weiß fast karierter Körper, gelber Schnabel. Als SVG zeichnen, auch als App-Icon im Manifest.
> - App-Name: „Nachteule“
>
> TECHNIK
> Einfaches HTML/CSS/JavaScript ohne Build-Schritt, mit manifest.json und Service Worker (offline, installierbar). Klein, stabil, schnell verständlich.
>
> VORGEHEN
> - Zeig mir zuerst 2–3 Layout-Varianten zur Auswahl, bevor du die gewählte baust.
> - Es ist für eine 3-minütige Live-Demo in meiner Abschlusspräsentation – stabil und ohne Internet vorführbar.
> - Sag mir am Ende, wie ich die App aufs iPhone bekomme (z. B. kostenlos hosten über GitHub Pages).
> - Schreib am Ende alle Prompts auf, die ich verwendet habe, damit ich sie in der Präsentation angeben kann.
>
> NICHT BAUEN (nur als Ausblick in der Präsentation erwähnen)
> Offline-Karteikarten mit Anki-Wiederholungsprinzip direkt in der App.

**Ergebnis:** Claude zeigte drei Layout-Skizzen: A Chat-Verlauf, B Karten-Übersicht, C Reiter unten.

## Prompt 2 – Auswahl

> B Karten-Übersicht

**Ergebnis:** Fertige PWA mit allen 8 Funktionen, Lernplan mit 10 Beispieltagen (plus Vortag für das erste Quiz), eigener Eule als SVG und App-Icon. Getestet: Funktionen, Datum-Simulation und Offline-Betrieb.

## Prompt 3 – App mit Leben füllen

> okay habe ja jetzt eine demo aber wie fülle ich die app mit leben dass sie wirklich individuell genutzt werden könnte
> → Antwort: „Ja, echter Lernplan“

**Ergebnis:** Echter Lernplan 02.–18.12. bis zur BWL-Klausur. Die Quizfragen kommen aus den eigenen Kapitel-Quizzen im Obsidian-Vault, die Notion-Links führen zu den echten Notizseiten.

## Prompt 4 – Bis Februar planen

> Ja, bis Februar planen

**Ergebnis:** Der Plan reicht jetzt bis 24.02.2027 (78 Tage): Informatik I, Investition & Finanzierung und Mathe, freie Tage über die Feiertage. Freie Tage unterbrechen die Serie nicht mehr.

## Prompt 5 – Zitat des Tages

> packe zu jeder täglichen push um 7 uhr morgens noch einen motivationsspruch fürs leben den tag oder was auch immer von einer berühmten person oder charakter aus einem film

**Ergebnis:** 23 Zitate von berühmten Personen und Filmfiguren (z. B. Yoda, Dumbledore, Gandalf, Goethe, Marie Curie). Jeden Tag kommt eins in der 7-Uhr-Push-Vorschau und auf der Spruch-Karte, mit Name und Film. Tippen zeigt das nächste.

## Prompt 6 – Notizen in die App

> packe auch links zu den themen um auf notion zu kommen oder lade einen kleinen teil oder den bwl teil zumindest hoch damit man ihn in der app hat

**Ergebnis:** In der Wochenübersicht führt jedes Thema per Tippen zu Notion. Alle 10 BWL-Kapitel und das Klausur-Glossar sind in der App lesbar, auch offline: über „📖 Notizen hier in der App lesen“ am passenden Tag oder über die Liste „📚 BWL-Notizen“.

## Prompt 7 – Quiz wie Duolingo

> wichtig wäre, dass man natürlich auch quizze wie bei duolingo auf der app hat wir machen das als demo dann mal für bwl das da quizze sind für kapitel 1-10 wo man längere antworten geben kann aber auch wahr falsch etc

**Ergebnis:** Lernpfad „🎯 BWL-Quiz“ mit 10 Kapiteln (151 Fragen). Jede Lektion hat 8 gemischte Fragen: Auswahl (aus den Vault-Quizzen), Wahr/Falsch, Lückentext und eine Freitext-Antwort. Bei der Freitext-Antwort prüft die App Stichworte, zeigt eine Musterantwort, und man bewertet sich selbst. Dazu Fortschrittsbalken, XP, Sterne, Wiederholung falscher Fragen und ein Link zu den passenden Notizen.

## Prompt 8 – Weiterdenken: Lernen unterwegs + KI

> okay müssen jetzt etwas weiter denken theoretisch hätte ich gern, dass man auch so mit der app lernen kann und es wie duolingo unterwegs zum lernen nutzen kann. Neben dieser funktion wäre auch gut, wenn eine art KI da drin stecken würde, die direkt lernzettel, vorlesungen etc für einen zusammenfassen kann und diese dann für den lernfortschritt berücksichtigt

**Ergebnis:** Konzept mit drei Bausteinen (Lernen unterwegs, KI-Zusammenfasser, Lernfortschritt) und drei Wegen für die KI (eigener Schlüssel, eigener Server, KI vorab). Die KI ist bewusst erst Ausblick.

## Prompt 9 – Duolingo-Lernprinzip

> okay lassen wir das mit der KI erstmal brauchen aber noch dasDuolingo Lernprinzip

**Ergebnis:** Verteilte Wiederholung (Gedächtnis pro Frage, Abstände 1/2/4/7/14 Tage), Knopf „Jetzt wiederholen“ mit fälligen Fragen aus allen Kapiteln, Tagesziel in XP (zählt für die Serie), Stärke pro Kapitel, Lektionen bevorzugen neue und schwache Fragen.

## Prompt 10 – Finance + Fächer-Dashboard

> okay packe jetzt auch noch finance dazu also die zusammenfassungen und lernzettel etc selbe prinzip aber man muss die wahl haben was man lernen möchte also vllt auf der hauptseite die fächer wie ein dashboard und dann kommt man auf diesen pfad mit den sternen die anderen fächer also wi info und analysis kannst du direkt auch dazu packen musst es aber noch nicht mit irgendeinem inhalt füllen

**Ergebnis:** Fächer-Dashboard auf der Startseite (BWL, Investition & Finanzierung, Informatik I, Wirtschaftsinformatik, Analysis + LinA). Fach-Seite mit Lernpfad und Lernzetteln. Finance: 9 Lernzettel aus dem Vault + 101 Quizfragen (Auswahl, Wahr/Falsch, Lücke, Freitext). Wiederholen geht über alle Fächer oder pro Fach. Leere Fächer zeigen „Bald verfügbar“. App-Version 10.

## Prompt 11 – Ideen zum Abheben in der Demo

> du noch ne idee um mich mit der demo abzuheben ?
> mache 2 und 3 und prüfungsmodus sowie eulen reaktion rangliste aber nicht

**Ergebnis:** Klausur-Ampel mit Prognose und „Heute dran“-Empfehlung, Lern-Kalender als Wärmebild (mit Beispiel-Verlauf für die Präsi), Probeklausur (20 Fragen, 15 Minuten, Note, Auswertung pro Kapitel), Eule reagiert in Lektionen (Freude, Salto bei Serie, traurig, Jubel). Keine Rangliste. App-Version 11.

## Prompt 12 – 3 Level pro Kapitel

> der lernpfad ist ja relativ schnell gechafft sollen wir pro kapitel in bwl vllt 3 level machen ? also insgesamt 30 level und 90 sterne zum verdienen ?

**Ergebnis:** Pro Kapitel Level 1 Grundlagen (6 Fragen), Level 2 Anwenden (8), Level 3 Meistern (10). Schloss bis zum Level davor, Kapitel-Überschriften im Pfad, „Weiter zu Level …“-Knopf, Ampel und „Heute dran“ rechnen in Leveln. Gilt auch für Finance. App-Version 12.

## Prompt 13 – Mehr Fragen + Waldkarte mit Arthur

> Ja, mehr Fragen
> baue den pfad wie einen kleinen wald mit burgen seen flüssen bäumen dörfer berge etc also etwas spielersich aber minimalistisch und die nachteule läuft auf dem weg vllt nenne wir sie arthur oder so und am ende des pfades ist ein schatz oder sowas oder ne trophäe oder ne kiste die sich öffnet mit der trophäe drin

**Ergebnis:** Lernpfad als Waldkarte bei Nacht mit einer Landschaft pro Kapitel, Eule Arthur läuft auf dem Weg mit, Schatzkiste mit Pokal am Ende. Dazu 187 neue Fragen (BWL 241, Finance 198), Antworten gemischt. App-Version 13.

## Prompt 14 – Frage melden + Trophäenschrank

> 2. schonmal und einen trophäen schrank der gerade noch voll mit spinnennetzen ist und verstaubt wenn mehr pokale rein kommen, wird er immer aufgeräumter

**Ergebnis:** Erklärungen deutlicher („💡 Warum?“, auch in der Probeklausur), „🚩 Frage melden“ mit teilbarer Liste, Trophäenschrank mit 12 Pokalen, der vom verstaubten Spinnennetz-Schrank zum glänzenden Schrank wird. App-Version 15.

## Prompt 15 – Präsentations-Modus mit Arthur-Tutorial

> finde einen begrüßungsbildschirm eigentlich ne gute idee vllt integriert in den knopf präsentationsmodus wenn man ihn drückt, dann zeigt arthur ein tutorial wie die app zu bedienen ist dieses tutorial könnte ich dann abspielen um die app sich selbst erklären zu lassen und dann zeig ich die demo wenn der stand leicht fortgeschritten ist

**Ergebnis:** Knopf „Präsentations-Modus“: echten Stand sichern, Beispiel-Stand laden, Arthur erklärt die App in 14 Schritten mit Lichtkegel (automatisch abspielbar, Presenter-Steuerung), danach Live-Demo. „Präsentation beenden“ holt den echten Stand zurück. App-Version 16.
