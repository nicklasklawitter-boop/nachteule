/* Nachteule – BWL-Quiz nach dem Duolingo-Prinzip
   - Lernpfad mit 10 Kapiteln, je Lektion 8 gemischte Fragen (Auswahl, Wahr/Falsch, Lücke, Freitext)
   - Gedächtnis pro Frage (Lernkarten-Kästchen 0–5): Richtig → Kästchen höher, später wiederholen.
     Falsch → zurück auf Kästchen 0, kommt bald wieder (Prinzip der verteilten Wiederholung).
   - „Wiederholen“: fällige Fragen aus allen Kapiteln, die schwächsten zuerst
   - Tagesziel in XP: erreicht → zählt als Lerntag für die Serie
   - Stärke pro Kapitel; Lektionen nehmen bevorzugt Fragen, die du noch nicht kannst
   Nutzt $, esc, lesen, schreiben, toast, eulenFreude, heute, plusTage, kurzDatum, zeigeAufgabe,
   zeigeWoche, leserOeffnen und notizMitId aus app.js. Alles bleibt im localStorage auf dem Gerät. */

const QUIZ_SPEICHER = {
  fortschritt: 'nachteule.quiz',        // { 'bwl-5': { sterne, beste } }
  xp: 'nachteule.xp',                   // XP insgesamt
  xpTage: 'nachteule.xpTage',           // { 'JJJJ-MM-TT': XP an dem Tag }
  ziel: 'nachteule.tagesziel',          // XP pro Tag
  gedaechtnis: 'nachteule.gedaechtnis'  // { frageId: { kasten, faellig, richtig, falsch } }
};
const LEKTION_MIX = { auswahl: 4, wahrfalsch: 2, luecke: 1, freitext: 1 };
const WIEDERHOLUNG_ANZAHL = 8;
const ABSTAND = [0, 1, 2, 4, 7, 14]; // Tage bis zur nächsten Wiederholung je Kästchen
const ZIELE = [10, 20, 30, 50];
const LOB = ['Super! 🎉', 'Richtig! 🦉', 'Stark! 💪', 'Genau so! ✨', 'Klasse! 🔥'];

let quizDaten = null;
let alleFragen = [];
let lektion = null;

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
function faelligeFragen() {
  const g = gedaechtnis();
  const h = heute();
  return alleFragen
    .filter((f) => g[f.id] && g[f.id].faellig <= h)
    .sort((a, b) => (g[a.id].kasten - g[b.id].kasten) || (g[a.id].faellig < g[b.id].faellig ? -1 : 1));
}
function naechsteWiederholung() {
  const h = heute();
  const termine = Object.values(gedaechtnis()).map((e) => e.faellig).filter((d) => d > h).sort();
  if (!termine.length) return null;
  return { datum: termine[0], anzahl: termine.filter((d) => d === termine[0]).length };
}
// Stärke eines Kapitels: 0–100 %, wie weit seine Fragen in den Kästchen gestiegen sind
function staerke(kapitel) {
  const g = gedaechtnis();
  const summe = kapitel.fragen.reduce((s, f) => s + (g[f.id] ? g[f.id].kasten : 0), 0);
  return Math.round((summe / (kapitel.fragen.length * 5)) * 100);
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

/* ---------- Startseite: Tagesziel, Wiederholen, Lernpfad ---------- */
function zeigeQuizBereich() {
  if (!quizDaten) return;
  $('#xpZahl').textContent = lesen(QUIZ_SPEICHER.xp, 0);
  const g = gedaechtnis();

  // Tagesziel
  const ziel = tagesziel();
  const xp = xpHeute();
  const geschafft = xp >= ziel;
  $('#zielBalken').style.width = Math.min(100, Math.round((xp / ziel) * 100)) + '%';
  $('#zielText').textContent = geschafft ? '✅ Geschafft! Zählt für deine Serie 🔥' : xp + ' / ' + ziel + ' XP heute';
  $('#zielKnopf').textContent = '🎯 ' + ziel + ' XP';
  $('#tagesziel').classList.toggle('geschafft', geschafft);

  // Wiederholen
  const faellig = faelligeFragen();
  const gelernt = Object.keys(g).length;
  const wk = $('#wiederholenKnopf');
  if (faellig.length) {
    wk.disabled = false;
    wk.innerHTML = '🔁 Jetzt wiederholen <span class="zahl-blase">' + faellig.length + '</span>';
    const schwach = quizDaten.kapitel
      .filter((k) => k.fragen.some((f) => g[f.id]))
      .sort((a, b) => staerke(a) - staerke(b))[0];
    $('#wiederholenText').textContent = faellig.length + (faellig.length === 1 ? ' Frage ist' : ' Fragen sind') +
      ' fällig. Die Eule fragt zuerst, was noch wackelt' + (schwach ? ' (am schwächsten: Kap. ' + schwach.nr + ').' : '.');
  } else {
    wk.disabled = true;
    wk.textContent = '🔁 Wiederholen';
    const n = naechsteWiederholung();
    $('#wiederholenText').textContent = !gelernt
      ? 'Mach eine Lektion, dann plant die Eule deine Wiederholungen.'
      : n ? 'Alles wiederholt ✨ Nächste Runde ' + (n.datum === plusTage(heute(), 1) ? 'morgen' : 'am ' + kurzDatum(n.datum)) +
          ' (' + n.anzahl + (n.anzahl === 1 ? ' Frage).' : ' Fragen).')
        : 'Alles wiederholt ✨';
  }

  // Lernpfad
  const fortschritt = lesen(QUIZ_SPEICHER.fortschritt, {});
  const naechstes = quizDaten.kapitel.find((k) => !fortschritt['bwl-' + k.nr]);
  $('#pfad').innerHTML = quizDaten.kapitel.map((k, i) => {
    const f = fortschritt['bwl-' + k.nr];
    const sterne = f ? f.sterne : 0;
    const st = staerke(k);
    const istNaechstes = naechstes && naechstes.nr === k.nr;
    const versatz = [0, 1, 2, 1, 0, -1, -2, -1][i % 8];
    return '<li class="pfad-punkt" style="--versatz:' + versatz + '">' +
      (istNaechstes ? '<span class="pfad-start">START</span>' : '') +
      '<button type="button" class="pfad-knopf' + (f ? ' fertig' : '') + (istNaechstes ? ' naechstes' : '') + '" data-nr="' + k.nr + '" ' +
      'aria-label="Kapitel ' + k.nr + ': ' + esc(k.titel) + (f ? ', ' + sterne + ' von 3 Sternen' : '') + ', Stärke ' + st + ' Prozent">' +
      (f ? (sterne === 3 ? '👑' : '✓') : k.nr) + '</button>' +
      '<span class="pfad-sterne" aria-hidden="true">' + '★'.repeat(sterne) + '<span class="leer">' + '★'.repeat(3 - sterne) + '</span></span>' +
      '<span class="pfad-titel">Kap. ' + k.nr + ' · ' + esc(k.titel) + '</span>' +
      (st > 0 ? '<span class="staerke" aria-hidden="true"><span style="width:' + st + '%"></span></span><span class="staerke-zahl">' + st + ' % sicher</span>' : '') +
      '</li>';
  }).join('');
}

/* ---------- Lektion zusammenstellen ---------- */
function lektionStarten(nr) {
  const kapitel = quizDaten.kapitel.find((k) => k.nr === nr);
  if (!kapitel) return;
  const g = gedaechtnis();
  const kasten = (f) => (g[f.id] ? g[f.id].kasten : -1); // neue Fragen zuerst, dann die schwachen
  const auswahl = [];
  Object.entries(LEKTION_MIX).forEach(([typ, anzahl]) => {
    const passend = mischen(kapitel.fragen.filter((f) => f.typ === typ)).sort((a, b) => kasten(a) - kasten(b));
    auswahl.push(...passend.slice(0, anzahl));
  });
  const liste = mischen(auswahl.filter((f) => f.typ !== 'freitext')).concat(auswahl.filter((f) => f.typ === 'freitext'));
  lektionOeffnen({ art: 'kapitel', kapitel, liste });
}
function wiederholungStarten() {
  const faellig = faelligeFragen().slice(0, WIEDERHOLUNG_ANZAHL);
  if (!faellig.length) return;
  const liste = faellig.filter((f) => f.typ !== 'freitext').concat(faellig.filter((f) => f.typ === 'freitext'));
  lektionOeffnen({ art: 'wiederholung', kapitel: null, liste });
}
function lektionOeffnen(daten) {
  lektion = Object.assign(daten, { pos: 0, gesamt: daten.liste.length, richtigErst: 0, xp: 0, vorbei: false });
  $('#lektion').hidden = false;
  document.body.style.overflow = 'hidden';
  zeigeFrage();
}
function lektionSchliessen() {
  if (lektion && !lektion.vorbei && lektion.pos > 0 &&
      !confirm('Lektion abbrechen? Beantwortete Fragen sind gemerkt, die XP dieser Lektion aber nicht.')) return;
  $('#lektion').hidden = true;
  document.body.style.overflow = '';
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
  $('#lektionXp').textContent = lektion.xp + ' XP';
  $('#lektionUnten').className = 'lektion-unten';
  $('#lektionRueckmeldung').innerHTML = '';
  $('#lektionPruefen').textContent = 'Prüfen';
  $('#lektionPruefen').disabled = true;
  $('#lektionPruefen').hidden = false;

  const g = gedaechtnis()[f.id];
  let marke = '';
  if (lektion.pos >= lektion.gesamt) marke = '<span class="marke nochmal">🔁 Nochmal versuchen</span>';
  else if (!g) marke = '<span class="marke neu">✨ Neu</span>';
  else if (g.kasten === 0) marke = '<span class="marke schwach">💪 Hattest du falsch</span>';
  const herkunft = lektion.art === 'wiederholung' ? '<span class="marke kap">Kap. ' + f.kap + '</span>' : '';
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

  if (f.typ === 'freitext') { freitextAuswerten(f); return; }

  let richtig;
  if (f.typ === 'auswahl') richtig = lektion.antwort === f.richtig;
  else if (f.typ === 'wahrfalsch') richtig = (lektion.antwort === 1) === f.richtig;
  else {
    const a = normal(lektion.antwort);
    richtig = f.antworten.some((x) => normal(x) === a || normal(x).replace(/\s/g, '') === a.replace(/\s/g, ''));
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
  ergebnisZeigen(richtig, loesung + esc(f.erklaerung || ''));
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
  } else {
    lektion.liste.push(f); // falsche Fragen kommen am Ende der Lektion nochmal
  }
  $('#lektionXp').textContent = lektion.xp + ' XP';
  $('#lektionUnten').className = 'lektion-unten offen ' + (richtig ? 'gut' : 'schlecht');
  const g = gedaechtnis()[f.id];
  const wann = ersterVersuch && richtig && g
    ? '<p class="rm-wann">🗓️ Die Eule fragt das wieder ' + (ABSTAND[g.kasten] === 1 ? 'morgen' : 'in ' + ABSTAND[g.kasten] + ' Tagen') + '.</p>'
    : '';
  const notiz = 'bwl-' + f.kap;
  $('#lektionRueckmeldung').innerHTML =
    '<p class="rm-titel">' + (richtig ? zufall(LOB) : (freitext ? 'Kommt nochmal dran 💪' : 'Nicht ganz 😕')) + '</p>' +
    (freitext && richtig ? '' : '<p class="rm-text">' + text + '</p>') + wann +
    (!richtig && typeof leserOeffnen === 'function' && typeof notizMitId === 'function' && notizMitId(notiz)
      ? '<button type="button" class="text-knopf" id="nachlesen">📖 In den Notizen nachlesen</button>' : '');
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

/* ---------- Ende der Lektion ---------- */
function lektionFertig() {
  const quote = lektion.richtigErst / lektion.gesamt;
  const sterne = quote >= 0.9 ? 3 : quote >= 0.7 ? 2 : 1;
  const zielGeschafft = xpGutschreiben(lektion.xp);
  const istKapitel = lektion.art === 'kapitel';
  if (istKapitel) {
    const id = 'bwl-' + lektion.kapitel.nr;
    const fortschritt = lesen(QUIZ_SPEICHER.fortschritt, {});
    const alt = fortschritt[id];
    fortschritt[id] = { sterne: Math.max(sterne, alt ? alt.sterne : 0), beste: Math.max(quote, alt ? alt.beste : 0) };
    schreiben(QUIZ_SPEICHER.fortschritt, fortschritt);
  }
  const ziel = tagesziel();
  const xpTag = xpHeute();

  $('#lektionBalken').style.width = '100%';
  $('#lektionUnten').className = 'lektion-unten';
  $('#lektionRueckmeldung').innerHTML = '';
  $('#lektionPruefen').textContent = 'Fertig';
  $('#lektionPruefen').disabled = false;
  $('#lektionInhalt').innerHTML =
    '<div class="lektion-ende">' +
    '<img src="icons/icon.svg" alt="" width="120" height="120" class="ende-eule">' +
    '<h2>' + (istKapitel ? 'Lektion geschafft!' : 'Wiederholung geschafft!') + '</h2>' +
    '<p class="leise">' + (istKapitel ? 'Kapitel ' + lektion.kapitel.nr + ' · ' + esc(lektion.kapitel.titel) : 'Fragen aus mehreren Kapiteln') + '</p>' +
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
    (istKapitel ? '<button type="button" class="knopf-umriss" id="nochmalKnopf">🔁 Nochmal üben</button>' : '') +
    '</div>';
  const nk = $('#nochmalKnopf');
  if (nk) nk.addEventListener('click', () => lektionStarten(lektion.kapitel.nr));
  lektion.vorbei = true;
  if (typeof eulenFreude === 'function') eulenFreude();
}

/* ---------- Start ---------- */
async function quizStart() {
  try {
    const a = await fetch('quiz/bwl.json');
    if (!a.ok) throw new Error('HTTP ' + a.status);
    quizDaten = await a.json();
  } catch (e) {
    console.warn('Quiz nicht geladen', e);
    return;
  }
  alleFragen = [];
  quizDaten.kapitel.forEach((k) => k.fragen.forEach((f) => { f.kap = k.nr; alleFragen.push(f); }));
  $('#quizPfad').hidden = false;
  zeigeQuizBereich();

  $('#pfad').addEventListener('click', (e) => {
    const k = e.target.closest('.pfad-knopf');
    if (k) lektionStarten(Number(k.dataset.nr));
  });
  $('#wiederholenKnopf').addEventListener('click', wiederholungStarten);
  $('#zielKnopf').addEventListener('click', () => {
    const neu = ZIELE[(ZIELE.indexOf(tagesziel()) + 1) % ZIELE.length];
    schreiben(QUIZ_SPEICHER.ziel, neu);
    zeigeQuizBereich();
    if (typeof zeigeAufgabe === 'function') zeigeAufgabe();
    if (typeof zeigeWoche === 'function') zeigeWoche();
    toast('Neues Tagesziel: ' + neu + ' XP');
  });
  $('#lektionZu').addEventListener('click', lektionSchliessen);
  $('#lektionPruefen').addEventListener('click', () => {
    if (lektion && lektion.vorbei) { lektionSchliessen(); toast('Gesamt: ' + lesen(QUIZ_SPEICHER.xp, 0) + ' XP 🦉'); return; }
    pruefen();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !$('#lektion').hidden && $('#leser').hidden) lektionSchliessen();
  });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) zeigeQuizBereich(); });
}
// Für app.js: nach „Zurücksetzen“ oder Datum-Simulation neu zeichnen
const zeigePfad = zeigeQuizBereich;
quizStart();
