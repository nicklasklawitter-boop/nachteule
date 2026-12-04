/* ===== Nachteule – Trophäenschrank =====
   Am Anfang verstaubt und voller Spinnweben. Mit jedem Pokal wird er sauberer,
   bei allen Pokalen glänzt er. Gewonnene Pokale bleiben gespeichert (nachteule.trophaeen). */

const SCHRANK_SPEICHER = 'nachteule.trophaeen'; // { pokalId: 'JJJJ-MM-TT' }
let schrankVorschau = null; // Demo: Sauberkeit 0 … 1 nur anzeigen, nichts speichern
let schrankErsterLauf = true;

// Drei Regale: erste Schritte, Können, große Pokale
function trophaeenListe() {
  const liste = [
    { id: 'erste', zeichen: '🥉', name: 'Erste Lektion', wie: 'Schließ deine erste Lektion ab.', ok: (s) => s.level >= 1 },
    { id: 'xp100', zeichen: '⚡', name: '100 XP', wie: 'Sammle 100 XP.', ok: (s) => s.xp >= 100 },
    { id: 'serie3', zeichen: '🔥', name: '3 Tage am Stück', wie: 'Lern 3 Tage hintereinander.', ok: (s) => s.serie >= 3 },
    { id: 'ziel7', zeichen: '🎯', name: 'Tagesziel 7×', wie: 'Schaff an 7 Tagen dein Tagesziel.', ok: (s) => s.zielTage >= 7 },
    { id: 'kapitel', zeichen: '🥈', name: 'Kapitel gemeistert', wie: 'Schaff alle 3 Level eines Kapitels.', ok: (s) => s.kapitelVoll >= 1 },
    { id: 'sterne10', zeichen: '⭐', name: '10× drei Sterne', wie: 'Hol in 10 Leveln 3 Sterne.', ok: (s) => s.dreiSterne >= 10 },
    { id: 'sicher50', zeichen: '🧠', name: '50 Fragen sicher', wie: 'Beantworte 50 Fragen mehrmals hintereinander richtig.', ok: (s) => s.sicher >= 50 },
    { id: 'serie7', zeichen: '🌙', name: '7 Tage am Stück', wie: 'Lern 7 Tage hintereinander.', ok: (s) => s.serie >= 7 },
    { id: 'bestanden', zeichen: '📜', name: 'Probeklausur bestanden', wie: 'Schaff eine Probeklausur mit 4,0 oder besser.', ok: (s) => s.besteNote <= 4 },
    { id: 'einser', zeichen: '🥇', name: 'Probeklausur mit 1,x', wie: 'Schreib eine Probeklausur mit einer Note unter 2,0.', ok: (s) => s.besteNote < 2 }
  ];
  // Pro Fach ein großer Pokal = die Schatzkiste am Ende der Waldkarte
  FAECHER.filter((f) => daten[f.id]).forEach((f) => liste.push({
    id: 'schatz-' + f.id, zeichen: '🏆', gross: true, name: 'Schatz ' + fachKurzName(f),
    wie: 'Schaff alle Level in ' + f.name + '.', ok: (s) => s.schatz[f.id]
  }));
  return liste;
}

function schrankStand() {
  const fortschritt = lesen(QUIZ_SPEICHER.fortschritt, {});
  const werte = Object.values(fortschritt);
  const s = {
    level: werte.length,
    dreiSterne: werte.filter((w) => w && w.sterne === 3).length,
    xp: lesen(QUIZ_SPEICHER.xp, 0),
    serie: typeof serieBerechnen === 'function' && typeof plan !== 'undefined' && plan ? serieBerechnen() : 0,
    zielTage: Object.values(lesen(QUIZ_SPEICHER.xpTage, {})).filter((x) => x >= tagesziel()).length,
    sicher: Object.values(gedaechtnis()).filter((g) => g.kasten >= 3).length,
    besteNote: Math.min(99, ...Object.values(lesen(QUIZ_SPEICHER.pruefungen, {})).map((p) => parseFloat(String(p.note).replace(',', '.')))),
    kapitelVoll: 0,
    schatz: {}
  };
  FAECHER.filter((f) => daten[f.id]).forEach((f) => {
    const stufen = stufenVon(f.id, fortschritt);
    const kapitel = {};
    stufen.forEach((st) => { kapitel[st.kap] = (kapitel[st.kap] !== false) && !!st.f; });
    s.kapitelVoll += Object.values(kapitel).filter(Boolean).length;
    s.schatz[f.id] = stufen.length > 0 && stufen.every((st) => st.f);
  });
  return s;
}

// Spinnennetz für eine Ecke (Ecke oben links, wird per CSS gespiegelt)
function netzSvg() {
  const winkel = [0, 22.5, 45, 67.5, 90].map((w) => (w * Math.PI) / 180);
  const punkt = (r, w) => (r * Math.cos(w)).toFixed(1) + ' ' + (r * Math.sin(w)).toFixed(1);
  let d = winkel.map((w) => 'M0 0 L' + punkt(64, w)).join(' ');
  [16, 30, 44, 58].forEach((r) => {
    d += ' M' + punkt(r, winkel[0]);
    for (let i = 1; i < winkel.length; i++) {
      const mitte = (winkel[i - 1] + winkel[i]) / 2;
      d += ' Q' + punkt(r * 0.86, mitte) + ' ' + punkt(r, winkel[i]); // Fäden hängen leicht durch
    }
  });
  return '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="' + d + '"/></svg>';
}

function zeigeSchrank() {
  const bereich = $('#schrankBereich');
  if (!bereich || !alleFragen.length) return;
  bereich.hidden = false;

  const liste = trophaeenListe();
  const gespeichert = lesen(SCHRANK_SPEICHER, {});
  let gewonnen;
  if (schrankVorschau !== null) {
    const anzahl = Math.round(schrankVorschau * liste.length);
    gewonnen = new Set(liste.slice(0, anzahl).map((t) => t.id));
  } else {
    // Neue Pokale merken (einmal gewonnen = bleibt, auch wenn die Serie reißt)
    const s = schrankStand();
    const neu = liste.filter((t) => !gespeichert[t.id] && t.ok(s));
    if (neu.length) {
      neu.forEach((t) => { gespeichert[t.id] = heute(); });
      schreiben(SCHRANK_SPEICHER, gespeichert);
      if (!schrankErsterLauf || neu.length <= 2) {
        // kurz warten, damit andere Meldungen (z. B. „Gesamt: … XP“) die Pokal-Meldung nicht überdecken
        const text = neu.length === 1 ? '🏆 Neu im Schrank: ' + neu[0].name : '🏆 ' + neu.length + ' neue Pokale im Schrank!';
        setTimeout(() => toast(text), 2600);
      }
    }
    gewonnen = new Set(liste.filter((t) => gespeichert[t.id]).map((t) => t.id));
  }
  schrankErsterLauf = false;

  const anteil = liste.length ? liste.filter((t) => gewonnen.has(t.id)).length / liste.length : 0;
  const schrank = $('#schrank');
  schrank.style.setProperty('--sauber', anteil.toFixed(2));
  schrank.classList.toggle('glaenzt', anteil >= 1);

  // 3 Regale: 4 + 4 + Rest (die großen Pokale unten)
  const regale = [liste.slice(0, 4), liste.slice(4, 8), liste.slice(8)];
  const platz = (t) => {
    const hat = gewonnen.has(t.id);
    return '<button type="button" class="pokal-platz' + (hat ? ' hat' : '') + (t.gross ? ' gross' : '') + '" data-id="' + t.id + '" ' +
      'aria-label="' + esc(t.name) + (hat ? ' (gewonnen)' : ' (noch offen)') + '"><span class="pokal-zeichen">' + t.zeichen + '</span>' +
      '<span class="pokal-name">' + esc(t.name) + '</span></button>';
  };
  // Netze verschwinden nach und nach: 4 Netze bei 0 %, keins mehr ab 88 %
  const netze = [0, 1, 2, 3].map((i) =>
    '<div class="netz netz-' + (i + 1) + (anteil >= (4 - i) * 0.22 ? ' weg' : '') + '">' + netzSvg() + '</div>').join('');
  schrank.innerHTML =
    '<div class="schrank-krone"></div>' +
    regale.map((r) => '<div class="regal">' + r.map(platz).join('') + '</div>').join('') +
    '<div class="schrank-staub" aria-hidden="true"></div>' + netze +
    '<div class="spinne' + (anteil >= 0.34 ? ' weg' : '') + '" aria-hidden="true"><i></i><span>🕷️</span></div>' +
    '<div class="schrank-glanz" aria-hidden="true"></div>';

  const zahl = gewonnen.size;
  $('#schrankText').textContent = zahl + ' von ' + liste.length + ' Pokalen · ' +
    (anteil >= 1 ? 'Blitzblank! Alles gewonnen ✨' : anteil >= 0.67 ? 'Fast blitzblank' : anteil >= 0.34 ? 'Wird langsam ordentlich 🧹' : anteil > 0 ? 'Noch ganz schön verstaubt …' : 'Verstaubt und voller Spinnweben');
  $('#schrankBalken').style.width = Math.round(anteil * 100) + '%';

  schrank.onclick = (e) => {
    const k = e.target.closest('.pokal-platz');
    if (!k) return;
    const t = liste.find((x) => x.id === k.dataset.id);
    if (gewonnen.has(t.id)) {
      const am = gespeichert[t.id];
      toast(t.zeichen + ' ' + t.name + (am && schrankVorschau === null ? ' · gewonnen am ' + am.split('-').reverse().join('.') : ''));
      k.classList.remove('wackeln'); void k.offsetWidth; k.classList.add('wackeln');
    } else {
      toast('🔒 ' + t.name + ': ' + t.wie);
    }
  };
}

// Demo: Schrank in 5 Stufen durchschalten (verstaubt → blitzblank), ohne zu speichern
(function schrankDemo() {
  const knopf = $('#schrankVorschau');
  if (!knopf) return;
  const stufen = [0, 0.25, 0.5, 0.75, 1];
  knopf.addEventListener('click', () => {
    const i = schrankVorschau === null ? 0 : stufen.indexOf(schrankVorschau) + 1;
    schrankVorschau = i < stufen.length ? stufen[i] : null;
    zeigeSchrank();
    toast(schrankVorschau === null ? 'Vorschau aus: dein echter Schrank' : 'Vorschau: ' + Math.round(schrankVorschau * 100) + ' % der Pokale');
    $('#schrankBereich').scrollIntoView({ behavior: 'smooth', block: 'center' });
  });
})();
