// Puzzelrating volgens Glicko-1 (dezelfde familie als Lichess).
// Naast de rating houdt Glicko een onzekerheid (rd) bij: in het begin is die groot en
// beweegt de rating snel naar je echte niveau; daarna wordt hij rustiger.
// Na een tijd niet trainen wordt de onzekerheid weer iets groter.

export const START_RATING = 800;  // puzzelratings liggen meestal hoger dan je Chess.com-rating
const START_RD = 200;
const MIN_RD = 70;                // houdt de rating beweeglijk genoeg als je beter wordt
const MAX_RD = 350;
const C_PER_DAG = 8;              // groei van de onzekerheid per dag zonder puzzels
const PUZZEL_RD = 80;             // onzekerheid van een Lichess-puzzelrating (vaste aanname)
const VOORLOPIG_BOVEN = 110;

const Q = Math.LN10 / 400;
const g = (rd) => 1 / Math.sqrt(1 + (3 * Q * Q * rd * rd) / (Math.PI * Math.PI));

export function beginStand() {
  return { r: START_RATING, rd: START_RD, t: null, aantal: 0 };
}

/** Kans dat je een puzzel met rating pr in één keer oplost. */
export function kans(r, pr) {
  return 1 / (1 + 10 ** ((-g(PUZZEL_RD) * (r - pr)) / 400));
}

/** Nieuwe stand na één poging. */
export function verwerk(stand, pr, ok, t) {
  let rd = stand.rd;
  if (stand.t !== null && t > stand.t) {
    const dagen = (t - stand.t) / 864e5;
    rd = Math.min(MAX_RD, Math.sqrt(rd * rd + C_PER_DAG * C_PER_DAG * dagen));
  }
  const gj = g(PUZZEL_RD);
  const E = kans(stand.r, pr);
  const d2 = 1 / (Q * Q * gj * gj * E * (1 - E));
  const noemer = 1 / (rd * rd) + 1 / d2;
  return {
    r: stand.r + (Q / noemer) * gj * ((ok ? 1 : 0) - E),
    rd: Math.max(MIN_RD, Math.sqrt(1 / noemer)),
    t,
    aantal: stand.aantal + 1,
  };
}

/** Rekent de rating opnieuw uit vanaf het hele logboek (op volgorde van tijd). */
export function berekenStand(pogingen) {
  return [...pogingen].sort((a, b) => a.t - b.t).reduce((s, p) => verwerk(s, p.pr, p.ok, p.t), beginStand());
}

export const isVoorlopig = (stand) => stand.rd > VOORLOPIG_BOVEN;
