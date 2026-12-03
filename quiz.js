/* Nachteule – BWL-Quiz im Lektions-Stil
   Lernpfad mit 10 Kapiteln, je Lektion 8 gemischte Fragen:
   Auswahl, Wahr/Falsch, Lücke und Freitext. Falsche Fragen kommen am Ende nochmal.
   Fortschritt (Sterne, XP) bleibt im localStorage. Nutzt $, esc, lesen, schreiben, toast,
   eulenFreude und leserOeffnen aus app.js. */

const QUIZ_SPEICHER = { fortschritt: 'nachteule.quiz', xp: 'nachteule.xp' };
const LEKTION_MIX = { auswahl: 4, wahrfalsch: 2, luecke: 1, freitext: 1 };
const LOB = ['Super! 🎉', 'Richtig! 🦉', 'Stark! 💪', 'Genau so! ✨', 'Klasse! 🔥'];

let quizDaten = null;
let lektion = null; // { kapitel, liste, pos, gesamt, richtigErst, xp, fehler, aktuell, antwort, geprueft }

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

/* ---------- Lernpfad auf der Startseite ---------- */
function zeigePfad() {
  if (!quizDaten) return;
  const fortschritt = lesen(QUIZ_SPEICHER.fortschritt, {});
  const naechstes = quizDaten.kapitel.find((k) => !fortschritt['bwl-' + k.nr]);
  $('#xpZahl').textContent = lesen(QUIZ_SPEICHER.xp, 0);
  $('#pfad').innerHTML = quizDaten.kapitel.map((k, i) => {
    const f = fortschritt['bwl-' + k.nr];
    const sterne = f ? f.sterne : 0;
    const istNaechstes = naechstes && naechstes.nr === k.nr;
    const versatz = [0, 1, 2, 1, 0, -1, -2, -1][i % 8];
    return '<li class="pfad-punkt" style="--versatz:' + versatz + '">' +
      (istNaechstes ? '<span class="pfad-start">START</span>' : '') +
      '<button type="button" class="pfad-knopf' + (f ? ' fertig' : '') + (istNaechstes ? ' naechstes' : '') + '" data-nr="' + k.nr + '" ' +
      'aria-label="Kapitel ' + k.nr + ': ' + esc(k.titel) + (f ? ', ' + sterne + ' von 3 Sternen' : '') + '">' +
      (f ? (sterne === 3 ? '👑' : '✓') : k.nr) + '</button>' +
      '<span class="pfad-sterne" aria-hidden="true">' + '★'.repeat(sterne) + '<span class="leer">' + '★'.repeat(3 - sterne) + '</span></span>' +
      '<span class="pfad-titel">Kap. ' + k.nr + ' · ' + esc(k.titel) + '</span>' +
      '</li>';
  }).join('');
}

/* ---------- Lektion starten ---------- */
function lektionStarten(nr) {
  const kapitel = quizDaten.kapitel.find((k) => k.nr === nr);
  if (!kapitel) return;
  const auswahl = [];
  Object.entries(LEKTION_MIX).forEach(([typ, anzahl]) => {
    auswahl.push(...mischen(kapitel.fragen.filter((f) => f.typ === typ)).slice(0, anzahl));
  });
  // Gemischt, aber die Freitext-Frage kommt zum Schluss (da muss man am meisten nachdenken)
  const ohneFrei = mischen(auswahl.filter((f) => f.typ !== 'freitext'));
  const liste = ohneFrei.concat(auswahl.filter((f) => f.typ === 'freitext'));
  lektion = { kapitel, liste, pos: 0, gesamt: liste.length, richtigErst: 0, xp: 0, wiederholt: new Set() };
  $('#lektion').hidden = false;
  document.body.style.overflow = 'hidden';
  zeigeFrage();
}

function lektionSchliessen() {
  if (lektion && lektion.pos < lektion.liste.length && lektion.pos > 0 &&
      !confirm('Lektion abbrechen? Dein Fortschritt in dieser Lektion geht verloren.')) return;
  $('#lektion').hidden = true;
  document.body.style.overflow = '';
  lektion = null;
  zeigePfad();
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
  const fertig = Math.min(lektion.pos, lektion.gesamt);
  $('#lektionBalken').style.width = Math.round((fertig / lektion.liste.length) * 100) + '%';
  $('#lektionXp').textContent = lektion.xp + ' XP';
  $('#lektionUnten').className = 'lektion-unten';
  $('#lektionRueckmeldung').innerHTML = '';
  $('#lektionPruefen').textContent = 'Prüfen';
  $('#lektionPruefen').disabled = true;

  const nochmal = lektion.pos >= lektion.gesamt ? '<span class="nochmal">🔁 Nochmal versuchen</span>' : '';
  let html = '<p class="lektion-typ">' + nochmal + TYP_TITEL[f.typ] + '</p>';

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

  // Richtige Lösung markieren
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
      '<span class="stichwort ' + (treffer[i] ? 'ja' : 'nein') + '">' + (treffer[i] ? '✓ ' : '✗ ') + esc((f.stichwort_namen && f.stichwort_namen[i]) || alts[0]) + '</span>').join('') + '</p>' +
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
  if (richtig) {
    lektion.xp += ersterVersuch ? 10 : 5;
    if (ersterVersuch) lektion.richtigErst++;
  } else {
    lektion.liste.push(f); // Duolingo-Prinzip: falsche Fragen am Ende nochmal
  }
  $('#lektionXp').textContent = lektion.xp + ' XP';
  $('#lektionUnten').className = 'lektion-unten offen ' + (richtig ? 'gut' : 'schlecht');
  const notiz = lektion.kapitel.notiz;
  $('#lektionRueckmeldung').innerHTML =
    '<p class="rm-titel">' + (richtig ? zufall(LOB) : (freitext ? 'Kommt nochmal dran 💪' : 'Nicht ganz 😕')) + '</p>' +
    (freitext && richtig ? '' : '<p class="rm-text">' + text + '</p>') +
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
  const id = 'bwl-' + lektion.kapitel.nr;
  const fortschritt = lesen(QUIZ_SPEICHER.fortschritt, {});
  const alt = fortschritt[id];
  fortschritt[id] = { sterne: Math.max(sterne, alt ? alt.sterne : 0), beste: Math.max(quote, alt ? alt.beste : 0) };
  schreiben(QUIZ_SPEICHER.fortschritt, fortschritt);
  schreiben(QUIZ_SPEICHER.xp, lesen(QUIZ_SPEICHER.xp, 0) + lektion.xp);

  $('#lektionBalken').style.width = '100%';
  $('#lektionUnten').className = 'lektion-unten';
  $('#lektionRueckmeldung').innerHTML = '';
  $('#lektionPruefen').textContent = 'Fertig';
  $('#lektionPruefen').disabled = false;
  $('#lektionInhalt').innerHTML =
    '<div class="lektion-ende">' +
    '<img src="icons/icon.svg" alt="" width="120" height="120" class="ende-eule">' +
    '<h2>Lektion geschafft!</h2>' +
    '<p class="leise">Kapitel ' + lektion.kapitel.nr + ' · ' + esc(lektion.kapitel.titel) + '</p>' +
    '<div class="ende-sterne" aria-label="' + sterne + ' von 3 Sternen">' + '★'.repeat(sterne) + '<span class="leer">' + '★'.repeat(3 - sterne) + '</span></div>' +
    '<div class="ende-zahlen">' +
    '<div><b>+' + lektion.xp + '</b><span>XP</span></div>' +
    '<div><b>' + Math.round(quote * 100) + ' %</b><span>auf Anhieb richtig</span></div>' +
    '</div>' +
    '<button type="button" class="knopf-umriss" id="nochmalKnopf">🔁 Nochmal üben</button>' +
    '</div>';
  $('#nochmalKnopf').addEventListener('click', () => lektionStarten(lektion.kapitel.nr));
  lektion.pos = lektion.liste.length; // beim Schließen nicht nachfragen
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
  $('#quizPfad').hidden = false;
  zeigePfad();
  $('#pfad').addEventListener('click', (e) => {
    const k = e.target.closest('.pfad-knopf');
    if (k) lektionStarten(Number(k.dataset.nr));
  });
  $('#lektionZu').addEventListener('click', lektionSchliessen);
  $('#lektionPruefen').addEventListener('click', () => {
    if (lektion && lektion.vorbei) { lektionSchliessen(); toast('Gesamt: ' + lesen(QUIZ_SPEICHER.xp, 0) + ' XP 🦉'); return; }
    pruefen();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !$('#lektion').hidden && $('#leser').hidden) lektionSchliessen();
  });
}
quizStart();
