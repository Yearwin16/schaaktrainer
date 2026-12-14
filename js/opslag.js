// Opslag op het toestel (localStorage) als logboek van pogingen.
//
// Waarom een logboek en geen losse getallen: de rating en (later) de thema-scores worden
// uit het logboek berekend. Twee logboeken samenvoegen (import nu, synchronisatie later)
// is dan simpel: alle pogingen bij elkaar, dubbele id's eruit. Er kan geen conflict ontstaan.
//
// Een poging: { id, t, pz, pr, ok, th, ms, app }
//   id  unieke id van de poging          t   tijdstip (ms sinds 1970)
//   pz  puzzel-id (Lichess)              pr  rating van de puzzel op dat moment
//   ok  true = in één keer goed, zonder hint
//   th  thema's van de puzzel            ms  bedenktijd tot de uitkomst vaststond
//   app id van het toestel waarop de poging is gedaan

const SLEUTEL = 'schaaktrainer.data';

export function maakId() {
  if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
}

function leeg() {
  return { versie: 1, apparaat: maakId(), pogingen: [] };
}

function geldigePoging(p) {
  return p && typeof p.id === 'string' && typeof p.t === 'number' && typeof p.pz === 'string' &&
    typeof p.pr === 'number' && typeof p.ok === 'boolean';
}

export class Opslag {
  constructor() {
    this.data = this.#lees();
    this.werkt = this.bewaar();
    // Vraag de browser de gegevens niet zomaar op te ruimen (werkt niet overal; kan geen kwaad).
    try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch {}
  }

  #lees() {
    try {
      const d = JSON.parse(localStorage.getItem(SLEUTEL));
      if (d && d.versie === 1 && Array.isArray(d.pogingen)) return d;
    } catch {}
    return leeg();
  }

  bewaar() {
    try { localStorage.setItem(SLEUTEL, JSON.stringify(this.data)); return true; } catch { return false; }
  }

  get pogingen() { return this.data.pogingen; }

  voegToe(poging) {
    const p = { id: maakId(), app: this.data.apparaat, ...poging };
    this.data.pogingen.push(p);
    this.werkt = this.bewaar();
    return p;
  }

  exporteer() {
    return JSON.stringify({ ...this.data, geexporteerd: new Date().toISOString() });
  }

  /** Voegt pogingen uit een export toe. Geeft het aantal nieuwe pogingen terug. */
  importeer(tekst) {
    let d;
    try { d = JSON.parse(tekst); } catch { throw new Error('Dit is geen geldige export.'); }
    if (!d || !Array.isArray(d.pogingen)) throw new Error('Geen pogingen gevonden in deze tekst.');
    const bekend = new Set(this.data.pogingen.map((p) => p.id));
    let nieuw = 0;
    for (const p of d.pogingen) {
      if (geldigePoging(p) && !bekend.has(p.id)) { this.data.pogingen.push(p); bekend.add(p.id); nieuw++; }
    }
    this.data.pogingen.sort((a, b) => a.t - b.t);
    this.werkt = this.bewaar();
    return nieuw;
  }

  wis() {
    this.data = leeg();
    this.werkt = this.bewaar();
  }
}
