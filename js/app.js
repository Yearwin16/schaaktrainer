import { Chessground } from '../lib/chessground.min.js';
import { Chess } from '../lib/chess.js';
import { Engine } from './engine.js';

const VERSIE = 'stap 0 · v0.1';

// Puzzelthema's van Lichess in begrijpelijk Nederlands (laag 2 van de uitleg).
const THEMAS = {
  mate: 'Mat', mateIn1: 'Mat in 1', mateIn2: 'Mat in 2', mateIn3: 'Mat in 3', mateIn4: 'Mat in 4',
  backRankMate: 'Mat op de achterste rij', smotheredMate: 'Stikmat', fork: 'Vork', pin: 'Penning',
  skewer: 'Spies', hangingPiece: 'Hangend stuk', trappedPiece: 'Ingesloten stuk',
  discoveredAttack: 'Aftrekaanval', doubleCheck: 'Dubbelschaak', sacrifice: 'Offer',
  deflection: 'Afleiding', attraction: 'Aanlokken', clearance: 'Vrijmaken', interference: 'Onderbreking',
  intermezzo: 'Tussenzet', xRayAttack: 'Röntgenaanval', zugzwang: 'Zetdwang', quietMove: 'Stille zet',
  defensiveMove: 'Verdedigende zet', capturingDefender: 'Verdediger slaan', exposedKing: 'Onveilige koning',
  kingsideAttack: 'Aanval op de koningsvleugel', queensideAttack: 'Aanval op de damevleugel',
  promotion: 'Promotie', underPromotion: 'Minorpromotie', advancedPawn: 'Ver opgerukte pion',
  enPassant: 'En passant', castling: 'Rokade', crushing: 'Beslissend voordeel', advantage: 'Voordeel',
  equality: 'Gelijkmaken', opening: 'Opening', middlegame: 'Middenspel', endgame: 'Eindspel',
  rookEndgame: 'Toreneindspel', pawnEndgame: 'Pioneneindspel', queenEndgame: 'Dame-eindspel',
  bishopEndgame: 'Lopereindspel', knightEndgame: 'Paardeneindspel', short: 'Kort', long: 'Lang',
  veryLong: 'Heel lang', oneMove: 'Eén zet',
};
const ALGEMEEN = new Set(['short', 'long', 'veryLong', 'oneMove', 'crushing', 'advantage', 'master', 'masterVsMaster', 'superGM']);

const $ = (id) => document.getElementById(id);
const engine = new Engine();

let puzzels = [];
let volgorde = [];
let positie = 0;
let p = null;          // huidige puzzel
let game = null;       // chess.js-partij
let oplossing = [];    // UCI-zetten
let stap = 0;          // index in oplossing van de volgende zet van de speler
let spelerKleur = 'white';
let fouten = 0;
let klaar = false;
let sessie = { goed: 0, totaal: 0 };
let vorigeZet;         // laatst gespeelde zet, voor de markering

const cg = Chessground($('bord'), {
  coordinates: true,
  animation: { enabled: true, duration: 220 },
  highlight: { lastMove: true, check: true },
  premovable: { enabled: false },
  draggable: { showGhost: true },
  drawable: { enabled: true, visible: true },
  movable: { free: false, showDests: true, events: { after: zetVanSpeler } },
});
window.addEventListener('resize', () => cg.redrawAll());

function dests(g) {
  const m = new Map();
  for (const z of g.moves({ verbose: true })) {
    if (!m.has(z.from)) m.set(z.from, []);
    m.get(z.from).push(z.to);
  }
  return m;
}

function kleurAanZet(g) { return g.turn() === 'w' ? 'white' : 'black'; }

function tekenBord({ lastMove, magZetten }) {
  if (lastMove !== undefined) vorigeZet = lastMove;
  cg.set({
    fen: game.fen(),
    orientation: spelerKleur,
    turnColor: kleurAanZet(game),
    check: game.inCheck(),
    lastMove: vorigeZet,
    movable: {
      color: magZetten ? spelerKleur : undefined,
      dests: magZetten ? dests(game) : new Map(),
    },
  });
}

function speelUci(uci) {
  return game.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] || undefined });
}

function melding(tekst, soort = '') {
  const el = $('melding');
  el.textContent = tekst;
  el.className = 'melding ' + soort;
}

function themaTekst() {
  const t = p.themes.filter((x) => !ALGEMEEN.has(x)).map((x) => THEMAS[x] || x);
  return t.length ? t.join(' · ') : '';
}

function toonThemas(zichtbaar) {
  $('themas').textContent = zichtbaar ? themaTekst() : '';
}

function schud(n) {
  const a = [...Array(n).keys()];
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

function laadPuzzel() {
  if (!puzzels.length) return;
  if (positie >= volgorde.length) { volgorde = schud(puzzels.length); positie = 0; }
  p = puzzels[volgorde[positie++]];
  game = new Chess(p.fen);
  oplossing = p.moves.split(' ');
  stap = 1;
  fouten = 0;
  klaar = false;
  // De eerste zet in een Lichess-puzzel is van de tegenstander; jij speelt de andere kleur.
  spelerKleur = kleurAanZet(game) === 'white' ? 'black' : 'white';
  cg.setAutoShapes([]);
  vorigeZet = undefined;
  cg.set({ lastMove: undefined });
  tekenBord({ magZetten: false });
  $('info').textContent = `Puzzel ${p.id} · rating ${p.rating}`;
  toonThemas(false);
  $('knop-hint').disabled = false;
  $('knop-toon').disabled = false;
  melding('Even kijken wat de tegenstander doet…');
  setTimeout(() => {
    const z = speelUci(oplossing[0]);
    tekenBord({ lastMove: [z.from, z.to], magZetten: true });
    melding(`Jij speelt ${spelerKleur === 'white' ? 'wit' : 'zwart'}. Vind de beste zet.`);
  }, 700);
}

function zetVanSpeler(orig, dest) {
  if (klaar) return;
  const verwacht = oplossing[stap];
  const stuk = game.get(orig);
  let promo = '';
  if (stuk && stuk.type === 'p' && (dest[1] === '8' || dest[1] === '1')) {
    promo = verwacht && verwacht.slice(0, 4) === orig + dest && verwacht[4] ? verwacht[4] : 'q';
  }
  const uci = orig + dest + promo;
  const z = speelUci(uci);
  if (!z) { tekenBord({ magZetten: true }); return; }

  // Goed als het de oplossingszet is, of als het mat is (Lichess keurt elk mat goed).
  const goed = uci === verwacht || game.isCheckmate();
  if (!goed) {
    game.undo();
    fouten++;
    tekenBord({ magZetten: true });
    melding('Dat is niet de sterkste zet. Kijk nog eens: wat wordt er aangevallen?', 'fout');
    toonThemas(true);
    return;
  }
  cg.setAutoShapes([]);
  tekenBord({ lastMove: [z.from, z.to], magZetten: false });
  stap += 1;
  if (stap >= oplossing.length || game.isCheckmate()) return opgelost();
  melding('Goed! Speel verder…', 'goed');
  setTimeout(() => {
    const t = speelUci(oplossing[stap]);
    stap += 1;
    tekenBord({ lastMove: [t.from, t.to], magZetten: true });
    melding('Goed! Wat nu?', 'goed');
  }, 450);
}

function opgelost() {
  klaar = true;
  sessie.totaal++;
  if (fouten === 0) sessie.goed++;
  toonThemas(true);
  $('knop-hint').disabled = true;
  $('knop-toon').disabled = true;
  melding(fouten === 0 ? 'Opgelost in één keer. ✓' : 'Opgelost – goed doorgezet.', 'goed');
  $('sessie').textContent = `Deze sessie: ${sessie.goed} van ${sessie.totaal} in één keer goed`;
}

function pijl(uci, brush = 'green') {
  cg.setAutoShapes([{ orig: uci.slice(0, 2), dest: uci.slice(2, 4), brush }]);
}

$('knop-hint').addEventListener('click', () => {
  if (klaar || !oplossing[stap]) return;
  fouten++;
  cg.setAutoShapes([{ orig: oplossing[stap].slice(0, 2), brush: 'green' }]);
  toonThemas(true);
  melding('Hint: dit stuk speelt de sleutelrol.');
});

$('knop-toon').addEventListener('click', () => {
  if (klaar || !oplossing[stap]) return;
  fouten++;
  pijl(oplossing[stap]);
  toonThemas(true);
  melding('De pijl laat de beste zet zien. Speel hem zelf op het bord.');
});

$('knop-volgende').addEventListener('click', laadPuzzel);

// ---------- Technische proef: Stockfish ----------
function scoreTekst(r) {
  if (r.mat !== null) return r.mat > 0 ? `Wit geeft mat in ${r.mat}` : `Zwart geeft mat in ${-r.mat}`;
  if (r.scoreWit === null) return 'geen score';
  const s = r.scoreWit;
  const wie = Math.abs(s) < 0.3 ? 'ongeveer gelijk' : s > 0 ? 'wit staat beter' : 'zwart staat beter';
  return `${s > 0 ? '+' : ''}${s.toFixed(2)} (${wie})`;
}

$('knop-engine').addEventListener('click', async () => {
  const knop = $('knop-engine');
  knop.disabled = true;
  $('engine-uit').textContent = engine.laadtijdMs === null ? 'Stockfish laden…' : 'Rekenen…';
  try {
    await engine.start();
    const fen = game ? game.fen() : new Chess().fen();
    const r = await engine.beoordeel(fen, 14);
    let zetSan = r.besteZet;
    try { zetSan = new Chess(fen).move({ from: r.besteZet.slice(0, 2), to: r.besteZet.slice(2, 4), promotion: r.besteZet[4] }).san; } catch {}
    if (r.besteZet) pijl(r.besteZet, 'blue');
    $('engine-uit').textContent =
      `${scoreTekst(r)} · beste zet ${zetSan || '–'} · diepte ${r.diepte} · ${(r.ms / 1000).toFixed(1)} s` +
      ` (laden: ${(engine.laadtijdMs / 1000).toFixed(1)} s)`;
  } catch (e) {
    $('engine-uit').textContent = 'Stockfish werkt niet: ' + e.message;
  }
  knop.disabled = false;
});

// ---------- Technische proef: Chess.com ----------
const naamVeld = $('cc-naam');
try { naamVeld.value = localStorage.getItem('chesscomNaam') || ''; } catch {}

$('knop-cc').addEventListener('click', async () => {
  const naam = naamVeld.value.trim().toLowerCase();
  if (!naam) { $('cc-uit').textContent = 'Vul eerst je gebruikersnaam in.'; return; }
  try { localStorage.setItem('chesscomNaam', naam); } catch {}
  $('cc-uit').textContent = 'Ophalen…';
  try {
    const r = await fetch(`https://api.chess.com/pub/player/${encodeURIComponent(naam)}/games/archives`);
    if (r.status === 404) { $('cc-uit').textContent = 'Gebruiker niet gevonden. Klopt de naam?'; return; }
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const { archives } = await r.json();
    if (!archives.length) { $('cc-uit').textContent = 'API bereikbaar ✓, maar nog geen partijen gevonden.'; return; }
    const laatste = await (await fetch(archives[archives.length - 1])).json();
    const games = laatste.games || [];
    const soorten = {};
    for (const g of games) soorten[g.time_class] = (soorten[g.time_class] || 0) + 1;
    const maand = archives[archives.length - 1].split('/').slice(-2).join('-');
    $('cc-uit').textContent =
      `API bereikbaar ✓ · ${archives.length} maand(en) met partijen · ${maand}: ${games.length} partijen ` +
      `(${Object.entries(soorten).map(([k, v]) => `${k} ${v}`).join(', ')})`;
  } catch (e) {
    $('cc-uit').textContent = 'Niet bereikbaar vanuit de browser: ' + e.message;
  }
});

// ---------- Start ----------
$('versie').textContent = VERSIE;
$('modus').textContent = (window.navigator.standalone || matchMedia('(display-mode: standalone)').matches)
  ? 'Geopend vanaf beginscherm ✓' : 'Geopend in de browser';

fetch('data/puzzles.json', { cache: 'no-cache' })
  .then((r) => r.json())
  .then((data) => {
    puzzels = data;
    $('aantal').textContent = `${puzzels.length} puzzels geladen`;
    volgorde = schud(puzzels.length);
    laadPuzzel();
  })
  .catch((e) => melding('Puzzels laden mislukt: ' + e.message, 'fout'));
