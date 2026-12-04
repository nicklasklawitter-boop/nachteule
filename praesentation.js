/* ===== Nachteule – Präsentations-Modus =====
   1. Sichert den echten Stand (alle nachteule.*-Einträge).
   2. Lädt einen „leicht fortgeschrittenen“ Beispiel-Stand.
   3. Arthur erklärt die App in einem Tutorial (läuft von allein, mit Pause/Vor/Zurück).
   „Präsentation beenden“ stellt den echten Stand wieder her. */

const PRAES_SPEICHER = 'nachteule.praesentation'; // { sicherung: { schluessel: roherText }, seit }
const PRAES_DATUM = '2026-12-11'; // Demo-Datum: Lernplan läuft seit 10 Tagen, BWL-Klausur in 7 Tagen (danach: heute)

/* ---------- Stand sichern & Beispiel-Stand laden ---------- */
function praesAktiv() { return !!lesen(PRAES_SPEICHER, null); }

function praesSichern() {
  const sicherung = {};
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k && k.startsWith('nachteule.') && k !== PRAES_SPEICHER) sicherung[k] = localStorage.getItem(k);
  }
  schreiben(PRAES_SPEICHER, { sicherung, seit: Date.now() });
}

function praesAllesLoeschen() {
  Object.keys(localStorage).filter((k) => k.startsWith('nachteule.') && k !== PRAES_SPEICHER).forEach((k) => localStorage.removeItem(k));
}

// Fester Zufall, damit die Demo jedes Mal gleich aussieht
function praesZufall(start) {
  let s = start;
  return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
}

function praesBeispielStand() {
  const z = praesZufall(42);
  const ziel = 20;
  // Festes Demo-Datum: der Lernplan läuft schon ein paar Tage, die Klausur rückt näher
  praesAllesLoeschen();
  const echt = isoDatum(new Date());
  schreiben(SPEICHER.sim, { aktiv: true, datum: echt > PRAES_DATUM ? echt : PRAES_DATUM });
  const h = heute();

  // Level: BWL Kapitel 1–7 komplett + Kapitel 8 Level 1 (passt zum Lernplan in einer Woche), Finance Kapitel 1 komplett + Kapitel 2 Level 1
  const fortschritt = {};
  const sterneMuster = [3, 2, 2, 3, 2, 1, 2, 3, 2, 2, 3, 2, 2, 2, 3, 2];
  let n = 0;
  const level = (fach, kap, lvl) => {
    const st = sterneMuster[n++ % sterneMuster.length];
    fortschritt[levelId(fach, kap, lvl)] = { sterne: st, beste: st === 3 ? 0.95 : st === 2 ? 0.8 : 0.65 };
  };
  [1, 2, 3, 4, 5, 6, 7].forEach((k) => [1, 2, 3].forEach((l) => level('bwl', k, l)));
  level('bwl', 8, 1);
  [1, 2, 3].forEach((l) => level('fin', 1, l));
  level('fin', 2, 1);

  // XP der letzten 10 Wochen; die letzten 12 Tage alle mit Tagesziel (Serie 12 🔥), heute halb geschafft
  const xpTage = {};
  for (let i = 70; i >= 1; i--) {
    const d = plusTage(h, -i);
    const wt = ausIso(d).getDay();
    if (i <= 12) { xpTage[d] = Math.round((ziel * (1 + z() * 1.6)) / 5) * 5; continue; }
    if (z() > (wt === 0 || wt === 6 ? 0.35 : 0.65)) continue;
    xpTage[d] = Math.round((ziel * (0.4 + z() * 2)) / 5) * 5;
  }
  xpTage[h] = 10;
  const xp = Object.values(xpTage).reduce((a, b) => a + b, 0);

  // Abgehakte Tagesaufgaben der letzten 12 Tage
  const erledigt = [];
  for (let i = 12; i >= 1; i--) erledigt.push(plusTage(h, -i));

  // Gedächtnis: Fragen der geschafften Kapitel, ein paar wackeln noch (heute fällig)
  const gedaechtnisNeu = {};
  let sicher = 0;
  alleFragen.filter((f) => (f.fach === 'bwl' && f.kap <= 7) || (f.fach === 'fin' && f.kap === 1)).forEach((f) => {
    const r = z();
    let kasten = r < 0.12 ? 0 : r < 0.35 ? 1 : r < 0.75 ? 2 : 3;
    if (kasten === 3 && ++sicher > 40) kasten = 2; // unter 50 sicheren Fragen: der Pokal bleibt noch offen
    gedaechtnisNeu[f.id] = {
      kasten, richtig: kasten + 1, falsch: kasten === 0 ? 1 : Math.round(z()),
      faellig: kasten === 0 ? h : plusTage(h, Math.max(1, ABSTAND[kasten] - Math.floor(z() * 2)))
    };
  });

  // Lern-Verlauf (fürs Tempo der Ampel)
  const verlauf = [];
  Object.keys(fortschritt).forEach((id, i) => {
    const [fach, kap, lvl] = id.split('-');
    verlauf.push({ datum: plusTage(h, -Math.max(1, 28 - i)), fach, kap: Number(kap), level: Number(lvl), art: 'lektion' });
  });
  verlauf.push({ datum: plusTage(h, -2), fach: 'bwl', kap: null, art: 'pruefung' });

  schreiben('nachteule.quiz', fortschritt);
  schreiben('nachteule.xp', xp);
  schreiben('nachteule.xpTage', xpTage);
  schreiben('nachteule.tagesziel', ziel);
  schreiben('nachteule.erledigt', erledigt);
  schreiben('nachteule.gedaechtnis', gedaechtnisNeu);
  schreiben('nachteule.verlauf', verlauf);
  schreiben('nachteule.pruefungen', { bwl: { note: '2,3', prozent: 75, datum: plusTage(h, -2) } });
  schreiben('nachteule.arthurKennt', true);
}

function praesNeuZeichnen() {
  if (typeof schrankErsterLauf !== 'undefined') schrankErsterLauf = true; // keine Pokal-Meldung beim Umschalten
  allesZeigen();
  if (typeof zeigeQuizBereich === 'function') zeigeQuizBereich();
  praesKnoepfe();
}

function praesStarten() {
  if (!alleFragen.length) { toast('Einen Moment, die Fragen laden noch …'); return; }
  if (!praesAktiv()) praesSichern();
  praesBeispielStand();
  $('#demoPanel').hidden = true;
  $('#demoKnopf').setAttribute('aria-expanded', 'false');
  praesNeuZeichnen();
  window.scrollTo({ top: 0 });
  tourStarten();
}

function praesBeenden() {
  const p = lesen(PRAES_SPEICHER, null);
  if (!p) return;
  if (!confirm('Präsentation beenden und deinen echten Stand zurückholen?')) return;
  tourEnde();
  praesAllesLoeschen();
  Object.entries(p.sicherung).forEach(([k, v]) => localStorage.setItem(k, v));
  localStorage.removeItem(PRAES_SPEICHER);
  if (!$('#fachSeite').hidden) fachSchliessen();
  praesNeuZeichnen();
  toast('Dein echter Stand ist zurück 🦉');
}

function praesKnoepfe() {
  const an = praesAktiv();
  $('#praesStart').hidden = an;
  $('#praesNochmal').hidden = !an;
  $('#praesEnde').hidden = !an;
  document.body.classList.toggle('praes-an', an);
}

/* ---------- Arthurs Tutorial ---------- */
const TOUR = [
  { ziel: null, stimmung: 'jubel', text: 'Hu-huu! Ich bin Arthur, die Nachteule 🦉 In einer Minute zeige ich dir, wie du mit mir für deine Klausuren lernst.' },
  { ziel: '.hero', text: 'Jeden Morgen begrüße ich dich. Ich sage dir, was laut Lernplan heute dran ist und wie viele Tage es noch bis zur Klausur sind.' },
  { ziel: '.reihe', text: 'Hier hakst du deine Tagesaufgabe ab. Jeder geschaffte Tag verlängert deine Serie 🔥 Lass sie nicht abreißen!' },
  { ziel: '#quiz', text: 'Jeden Tag gibt es eine kurze Frage zum Stoff von gestern. So bleibt das Wissen frisch.' },
  { ziel: '#tagesziel', text: 'Für jede Lektion bekommst du XP. Am Tagesziel siehst du, wie viel dir heute noch fehlt.' },
  { ziel: '.wiederholen', text: 'Ich merke mir, was du falsch hattest. Ich frage es genau dann wieder ab, wenn du es sonst vergessen würdest.' },
  { ziel: '#faecher', text: 'Deine Fächer: Du siehst den Countdown bis zur Klausur und an der Ampel, wie gut du schon vorbereitet bist.' },
  { ziel: '#klausurCheck', fach: 'bwl', text: 'In jedem Fach rechne ich aus, wie gut du am Klausurtag vorbereitet bist, wenn du so weiterlernst. Und ich sage dir, was heute dran ist.' },
  { ziel: '#arthur', fach: 'bwl', rand: 46, text: 'Das ist mein Wald 🌲 Jedes Kapitel hat 3 Level: Grundlagen, Anwenden, Meistern. Ich stehe immer beim nächsten Level und laufe mit dir weiter.' },
  { ziel: '#truhe', fach: 'bwl', rand: 16, text: 'Am Ende des Weges wartet die Schatzkiste. Wenn du alle Level schaffst, geht sie auf und ein Pokal kommt heraus 🏆' },
  { ziel: '.pruefung-karte', fach: 'bwl', text: 'Bereit für den Ernstfall? Die Probeklausur hat 20 Fragen und 15 Minuten Zeit. Danach bekommst du eine Note und siehst, wie gut du in jedem Kapitel warst.' },
  { ziel: '#schrankBereich', text: 'Für alles, was du schaffst, gibt es Pokale. Mein Schrank ist noch etwas staubig. Mit jedem Pokal wird er sauberer ✨' },
  { ziel: '#kalenderBereich', text: 'Und hier siehst du, wie fleißig du in den letzten Wochen warst.' },
  { ziel: null, stimmung: 'jubel', text: 'Übrigens: Ich funktioniere auch ohne Internet, im Zug, im Hörsaal, überall. Und jetzt ab in die Live-Demo! 🎓' }
];
let tour = null; // { schritt, spielt, timer }

function tourStarten() {
  tourEnde();
  const box = document.createElement('div');
  box.className = 'tour';
  box.id = 'tour';
  box.innerHTML =
    '<div class="tour-sperre"></div><div class="tour-loch" id="tourLoch"></div>' +
    '<div class="tour-karte" id="tourKarte" role="dialog" aria-live="polite" aria-label="Arthur erklärt die App">' +
    '<div class="tour-eule" id="tourEule"></div>' +
    '<div class="tour-blase"><p id="tourText"></p>' +
    '<div class="tour-leiste"><span id="tourBalken"></span></div>' +
    '<div class="tour-knoepfe">' +
    '<button type="button" id="tourZurueck" aria-label="Zurück">⏮</button>' +
    '<button type="button" id="tourPause" aria-label="Pause">⏸</button>' +
    '<button type="button" id="tourVor" aria-label="Weiter">⏭</button>' +
    '<span class="tour-zahl" id="tourZahl"></span>' +
    '<button type="button" id="tourZu" class="tour-zu">Ende ✕</button>' +
    '</div></div></div>';
  document.body.appendChild(box);
  tour = { schritt: -1, spielt: true, timer: null, start: 0, dauer: 0 };
  $('#tourZurueck').addEventListener('click', () => tourGehe(tour.schritt - 1));
  $('#tourVor').addEventListener('click', () => tourGehe(tour.schritt + 1));
  $('#tourPause').addEventListener('click', tourPauseUmschalten);
  $('#tourZu').addEventListener('click', tourEnde);
  document.addEventListener('keydown', tourTaste);
  window.addEventListener('resize', tourLochSetzen);
  document.addEventListener('scroll', tourLochSetzen, true);
  tourGehe(0);
}

function tourTaste(e) {
  if (!tour) return;
  if (['ArrowRight', 'PageDown', 'Enter'].includes(e.key)) { e.preventDefault(); tourGehe(tour.schritt + 1); }
  else if (['ArrowLeft', 'PageUp'].includes(e.key)) { e.preventDefault(); tourGehe(tour.schritt - 1); }
  else if (e.key === ' ') { e.preventDefault(); tourPauseUmschalten(); }
  else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); tourEnde(); }
}

function tourPauseUmschalten() {
  if (!tour) return;
  tour.spielt = !tour.spielt;
  $('#tourPause').textContent = tour.spielt ? '⏸' : '▶︎';
  $('#tourPause').setAttribute('aria-label', tour.spielt ? 'Pause' : 'Abspielen');
  $('#tourPause').classList.toggle('angehalten', !tour.spielt);
  if (tour.spielt) tourUhr(Math.max(1200, tour.dauer - tour.vergangen));
  else { clearTimeout(tour.timer); tour.vergangen = Date.now() - tour.start; $('#tourBalken').style.transition = 'none'; $('#tourBalken').style.width = Math.min(100, (tour.vergangen / tour.dauer) * 100) + '%'; }
}

function tourUhr(ms) {
  clearTimeout(tour.timer);
  tour.start = Date.now() - (tour.dauer - ms);
  const b = $('#tourBalken');
  b.style.transition = 'none';
  b.style.width = ((tour.dauer - ms) / tour.dauer) * 100 + '%';
  void b.offsetWidth;
  b.style.transition = 'width ' + ms + 'ms linear';
  b.style.width = '100%';
  tour.timer = setTimeout(() => {
    if (tour.schritt < TOUR.length - 1) tourGehe(tour.schritt + 1);
    else { tourEnde(); toast('🎬 Bühne frei für die Live-Demo!'); } // Ende: zurück zur Startseite
  }, ms);
}

function tourGehe(nr) {
  if (!tour || nr < 0 || nr >= TOUR.length) return;
  const s = TOUR[nr];
  tour.schritt = nr;
  clearTimeout(tour.timer);

  // Fachseite öffnen oder schließen, je nach Schritt
  const fachOffen = !$('#fachSeite').hidden;
  if (s.fach && (!fachOffen || offenesFach !== s.fach)) fachOeffnen(s.fach);
  if (!s.fach && fachOffen) fachSchliessen();

  const eule = $('#tourEule');
  eule.innerHTML = euleHtml(s.stimmung || 'freude');
  const text = $('#tourText');
  text.textContent = s.text;
  text.classList.remove('rein'); void text.offsetWidth; text.classList.add('rein');
  $('#tourZahl').textContent = (nr + 1) + ' / ' + TOUR.length;
  $('#tourZurueck').disabled = nr === 0;
  $('#tourVor').disabled = nr === TOUR.length - 1;

  const ziel = s.ziel ? document.querySelector(s.ziel) : null;
  $('#tour').classList.toggle('ohne-ziel', !ziel);
  if (ziel) ziel.scrollIntoView({ block: 'center', behavior: 'smooth' });
  // Das Loch folgt dem Ziel jedes Bild (auch wenn die Waldkarte selbst scrollt)
  const nrJetzt = nr;
  (function folgen() {
    if (!tour || tour.schritt !== nrJetzt) return;
    tourLochSetzen();
    requestAnimationFrame(folgen);
  })();
  // Falls etwas anderes dazwischen gescrollt hat (z. B. Arthur im Wald): nochmal hin
  [800, 1600].forEach((ms) => setTimeout(() => {
    if (!tour || tour.schritt !== nrJetzt || !ziel) return;
    const r = ziel.getBoundingClientRect();
    const sicht = Math.min(r.bottom, window.innerHeight) - Math.max(r.top, 0);
    if (sicht < Math.min(r.height, window.innerHeight * 0.5) - 4) ziel.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, ms));

  tour.dauer = Math.max(5000, s.text.length * 62); // Lesezeit nach Textlänge
  tour.vergangen = 0;
  if (tour.spielt) tourUhr(tour.dauer);
  else { $('#tourBalken').style.transition = 'none'; $('#tourBalken').style.width = '0%'; }
}

function tourLochSetzen() {
  if (!tour) return;
  const s = TOUR[tour.schritt];
  const loch = $('#tourLoch');
  const karte = $('#tourKarte');
  const ziel = s && s.ziel ? document.querySelector(s.ziel) : null;
  if (!ziel) {
    loch.style.cssText = 'left:50%;top:40%;width:0;height:0;';
    karte.classList.remove('oben');
    return;
  }
  const r = ziel.getBoundingClientRect();
  const rand = s.rand || 8;
  const hoehe = window.innerHeight;
  const breite = window.innerWidth;
  const oben = Math.max(6, r.top - rand);
  const unten = Math.min(hoehe - 6, r.bottom + rand);
  const links = Math.max(6, r.left - rand);
  const rechts = Math.min(breite - 6, r.right + rand);
  loch.style.cssText = 'left:' + links + 'px;top:' + oben + 'px;width:' + Math.max(0, rechts - links) + 'px;height:' + Math.max(0, unten - oben) + 'px;';
  // Arthur-Karte dorthin, wo mehr Platz ist
  karte.classList.toggle('oben', (oben + unten) / 2 > hoehe * 0.55);
}

function tourEnde() {
  if (!tour) return;
  clearTimeout(tour.timer);
  document.removeEventListener('keydown', tourTaste);
  window.removeEventListener('resize', tourLochSetzen);
  document.removeEventListener('scroll', tourLochSetzen, true);
  const box = $('#tour');
  if (box) box.remove();
  tour = null;
  if (!$('#fachSeite').hidden) fachSchliessen();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

/* ---------- Knöpfe im Demo-Menü ---------- */
(function praesVerbinden() {
  if (!$('#praesStart')) return;
  $('#praesStart').addEventListener('click', praesStarten);
  $('#praesNochmal').addEventListener('click', () => {
    $('#demoPanel').hidden = true;
    window.scrollTo({ top: 0 });
    tourStarten();
  });
  $('#praesEnde').addEventListener('click', praesBeenden);
  praesKnoepfe();
})();
