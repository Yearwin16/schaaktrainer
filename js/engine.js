// Kleine wrapper rond Stockfish (lite, single-threaded) in een Web Worker.
// Single-threaded omdat GitHub Pages de speciale headers voor multi-threading niet kan sturen.

const PAD = 'lib/stockfish/stockfish-19-lite-single.js';

export class Engine {
  constructor() {
    this.worker = null;
    this.ready = null;
    this.listeners = new Set();
    this.laadtijdMs = null;
  }

  start() {
    if (this.ready) return this.ready;
    const t0 = performance.now();
    this.worker = new Worker(PAD);
    this.worker.onmessage = (e) => {
      const regel = typeof e.data === 'string' ? e.data : String(e.data);
      for (const l of this.listeners) l(regel);
    };
    this.ready = this.#wachtOp('uciok', () => this.#stuur('uci'))
      .then(() => this.#wachtOp('readyok', () => this.#stuur('isready')))
      .then(() => { this.laadtijdMs = Math.round(performance.now() - t0); });
    return this.ready;
  }

  #stuur(cmd) { this.worker.postMessage(cmd); }

  #wachtOp(woord, actie) {
    return new Promise((resolve) => {
      const l = (regel) => {
        if (regel.startsWith(woord)) { this.listeners.delete(l); resolve(); }
      };
      this.listeners.add(l);
      actie();
    });
  }

  /**
   * Beoordeelt een stelling. Geeft { scoreWit, mat, besteZet, diepte, ms }.
   * scoreWit is in pionnen vanuit wit gezien; mat is het aantal zetten tot mat (+ = wit geeft mat).
   */
  async beoordeel(fen, diepte = 14) {
    await this.start();
    const witAanZet = fen.split(' ')[1] === 'w';
    const t0 = performance.now();
    let laatste = null;
    const besteZet = await new Promise((resolve) => {
      const l = (regel) => {
        if (regel.startsWith('info') && regel.includes(' score ')) laatste = regel;
        if (regel.startsWith('bestmove')) { this.listeners.delete(l); resolve(regel.split(' ')[1]); }
      };
      this.listeners.add(l);
      this.#stuur('ucinewgame');
      this.#stuur('position fen ' + fen);
      this.#stuur('go depth ' + diepte);
    });
    const ms = Math.round(performance.now() - t0);
    const m = laatste && laatste.match(/depth (\d+).* score (cp|mate) (-?\d+)/);
    const teken = witAanZet ? 1 : -1;
    return {
      besteZet: besteZet && besteZet !== '(none)' ? besteZet : null,
      diepte: m ? Number(m[1]) : null,
      scoreWit: m && m[2] === 'cp' ? (Number(m[3]) / 100) * teken : null,
      mat: m && m[2] === 'mate' ? Number(m[3]) * teken : null,
      ms,
    };
  }
}
