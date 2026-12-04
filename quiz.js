/* Nachteule – Lernen nach dem Duolingo-Prinzip, für mehrere Fächer
   - Startseite: Fächer-Dashboard. Tippen öffnet die Fach-Seite mit Lernpfad und Lernzetteln.
   - Lernpfad pro Fach, je Lektion 8 gemischte Fragen (Auswahl, Wahr/Falsch, Lücke, Freitext)
   - Gedächtnis pro Frage (Lernkarten-Kästchen 0–5): Richtig → Kästchen höher, später wiederholen.
     Falsch → zurück auf Kästchen 0, kommt bald wieder (Prinzip der verteilten Wiederholung).
   - „Wiederholen“: fällige Fragen aus allen Kapiteln, die schwächsten zuerst
   - Tagesziel in XP: erreicht → zählt als Lerntag für die Serie
   - Stärke pro Kapitel; Lektionen nehmen bevorzugt Fragen, die du noch nicht kannst
   Nutzt $, esc, lesen, schreiben, toast, eulenFreude, heute, plusTage, kurzDatum, zeigeAufgabe,
   zeigeWoche, leserOeffnen und notizMitId aus app.js. Alles bleibt im localStorage auf dem Gerät. */

const QUIZ_SPEICHER = {
  fortschritt: 'nachteule.quiz',        // { 'bwl-5-2': { sterne, beste } } = Fach-Kapitel-Level
  xp: 'nachteule.xp',                   // XP insgesamt
  xpTage: 'nachteule.xpTage',           // { 'JJJJ-MM-TT': XP an dem Tag }
  ziel: 'nachteule.tagesziel',          // XP pro Tag
  gedaechtnis: 'nachteule.gedaechtnis', // { frageId: { kasten, faellig, richtig, falsch } }
  verlauf: 'nachteule.verlauf',         // [{ datum, fach, kap, art }] – fürs Lern-Tempo (Klausur-Ampel)
  pruefungen: 'nachteule.pruefungen',   // { fachId: { note, prozent, datum } } – beste Probeklausur
  meldungen: 'nachteule.meldungen'      // [{ id, fach, kap, frage, grund, text, datum }] – gemeldete Fragen
};
const PRUEFUNG = { fragen: 20, minuten: 15 };
const TROST = ['Kein Ding, das kommt nochmal 💪', 'Fast! Merk dir die Lösung 🦉', 'Fehler gehören dazu, gleich sitzt es!', 'Hm, knapp daneben. Weiter geht’s!'];
// Drei Level pro Kapitel: steigende Länge und Schwierigkeit
const LEVEL = [
  { nr: 1, name: 'Grundlagen', zeichen: '🌱', mix: { auswahl: 3, wahrfalsch: 2, luecke: 1 } },
  { nr: 2, name: 'Anwenden', zeichen: '🌿', mix: { auswahl: 4, wahrfalsch: 2, luecke: 1, freitext: 1 } },
  { nr: 3, name: 'Meistern', zeichen: '🌳', mix: { auswahl: 5, wahrfalsch: 2, luecke: 1, freitext: 2 } }
];
function levelId(fachId, kap, lvl) { return fachId + '-' + kap + '-' + lvl; }
// Alle Level eines Fachs in Pfad-Reihenfolge, mit Stand und ob freigeschaltet
function stufenVon(fachId, fortschritt) {
  const fs = fortschritt || lesen(QUIZ_SPEICHER.fortschritt, {});
  const liste = [];
  (daten[fachId] ? daten[fachId].kapitel : []).forEach((k) => {
    LEVEL.forEach((L) => {
      const f = fs[levelId(fachId, k.nr, L.nr)];
      const offen = L.nr === 1 || !!fs[levelId(fachId, k.nr, L.nr - 1)]; // erst Level davor schaffen
      liste.push({ kap: k.nr, kapitel: k, level: L.nr, L, f, frei: offen });
    });
  });
  return liste;
}
// Alter Stand (ein Level pro Kapitel, Schlüssel 'bwl-5') zählt als Level 1
function fortschrittUmziehen() {
  const fs = lesen(QUIZ_SPEICHER.fortschritt, {});
  let geaendert = false;
  Object.keys(fs).forEach((k) => {
    if (/^[a-z]+-\d+$/.test(k)) {
      if (!fs[k + '-1']) fs[k + '-1'] = fs[k];
      delete fs[k];
      geaendert = true;
    }
  });
  if (geaendert) schreiben(QUIZ_SPEICHER.fortschritt, fs);
}
const WIEDERHOLUNG_ANZAHL = 8;
const ABSTAND = [0, 1, 2, 4, 7, 14]; // Tage bis zur nächsten Wiederholung je Kästchen
const ZIELE = [10, 20, 30, 50];
const LOB = ['Super! 🎉', 'Richtig! 🦉', 'Stark! 💪', 'Genau so! ✨', 'Klasse! 🔥'];

// Die Fächer im Dashboard. Ohne „datei“ = noch leer („Bald verfügbar“).
// klausur = Name des Fachs in lernplan.json (für Countdown und Farbe)
const FAECHER = [
  { id: 'bwl', name: 'BWL', emoji: '📊', klausur: 'BWL', datei: 'quiz/bwl.json' },
  { id: 'fin', name: 'Investition & Finanzierung', emoji: '💶', klausur: 'Investition und Finanzierung', datei: 'quiz/finance.json' },
  { id: 'info', name: 'Informatik I', emoji: '💻', klausur: 'Informatik I' },
  { id: 'wi', name: 'Wirtschaftsinformatik', emoji: '🧩', farbe: 'fach-4' },
  { id: 'mathe', name: 'Analysis + Lineare Algebra', emoji: '📐', klausur: 'Analysis + Lineare Algebra' }
];

const daten = {};      // fachId → Inhalt der Quiz-Datei
let alleFragen = [];   // alle Fragen aller Fächer (mit f.fach, f.kap, f.notiz)
let lektion = null;
let offenesFach = null; // id des Fachs, dessen Seite gerade offen ist
let fachReiter = 'pfad';

function fachInfo(id) { return FAECHER.find((x) => x.id === id); }
function fachFarbe(fach) {
  if (fach.farbe) return fach.farbe;
  return fach.klausur && typeof fachKlasse === 'function' ? fachKlasse(fach.klausur) : 'fach-0';
}
function kurzKap(fachId) { return (daten[fachId] && daten[fachId].kurz) || 'Kap.'; }
function fragenVon(fachId) { return alleFragen.filter((f) => f.fach === fachId); }

/* ---------- Hilfen ---------- */
function mischen(liste) {
  const a = liste.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function normal(text) {
  return String(text).toLowerCase().normalize('NFC').replace(/[.,;:!?„“"()]/g, ' ').replace(/\s+/g, ' ').trim();
}
function zufall(liste) { return liste[Math.floor(Math.random() * liste.length)]; }

/* ---------- Die Eule reagiert (gleiche Eule wie auf der Startseite) ---------- */
let euleSvg = null;
function euleHtml(stimmung, gross) {
  if (euleSvg === null) {
    const original = document.querySelector('#eule svg');
    if (original) {
      const kopie = original.cloneNode(true);
      const defs = kopie.querySelector('defs');
      if (defs) defs.remove(); // Muster bleibt über die Original-Eule erreichbar
      euleSvg = kopie.outerHTML;
    } else euleSvg = '';
  }
  if (!euleSvg) return '';
  return '<div class="mini-eule ' + stimmung + (gross ? ' gross' : '') + '" aria-hidden="true">' + euleSvg +
    (stimmung === 'traurig' ? '<span class="traene">💧</span>' : '') +
    (stimmung === 'combo' ? '<span class="funken">🔥</span>' : '') + '</div>';
}

/* ---------- Antwort bewerten (für Lektion und Probeklausur) ---------- */
function bewerten(f, antwort) {
  if (f.typ === 'auswahl') return antwort === f.richtig;
  if (f.typ === 'wahrfalsch') return (antwort === 1) === f.richtig;
  if (f.typ === 'luecke') {
    const a = normal(antwort || '');
    return f.antworten.some((x) => normal(x) === a || normal(x).replace(/\s/g, '') === a.replace(/\s/g, ''));
  }
  return false;
}
function antwortText(f, antwort) {
  if (antwort === null || antwort === undefined || antwort === '') return '–';
  if (f.typ === 'auswahl') return f.optionen[antwort];
  if (f.typ === 'wahrfalsch') return antwort === 1 ? 'wahr' : 'falsch';
  return antwort;
}
function loesungText(f) {
  if (f.typ === 'auswahl') return f.optionen[f.richtig];
  if (f.typ === 'wahrfalsch') return f.richtig ? 'wahr' : 'falsch';
  if (f.typ === 'luecke') return f.antworten[0];
  return f.musterantwort;
}
function verlaufMerken(eintrag) {
  const v = lesen(QUIZ_SPEICHER.verlauf, []);
  v.push(Object.assign({ datum: heute() }, eintrag));
  schreiben(QUIZ_SPEICHER.verlauf, v.slice(-500));
}

/* ---------- Gedächtnis pro Frage ---------- */
function gedaechtnis() { return lesen(QUIZ_SPEICHER.gedaechtnis, {}); }
function merken(f, richtig) {
  const g = gedaechtnis();
  const e = g[f.id] || { kasten: 0, richtig: 0, falsch: 0 };
  if (richtig) {
    e.kasten = Math.min(e.kasten + 1, 5);
    e.richtig++;
    e.faellig = plusTage(heute(), ABSTAND[e.kasten]);
  } else {
    e.kasten = 0; // zurück auf Anfang
    e.falsch++;
    e.faellig = heute(); // noch heute wiederholen
  }
  g[f.id] = e;
  schreiben(QUIZ_SPEICHER.gedaechtnis, g);
}
function faelligeFragen(fachId) {
  const g = gedaechtnis();
  const h = heute();
  return (fachId ? fragenVon(fachId) : alleFragen)
    .filter((f) => g[f.id] && g[f.id].faellig <= h)
    .sort((a, b) => (g[a.id].kasten - g[b.id].kasten) || (g[a.id].faellig < g[b.id].faellig ? -1 : 1));
}
function naechsteWiederholung(fachId) {
  const h = heute();
  const g = gedaechtnis();
  const ids = fachId ? fragenVon(fachId).map((f) => f.id) : Object.keys(g);
  const termine = ids.filter((id) => g[id]).map((id) => g[id].faellig).filter((d) => d > h).sort();
  if (!termine.length) return null;
  return { datum: termine[0], anzahl: termine.filter((d) => d === termine[0]).length };
}
// Stärke eines Kapitels: 0–100 %, wie weit seine Fragen in den Kästchen gestiegen sind
function staerke(kapitel) {
  return staerkeVon(kapitel.fragen);
}
function staerkeVon(fragen) {
  if (!fragen.length) return 0;
  const g = gedaechtnis();
  const summe = fragen.reduce((s, f) => s + (g[f.id] ? g[f.id].kasten : 0), 0);
  return Math.round((summe / (fragen.length * 5)) * 100);
}

/* ---------- Tagesziel ---------- */
function xpHeute() { return lesen(QUIZ_SPEICHER.xpTage, {})[heute()] || 0; }
function tagesziel() { return lesen(QUIZ_SPEICHER.ziel, 20); }
function xpGutschreiben(xp) {
  const tage = lesen(QUIZ_SPEICHER.xpTage, {});
  const vorher = tage[heute()] || 0;
  tage[heute()] = vorher + xp;
  schreiben(QUIZ_SPEICHER.xpTage, tage);
  schreiben(QUIZ_SPEICHER.xp, lesen(QUIZ_SPEICHER.xp, 0) + xp);
  return vorher < tagesziel() && tage[heute()] >= tagesziel(); // gerade geschafft?
}

/* ---------- Wiederholen-Karte (Startseite: alle Fächer, Fach-Seite: nur das Fach) ---------- */
function zeigeWiederholen(knopf, textFeld, fachId) {
  const g = gedaechtnis();
  const faellig = faelligeFragen(fachId);
  const gelernt = (fachId ? fragenVon(fachId) : alleFragen).some((f) => g[f.id]);
  if (faellig.length) {
    knopf.disabled = false;
    knopf.innerHTML = '🔁 Jetzt wiederholen <span class="zahl-blase">' + faellig.length + '</span>';
    let schwach = '';
    if (fachId) {
      const k = daten[fachId].kapitel.filter((x) => x.fragen.some((f) => g[f.id])).sort((x, y) => staerke(x) - staerke(y))[0];
      if (k) schwach = ' (am schwächsten: ' + kurzKap(fachId) + ' ' + k.nr + ')';
    } else {
      const proFach = FAECHER.filter((x) => faelligeFragen(x.id).length).map((x) => fachKurzName(x) + ' ' + faelligeFragen(x.id).length);
      if (proFach.length > 1) schwach = ' (' + proFach.join(', ') + ')';
    }
    textFeld.textContent = faellig.length + (faellig.length === 1 ? ' Frage ist' : ' Fragen sind') +
      ' fällig' + schwach + '. Die Eule fragt zuerst, was noch wackelt.';
  } else {
    knopf.disabled = true;
    knopf.textContent = '🔁 Wiederholen';
    const n = naechsteWiederholung(fachId);
    textFeld.textContent = !gelernt
      ? 'Mach eine Lektion, dann plant die Eule deine Wiederholungen.'
      : n ? 'Alles wiederholt ✨ Nächste Runde ' + (n.datum === plusTage(heute(), 1) ? 'morgen' : 'am ' + kurzDatum(n.datum)) +
          ' (' + n.anzahl + (n.anzahl === 1 ? ' Frage).' : ' Fragen).')
        : 'Alles wiederholt ✨';
  }
}
function fachKurzName(fach) {
  return fach.klausur && typeof fachKurz === 'function' ? fachKurz(fach.klausur) : fach.name;
}

/* ---------- Startseite: Tagesziel, Wiederholen, Fächer-Dashboard ---------- */
function zeigeQuizBereich() {
  if (!alleFragen.length) return;
  $('#xpZahl').textContent = lesen(QUIZ_SPEICHER.xp, 0);

  // Tagesziel
  const ziel = tagesziel();
  const xp = xpHeute();
  const geschafft = xp >= ziel;
  $('#zielBalken').style.width = Math.min(100, Math.round((xp / ziel) * 100)) + '%';
  $('#zielText').textContent = geschafft ? '✅ Geschafft! Zählt für deine Serie 🔥' : xp + ' / ' + ziel + ' XP heute';
  $('#zielKnopf').textContent = '🎯 ' + ziel + ' XP';
  $('#tagesziel').classList.toggle('geschafft', geschafft);

  zeigeWiederholen($('#wiederholenKnopf'), $('#wiederholenText'), null);

  // Fächer-Dashboard
  const fortschritt = lesen(QUIZ_SPEICHER.fortschritt, {});
  $('#faecher').innerHTML = FAECHER.map((fach) => {
    const d = daten[fach.id];
    const klausur = fach.klausur && typeof klausurFuer === 'function' ? klausurFuer(fach.klausur) : null;
    const tage = klausur ? tageZwischen(heute(), klausur.datum) : null;
    const countdown = tage !== null && tage >= 0
      ? '<span class="fach-countdown">' + (tage === 0 ? 'Klausur heute!' : 'Klausur in ' + tage + (tage === 1 ? ' Tag' : ' Tagen')) + '</span>' : '';
    if (!d) {
      return '<button type="button" class="fach-karte leer ' + fachFarbe(fach) + '" data-fach="' + fach.id + '">' +
        '<span class="fach-emoji" aria-hidden="true">' + fach.emoji + '</span>' +
        '<b class="fach-name">' + esc(fach.name) + '</b>' +
        '<span class="fach-bald">Bald verfügbar</span>' + countdown + '</button>';
    }
    const stufen = stufenVon(fach.id, fortschritt);
    const sterne = stufen.reduce((s, x) => s + (x.f ? x.f.sterne : 0), 0);
    const st = staerkeVon(fragenVon(fach.id));
    const faellig = faelligeFragen(fach.id).length;
    const fertig = stufen.filter((x) => x.f).length;
    return '<button type="button" class="fach-karte ' + fachFarbe(fach) + '" data-fach="' + fach.id + '" ' +
      'aria-label="' + esc(fach.name) + ': ' + fertig + ' von ' + stufen.length + ' Level, ' + sterne + ' Sterne, ' + st + ' Prozent sicher' +
      (faellig ? ', ' + faellig + ' Fragen fällig' : '') + '">' +
      (faellig ? '<span class="zahl-blase fach-faellig" aria-hidden="true">' + faellig + '</span>' : '') +
      '<span class="fach-emoji" aria-hidden="true">' + fach.emoji + '</span>' +
      '<b class="fach-name">' + esc(fach.name) + '</b>' +
      '<span class="fach-werte" aria-hidden="true"><span class="gelb">★ ' + sterne + '/' + stufen.length * 3 + '</span> · ' + fertig + '/' + stufen.length + ' Level</span>' +
      '<span class="staerke" aria-hidden="true"><span style="width:' + st + '%"></span></span>' +
      '<span class="staerke-zahl" aria-hidden="true">' + st + ' % sicher</span>' +
      (typeof ampelKurz === 'function' ? ampelKurz(fach) : '') + countdown + '</button>';
  }).join('');

  if (offenesFach) zeigeFachSeite();
  if (typeof zeigeKalender === 'function') zeigeKalender();
  if (typeof zeigeSchrank === 'function') zeigeSchrank();
  zeigeMeldungen();
}

/* ---------- Fach-Seite: Lernpfad + Lernzettel ---------- */
function fachOeffnen(id) {
  const fach = fachInfo(id);
  if (!fach) return;
  if (!daten[id]) {
    toast(fach.emoji + ' ' + fach.name + ': Inhalte kommen bald 🦉');
    return;
  }
  offenesFach = id;
  fachReiter = 'pfad';
  $('#fachSeite').hidden = false;
  if (typeof scrollSperre === 'function') scrollSperre();
  $('#fachInhalt').scrollTop = 0;
  if (typeof waldBegruessen !== 'undefined') waldBegruessen = true;
  zeigeFachSeite();
  $('#fachZu').focus();
}
function fachSchliessen() {
  offenesFach = null;
  $('#fachSeite').hidden = true;
  if (typeof scrollSperre === 'function') scrollSperre();
}
function zeigeFachSeite() {
  const fach = fachInfo(offenesFach);
  const d = daten[offenesFach];
  if (!fach || !d) return;
  const fortschritt = lesen(QUIZ_SPEICHER.fortschritt, {});
  const kurz = kurzKap(fach.id);
  $('#fachSeite').className = 'fach-seite ' + fachFarbe(fach);
  $('#fachTitel').textContent = fach.emoji + ' ' + fach.name;
  const stufen = stufenVon(fach.id, fortschritt);
  const fertig = stufen.filter((x) => x.f).length;
  const sterne = stufen.reduce((s, x) => s + (x.f ? x.f.sterne : 0), 0);
  const st = staerkeVon(fragenVon(fach.id));
  $('#fachZahlen').innerHTML =
    '<div><b>' + fertig + '/' + stufen.length + '</b><span>Level</span></div>' +
    '<div><b class="gelb">★ ' + sterne + '</b><span>von ' + stufen.length * 3 + ' Sternen</span></div>' +
    '<div><b>' + st + ' %</b><span>sicher</span></div>';
  zeigeWiederholen($('#fachWiederholen'), $('#fachWiederholenText'), fach.id);
  if (typeof klausurCheckHtml === 'function') $('#klausurCheck').innerHTML = klausurCheckHtml(fach);
  const beste = lesen(QUIZ_SPEICHER.pruefungen, {})[fach.id];
  $('#pruefungText').textContent = PRUEFUNG.fragen + ' Fragen · ' + PRUEFUNG.minuten + ' Minuten · ohne Hilfe, Note am Ende' +
    (beste ? ' · Beste Note: ' + beste.note + ' (' + kurzDatum(beste.datum) + ')' : '');

  // Reiter
  document.querySelectorAll('#fachReiter button').forEach((k) => k.setAttribute('aria-selected', String(k.dataset.reiter === fachReiter)));
  $('#pfad').hidden = fachReiter !== 'pfad';
  $('#fachZettel').hidden = fachReiter !== 'zettel';

  // Lernpfad als Waldkarte (wald.js); erst zeichnen, wenn er sichtbar ist (braucht die Breite)
  const naechstes = stufen.find((x) => !x.f && x.frei);
  if (fachReiter === 'pfad') zeichneWald(fach, stufen, naechstes, kurz);

  // Lernzettel (aus app.js: notizen)
  const zettel = (typeof notizen !== 'undefined' ? notizen : []).filter((n) => n.id.startsWith(fach.id + '-'));
  $('#fachZettel').innerHTML = zettel.length
    ? zettel.map((n) => '<button type="button" class="notiz-knopf" data-id="' + esc(n.id) + '"><b>' + esc(n.kurz) + '</b>' +
        esc(n.titel.replace(/^(Kapitel|Lecture) \d+ – /, '')) + '</button>').join('')
    : '<p class="leise">Noch keine Lernzettel für dieses Fach.</p>';
}

/* ---------- Lektion zusammenstellen ---------- */
function lektionStarten(fachId, nr, lvl) {
  const kapitel = daten[fachId] && daten[fachId].kapitel.find((k) => k.nr === nr);
  if (!kapitel) return;
  const L = LEVEL.find((x) => x.nr === (lvl || 1)) || LEVEL[0];
  const stufe = stufenVon(fachId).find((x) => x.kap === nr && x.level === L.nr);
  if (stufe && !stufe.frei) { toast('🔒 Schaff erst Level ' + (L.nr - 1) + ' in diesem Kapitel'); return; }
  const g = gedaechtnis();
  const kasten = (f) => (g[f.id] ? g[f.id].kasten : -1); // neue Fragen zuerst, dann die schwachen
  const auswahl = [];
  Object.entries(L.mix).forEach(([typ, anzahl]) => {
    const passend = mischen(kapitel.fragen.filter((f) => f.typ === typ)).sort((a, b) => kasten(a) - kasten(b));
    auswahl.push(...passend.slice(0, anzahl));
  });
  const liste = mischen(auswahl.filter((f) => f.typ !== 'freitext')).concat(auswahl.filter((f) => f.typ === 'freitext'));
  lektionOeffnen({ art: 'kapitel', fach: fachId, kapitel, level: L.nr, liste });
}
function wiederholungStarten(fachId) {
  const faellig = faelligeFragen(fachId).slice(0, WIEDERHOLUNG_ANZAHL);
  if (!faellig.length) return;
  const liste = faellig.filter((f) => f.typ !== 'freitext').concat(faellig.filter((f) => f.typ === 'freitext'));
  lektionOeffnen({ art: 'wiederholung', kapitel: null, liste });
}
function pruefungStarten(fachId) {
  const d = daten[fachId];
  if (!d) return;
  // Gleichmäßig aus allen Kapiteln ziehen, ohne Freitext (der braucht Selbstbewertung)
  const stapel = mischen(d.kapitel).map((k) => mischen(k.fragen.filter((f) => f.typ !== 'freitext')));
  const liste = [];
  while (liste.length < PRUEFUNG.fragen && stapel.some((x) => x.length)) {
    stapel.forEach((x) => { if (x.length && liste.length < PRUEFUNG.fragen) liste.push(x.pop()); });
  }
  lektionOeffnen({ art: 'pruefung', fach: fachId, kapitel: null, liste: mischen(liste), antworten: [], ende: Date.now() + PRUEFUNG.minuten * 60000 });
  lektion.timer = setInterval(uhrTicken, 1000);
  uhrTicken();
}
function uhrTicken() {
  if (!lektion || lektion.art !== 'pruefung' || lektion.vorbei) return;
  const rest = Math.max(0, Math.round((lektion.ende - Date.now()) / 1000));
  const el = $('#lektionXp');
  el.textContent = '⏱️ ' + Math.floor(rest / 60) + ':' + String(rest % 60).padStart(2, '0');
  el.classList.toggle('knapp', rest <= 60);
  if (rest === 0) pruefungFertig(true);
}
function lektionOeffnen(daten) {
  lektion = Object.assign(daten, { pos: 0, gesamt: daten.liste.length, richtigErst: 0, xp: 0, vorbei: false, serie: 0, start: Date.now() });
  $('#lektionXp').classList.remove('knapp');
  $('#lektion').hidden = false;
  if (typeof scrollSperre === 'function') scrollSperre();
  zeigeFrage();
}
function lektionSchliessen() {
  const istPruefung = lektion && lektion.art === 'pruefung';
  if (lektion && !lektion.vorbei && lektion.pos > 0 &&
      !confirm(istPruefung ? 'Probeklausur abbrechen? Sie wird nicht gewertet.'
        : 'Lektion abbrechen? Beantwortete Fragen sind gemerkt, die XP dieser Lektion aber nicht.')) return;
  if (lektion && lektion.timer) clearInterval(lektion.timer);
  $('#lektion').hidden = true;
  if (typeof scrollSperre === 'function') scrollSperre();
  lektion = null;
  zeigeQuizBereich();
  if (typeof zeigeAufgabe === 'function') zeigeAufgabe();
  if (typeof zeigeWoche === 'function') zeigeWoche();
}

/* ---------- Eine Frage anzeigen ---------- */
const TYP_TITEL = {
  auswahl: 'Wähle die richtige Antwort',
  wahrfalsch: 'Wahr oder falsch?',
  luecke: 'Fülle die Lücke',
  freitext: 'Antworte in eigenen Worten'
};

function zeigeFrage() {
  const f = lektion.liste[lektion.pos];
  lektion.aktuell = f;
  lektion.antwort = null;
  lektion.geprueft = false;
  $('#lektionBalken').style.width = Math.round((lektion.pos / lektion.liste.length) * 100) + '%';
  const istPruefung = lektion.art === 'pruefung';
  if (!istPruefung) $('#lektionXp').textContent = lektion.xp + ' XP';
  $('#lektionUnten').className = 'lektion-unten';
  $('#lektionRueckmeldung').innerHTML = '';
  $('#lektionPruefen').textContent = istPruefung ? (lektion.pos + 1 < lektion.gesamt ? 'Antwort abgeben' : 'Abgeben & auswerten') : 'Prüfen';
  $('#lektionPruefen').disabled = true;
  $('#lektionPruefen').hidden = false;

  const g = gedaechtnis()[f.id];
  let marke = '';
  if (istPruefung) marke = '<span class="marke pruefung">📝 Frage ' + (lektion.pos + 1) + ' von ' + lektion.gesamt + '</span>';
  else if (lektion.pos >= lektion.gesamt) marke = '<span class="marke nochmal">🔁 Nochmal versuchen</span>';
  else if (!g) marke = '<span class="marke neu">✨ Neu</span>';
  else if (g.kasten === 0) marke = '<span class="marke schwach">💪 Hattest du falsch</span>';
  const herkunft = lektion.art === 'pruefung'
    ? '<span class="marke kap">' + kurzKap(f.fach) + ' ' + f.kap + '</span>'
    : lektion.art === 'wiederholung'
    ? '<span class="marke kap">' + esc(fachKurzName(fachInfo(f.fach))) + ' · ' + kurzKap(f.fach) + ' ' + f.kap + '</span>' : '';
  let html = '<p class="lektion-typ">' + herkunft + marke + '<span class="typ-name">' + TYP_TITEL[f.typ] + '</span></p>';

  if (f.typ === 'auswahl') {
    html += '<h2 class="lektion-frage">' + esc(f.frage) + '</h2><div class="optionen">' +
      f.optionen.map((o, i) =>
        '<button type="button" class="option" data-i="' + i + '"><b>' + String.fromCharCode(65 + i) + '</b><span>' + esc(o) + '</span></button>'
      ).join('') + '</div>';
  } else if (f.typ === 'wahrfalsch') {
    html += '<h2 class="lektion-frage">„' + esc(f.aussage) + '“</h2><div class="wf-reihe">' +
      '<button type="button" class="option wf" data-i="1">👍 Wahr</button>' +
      '<button type="button" class="option wf" data-i="0">👎 Falsch</button></div>';
  } else if (f.typ === 'luecke') {
    const teile = f.satz.split('___');
    html += '<h2 class="lektion-frage luecke-satz">' + esc(teile[0]) +
      '<input type="text" class="luecke-feld" id="lueckeFeld" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Lücke ausfüllen">' +
      esc(teile[1] || '') + '</h2>';
  } else {
    html += '<h2 class="lektion-frage">' + esc(f.frage) + '</h2>' +
      '<textarea class="freitext-feld" id="freitextFeld" rows="6" placeholder="Schreib deine Antwort hier rein …" aria-label="Deine Antwort"></textarea>' +
      '<p class="leise klein">Danach siehst du eine Musterantwort und entscheidest selbst, ob du es wusstest.</p>';
  }
  const flaeche = $('#lektionInhalt');
  flaeche.innerHTML = html;
  flaeche.scrollTop = 0;
  flaeche.classList.remove('rein');
  void flaeche.offsetWidth;
  flaeche.classList.add('rein');

  flaeche.querySelectorAll('.option').forEach((k) => {
    k.addEventListener('click', () => {
      if (lektion.geprueft) return;
      flaeche.querySelectorAll('.option').forEach((x) => x.classList.remove('gewaehlt'));
      k.classList.add('gewaehlt');
      lektion.antwort = Number(k.dataset.i);
      $('#lektionPruefen').disabled = false;
    });
  });
  const feld = $('#lueckeFeld') || $('#freitextFeld');
  if (feld) {
    feld.addEventListener('input', () => {
      lektion.antwort = feld.value;
      $('#lektionPruefen').disabled = feld.value.trim().length < (f.typ === 'freitext' ? 10 : 1);
    });
    if (f.typ === 'luecke') {
      feld.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !$('#lektionPruefen').disabled) pruefen(); });
    }
  }
}

/* ---------- Prüfen ---------- */
function pruefen() {
  if (!lektion) return;
  if (lektion.geprueft) { weiter(); return; }
  const f = lektion.aktuell;
  lektion.geprueft = true;

  if (lektion.art === 'pruefung') { // Probeklausur: keine Rückmeldung, direkt zur nächsten Frage
    const r = bewerten(f, lektion.antwort);
    merken(f, r);
    lektion.antworten.push({ f, antwort: lektion.antwort, richtig: r });
    lektion.pos++;
    if (lektion.pos < lektion.gesamt) zeigeFrage();
    else pruefungFertig(false);
    return;
  }

  if (f.typ === 'freitext') { freitextAuswerten(f); return; }

  const richtig = bewerten(f, lektion.antwort);
  if (f.typ === 'luecke') {
    $('#lueckeFeld').disabled = true;
    $('#lueckeFeld').classList.add(richtig ? 'richtig' : 'falsch');
  }

  document.querySelectorAll('#lektionInhalt .option').forEach((k) => {
    k.disabled = true;
    const i = Number(k.dataset.i);
    const istRichtig = f.typ === 'auswahl' ? i === f.richtig : (i === 1) === f.richtig;
    if (istRichtig) k.classList.add('richtig');
    else if (k.classList.contains('gewaehlt')) k.classList.add('falsch');
  });

  let loesung = '';
  if (!richtig) {
    if (f.typ === 'auswahl') loesung = 'Richtig ist: <b>' + esc(f.optionen[f.richtig]) + '</b><br>';
    if (f.typ === 'wahrfalsch') loesung = 'Die Aussage ist <b>' + (f.richtig ? 'wahr' : 'falsch') + '</b>.<br>';
    if (f.typ === 'luecke') loesung = 'Richtig ist: <b>' + esc(f.antworten[0]) + '</b><br>';
  }
  ergebnisZeigen(richtig, loesung + (f.erklaerung ? '<span class="warum"><b>💡 Warum?</b> ' + esc(f.erklaerung) + '</span>' : ''));
}

function freitextAuswerten(f) {
  const text = normal(lektion.antwort);
  const treffer = f.stichworte.map((alts) => alts.some((a) => text.includes(normal(a))));
  const anzahl = treffer.filter(Boolean).length;
  $('#freitextFeld').disabled = true;
  const gut = anzahl >= Math.ceil(f.stichworte.length / 2);
  $('#lektionUnten').className = 'lektion-unten offen';
  $('#lektionRueckmeldung').innerHTML =
    '<p class="rm-titel">' + (gut ? 'Sieht gut aus! 👀' : 'Vergleich mal mit der Musterantwort 👀') + '</p>' +
    '<p class="stichworte">' + f.stichworte.map((alts, i) =>
      '<span class="stichwort ' + (treffer[i] ? 'ja' : 'nein') + '">' + (treffer[i] ? '✓ ' : '✗ ') +
      esc((f.stichwort_namen && f.stichwort_namen[i]) || alts[0]) + '</span>').join('') + '</p>' +
    '<details' + (gut ? '' : ' open') + '><summary>Musterantwort</summary><p>' + esc(f.musterantwort) + '</p></details>' +
    '<p class="leise klein">Gefunden: ' + anzahl + ' von ' + f.stichworte.length + ' Stichworten. Wusstest du es?</p>' +
    '<div class="selbst-reihe">' +
    '<button type="button" class="knopf-umriss" id="selbstNein">Noch nicht ganz</button>' +
    '<button type="button" class="knopf-gelb" id="selbstJa">Hatte ich richtig</button></div>';
  $('#lektionPruefen').hidden = true;
  $('#selbstJa').addEventListener('click', () => { $('#lektionPruefen').hidden = false; ergebnisZeigen(true, esc(f.musterantwort), true); });
  $('#selbstNein').addEventListener('click', () => { $('#lektionPruefen').hidden = false; ergebnisZeigen(false, esc(f.musterantwort), true); });
}

function ergebnisZeigen(richtig, text, freitext) {
  const f = lektion.aktuell;
  const ersterVersuch = lektion.pos < lektion.gesamt;
  if (ersterVersuch) merken(f, richtig); // nur der erste Versuch zählt fürs Gedächtnis
  if (richtig) {
    lektion.xp += ersterVersuch ? 10 : 5;
    if (ersterVersuch) lektion.richtigErst++;
    lektion.serie++;
  } else {
    lektion.liste.push(f); // falsche Fragen kommen am Ende der Lektion nochmal
    lektion.serie = 0;
  }
  const combo = richtig && lektion.serie >= 3 && lektion.serie % 2 === 1; // bei 3, 5, 7 … in Folge
  const stimmung = !richtig ? 'traurig' : combo ? 'combo' : 'freude';
  const titel = richtig ? (combo ? lektion.serie + ' richtig in Folge! 🔥' : zufall(LOB))
    : (freitext ? 'Kommt nochmal dran 💪' : zufall(TROST));
  $('#lektionXp').textContent = lektion.xp + ' XP';
  $('#lektionUnten').className = 'lektion-unten offen ' + (richtig ? 'gut' : 'schlecht');
  const g = gedaechtnis()[f.id];
  const wann = ersterVersuch && richtig && g
    ? '<p class="rm-wann">🗓️ Die Eule fragt das wieder ' + (ABSTAND[g.kasten] === 1 ? 'morgen' : 'in ' + ABSTAND[g.kasten] + ' Tagen') + '.</p>'
    : '';
  const notiz = f.notiz;
  $('#lektionRueckmeldung').innerHTML =
    '<div class="rm-kopf">' + euleHtml(stimmung) + '<p class="rm-titel">' + titel + '</p></div>' +
    (freitext && richtig ? '' : '<p class="rm-text">' + text + '</p>') + wann +
    (!richtig && typeof leserOeffnen === 'function' && typeof notizMitId === 'function' && notizMitId(notiz)
      ? '<button type="button" class="text-knopf" id="nachlesen">📖 In den Notizen nachlesen</button>' : '') +
    '<div class="melden" id="melden"><button type="button" class="text-knopf melden-knopf" id="meldenKnopf">🚩 Frage melden</button></div>';
  meldenVerbinden(f);
  const nl = $('#nachlesen');
  if (nl) nl.addEventListener('click', () => leserOeffnen([notiz]));
  $('#lektionPruefen').textContent = 'Weiter';
  $('#lektionPruefen').disabled = false;
  $('#lektionPruefen').focus();
}

function weiter() {
  lektion.pos++;
  if (lektion.pos < lektion.liste.length) zeigeFrage();
  else lektionFertig();
}

/* ---------- Frage melden ---------- */
const MELDE_GRUENDE = ['Antwort stimmt nicht', 'Frage ist unklar', 'Tippfehler', 'Etwas anderes'];
function meldenVerbinden(f) {
  const knopf = $('#meldenKnopf');
  if (!knopf) return;
  if (lesen(QUIZ_SPEICHER.meldungen, []).some((m) => m.id === f.id)) {
    $('#melden').innerHTML = '<span class="klein leise">🚩 Schon gemeldet</span>';
    return;
  }
  knopf.addEventListener('click', () => {
    let grund = null;
    $('#melden').innerHTML =
      '<div class="melden-form"><p class="klein"><b>Was stimmt nicht?</b></p><div class="melden-gruende">' +
      MELDE_GRUENDE.map((g) => '<button type="button" class="chip" data-grund="' + esc(g) + '">' + esc(g) + '</button>').join('') + '</div>' +
      '<textarea id="meldenText" rows="2" placeholder="Optional: was genau? (z. B. die richtige Antwort)"></textarea>' +
      '<div class="selbst-reihe"><button type="button" class="knopf-umriss" id="meldenAbbruch">Abbrechen</button>' +
      '<button type="button" class="knopf-gelb" id="meldenSenden" disabled>Melden</button></div></div>';
    $('#melden').querySelectorAll('[data-grund]').forEach((c) => c.addEventListener('click', () => {
      $('#melden').querySelectorAll('[data-grund]').forEach((x) => x.classList.remove('an'));
      c.classList.add('an');
      grund = c.dataset.grund;
      $('#meldenSenden').disabled = false;
    }));
    $('#meldenAbbruch').addEventListener('click', () => {
      $('#melden').innerHTML = '<button type="button" class="text-knopf melden-knopf" id="meldenKnopf">🚩 Frage melden</button>';
      meldenVerbinden(f);
    });
    $('#meldenSenden').addEventListener('click', () => {
      const liste = lesen(QUIZ_SPEICHER.meldungen, []);
      liste.push({ id: f.id, fach: f.fach, kap: f.kap, frage: f.frage || f.aussage || f.satz, grund, text: $('#meldenText').value.trim(), datum: heute() });
      schreiben(QUIZ_SPEICHER.meldungen, liste);
      $('#melden').innerHTML = '<span class="klein">🚩 Danke, gemeldet! Die Liste findest du unter „Lernen“.</span>';
    });
    $('#lektionRueckmeldung').scrollTop = 9999;
  });
}
function meldungenText() {
  const liste = lesen(QUIZ_SPEICHER.meldungen, []);
  return 'Nachteule – gemeldete Fragen (' + liste.length + ')\n\n' + liste.map((m, i) =>
    (i + 1) + '. [' + m.id + '] ' + fachKurzName(fachInfo(m.fach)) + ' · ' + kurzKap(m.fach) + ' ' + m.kap + '\n' +
    '   Frage: ' + m.frage + '\n   Problem: ' + m.grund + (m.text ? ' – ' + m.text : '')).join('\n\n');
}
function zeigeMeldungen() {
  const box = $('#meldungen');
  if (!box) return;
  const n = lesen(QUIZ_SPEICHER.meldungen, []).length;
  box.hidden = n === 0;
  $('#meldungenText').textContent = n === 1 ? '🚩 1 gemeldete Frage' : '🚩 ' + n + ' gemeldete Fragen';
}
async function meldungenTeilen() {
  const text = meldungenText();
  try {
    if (navigator.share) { await navigator.share({ title: 'Gemeldete Fragen', text }); return; }
  } catch (e) { if (e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(text); toast('📋 Liste kopiert. Schick sie Claude zum Korrigieren.'); }
  catch (e) { prompt('Liste kopieren:', text); }
}

/* ---------- Ende der Lektion ---------- */
function lektionFertig() {
  const quote = lektion.richtigErst / lektion.gesamt;
  const sterne = quote >= 0.9 ? 3 : quote >= 0.7 ? 2 : 1;
  const zielGeschafft = xpGutschreiben(lektion.xp);
  const istKapitel = lektion.art === 'kapitel';
  if (istKapitel) {
    const id = levelId(lektion.fach, lektion.kapitel.nr, lektion.level);
    const fortschritt = lesen(QUIZ_SPEICHER.fortschritt, {});
    const alt = fortschritt[id];
    fortschritt[id] = { sterne: Math.max(sterne, alt ? alt.sterne : 0), beste: Math.max(quote, alt ? alt.beste : 0) };
    schreiben(QUIZ_SPEICHER.fortschritt, fortschritt);
  }
  verlaufMerken({ fach: istKapitel ? lektion.fach : null, kap: istKapitel ? lektion.kapitel.nr : null, level: istKapitel ? lektion.level : null, art: lektion.art });
  const L = istKapitel ? LEVEL.find((x) => x.nr === lektion.level) : null;
  const naechstesLevel = istKapitel && lektion.level < LEVEL.length ? lektion.level + 1 : null;
  const ziel = tagesziel();
  const xpTag = xpHeute();

  $('#lektionBalken').style.width = '100%';
  $('#lektionUnten').className = 'lektion-unten';
  $('#lektionRueckmeldung').innerHTML = '';
  $('#lektionPruefen').textContent = 'Fertig';
  $('#lektionPruefen').disabled = false;
  $('#lektionInhalt').innerHTML =
    '<div class="lektion-ende">' +
    euleHtml(sterne === 3 ? 'jubel' : sterne === 2 ? 'freude' : 'mutig', true) +
    '<h2>' + (istKapitel ? (sterne === 3 ? 'Perfekt! Lektion geschafft!' : sterne === 2 ? 'Lektion geschafft!' : 'Geschafft! Kopf hoch 💪') : 'Wiederholung geschafft!') + '</h2>' +
    '<p class="leise">' + (istKapitel ? esc(fachInfo(lektion.fach).name) + ' · ' + kurzKap(lektion.fach) + ' ' + lektion.kapitel.nr + ' · ' + esc(lektion.kapitel.titel) + '<br>' + L.zeichen + ' Level ' + L.nr + ' · ' + L.name : 'Fragen aus mehreren Kapiteln und Fächern') + '</p>' +
    (istKapitel ? '<div class="ende-sterne" aria-label="' + sterne + ' von 3 Sternen">' + '★'.repeat(sterne) + '<span class="leer">' + '★'.repeat(3 - sterne) + '</span></div>' : '') +
    '<div class="ende-zahlen">' +
    '<div><b>+' + lektion.xp + '</b><span>XP</span></div>' +
    '<div><b>' + Math.round(quote * 100) + ' %</b><span>auf Anhieb richtig</span></div>' +
    '</div>' +
    '<div class="ende-ziel' + (xpTag >= ziel ? ' geschafft' : '') + '">' +
    '<div class="ziel-leiste"><span style="width:' + Math.min(100, Math.round((xpTag / ziel) * 100)) + '%"></span></div>' +
    '<p>' + (zielGeschafft ? '🎉 Tagesziel geschafft! Deine Serie wächst 🔥'
      : xpTag >= ziel ? '✅ Tagesziel schon erreicht. Extra-Runde!'
        : 'Tagesziel: ' + xpTag + ' / ' + ziel + ' XP. Noch ' + (ziel - xpTag) + ' XP!') + '</p></div>' +
    (naechstesLevel ? '<button type="button" class="knopf-gruen" id="weiterLevelKnopf">▶ Weiter zu Level ' + naechstesLevel + ' · ' + LEVEL[naechstesLevel - 1].name + '</button>' : '') +
    (istKapitel ? '<button type="button" class="knopf-umriss" id="nochmalKnopf">🔁 Nochmal üben</button>' : '') +
    '</div>';
  const nk = $('#nochmalKnopf');
  if (nk) nk.addEventListener('click', () => lektionStarten(lektion.fach, lektion.kapitel.nr, lektion.level));
  const wl = $('#weiterLevelKnopf');
  if (wl) wl.addEventListener('click', () => lektionStarten(lektion.fach, lektion.kapitel.nr, naechstesLevel));
  lektion.vorbei = true;
  if (typeof eulenFreude === 'function') eulenFreude();
}

/* ---------- Ende der Probeklausur ---------- */
function note(prozent) {
  const stufen = [[95, '1,0'], [90, '1,3'], [85, '1,7'], [80, '2,0'], [75, '2,3'], [70, '2,7'], [65, '3,0'], [60, '3,3'], [55, '3,7'], [50, '4,0']];
  const s = stufen.find(([grenze]) => prozent >= grenze);
  return s ? s[1] : '5,0';
}
function pruefungFertig(zeitUm) {
  if (!lektion || lektion.vorbei) return;
  clearInterval(lektion.timer);
  lektion.vorbei = true;
  const fachId = lektion.fach;
  const richtig = lektion.antworten.filter((a) => a.richtig).length;
  const prozent = Math.round((richtig / lektion.gesamt) * 100);
  const n = note(prozent);
  const dauer = Math.round((Math.min(Date.now(), lektion.ende) - lektion.start) / 1000);
  lektion.xp = richtig * 5;
  const zielGeschafft = xpGutschreiben(lektion.xp);
  const alle = lesen(QUIZ_SPEICHER.pruefungen, {});
  const alt = alle[fachId];
  const neueBestnote = !alt || prozent > alt.prozent;
  if (neueBestnote) { alle[fachId] = { note: n, prozent, datum: heute() }; schreiben(QUIZ_SPEICHER.pruefungen, alle); }
  verlaufMerken({ fach: fachId, kap: null, art: 'pruefung' });

  // Auswertung pro Kapitel (alle gezogenen Fragen, auch unbeantwortete)
  const proKap = {};
  lektion.liste.forEach((f) => { proKap[f.kap] = proKap[f.kap] || { r: 0, n: 0, notiz: f.notiz }; proKap[f.kap].n++; });
  lektion.antworten.forEach((a) => { if (a.richtig) proKap[a.f.kap].r++; });
  const kurz = kurzKap(fachId);
  const kapitelZeilen = Object.keys(proKap).map(Number).sort((a, b) => a - b).map((k) => {
    const x = proKap[k];
    const schwach = x.r / x.n < 0.6;
    return '<li class="' + (schwach ? 'schwach' : '') + '"><span>' + kurz + ' ' + k + '</span>' +
      '<span class="staerke"><span style="width:' + Math.round((x.r / x.n) * 100) + '%"></span></span>' +
      '<b>' + x.r + '/' + x.n + '</b>' +
      (schwach && notizMitId(x.notiz) ? '<button type="button" class="text-knopf" data-notiz="' + esc(x.notiz) + '">📖</button>' : '<span></span>') + '</li>';
  }).join('');
  const falsch = lektion.antworten.filter((a) => !a.richtig);
  const offen = lektion.gesamt - lektion.antworten.length;
  const zahl = parseFloat(n.replace(',', '.'));

  $('#lektionBalken').style.width = '100%';
  $('#lektionXp').textContent = '+' + lektion.xp + ' XP';
  $('#lektionXp').classList.remove('knapp');
  $('#lektionUnten').className = 'lektion-unten';
  $('#lektionRueckmeldung').innerHTML = '';
  $('#lektionPruefen').textContent = 'Fertig';
  $('#lektionPruefen').disabled = false;
  $('#lektionPruefen').hidden = false;
  $('#lektionInhalt').innerHTML =
    '<div class="lektion-ende">' +
    euleHtml(zahl <= 2 ? 'jubel' : zahl <= 4 ? 'freude' : 'traurig', true) +
    '<h2>' + (zeitUm ? '⏰ Zeit ist um!' : 'Probeklausur abgegeben') + '</h2>' +
    '<p class="leise">' + esc(fachInfo(fachId).name) + '</p>' +
    '<div class="note-gross">Note <b>' + n + '</b></div>' +
    '<p class="leise">' + (zahl <= 1.3 ? 'Klausurreif! 🏆' : zahl <= 2.3 ? 'Richtig stark! 🎉' : zahl <= 3.3 ? 'Solide, da geht noch was 💪' : zahl <= 4 ? 'Bestanden, aber knapp 😅' : 'Noch nicht bestanden. Die Eule hilft dir 🦉') +
    (neueBestnote && alt ? ' · Neue Bestnote!' : '') + '</p>' +
    '<div class="ende-zahlen">' +
    '<div><b>' + richtig + '/' + lektion.gesamt + '</b><span>richtig (' + prozent + ' %)</span></div>' +
    '<div><b>' + Math.floor(dauer / 60) + ':' + String(dauer % 60).padStart(2, '0') + '</b><span>Minuten' + (offen ? ' · ' + offen + ' offen' : '') + '</span></div>' +
    '</div>' +
    '<h3 class="ende-unter">So lief es pro ' + (kurz === 'Kap.' ? 'Kapitel' : kurz) + '</h3>' +
    '<ul class="kap-auswertung" id="kapAuswertung">' + kapitelZeilen + '</ul>' +
    (falsch.length ? '<details class="falsch-liste"><summary>❌ ' + falsch.length + ' falsche Antworten ansehen</summary>' +
      falsch.map((a) => '<div class="falsch-eintrag"><p>' + esc(a.f.frage || a.f.aussage || a.f.satz.replace('___', '…')) + '</p>' +
        '<p class="klein"><span class="rot">Du: ' + esc(antwortText(a.f, a.antwort)) + '</span> · <span class="gruen">Richtig: ' + esc(loesungText(a.f)) + '</span></p>' +
        (a.f.erklaerung ? '<p class="klein leise">💡 ' + esc(a.f.erklaerung) + '</p>' : '') + '</div>').join('') +
      '</details>' : '') +
    '<p class="leise klein">' + (zielGeschafft ? '🎉 Tagesziel geschafft! ' : '') + 'Falsche Fragen kommen in deine Wiederholung.</p>' +
    '</div>';
  const ka = $('#kapAuswertung');
  if (ka) ka.addEventListener('click', (e) => { const k = e.target.closest('[data-notiz]'); if (k) leserOeffnen([k.dataset.notiz]); });
  if (typeof eulenFreude === 'function') eulenFreude();
}

/* ---------- Start ---------- */
async function quizStart() {
  await Promise.all(FAECHER.filter((x) => x.datei).map(async (fach) => {
    try {
      const a = await fetch(fach.datei);
      if (!a.ok) throw new Error('HTTP ' + a.status);
      daten[fach.id] = await a.json();
    } catch (e) {
      console.warn('Quiz nicht geladen: ' + fach.id, e);
    }
  }));
  fortschrittUmziehen();
  alleFragen = [];
  FAECHER.forEach((fach) => {
    if (!daten[fach.id]) return;
    daten[fach.id].kapitel.forEach((k) => k.fragen.forEach((f) => {
      f.fach = fach.id; f.kap = k.nr; f.notiz = k.notiz || fach.id + '-' + k.nr;
      alleFragen.push(f);
    }));
  });
  if (!alleFragen.length) return;
  $('#lernen').hidden = false;
  zeigeQuizBereich();

  $('#faecher').addEventListener('click', (e) => {
    const k = e.target.closest('.fach-karte');
    if (k) fachOeffnen(k.dataset.fach);
  });
  $('#fachZu').addEventListener('click', fachSchliessen);
  $('#fachReiter').addEventListener('click', (e) => {
    const k = e.target.closest('button');
    if (!k) return;
    fachReiter = k.dataset.reiter;
    zeigeFachSeite();
  });
  $('#fachZettel').addEventListener('click', (e) => {
    const k = e.target.closest('.notiz-knopf');
    if (!k) return;
    const ids = Array.from(document.querySelectorAll('#fachZettel .notiz-knopf')).map((x) => x.dataset.id);
    leserOeffnen(ids, k.dataset.id);
  });
  $('#fachWiederholen').addEventListener('click', () => wiederholungStarten(offenesFach));
  $('#pruefungKnopf').addEventListener('click', () => {
    if (confirm('Probeklausur starten? ' + PRUEFUNG.fragen + ' Fragen, ' + PRUEFUNG.minuten + ' Minuten, keine Hilfe. Die Note siehst du am Ende.')) pruefungStarten(offenesFach);
  });
  $('#pfad').addEventListener('click', (e) => {
    const k = e.target.closest('.pfad-knopf');
    if (k) lektionStarten(offenesFach, Number(k.dataset.nr), Number(k.dataset.level));
  });
  $('#wiederholenKnopf').addEventListener('click', () => wiederholungStarten(null));
  $('#zielKnopf').addEventListener('click', () => {
    const neu = ZIELE[(ZIELE.indexOf(tagesziel()) + 1) % ZIELE.length];
    schreiben(QUIZ_SPEICHER.ziel, neu);
    zeigeQuizBereich();
    if (typeof zeigeAufgabe === 'function') zeigeAufgabe();
    if (typeof zeigeWoche === 'function') zeigeWoche();
    toast('Neues Tagesziel: ' + neu + ' XP');
  });
  $('#lektionZu').addEventListener('click', lektionSchliessen);
  $('#meldungenTeilen').addEventListener('click', meldungenTeilen);
  $('#meldungenLeeren').addEventListener('click', () => {
    if (!confirm('Liste der gemeldeten Fragen leeren? (Erst, wenn Claude sie korrigiert hat.)')) return;
    schreiben(QUIZ_SPEICHER.meldungen, []);
    zeigeMeldungen();
  });
  $('#lektionPruefen').addEventListener('click', () => {
    if (lektion && lektion.vorbei) { lektionSchliessen(); toast('Gesamt: ' + lesen(QUIZ_SPEICHER.xp, 0) + ' XP 🦉'); return; }
    pruefen();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || e.defaultPrevented || !$('#leser').hidden) return;
    if (!$('#lektion').hidden) lektionSchliessen();
    else if (!$('#fachSeite').hidden) fachSchliessen();
  });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) zeigeQuizBereich(); });
}
// Für app.js: nach „Zurücksetzen“ oder Datum-Simulation neu zeichnen
const zeigePfad = zeigeQuizBereich;
quizStart();
