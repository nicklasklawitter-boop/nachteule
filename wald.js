/* Nachteule – Lernpfad als kleine Waldkarte bei Nacht
   - Weg schlängelt sich durch Dorf, Wald, See, Fluss, Berge, Burg, Mühle, Lager, Höhle, Sternwarte
   - Arthur (die Eule) steht vor dem nächsten Level und läuft nach einer Lektion weiter
   - Am Ende wartet eine Schatzkiste, die sich mit allen Leveln öffnet (Pokal drin)
   Nutzt aus quiz.js: euleHtml, kurzKap, staerke, lektionStarten; aus app.js: $, esc, lesen, schreiben, toast. */

const WALD = { start: 26, schild: 58, schritt: 104, versatz: 40 };
const GEBIETE = [
  { art: 'dorf', name: 'Dorf' }, { art: 'wald', name: 'Wald' }, { art: 'see', name: 'See' },
  { art: 'fluss', name: 'Fluss' }, { art: 'berge', name: 'Berge' }, { art: 'burg', name: 'Burg' },
  { art: 'muehle', name: 'Mühle' }, { art: 'lager', name: 'Lager' }, { art: 'hoehle', name: 'Höhle' },
  { art: 'sternwarte', name: 'Sternwarte' }
];
const ARTHUR_SPRUECHE = [
  'Hu-huu! 🦉', 'Ich bin Arthur, deine Lern-Eule.', 'Nachts lerne ich am liebsten 🌙',
  'Kleine Schritte, großer Schatz!', 'Pssst … in der Kiste ist ein Pokal 🏆', 'Noch eine Lektion? Ich komm mit!'
];
let arthurStand = {};      // fachId → Index der Stufe, an der Arthur zuletzt stand
let arthurLauf = null;     // laufende Animation
let waldBegruessen = false;
let waldDaten = null;      // Positionen der aktuellen Karte
let arthurLetzte = null;   // { text, bis } – Sprechblase überlebt ein Neuzeichnen

/* ---------- kleine Zufallszahlen, immer gleich pro Karte ---------- */
function waldZufall(seed) {
  let s = seed * 9301 + 49297;
  return () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
}

/* ---------- Landschafts-Bausteine (flach, minimalistisch, Nachtfarben) ---------- */
const waldG = (x, y, s, inhalt, klasse) => '<g transform="translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ') scale(' + s.toFixed(2) + ')"' + (klasse ? ' class="' + klasse + '"' : '') + '>' + inhalt + '</g>';
function tanne(x, y, s, farbe) {
  return waldG(x, y, s, '<rect x="-2" y="-2" width="4" height="8" fill="#5b3a29"/>' +
    '<path d="M0 -30 L11 -12 L6 -12 L15 2 L-15 2 L-6 -12 L-11 -12Z" fill="' + (farbe || '#2f8a5f') + '"/>');
}
function laubbaum(x, y, s) {
  return waldG(x, y, s, '<rect x="-2" y="-6" width="4" height="12" fill="#5b3a29"/><circle cy="-14" r="12" fill="#3a9a6a"/><circle cx="-6" cy="-10" r="7" fill="#2f8a5f"/>');
}
function busch(x, y, s) {
  return waldG(x, y, s, '<circle cx="-5" r="6" fill="#2a7a52"/><circle cx="4" cy="-2" r="7" fill="#348f60"/>');
}
function haus(x, y, s, dach) {
  return waldG(x, y, s, '<rect x="-12" y="-14" width="24" height="15" fill="#d8b48a"/><path d="M-15 -14 L0 -28 L15 -14Z" fill="' + dach + '"/>' +
    '<rect x="-7" y="-10" width="6" height="5" fill="#ffd66b" class="fenster"/><rect x="3" y="-9" width="5" height="10" fill="#6e4422"/>');
}
const LANDSCHAFT = {
  dorf: () => haus(-26, 8, 1, '#b5523b') + haus(10, 0, 1.15, '#c9683f') + haus(32, 14, .85, '#9e4a3a') + laubbaum(-44, 14, .8) +
    '<path d="M-40 20 Q0 14 46 24" stroke="#c9b38a" stroke-width="3" fill="none" opacity=".4"/>',
  wald: () => tanne(-30, 6, 1.1) + tanne(-8, -6, 1.4, '#267a52') + tanne(16, 8, 1.15, '#3a9a6a') + tanne(36, -2, .9) + tanne(4, 22, .8, '#267a52') + busch(-40, 24, .9),
  see: () => '<ellipse rx="48" ry="22" fill="#1f4f8a"/><ellipse rx="48" ry="22" fill="none" stroke="#5f97e0" stroke-width="2" opacity=".5"/>' +
    '<ellipse cx="12" cy="-4" rx="7" ry="3" fill="#f3e9c6" opacity=".55"/>' +
    '<path d="M-26 4 q5 -4 10 0 t10 0" stroke="#8fb9f0" fill="none" opacity=".6"/><path d="M4 10 q5 -4 10 0 t10 0" stroke="#8fb9f0" fill="none" opacity=".6"/>' +
    '<path d="M-46 14 l-2 -12 M-42 16 l0 -14 M-38 15 l2 -11" stroke="#3a9a6a" stroke-width="2"/>',
  berge: () => '<path d="M-56 22 L-20 -34 L16 22Z" fill="#46557f"/><path d="M-20 -34 L-29 -20 L-22 -23 L-16 -18 L-11 -21Z" fill="#dfe6f5"/>' +
    '<path d="M-6 22 L26 -20 L58 22Z" fill="#3a4870"/><path d="M26 -20 L19 -10 L25 -12 L30 -8 L34 -10Z" fill="#dfe6f5"/>' + tanne(-48, 22, .6) + tanne(50, 22, .55),
  burg: () => '<rect x="-30" y="-22" width="60" height="38" fill="#6b7398"/>' +
    '<rect x="-40" y="-40" width="18" height="56" fill="#7a83a8"/><rect x="22" y="-40" width="18" height="56" fill="#7a83a8"/>' +
    '<path d="M-42 -40 L-31 -54 L-20 -40Z M20 -40 L31 -54 L42 -40Z" fill="#b5523b"/>' +
    '<path d="M-30 -22 h6 v-6 h6 v6 h6 v-6 h6 v6 h6 v-6 h6 v6 h6 v-6 h6 v6 h6" fill="#6b7398"/>' +
    '<path d="M-9 16 V0 a9 9 0 0 1 18 0 V16Z" fill="#2a2f45"/>' +
    '<rect x="-34" y="-30" width="5" height="7" fill="#ffd66b" class="fenster"/><rect x="29" y="-30" width="5" height="7" fill="#ffd66b" class="fenster"/>' +
    '<line x1="31" y1="-54" x2="31" y2="-70" stroke="#ccc" stroke-width="1.5"/><path d="M31 -70 L45 -66 L31 -62Z" fill="#f6c344" class="fahne"/>',
  muehle: () => '<path d="M-10 18 L-6 -20 L6 -20 L10 18Z" fill="#d8b48a"/><path d="M-9 -20 L0 -30 L9 -20Z" fill="#9e4a3a"/>' +
    '<g transform="translate(0 -22)"><g class="fluegel-dreh"><path d="M0 0 L-3 -30 L3 -30Z M0 0 L30 -3 L30 3Z M0 0 L3 30 L-3 30Z M0 0 L-30 3 L-30 -3Z" fill="#efe3c8" opacity=".9"/><circle r="3" fill="#6e4422"/></g></g>' +
    '<rect x="-3" y="6" width="6" height="12" fill="#6e4422"/>' +
    '<path d="M-50 26 h100 M-46 32 h92" stroke="#8a7a3a" stroke-width="3" opacity=".5"/>',
  lager: () => '<path d="M-36 16 L-18 -14 L0 16Z" fill="#c9683f"/><path d="M-18 -14 L-18 16" stroke="#7a3a22" stroke-width="2"/>' +
    '<path d="M6 16 L22 -8 L38 16Z" fill="#d8a24a"/>' +
    '<g transform="translate(0 22)"><path d="M-8 4 L8 -2 M-8 -2 L8 4" stroke="#6e4422" stroke-width="3"/><path d="M0 -14 Q6 -6 3 0 Q0 2 -3 0 Q-6 -6 0 -14Z" fill="#ff9f40" class="feuer"/></g>' + tanne(46, 8, .7),
  hoehle: () => '<path d="M-52 20 Q-50 -26 -8 -34 Q40 -30 52 20Z" fill="#4a4f66"/><path d="M-16 20 V2 a16 16 0 0 1 32 0 V20Z" fill="#161a2a"/>' +
    '<path d="M-38 20 l4 -14 l4 14Z M34 20 l3 -16 l4 16Z" fill="#b794f6" class="kristall"/><path d="M26 -14 l3 -10 l3 10Z" fill="#7cb7ff" class="kristall"/>',
  sternwarte: () => '<rect x="-14" y="-16" width="28" height="36" fill="#7a83a8"/><path d="M-18 -16 a18 18 0 0 1 36 0Z" fill="#9aa3c8"/>' +
    '<rect x="-2" y="-34" width="4" height="18" fill="#2a2f45"/><line x1="0" y1="-26" x2="22" y2="-44" stroke="#c9d2f0" stroke-width="4" stroke-linecap="round"/>' +
    '<rect x="-5" y="-6" width="10" height="10" fill="#ffd66b" class="fenster"/>' +
    '<path d="M30 -40 l1.5 4 l4 1.5 l-4 1.5 l-1.5 4 l-1.5 -4 l-4 -1.5 l4 -1.5Z M-34 -30 l1 3 l3 1 l-3 1 l-1 3 l-1 -3 l-3 -1 l3 -1Z" fill="#f6c344" class="funkel"/>'
};

/* ---------- Weg als weiche Kurve durch alle Punkte ---------- */
function waldKurve(p) {
  let d = 'M' + p[0].x.toFixed(1) + ' ' + p[0].y.toFixed(1);
  for (let i = 0; i < p.length - 1; i++) {
    const p0 = p[i - 1] || p[i], p1 = p[i], p2 = p[i + 1], p3 = p[i + 2] || p2;
    d += ' C' + (p1.x + (p2.x - p0.x) / 6).toFixed(1) + ' ' + (p1.y + (p2.y - p0.y) / 6).toFixed(1) + ' ' +
      (p2.x - (p3.x - p1.x) / 6).toFixed(1) + ' ' + (p2.y - (p3.y - p1.y) / 6).toFixed(1) + ' ' + p2.x.toFixed(1) + ' ' + p2.y.toFixed(1);
  }
  return d;
}

/* ---------- Schatzkiste ---------- */
function truheSvg() {
  return '<svg viewBox="-60 -86 120 120" class="truhe-svg" aria-hidden="true">' +
    '<g transform="translate(0 -44)"><g class="truhe-strahlen">' + Array.from({ length: 10 }, (_, i) => '<path d="M0 0 L-6 -48 L6 -48Z" fill="#f6c344" opacity=".3" transform="rotate(' + i * 36 + ')"/>').join('') + '</g></g>' +
    '<g class="truhe-deckel"><path d="M-38 -14 V-26 Q0 -46 38 -26 V-14Z" fill="#9b6a35" stroke="#5b3a1c" stroke-width="2"/>' +
    '<path d="M-28 -14 V-31 M28 -14 V-31" stroke="#d9a21e" stroke-width="6"/></g>' +
    '<g class="truhe-pokal"><path d="M-14 -58 H14 V-50 Q14 -36 0 -34 Q-14 -36 -14 -50Z" fill="#f6c344"/>' +
    '<path d="M-14 -54 Q-24 -54 -20 -44 Q-17 -40 -12 -42 M14 -54 Q24 -54 20 -44 Q17 -40 12 -42" stroke="#f6c344" stroke-width="3" fill="none"/>' +
    '<rect x="-3" y="-34" width="6" height="8" fill="#d9a21e"/><rect x="-10" y="-27" width="20" height="5" rx="1" fill="#d9a21e"/>' +
    '<path d="M-5 -52 l2 4 l4 0.5 l-3 3 l1 4 l-4 -2 l-4 2 l1 -4 l-3 -3 l4 -0.5Z" fill="#fff6d0" transform="translate(5 0)"/></g>' +
    '<rect x="-38" y="-14" width="76" height="40" rx="4" fill="#8b5a2b" stroke="#5b3a1c" stroke-width="2"/>' +
    '<rect x="-38" y="-4" width="76" height="5" fill="#d9a21e"/><rect x="-28" y="-14" width="6" height="40" fill="#d9a21e"/><rect x="22" y="-14" width="6" height="40" fill="#d9a21e"/>' +
    '<g class="truhe-schloss"><rect x="-7" y="-10" width="14" height="14" rx="2" fill="#f6c344" stroke="#b8901f"/><circle cy="-4" r="2" fill="#5b3a1c"/></g>' +
    '</svg>';
}

/* ---------- Karte zeichnen ---------- */
function zeichneWald(fach, stufen, naechstes, kurz) {
  const box = $('#pfad');
  const W = Math.max(280, box.clientWidth || 340);
  const mitte = W / 2;
  const zufall = waldZufall(stufen.length * 7 + fach.id.length);
  const punkte = [];
  const schilder = [];
  let y = WALD.start;
  stufen.forEach((x, i) => {
    if (x.level === 1) { schilder.push({ y, x }); y += WALD.schild; }
    const v = [0, 1, 2, 1, 0, -1, -2, -1][i % 8];
    punkte.push({ x: mitte + v * Math.min(WALD.versatz, W / 9), y: y + 31, v, stufe: x, i });
    y += WALD.schritt;
  });
  const truhe = { x: mitte, y: y + 86 };
  const H = truhe.y + 90;
  const wegPunkte = [{ x: mitte, y: 0 }].concat(punkte).concat([{ x: mitte, y: truhe.y - 22 }]);

  // Landschaft pro Kapitel
  let unten = '';   // Flüsse liegen unter dem Weg
  let deko = '';
  schilder.forEach((sch, c) => {
    const pk = punkte.filter((p) => p.stufe.kap === sch.x.kap);
    const gebiet = GEBIETE[c % GEBIETE.length];
    const yMitte = (pk[0].y + pk[pk.length - 1].y) / 2;
    const schnitt = pk.reduce((s, p) => s + p.v, 0) / pk.length;
    const links = schnitt > 0 || (schnitt === 0 && c % 2 === 1);
    const randX = links ? Math.min(...pk.map((p) => p.x)) - 42 : W - (Math.max(...pk.map((p) => p.x)) + 42);
    const s = Math.max(0.55, Math.min(1.05, randX / 112));
    const lx = links ? randX / 2 : W - randX / 2;
    if (gebiet.art === 'fluss') {
      const ry = (pk[1].y + pk[2].y) / 2;
      unten += '<path d="M-10 ' + (ry - 8) + ' C' + W * .3 + ' ' + (ry - 26) + ' ' + W * .6 + ' ' + (ry + 14) + ' ' + (W + 10) + ' ' + (ry - 6) +
        '" stroke="#1f4f8a" stroke-width="24" fill="none"/><path d="M-10 ' + (ry - 8) + ' C' + W * .3 + ' ' + (ry - 26) + ' ' + W * .6 + ' ' + (ry + 14) + ' ' + (W + 10) + ' ' + (ry - 6) +
        '" stroke="#5f97e0" stroke-width="2" fill="none" stroke-dasharray="6 10" opacity=".6" class="fluss-welle"/>';
      const a = pk[1], b = pk[2];
      const bx = a.x + (b.x - a.x) * 0.5;
      deko += '<g transform="translate(' + bx + ' ' + (ry - 4) + ')"><rect x="-22" y="-14" width="44" height="28" rx="3" fill="#8a6a4a"/>' +
        '<path d="M-22 -8 h44 M-22 0 h44 M-22 8 h44" stroke="#6e5238" stroke-width="2"/><path d="M-22 -14 v28 M22 -14 v28" stroke="#5b3a29" stroke-width="4"/></g>';
      deko += tanne(lx, yMitte - 30, s * .8) + busch(links ? lx + 16 : lx - 16, pk[2].y + 30, s);
    } else {
      deko += waldG(lx, yMitte, s, LANDSCHAFT[gebiet.art]());
    }
    // ein paar Bäume auf der anderen Seite
    pk.forEach((p) => {
      const rechtsFrei = W - p.x > 104;
      const linksFrei = p.x > 104;
      if (!links && linksFrei && zufall() < .75) deko += (zufall() < .5 ? tanne : laubbaum)(16 + zufall() * 16, p.y + 10 + zufall() * 20, .7 + zufall() * .3);
      if (links && rechtsFrei && zufall() < .75) deko += (zufall() < .5 ? tanne : laubbaum)(W - 16 - zufall() * 16, p.y + 10 + zufall() * 20, .7 + zufall() * .3);
    });
  });
  // Glühwürmchen + Mond
  let licht = '<g transform="translate(' + (W - 36) + ' 34)"><circle r="16" fill="#f3e9c6"/><circle cx="6" cy="-4" r="13" fill="#132f2a"/></g>';
  for (let i = 0; i < 14; i++) licht += '<circle cx="' + (zufall() * W).toFixed(0) + '" cy="' + (zufall() * H).toFixed(0) + '" r="1.8" fill="#ffe98a" class="gluehwurm" style="animation-delay:' + (zufall() * 4).toFixed(1) + 's"/>';

  const d = waldKurve(wegPunkte);
  let html = '<svg class="wald-svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" aria-hidden="true">' + licht + unten +
    '<path d="' + d + '" stroke="#0b1f1c" stroke-width="18" fill="none" stroke-linecap="round" opacity=".55"/>' +
    '<path d="' + d + '" stroke="#c9b38a" stroke-width="10" fill="none" stroke-linecap="round" opacity=".5"/>' +
    '<path id="waldWeg" d="' + d + '" stroke="#efe3c8" stroke-width="2" fill="none" stroke-dasharray="2 10" stroke-linecap="round" opacity=".55"/>' +
    deko + '</svg>';

  // Schilder (Kapitel)
  schilder.forEach((sch) => {
    const k = sch.x.kapitel;
    const stK = staerke(k);
    const kSterne = stufen.filter((y2) => y2.kap === sch.x.kap).reduce((s2, y2) => s2 + (y2.f ? y2.f.sterne : 0), 0);
    html += '<div class="wald-schild" style="top:' + sch.y + 'px"><b>' + kurz + ' ' + sch.x.kap + '</b> · ' + esc(k.titel) +
      '<span><span class="gelb">★ ' + kSterne + '/9</span>' + (stK > 0 ? ' · ' + stK + ' %' : '') + '</span></div>';
  });

  // Level-Knöpfe
  html += '<div role="list" aria-label="Lernpfad">' + punkte.map((p) => {
    const x = p.stufe;
    const sterneL = x.f ? x.f.sterne : 0;
    const istNaechstes = naechstes && naechstes === x;
    const klasse = 'pfad-knopf' + (x.f ? ' fertig' : '') + (istNaechstes ? ' naechstes' : '') + (!x.frei ? ' gesperrt' : '');
    return '<div class="pfad-punkt" role="listitem" style="left:' + p.x.toFixed(1) + 'px;top:' + p.y + 'px">' +
      '<button type="button" class="' + klasse + '" data-nr="' + x.kap + '" data-level="' + x.level + '" ' +
      'aria-label="' + kurz + ' ' + x.kap + ', Level ' + x.level + ' ' + x.L.name + (x.f ? ', ' + sterneL + ' von 3 Sternen' : '') + (!x.frei ? ', gesperrt' : '') + '">' +
      (x.f ? (sterneL === 3 ? '👑' : '✓') : x.frei ? x.L.zeichen : '🔒') + '</button>' +
      '<span class="pfad-sterne" aria-hidden="true">' + '★'.repeat(sterneL) + '<span class="leer">' + '★'.repeat(3 - sterneL) + '</span></span>' +
      '<span class="pfad-titel">Level ' + x.level + ' · ' + x.L.name + '</span></div>';
  }).join('') + '</div>';

  // Schatzkiste
  const fertig = stufen.filter((x) => x.f).length;
  const alleFertig = fertig === stufen.length;
  const schaetze = lesen('nachteule.schaetze', {});
  const neuOffen = alleFertig && !schaetze[fach.id];
  html += '<button type="button" class="truhe' + (alleFertig && !neuOffen ? ' offen' : '') + '" id="truhe" style="left:' + truhe.x + 'px;top:' + truhe.y + 'px" ' +
    'aria-label="' + (alleFertig ? 'Schatzkiste offen: Pokal gewonnen' : 'Schatzkiste, noch ' + (stufen.length - fertig) + ' Level') + '">' + truheSvg() + '</button>' +
    '<p class="truhe-text" style="top:' + (truhe.y + 52) + 'px">' + (alleFertig ? '🏆 Alle ' + stufen.length + ' Level geschafft!' : '🔒 Schatz von ' + esc(fach.name) + ' · noch ' + (stufen.length - fertig) + ' Level') + '</p>';

  // Arthur
  html += '<div class="arthur" id="arthur"><button type="button" class="arthur-koerper" aria-label="Arthur, die Lern-Eule">' + euleHtml('arthur-eule') + '</button>' +
    '<span class="arthur-name">Arthur</span><span class="arthur-blase" id="arthurBlase" hidden></span></div>';

  box.style.height = H + 'px';
  box.innerHTML = html;

  // Längen entlang des Wegs für jeden Knopf (Arthur läuft darauf)
  const weg = $('#waldWeg');
  const gesamt = weg.getTotalLength();
  const proben = [];
  for (let l = 0; l <= gesamt; l += 5) { const q = weg.getPointAtLength(l); proben.push({ l, x: q.x, y: q.y }); }
  const laengen = punkte.map((p) => {
    let beste = proben[0];
    proben.forEach((q) => { if (Math.abs(q.y - p.y) + Math.abs(q.x - p.x) < Math.abs(beste.y - p.y) + Math.abs(beste.x - p.x)) beste = q; });
    return beste.l;
  });
  // Arthur steht neben einem Level (Seite mit mehr Platz), am Ende links neben der Kiste
  const seite = punkte.map((p, i) => (p.v > 0 ? -1 : p.v < 0 ? 1 : (i % 2 ? -1 : 1)));
  const halt = punkte.map((p, i) => ({ l: laengen[i], dx: seite[i] * 58, dy: 26 }));
  halt.push({ l: gesamt, dx: -74, dy: 58 });
  waldDaten = { weg, gesamt, laengen, punkte, stufen, fach, halt };

  const ziel = naechstes ? stufen.indexOf(naechstes) : stufen.length;
  const vorher = arthurStand[fach.id];
  arthurStand[fach.id] = ziel;
  if (vorher !== undefined && ziel > vorher) {
    arthurSetzen(halt[vorher]);
    waldZeigen((halt[vorher].l + halt[ziel].l) / 2);
    const kapitelNeu = ziel < stufen.length && vorher < stufen.length && stufen[ziel].kap !== stufen[vorher].kap;
    setTimeout(() => arthurLaufen(halt[vorher], halt[ziel], () => {
      if (ziel >= stufen.length) arthurSagt('Wir sind da! Mach die Kiste auf 🏆');
      else if (kapitelNeu) arthurSagt('Kapitel geschafft! 🎉 Auf zum ' + ortVon(stufen, ziel) + '!');
      else arthurSagt('Weiter geht’s! ' + stufen[ziel].L.zeichen + ' Level ' + stufen[ziel].level + ' wartet.');
      if (neuOffen) setTimeout(() => truheOeffnen(fach.id), 500);
    }), 450);
  } else {
    arthurSetzen(halt[ziel]);
    if (arthurLetzte && Date.now() < arthurLetzte.bis) arthurSagt(arthurLetzte.text);
    if (waldBegruessen) {
      const kennt = lesen('nachteule.arthurKennt', false);
      if (alleFertig) arthurSagt('Geschafft! Der Schatz gehört dir 🏆');
      else if (!kennt) { arthurSagt('Hu-huu, ich bin Arthur! Ich lauf mit dir bis zum Schatz 🦉'); schreiben('nachteule.arthurKennt', true); }
      else arthurSagt('Noch ' + (stufen.length - fertig) + ' Level bis zum Schatz. Heute zum ' + ortVon(stufen, ziel) + '?');
    }
    if (neuOffen) setTimeout(() => truheOeffnen(fach.id), 600);
  }
  waldBegruessen = false;
}
function ortVon(stufen, i) {
  const kapitelNr = [...new Set(stufen.map((x) => x.kap))];
  const c = kapitelNr.indexOf(stufen[Math.min(i, stufen.length - 1)].kap);
  return GEBIETE[c % GEBIETE.length].name;
}

/* ---------- Arthur bewegen ---------- */
// ort = { l: Länge auf dem Weg, dx/dy: Abstand neben dem Weg }
function arthurSetzen(ort) {
  const a = $('#arthur');
  if (!a || !waldDaten) return;
  const q = waldDaten.weg.getPointAtLength(Math.max(0, Math.min(waldDaten.gesamt, ort.l)));
  const x = q.x + ort.dx;
  a.style.left = x + 'px';
  a.style.top = (q.y + ort.dy) + 'px';
  const breite = $('#pfad').clientWidth;
  a.classList.toggle('blase-links', x < 115);
  a.classList.toggle('blase-rechts', x > breite - 115);
}
function arthurLaufen(von, bis, fertig) {
  if (arthurLauf) cancelAnimationFrame(arthurLauf);
  const a = $('#arthur');
  if (!a) return;
  const dauer = Math.min(2800, 600 + Math.abs(bis.l - von.l) * 2.4);
  const start = performance.now();
  a.classList.add('laeuft');
  $('#arthurBlase').hidden = true;
  const schritt = (t) => {
    const p = Math.min(1, (t - start) / dauer);
    const e = p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
    // unterwegs auf den Weg treten, am Ziel wieder zur Seite
    const seitlich = Math.abs(1 - 2 * p);
    const mix = (a2, b2) => a2 + (b2 - a2) * e;
    arthurSetzen({ l: mix(von.l, bis.l), dx: mix(von.dx, bis.dx) * seitlich, dy: mix(von.dy, bis.dy) * seitlich });
    if (Math.abs(bis.l - von.l) > 300) waldZeigen(mix(von.l, bis.l), true); // lange Wege: Bild läuft mit
    if (p < 1) arthurLauf = requestAnimationFrame(schritt);
    else { a.classList.remove('laeuft'); arthurLauf = null; if (fertig) fertig(); }
  };
  arthurLauf = requestAnimationFrame(schritt);
}
let arthurBlasenTimer = null;
function arthurSagt(text, ms) {
  const b = $('#arthurBlase');
  if (!b) return;
  b.textContent = text;
  b.hidden = false;
  arthurLetzte = { text, bis: Date.now() + (ms || 9000) };
  b.classList.remove('neu'); void b.offsetWidth; b.classList.add('neu');
  clearTimeout(arthurBlasenTimer);
  if (ms) arthurBlasenTimer = setTimeout(() => { b.hidden = true; }, ms);
}
function waldZeigen(y, sofort) {
  const inhalt = $('#fachInhalt');
  const box = $('#pfad');
  if (!inhalt || !box || !waldDaten) return;
  const q = typeof y === 'number' && y > 0 ? waldDaten.weg.getPointAtLength(Math.min(y, waldDaten.gesamt)).y : 0;
  const oben = inhalt.scrollTop + box.getBoundingClientRect().top - inhalt.getBoundingClientRect().top;
  inhalt.scrollTo({ top: Math.max(0, oben + q - inhalt.clientHeight / 2), behavior: sofort ? 'auto' : 'smooth' });
}

/* ---------- Schatzkiste öffnen ---------- */
function truheOeffnen(fachId, vorschau) {
  const t = $('#truhe');
  if (!t) return;
  t.classList.remove('offen', 'wackeln');
  void t.offsetWidth;
  t.classList.add('offen', 'oeffnet');
  if (!vorschau) {
    const s = lesen('nachteule.schaetze', {});
    s[fachId] = heute();
    schreiben('nachteule.schaetze', s);
    if (typeof eulenFreude === 'function') eulenFreude();
    toast('🏆 Pokal gewonnen: ' + fachInfo(fachId).name + '!');
  } else {
    toast('Vorschau: So öffnet sich die Kiste am Ende 🏆');
    setTimeout(() => t.classList.remove('offen', 'oeffnet'), 4500);
  }
}

/* ---------- Bedienung ---------- */
(function waldVerbinden() {
  const box = $('#pfad');
  if (!box) return;
  box.addEventListener('click', (e) => {
    if (e.target.closest('.arthur-koerper')) {
      const a = $('#arthur');
      a.classList.remove('hopst'); void a.offsetWidth; a.classList.add('hopst');
      arthurSagt(zufall(ARTHUR_SPRUECHE), 3000);
      return;
    }
    const t = e.target.closest('#truhe');
    if (!t || !waldDaten) return;
    if (t.classList.contains('offen')) { arthurSagt('Unser Pokal! 🏆 Du bist klausurreif.', 3000); return; }
    const sim = lesen('nachteule.simulation', { aktiv: false });
    if (sim && sim.aktiv) { truheOeffnen(offenesFach, true); return; } // Demo-Modus: Vorschau
    t.classList.remove('wackeln'); void t.offsetWidth; t.classList.add('wackeln');
    const rest = waldDaten.stufen.filter((x) => !x.f).length;
    toast('🔒 Noch ' + rest + ' Level bis zum Schatz');
  });
  let breite = window.innerWidth;
  window.addEventListener('resize', () => {
    if (Math.abs(window.innerWidth - breite) < 20) return;
    breite = window.innerWidth;
    if (offenesFach && !$('#pfad').hidden && typeof zeigeFachSeite === 'function') zeigeFachSeite();
  });
})();
