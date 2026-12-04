'use strict';

/* =========================================================
   Nachteule – Lern-Erinnerungs-App (Prototyp)
   Alles läuft im Browser. Gespeichert wird nur in localStorage.
   ========================================================= */

const SPEICHER = {
  sim: 'nachteule.simulation',      // { aktiv: true/false, datum: 'JJJJ-MM-TT' }
  erledigt: 'nachteule.erledigt',   // Liste der Tage, an denen die Aufgabe abgehakt wurde
  erinnerung: 'nachteule.erinnerung'
};

// Versionsnummer der App: zusammen mit VERSION in sw.js hochzählen
const APP_VERSION = 16;

// Zitat des Tages: kommt jeden Morgen mit der Push-Nachricht und steht auf der Spruch-Karte
const ZITATE = [
  { text: 'Tu es oder tu es nicht. Es gibt kein Versuchen.', wer: 'Yoda', quelle: 'Star Wars: Das Imperium schlägt zurück' },
  { text: 'Es sind unsere Entscheidungen, die zeigen, wer wir wirklich sind, viel mehr als unsere Fähigkeiten.', wer: 'Albus Dumbledore', quelle: 'Harry Potter und die Kammer des Schreckens' },
  { text: 'Wir müssen nur entscheiden, was wir mit der Zeit anfangen, die uns gegeben ist.', wer: 'Gandalf', quelle: 'Der Herr der Ringe' },
  { text: 'Warum fallen wir? Damit wir lernen, uns wieder aufzurappeln.', wer: 'Thomas Wayne', quelle: 'Batman Begins' },
  { text: 'Einfach schwimmen, einfach schwimmen!', wer: 'Dorie', quelle: 'Findet Nemo' },
  { text: 'Gestern ist Geschichte, morgen ein Rätsel, aber heute ist ein Geschenk.', wer: 'Meister Oogway', quelle: 'Kung Fu Panda' },
  { text: 'Carpe diem. Nutzt den Tag!', wer: 'John Keating', quelle: 'Der Club der toten Dichter' },
  { text: 'Es zählt nicht, wie hart du zuschlagen kannst, sondern wie viel du einstecken kannst und trotzdem weitermachst.', wer: 'Rocky Balboa', quelle: 'Rocky Balboa' },
  { text: 'Die Vergangenheit kann wehtun. Aber du kannst davor weglaufen oder von ihr lernen.', wer: 'Rafiki', quelle: 'Der König der Löwen' },
  { text: 'Aus großer Kraft folgt große Verantwortung.', wer: 'Onkel Ben', quelle: 'Spider-Man' },
  { text: 'Möge die Macht mit dir sein.', wer: 'Han Solo', quelle: 'Star Wars' },
  { text: 'Ich komme wieder.', wer: 'Der Terminator', quelle: 'Terminator' },
  { text: 'Jeder kann kochen!', wer: 'Auguste Gusteau', quelle: 'Ratatouille' },
  { text: 'Das habe ich noch nie vorher versucht, also bin ich völlig sicher, dass ich es schaffe.', wer: 'Pippi Langstrumpf', quelle: 'Astrid Lindgren' },
  { text: 'Es ist nicht genug zu wissen, man muss auch anwenden; es ist nicht genug zu wollen, man muss auch tun.', wer: 'Johann Wolfgang von Goethe', quelle: '' },
  { text: 'Nicht weil es schwer ist, wagen wir es nicht, sondern weil wir es nicht wagen, ist es schwer.', wer: 'Seneca', quelle: '' },
  { text: 'Man braucht nichts im Leben zu fürchten, man muss nur alles verstehen.', wer: 'Marie Curie', quelle: '' },
  { text: 'Phantasie ist wichtiger als Wissen.', wer: 'Albert Einstein', quelle: '' },
  { text: 'Ich bin immer und immer wieder gescheitert. Und genau deshalb habe ich Erfolg.', wer: 'Michael Jordan', quelle: '' },
  { text: 'Wer kämpft, kann verlieren. Wer nicht kämpft, hat schon verloren.', wer: 'Bertolt Brecht', quelle: '' },
  { text: 'Man muss das Unmögliche versuchen, um das Mögliche zu erreichen.', wer: 'Hermann Hesse', quelle: '' },
  { text: 'Bleibt hungrig, bleibt tollkühn.', wer: 'Steve Jobs', quelle: 'Rede in Stanford, 2005' },
  { text: 'Das Leben ist wie eine Schachtel Pralinen. Man weiß nie, was man kriegt.', wer: 'Forrest Gump', quelle: 'Forrest Gump' }
];
function zitatText(z) {
  return '„' + z.text + '“ – ' + z.wer + (z.quelle && z.quelle !== z.wer ? ' (' + z.quelle + ')' : '');
}

const WOCHENTAGE = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
const MONATE = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli',
  'August', 'September', 'Oktober', 'November', 'Dezember'];

let plan = null;        // Inhalt von lernplan.json
let spruchNr = 0;

const $ = (sel) => document.querySelector(sel);

/* ---------- Speicher (mit Schutz, falls localStorage gesperrt ist) ---------- */
function lesen(schluessel, ersatz) {
  try {
    const wert = localStorage.getItem(schluessel);
    return wert === null ? ersatz : JSON.parse(wert);
  } catch (e) { return ersatz; }
}
function schreiben(schluessel, wert) {
  try { localStorage.setItem(schluessel, JSON.stringify(wert)); } catch (e) { /* egal */ }
}

/* ---------- Datum ---------- */
function isoDatum(d) {
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
function ausIso(s) {
  const [j, m, t] = s.split('-').map(Number);
  return new Date(j, m - 1, t);
}
function plusTage(s, n) {
  const d = ausIso(s);
  d.setDate(d.getDate() + n);
  return isoDatum(d);
}
function tageZwischen(von, bis) {
  return Math.round((ausIso(bis) - ausIso(von)) / 86400000);
}
function heute() {
  const sim = lesen(SPEICHER.sim, null);
  if (sim && sim.aktiv && /^\d{4}-\d{2}-\d{2}$/.test(sim.datum)) return sim.datum;
  return isoDatum(new Date());
}
function langDatum(s) {
  const d = ausIso(s);
  return WOCHENTAGE[d.getDay()] + ', ' + d.getDate() + '. ' + MONATE[d.getMonth()];
}
function kurzDatum(s) {
  const d = ausIso(s);
  return String(d.getDate()).padStart(2, '0') + '.' + String(d.getMonth() + 1).padStart(2, '0') + '.';
}
function wochentagKurz(s) {
  return WOCHENTAGE[ausIso(s).getDay()].slice(0, 2);
}

/* ---------- Hilfen ---------- */
function esc(text) {
  return String(text).replace(/[&<>"']/g, (z) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[z]));
}
function eintragFuer(datum) {
  return plan.tage.find((t) => t.datum === datum) || null;
}
function klausurFuer(fach) {
  if (!plan) return null; // Lernplan noch nicht geladen
  return plan.klausuren.find((k) => k.fach === fach) || null;
}
function fachKlasse(fach) {
  const i = plan ? plan.klausuren.findIndex((k) => k.fach === fach) : -1;
  return 'fach-' + (i < 0 ? 0 : i % 4);
}
function fachKurz(fach) {
  const k = klausurFuer(fach);
  return k && k.kurz ? k.kurz : fach;
}
function chip(fach) {
  return '<span class="chip ' + fachKlasse(fach) + '">' + esc(fachKurz(fach)) + '</span>';
}
function naechsteKlausur(ab) {
  return plan.klausuren
    .filter((k) => tageZwischen(ab, k.datum) >= 0)
    .sort((a, b) => (a.datum < b.datum ? -1 : 1))[0] || null;
}
function tageText(n) {
  return n === 1 ? '1 Tag' : n + ' Tage';
}

/* ---------- 1. Morgennachricht ---------- */
function zeigeMorgen() {
  const h = heute();
  const t = eintragFuer(h);
  let html;

  if (t) {
    const k = klausurFuer(t.fach);
    let countdown = '';
    if (k) {
      const rest = tageZwischen(h, k.datum);
      if (rest > 1) countdown = ' Noch <b>' + tageText(rest) + '</b> bis zur Klausur in <b>' + esc(t.fach) + '</b>.';
      else if (rest === 1) countdown = ' <b>Morgen</b> ist schon die Klausur in <b>' + esc(t.fach) + '</b>!';
      else if (rest === 0) countdown = ' <b>Heute</b> ist die Klausur in <b>' + esc(t.fach) + '</b>. Tief durchatmen!';
    }
    html =
      '<p class="gruss">Guten Morgen, raus aus den Federn!</p>' +
      '<p>Heute steht an: <b>' + esc(t.thema) + '</b> ' + chip(t.fach) + '.' + countdown + '</p>' +
      '<p>Du schaffst das, viel Erfolg beim Lernen!</p>';
  } else {
    const k = naechsteKlausur(h);
    const rest = k ? tageZwischen(h, k.datum) : null;
    html =
      '<p class="gruss">Guten Morgen, raus aus den Federn!</p>' +
      '<p>Für heute steht nichts im Lernplan. Wiederhole alte Themen oder gönn dir eine Pause.</p>' +
      (!k ? '<p>Alle Klausuren geschafft. Stolz auf dich!</p>'
        : rest === 0 ? '<p><b>Heute</b> ist die Klausur in <b>' + esc(k.fach) + '</b>. Viel Erfolg, du bist bereit!</p>'
        : rest === 1 ? '<p><b>Morgen</b> ist die Klausur in <b>' + esc(k.fach) + '</b>. Früh schlafen gehen!</p>'
        : '<p>Noch <b>' + tageText(rest) + '</b> bis zur Klausur in <b>' + esc(k.fach) + '</b>.</p>');
  }

  const blase = $('#morgen');
  blase.innerHTML = html;
  // Animation neu starten
  blase.style.animation = 'none';
  void blase.offsetWidth;
  blase.style.animation = '';
}

/* ---------- 3. Tagesaufgabe + Serie ---------- */
function erledigteTage() {
  return new Set(lesen(SPEICHER.erledigt, []));
}
// Lerntage für die Serie: Tagesaufgabe abgehakt ODER Quiz-Tagesziel erreicht
function lerntage() {
  const tage = erledigteTage();
  const ziel = lesen('nachteule.tagesziel', 20);
  const xpTage = lesen('nachteule.xpTage', {});
  Object.keys(xpTage).forEach((d) => { if (xpTage[d] >= ziel) tage.add(d); });
  return tage;
}
function serieBerechnen() {
  const fertig = lerntage();
  const ersterTag = plan.tage.length ? plan.tage[0].datum : heute();
  let tag = heute();
  if (!fertig.has(tag)) tag = plusTage(tag, -1); // heute noch offen: Serie von gestern zählt weiter
  let anzahl = 0;
  while (tag >= ersterTag) {
    if (fertig.has(tag)) anzahl++;
    else if (eintragFuer(tag)) break; // Lerntag nicht geschafft: Serie endet
    // freie Tage (ohne Plan) unterbrechen die Serie nicht
    tag = plusTage(tag, -1);
  }
  return anzahl;
}
function zeigeAufgabe() {
  const h = heute();
  const t = eintragFuer(h);
  const knopf = $('#aufgabeKnopf');
  const fertig = erledigteTage().has(h);

  knopf.disabled = !t;
  knopf.classList.toggle('erledigt', !!t && fertig);
  knopf.setAttribute('aria-pressed', String(!!t && fertig));
  $('#aufgabeText').textContent = t ? (t.aufgabe || 'Thema lernen: ' + t.thema) : 'Heute frei';

  const serie = serieBerechnen();
  $('#serieZahl').textContent = serie;
  $('#serieText').textContent = serie === 1 ? 'Tag am Stück' : 'Tage am Stück';
}
function aufgabeUmschalten() {
  const h = heute();
  if (!eintragFuer(h)) return;
  const fertig = erledigteTage();
  if (fertig.has(h)) {
    fertig.delete(h);
  } else {
    fertig.add(h);
    eulenFreude();
  }
  schreiben(SPEICHER.erledigt, Array.from(fertig).sort());
  zeigeAufgabe();
  zeigeWoche();
  if (fertig.has(h)) {
    const s = serieBerechnen();
    toast(s > 1 ? 'Stark! Serie: ' + s + ' Tage 🔥' : 'Erster Tag geschafft! 🔥');
  }
}

/* ---------- 4. Notion-Link ---------- */
function zeigeNotion() {
  const t = eintragFuer(heute());
  const link = $('#notion');
  if (t && t.notion) {
    link.href = t.notion;
    link.classList.remove('aus');
    link.removeAttribute('aria-disabled');
  } else {
    link.href = '#';
    link.classList.add('aus');
    link.setAttribute('aria-disabled', 'true');
  }
}

/* ---------- 2. Quiz zum Vortag ---------- */
function zeigeQuiz() {
  const h = heute();
  const box = $('#quiz');
  // Letzter Lerntag VOR heute (normalerweise gestern)
  const vorher = plan.tage
    .filter((t) => t.datum < h && t.quiz)
    .sort((a, b) => (a.datum < b.datum ? 1 : -1))[0];

  if (!vorher) {
    box.innerHTML =
      '<div class="karte-kopf"><span>🧠 Wiederholung</span></div>' +
      '<p class="leise" style="margin:8px 0 0">Noch nichts zu wiederholen. Ab morgen frage ich dich hier Stoff vom Vortag ab.</p>';
    return;
  }

  const q = vorher.quiz;
  const titel = vorher.datum === plusTage(h, -1) ? 'Wiederholung von gestern' : 'Wiederholung vom ' + kurzDatum(vorher.datum);
  box.innerHTML =
    '<div class="karte-kopf"><span>🧠 ' + titel + '</span>' + chip(vorher.fach) + '</div>' +
    '<p class="quiz-thema">' + esc(vorher.thema) + '</p>' +
    '<p class="quiz-frage">' + esc(q.frage) + '</p>' +
    '<div class="optionen">' +
    q.optionen.map((o, i) =>
      '<button type="button" class="option" data-i="' + i + '"><b>' + String.fromCharCode(65 + i) + '</b><span>' + esc(o) + '</span></button>'
    ).join('') +
    '</div>' +
    '<div class="feedback" id="feedback" hidden></div>';

  box.querySelectorAll('.option').forEach((knopf) => {
    knopf.addEventListener('click', () => beantworten(Number(knopf.dataset.i), q));
  });
}
function beantworten(gewaehlt, q) {
  const richtig = gewaehlt === q.richtig;
  document.querySelectorAll('#quiz .option').forEach((knopf) => {
    const i = Number(knopf.dataset.i);
    knopf.disabled = true;
    if (i === q.richtig) knopf.classList.add('richtig');
    else if (i === gewaehlt) knopf.classList.add('falsch');
  });
  const fb = $('#feedback');
  fb.className = 'feedback ' + (richtig ? 'ok' : 'nein');
  fb.innerHTML =
    '<b>' + (richtig ? 'Richtig! 🎉' : 'Leider falsch.') + '</b> ' + esc(q.erklaerung) +
    ' <button type="button" id="nochmal">Nochmal</button>';
  fb.hidden = false;
  $('#nochmal').addEventListener('click', zeigeQuiz);
  if (richtig) eulenFreude();
}

/* ---------- 5. Countdown ---------- */
function zeigeCountdowns() {
  const h = heute();
  const naechste = naechsteKlausur(h);
  $('#countdowns').innerHTML = plan.klausuren.map((k) => {
    const rest = tageZwischen(h, k.datum);
    let zahl;
    if (rest > 1) zahl = rest + '<small>Tage</small>';
    else if (rest === 1) zahl = '1<small>Tag</small>';
    else if (rest === 0) zahl = 'Heute!';
    else zahl = '✓<small>geschafft</small>';
    const wann = wochentagKurz(k.datum) + ' ' + kurzDatum(k.datum) + (k.uhrzeit ? ' · ' + k.uhrzeit : '');
    const istNaechste = naechste && naechste.fach === k.fach;
    return '<div class="countdown ' + fachKlasse(k.fach) + (istNaechste ? ' naechste' : '') + '">' +
      (istNaechste ? '<div class="marke">ALS NÄCHSTES</div>' : '') +
      '<div class="fach-name">' + esc(k.fach) + '</div>' +
      '<div class="tage">' + zahl + '</div>' +
      '<div class="wann">' + wann + '</div>' +
      '</div>';
  }).join('');
}

/* ---------- 6. Motivationsspruch ---------- */
function zeigeSpruch(neu) {
  const el = $('#spruchText');
  const z = ZITATE[spruchNr % ZITATE.length];
  el.textContent = '„' + z.text + '“';
  $('#spruchWer').textContent = '– ' + z.wer + (z.quelle && z.quelle !== z.wer ? ', ' + z.quelle : '');
  if (neu) {
    el.classList.remove('neu');
    void el.offsetWidth;
    el.classList.add('neu');
  }
}
function spruchFuerTag() {
  // Jeden Tag ein anderer Spruch
  spruchNr = Math.abs(Math.round(ausIso(heute()).getTime() / 86400000)) % ZITATE.length;
}

/* ---------- Lernzettel in der App (offline) ---------- */
let notizen = [];
function notizMitId(id) { return notizen.find((n) => n.id === id); }
function zeigeSpickzettel() {
  const t = eintragFuer(heute());
  const ids = (t && t.notizen ? t.notizen : []).filter(notizMitId);
  const knopf = $('#spickzettel');
  knopf.hidden = ids.length === 0;
  knopf.dataset.ids = ids.join(',');
}
// Seite darunter nicht mitscrollen, solange ein Vollbild-Fenster offen ist
function scrollSperre() {
  const offen = ['#leser', '#lektion', '#fachSeite'].some((id) => { const e = $(id); return e && !e.hidden; });
  document.body.style.overflow = offen ? 'hidden' : '';
}
function leserOeffnen(ids, aktiv) {
  const liste = ids.map(notizMitId).filter(Boolean);
  if (!liste.length) return;
  const n = notizMitId(aktiv) || liste[0];
  $('#leserReiter').innerHTML = liste.length > 1
    ? liste.map((x) => '<button type="button" data-id="' + esc(x.id) + '" aria-pressed="' + (x.id === n.id) + '">' + esc(x.kurz) + '</button>').join('')
    : '';
  $('#leserReiter').dataset.ids = liste.map((x) => x.id).join(',');
  $('#leserTitel').textContent = n.titel;
  $('#leserText').innerHTML = n.html; // eigene Notizen, beim Bauen schon sicher umgewandelt
  $('#leserNotion').href = n.notion;
  $('#leser').hidden = false;
  $('#leserInhalt').scrollTop = 0;
  const aktivKnopf = $('#leserReiter button[aria-pressed="true"]');
  if (aktivKnopf) aktivKnopf.scrollIntoView({ inline: 'center', block: 'nearest' });
  scrollSperre();
  $('#leserZu').focus();
}
function leserSchliessen() {
  $('#leser').hidden = true;
  scrollSperre();
}

/* ---------- 7. Woche ---------- */
function zeigeWoche() {
  const h = heute();
  const fertig = lerntage();
  let html = '';
  for (let i = 0; i < 7; i++) {
    const d = plusTage(h, i);
    const t = eintragFuer(d);
    const klausuren = plan.klausuren.filter((k) => k.datum === d);
    let was = '';
    klausuren.forEach((k) => {
      was += '<div class="klausur-hinweis">📝 Klausur ' + esc(k.fach) + (k.uhrzeit ? ' um ' + k.uhrzeit : '') + '</div>';
    });
    if (t) {
      was += chip(t.fach) + (t.notion
        ? '<div><a class="thema-link" href="' + esc(t.notion) + '" target="_blank" rel="noopener">' + esc(t.thema) + ' ↗</a></div>'
        : '<div>' + esc(t.thema) + '</div>');
    }
    if (!was) was = '<span class="leise">Frei: Pause oder Wiederholung</span>';
    const status = fertig.has(d) ? '✅' : (i === 0 ? '👉' : '');
    html +=
      '<li class="' + (i === 0 ? 'heute' : '') + '">' +
      '<div class="tag">' + (i === 0 ? 'Heute' : (i === 1 ? 'Morgen' : wochentagKurz(d))) + '<small>' + kurzDatum(d) + '</small></div>' +
      '<div class="was">' + was + '</div>' +
      '<div class="status" aria-hidden="true">' + status + '</div>' +
      '</li>';
  }
  $('#woche').innerHTML = html;
}

/* ---------- 8. Erinnerung (nur angedeutet) ---------- */
function zeigeErinnerungsKnopf() {
  const an = lesen(SPEICHER.erinnerung, false);
  const knopf = $('#erinnerung');
  knopf.classList.toggle('aktiv', an);
  knopf.textContent = an ? '✓ Erinnerung aktiv · jeden Morgen 7:00 (Demo)' : '🔔 Erinnerung aktivieren';
}
function erinnerungOeffnen() {
  const t = eintragFuer(heute());
  // Zitat des Tages (gleiche Auswahl wie auf der Spruch-Karte beim Öffnen)
  const z = ZITATE[Math.abs(Math.round(ausIso(heute()).getTime() / 86400000)) % ZITATE.length];
  $('#pushText').textContent = (t
    ? 'Guten Morgen! Heute steht an: ' + t.thema + '. 🦉'
    : 'Guten Morgen! Heute ist frei. Lust auf eine kurze Wiederholung? 🦉') +
    '\n💬 ' + zitatText(z);
  $('#sheet').hidden = false;
  $('#sheetOk').focus();
}
function erinnerungSchliessen() {
  $('#sheet').hidden = true;
  schreiben(SPEICHER.erinnerung, true);
  zeigeErinnerungsKnopf();
  toast('Erinnerung gemerkt (Demo)');
}

/* ---------- Demo: Datum simulieren ---------- */
function zeigeDemo() {
  const sim = lesen(SPEICHER.sim, { aktiv: false, datum: isoDatum(new Date()) });
  $('#simSchalter').checked = !!sim.aktiv;
  $('#simDatum').value = sim.datum || isoDatum(new Date());
  $('#simDatum').disabled = !sim.aktiv;
  $('#simZurueck').disabled = !sim.aktiv;
  $('#simVor').disabled = !sim.aktiv;
  $('#demoKnopf').classList.toggle('aktiv', !!sim.aktiv);
  $('#demoKnopf').textContent = sim.aktiv ? 'Demo · ' + kurzDatum(sim.datum) : 'Demo';
}
function simSetzen(aktiv, datum) {
  schreiben(SPEICHER.sim, { aktiv: aktiv, datum: datum });
  allesZeigen();
}

/* ---------- Kleine Effekte ---------- */
function eulenFreude() {
  const eule = $('#eule');
  eule.classList.remove('huepf');
  void eule.offsetWidth;
  eule.classList.add('huepf');
}
let toastTimer = null;
function toast(text) {
  const el = $('#toast');
  el.textContent = text;
  el.classList.add('zeigen');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('zeigen'), 2400);
}

/* ---------- Alles anzeigen ---------- */
function allesZeigen() {
  $('#datum').textContent = langDatum(heute());
  spruchFuerTag();
  zeigeDemo();
  zeigeMorgen();
  zeigeAufgabe();
  zeigeNotion();
  zeigeSpickzettel();
  zeigeQuiz();
  zeigeCountdowns();
  zeigeSpruch(false);
  zeigeWoche();
  zeigeErinnerungsKnopf();
  if (typeof zeigePfad === 'function') zeigePfad(); // Quiz-Bereich (quiz.js)
}

/* ---------- Bedienung verbinden ---------- */
function knoepfeVerbinden() {
  $('#aufgabeKnopf').addEventListener('click', aufgabeUmschalten);
  $('#spruch').addEventListener('click', () => { spruchNr++; zeigeSpruch(true); });
  $('#erinnerung').addEventListener('click', erinnerungOeffnen);
  $('#sheetOk').addEventListener('click', erinnerungSchliessen);
  $('#sheet').addEventListener('click', (e) => { if (e.target.id === 'sheet') erinnerungSchliessen(); });
  $('#notion').addEventListener('click', (e) => { if ($('#notion').classList.contains('aus')) e.preventDefault(); });
  $('#spickzettel').addEventListener('click', () => leserOeffnen($('#spickzettel').dataset.ids.split(',')));
  $('#leserReiter').addEventListener('click', (e) => {
    const k = e.target.closest('button');
    if (k) leserOeffnen($('#leserReiter').dataset.ids.split(','), k.dataset.id);
  });
  $('#leserZu').addEventListener('click', leserSchliessen);

  $('#demoKnopf').addEventListener('click', () => {
    const panel = $('#demoPanel');
    panel.hidden = !panel.hidden;
    $('#demoKnopf').setAttribute('aria-expanded', String(!panel.hidden));
  });
  $('#simSchalter').addEventListener('change', (e) => {
    const datum = $('#simDatum').value || isoDatum(new Date());
    simSetzen(e.target.checked, datum);
  });
  $('#simDatum').addEventListener('change', (e) => {
    if (e.target.value) simSetzen(true, e.target.value);
  });
  $('#simZurueck').addEventListener('click', () => simSetzen(true, plusTage(heute(), -1)));
  $('#simVor').addEventListener('click', () => simSetzen(true, plusTage(heute(), 1)));
  $('#zuruecksetzen').addEventListener('click', () => {
    if (confirm('Serie, abgehakte Aufgaben, Erinnerung und Quiz-Fortschritt zurücksetzen?')) {
      schreiben(SPEICHER.erledigt, []);
      schreiben('nachteule.quiz', {});
      schreiben('nachteule.xp', 0);
      schreiben('nachteule.xpTage', {});
      schreiben('nachteule.gedaechtnis', {});
      schreiben('nachteule.verlauf', []);
      schreiben('nachteule.pruefungen', {});
      schreiben('nachteule.schaetze', {});
      schreiben('nachteule.trophaeen', {});
      if (typeof zeigePfad === 'function') zeigePfad();
      schreiben(SPEICHER.erinnerung, false);
      allesZeigen();
      toast('Zurückgesetzt');
    }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !$('#sheet').hidden) erinnerungSchliessen();
    if (e.key === 'Escape' && !$('#leser').hidden) { leserSchliessen(); e.preventDefault(); }
  });
  // Neuer Tag, während die App offen ist? Beim Zurückkehren neu zeichnen.
  document.addEventListener('visibilitychange', () => { if (!document.hidden) allesZeigen(); });
}

/* ---------- Start ---------- */
async function start() {
  try {
    const antwort = await fetch('lernplan.json');
    if (!antwort.ok) throw new Error('HTTP ' + antwort.status);
    plan = await antwort.json();
    if (!Array.isArray(plan.tage) || !Array.isArray(plan.klausuren)) throw new Error('Aufbau falsch');
  } catch (fehler) {
    $('#inhalt').innerHTML =
      '<div class="fehler"><b>Der Lernplan konnte nicht geladen werden.</b><br>' +
      'Öffne die App über einen Webserver (z. B. GitHub Pages oder <code>python3 -m http.server</code>), ' +
      'nicht per Doppelklick auf die Datei. Prüfe auch, ob lernplan.json gültiges JSON ist.</div>';
    console.error(fehler);
    return;
  }
  // Lernzettel aller Fächer (BWL, Finance …)
  const teile = await Promise.all(['notizen/bwl.json', 'notizen/finance.json'].map(async (datei) => {
    try {
      const a = await fetch(datei);
      return a.ok ? (await a.json()).notizen || [] : [];
    } catch (e) {
      console.warn('Notizen nicht geladen: ' + datei, e);
      return [];
    }
  }));
  notizen = teile.flat();
  knoepfeVerbinden();
  allesZeigen();
  // Fächer-Übersicht jetzt mit Klausur-Countdown neu zeichnen
  if (typeof zeigeQuizBereich === 'function') zeigeQuizBereich();
}

start();

// Service Worker: macht die App offline-fähig
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  // Der Service Worker meldet seine Version. Ist sie neuer als diese Seite: einmal neu laden.
  navigator.serviceWorker.addEventListener('message', (e) => {
    const v = e.data && e.data.version;
    if (!v || v === APP_VERSION) return;
    const schonVersucht = sessionStorage.getItem('nachteule.neugeladen') === String(v);
    if (!schonVersucht) {
      sessionStorage.setItem('nachteule.neugeladen', String(v));
      location.reload();
    }
  });
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js')
      .then(() => { if (navigator.serviceWorker.controller) navigator.serviceWorker.controller.postMessage('version?'); })
      .catch((e) => console.warn('Service Worker nicht registriert', e));
  });
}
