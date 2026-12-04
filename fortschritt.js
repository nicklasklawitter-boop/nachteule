/* Nachteule – Klausur-Ampel mit Prognose + Lern-Kalender (Wärmebild)
   Nutzt Daten und Hilfen aus app.js (heute, plusTage, tageZwischen, kurzDatum, klausurFuer, lesen, schreiben, toast, lerntage)
   und quiz.js (daten, FAECHER, fragenVon, staerke, staerkeVon, faelligeFragen, kurzKap, lektionStarten, wiederholungStarten). */

/* ---------- Klausur-Ampel ----------
   Bereitschaft = halb „wie viel Stoff schon durchgearbeitet“, halb „wie sicher sitzt er“ (Gedächtnis-Kästchen).
   Prognose: Mit deinem Tempo der letzten 7 Tage (Lektionen pro Tag) bis zum Klausurtag hochgerechnet.
   Annahme: Durchgearbeiteter Stoff erreicht mit den Wiederholungen bis zur Klausur etwa 70 % Sicherheit. */
function klausurStand(fach) {
  const d = daten[fach.id];
  if (!d) return null;
  const k = fach.klausur && typeof klausurFuer === 'function' ? klausurFuer(fach.klausur) : null;
  const tage = k ? tageZwischen(heute(), k.datum) : null;
  const fortschritt = lesen('nachteule.quiz', {});
  const stufen = stufenVon(fach.id, fortschritt); // alle Level (3 pro Kapitel)
  const n = stufen.length;
  const offen = stufen.filter((x) => !x.f);
  const fertig = n - offen.length;
  const sicher = staerkeVon(fragenVon(fach.id));

  // Tempo: Lektionen in diesem Fach in den letzten 7 Tagen, pro Tag gerechnet (bewusst vorsichtig)
  const verlauf = lesen('nachteule.verlauf', []).filter((v) => v.fach === fach.id && v.art === 'kapitel' && v.datum <= heute());
  const seit = plusTage(heute(), -6);
  const letzte = verlauf.filter((v) => v.datum >= seit);
  const tempo = letzte.length / 7;
  const heuteGemacht = verlauf.filter((v) => v.datum === heute()).length;

  const jetzt = Math.round(50 * (fertig / n) + 50 * (sicher / 100));
  let prognose = jetzt;
  let durchAm = null;
  if (tage !== null && tage >= 0) {
    const abgedeckt = Math.min(n, fertig + tempo * tage) / n;
    const sicherSpaeter = Math.max(sicher, abgedeckt * 70);
    prognose = Math.round(50 * abgedeckt + 50 * Math.min(100, sicherSpaeter) / 100);
    if (offen.length && tempo > 0) durchAm = plusTage(heute(), Math.ceil(offen.length / tempo));
  }
  const farbe = prognose >= 75 ? 'gruen' : prognose >= 50 ? 'gelb' : 'rot';
  return { d, k, tage, n, offen, fertig, sicher, tempo, heuteGemacht, jetzt, prognose, durchAm, farbe };
}
const AMPEL = { gruen: '🟢', gelb: '🟡', rot: '🔴' };

// Kurze Zeile für die Fach-Karte im Dashboard
function ampelKurz(fach) {
  const s = klausurStand(fach);
  if (!s) return '';
  if (s.tage === null || s.tage < 0) return '<span class="ampel ' + s.farbe + '">' + AMPEL[s.farbe] + ' Bereit: ' + s.jetzt + ' %</span>';
  return '<span class="ampel ' + s.farbe + '">' + AMPEL[s.farbe] + ' Prognose ' + s.prognose + ' %</span>';
}

// Empfehlung: Was soll ich heute in diesem Fach tun?
function heuteDran(fach, s) {
  const kurz = kurzKap(fach.id);
  const name = (x) => kurz + ' ' + x.kap + ' Level ' + x.level;
  const faellig = faelligeFragen(fach.id).length;
  if (faellig) return { text: 'Erst ' + faellig + (faellig === 1 ? ' fällige Frage' : ' fällige Fragen') + ' wiederholen', aktion: 'wiederholen' };
  if (s.offen.length) {
    const restTage = s.tage !== null && s.tage > 0 ? Math.max(1, s.tage - 2) : 1; // 2 Tage Puffer zum Wiederholen
    const proTag = Math.ceil(s.offen.length / restTage);
    const frei = s.offen.filter((x) => x.frei);
    if (s.heuteGemacht >= proTag) return { text: 'Für heute erledigt ✅ Morgen: ' + name(frei[0]), aktion: 'lektion', nr: frei[0].kap, level: frei[0].level, fertig: true };
    // Reihenfolge im Pfad: Level eines Kapitels nacheinander
    const welche = s.offen.slice(0, Math.min(proTag - s.heuteGemacht, 3));
    const gruppen = [];
    welche.forEach((x) => {
      const g = gruppen.find((y) => y.kap === x.kap);
      if (g) g.level.push(x.level); else gruppen.push({ kap: x.kap, level: [x.level] });
    });
    const text = gruppen.map((g) => kurz + ' ' + g.kap + ' Level ' + g.level.join(' + ')).join(', ');
    return { text: 'Mach heute ' + text + (welche.length < proTag - s.heuteGemacht ? ' …' : ''), aktion: 'lektion', nr: welche[0].kap, level: welche[0].level };
  }
  const schwach = s.d.kapitel.slice().sort((a, b) => staerke(a) - staerke(b))[0];
  if (staerke(schwach) < 80) return { text: 'Festige ' + kurz + ' ' + schwach.nr + ' (erst ' + staerke(schwach) + ' % sicher)', aktion: 'lektion', nr: schwach.nr, level: 3 };
  return { text: 'Alles sitzt! Zeit für eine Probeklausur ⏱️', aktion: 'pruefung' };
}

// Große Karte oben auf der Fach-Seite
function klausurCheckHtml(fach) {
  const s = klausurStand(fach);
  if (!s) return '';
  const dran = heuteDran(fach, s);
  let erklaerung;
  if (s.tage === null) {
    erklaerung = 'Für dieses Fach ist keine Klausur eingetragen. Bereitschaft jetzt: ' + s.jetzt + ' %.';
  } else if (s.tage < 0) {
    erklaerung = 'Die Klausur ist vorbei. Bereitschaft am Ende: ' + s.jetzt + ' %.';
  } else {
    const proWoche = Math.round(s.tempo * 7);
    const tempoText = proWoche ? 'Dein Tempo: ' + proWoche + ' Level pro Woche. ' : 'Diese Woche noch kein Level. ';
    const durch = !s.offen.length ? 'Alle ' + s.n + ' Level sind durch, jetzt heißt es festigen.'
      : s.durchAm && s.durchAm <= s.k.datum ? 'So bist du am ' + kurzDatum(s.durchAm) + ' durch, ' + tageZwischen(s.durchAm, s.k.datum) + ' Tage vor der Klausur.'
        : 'So schaffst du nicht alle ' + s.offen.length + ' offenen Level bis zur Klausur.';
    erklaerung = tempoText + durch;
  }
  const titel = s.tage === null || s.tage < 0 ? 'Bereitschaft' : 'Prognose zur Klausur' + (s.tage === 0 ? ' (heute!)' : ' in ' + s.tage + (s.tage === 1 ? ' Tag' : ' Tagen'));
  const wert = s.tage === null || s.tage < 0 ? s.jetzt : s.prognose;
  return '<div class="check-kopf">' +
    '<div class="ampel-gross ' + s.farbe + '" aria-hidden="true"><i class="r"></i><i class="y"></i><i class="g"></i></div>' +
    '<div><span class="kachel-titel">' + titel + '</span>' +
    '<b class="check-wert ' + s.farbe + '">' + wert + ' %</b>' +
    '<span class="klein leise">jetzt ' + s.jetzt + ' % · ' + s.fertig + '/' + s.n + ' durch · ' + s.sicher + ' % sicher</span></div></div>' +
    '<p class="klein">' + erklaerung + '</p>' +
    '<button type="button" class="heute-dran' + (dran.fertig ? ' fertig' : '') + '" data-aktion="' + dran.aktion + '"' + (dran.nr ? ' data-nr="' + dran.nr + '" data-level="' + (dran.level || 1) + '"' : '') + '>' +
    '<span class="kachel-titel">🦉 Heute dran</span><b>' + dran.text + '</b><span class="pfeil" aria-hidden="true">›</span></button>';
}

/* ---------- Lern-Kalender (Wärmebild der letzten 12 Wochen) ---------- */
const KALENDER_WOCHEN = 12;
const KAL_MONATE = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];
const KAL_TAG = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];

function tagesStufe(xp, erledigt, ziel) {
  if (!xp && !erledigt) return 0;
  let st = xp >= ziel * 2 ? 4 : xp >= ziel ? 3 : xp >= ziel / 2 ? 2 : xp > 0 ? 1 : 0;
  if (erledigt) st = Math.max(st, 2);
  return st;
}
function zeigeKalender() {
  const bereich = $('#kalenderBereich');
  if (!bereich) return;
  bereich.hidden = false;
  const h = heute();
  const xpTage = lesen('nachteule.xpTage', {});
  const erledigt = new Set(lesen('nachteule.erledigt', []));
  const ziel = lesen('nachteule.tagesziel', 20);
  // Start: Montag vor 11 Wochen
  const wochentag = (ausIso(h).getDay() + 6) % 7; // Mo = 0
  const start = plusTage(h, -wochentag - (KALENDER_WOCHEN - 1) * 7);
  let zellen = '';
  let monate = '';
  let letzterMonat = -1;
  let tageGelernt = 0;
  let xpSumme = 0;
  for (let w = 0; w < KALENDER_WOCHEN; w++) {
    const montag = plusTage(start, w * 7);
    const m = ausIso(montag).getMonth();
    monate += '<span>' + (m !== letzterMonat ? KAL_MONATE[m] : '') + '</span>';
    letzterMonat = m;
    for (let t = 0; t < 7; t++) {
      const d = plusTage(montag, t);
      if (d > h) { zellen += '<span class="zukunft"></span>'; continue; }
      const xp = xpTage[d] || 0;
      const st = tagesStufe(xp, erledigt.has(d), ziel);
      if (st) tageGelernt++;
      xpSumme += xp;
      zellen += '<span class="s' + st + (d === h ? ' heute' : '') + '" data-d="' + d + '" data-xp="' + xp + '" data-ok="' + (erledigt.has(d) ? 1 : 0) + '"></span>';
    }
  }
  $('#kalenderMonate').innerHTML = monate;
  $('#kalender').innerHTML = zellen;
  $('#kalender').setAttribute('aria-label', 'Lern-Kalender: ' + tageGelernt + ' Lerntage in den letzten ' + KALENDER_WOCHEN + ' Wochen');
  $('#kalenderText').textContent = tageGelernt + ' Lerntage · ' + xpSumme.toLocaleString('de-DE') + ' XP · längste Serie ' + laengsteSerie() + ' 🔥';
}
function laengsteSerie() {
  const tage = Array.from(typeof lerntage === 'function' ? lerntage() : []).filter((d) => d <= heute()).sort();
  let beste = 0;
  let lauf = 0;
  let vorher = null;
  tage.forEach((d) => {
    lauf = vorher && plusTage(vorher, 1) === d ? lauf + 1 : 1;
    beste = Math.max(beste, lauf);
    vorher = d;
  });
  return beste;
}

// Für die Präsentation: zufälligen, realistischen Lernverlauf der letzten 10 Wochen einfüllen
function beispielVerlauf() {
  if (!confirm('Beispiel-Lernverlauf der letzten 10 Wochen einfüllen? (Nur für die Präsentation. „Fortschritt zurücksetzen“ löscht ihn wieder.)')) return;
  const xpTage = lesen('nachteule.xpTage', {});
  const ziel = lesen('nachteule.tagesziel', 20);
  let plus = 0;
  for (let i = 70; i >= 1; i--) {
    const d = plusTage(heute(), -i);
    if (xpTage[d]) continue;
    const wt = ausIso(d).getDay();
    const fleiss = i < 21 ? 0.85 : 0.6; // vor der Klausur fleißiger
    if (Math.random() > (wt === 0 || wt === 6 ? fleiss - 0.3 : fleiss)) continue;
    const xp = Math.round((ziel * (0.4 + Math.random() * 2.2)) / 5) * 5;
    xpTage[d] = xp;
    plus += xp;
  }
  schreiben('nachteule.xpTage', xpTage);
  schreiben('nachteule.xp', lesen('nachteule.xp', 0) + plus);
  allesZeigen();
  toast('Beispiel-Verlauf eingefüllt 📅');
}

/* ---------- Bedienung ---------- */
(function fortschrittVerbinden() {
  const check = $('#klausurCheck');
  if (check) check.addEventListener('click', (e) => {
    const k = e.target.closest('.heute-dran');
    if (!k || !offenesFach) return;
    if (k.dataset.aktion === 'wiederholen') wiederholungStarten(offenesFach);
    else if (k.dataset.aktion === 'pruefung') $('#pruefungKnopf').click();
    else lektionStarten(offenesFach, Number(k.dataset.nr), Number(k.dataset.level));
  });
  const kal = $('#kalender');
  if (kal) kal.addEventListener('click', (e) => {
    const z = e.target.closest('[data-d]');
    if (!z) return;
    const d = z.dataset.d;
    const xp = Number(z.dataset.xp);
    toast(KAL_TAG[ausIso(d).getDay()] + ' ' + kurzDatum(d) + ': ' + (xp ? xp + ' XP' : 'kein Quiz') + (z.dataset.ok === '1' ? ' · Aufgabe ✓' : ''));
  });
  const bsp = $('#beispielVerlauf');
  if (bsp) bsp.addEventListener('click', beispielVerlauf);
})();
