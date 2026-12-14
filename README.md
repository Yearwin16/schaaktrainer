# Schaaktrainer

## Fase 1 · v0.2 – puzzelrating en opslag

Nieuw:
- **Puzzelrating** (Glicko, zoals Lichess). Start op 800 als "voorlopig" en zoekt in de eerste
  ±20 puzzels snel je niveau. Fout, Hint of Toon zet = niet in één keer goed.
- **Puzzels op niveau:** de app kiest puzzels ±100 onder je rating (dan los je er ongeveer 2 van de 3 op)
  en geeft geen puzzel twee keer.
- **Opslag op het toestel** als logboek van pogingen, met Exporteer/Importeer (reservekopie of
  overzetten naar een ander toestel) onder *Opslag en techniek*.
- **Meer puzzels:** de Action kiest nu ±4000 puzzels (rating 400–2000).

Bijwerken:
1. Upload de gewijzigde en nieuwe bestanden naar de repository (zelfde mappen):
   `index.html`, `css/app.css`, `js/app.js`, `js/opslag.js`, `js/rating.js`, `js/kiezen.js`,
   `tools/maak_puzzels.py`, `README.md`.
2. Draai de Action opnieuw: *Actions* > *Puzzels bijwerken* > *Run workflow*.
3. Let op de iPhone: Safari en de app op je beginscherm hebben **elk hun eigen opslag**.
   Train op de iPhone dus altijd via de app op je beginscherm.

---

# Stap 0 (technische proef)

Een eigen schaaktrainer als webapp: puzzels, Stockfish op je toestel, en een test of Chess.com bereikbaar is.
Draait gratis op GitHub Pages en heeft geen Claude of Pro nodig.

## Zo zet je hem online (± 15 minuten)

1. **Repository maken.** Log in op github.com > rechtsboven **+** > *New repository*.
   Naam: `schaaktrainer`, zet hem op **Public** (vereist voor gratis Pages) en klik op *Create repository*.
2. **Bestanden uploaden.** Klik op *uploading an existing file*. Pak de zip uit op je pc en sleep
   de **inhoud** van de map `schaaktrainer` (dus `index.html`, `css`, `js`, `lib`, enz.) naar het venster.
   Klik op *Commit changes*.
3. **Controleer de map `.github`.** Mappen die met een punt beginnen gaan bij slepen soms niet mee.
   Zie je in de repository geen map `.github`? Klik dan op *Add file* > *Create new file*, typ als naam
   `.github/workflows/puzzels.yml` en plak de inhoud van dat bestand uit de zip. *Commit changes*.
4. **Pages aanzetten.** *Settings* > *Pages* > bij *Branch* kies `main` en `/ (root)` > *Save*.
   Na 1–2 minuten staat bovenaan je adres, bijvoorbeeld `https://jouwnaam.github.io/schaaktrainer/`.
5. **Echte puzzels ophalen.** Tabblad *Actions* > links *Puzzels bijwerken* > *Run workflow*.
   Dit downloadt de Lichess-puzzeldatabase, kiest ±1000 puzzels (rating 400–1600) en zet ze in
   `data/puzzles.json`. Duurt een paar minuten; daarna werkt Pages de site zelf bij.
   Tot die tijd draait de app op 6 voorbeeldpuzzels.
6. **Op je iPhone.** Open het adres in Safari > deelknop > *Zet op beginscherm*.

## Wat je test (klaar-criteria stap 0)

- [ ] Puzzels spelen soepel op de iPhone (slepen én tikken), ook vanaf het beginscherm.
- [ ] "Beoordeel stelling" geeft binnen een paar seconden een score en een beste zet.
- [ ] Chess.com-test met je gebruikersnaam geeft "API bereikbaar ✓".
- [ ] Na de Action staat er "1000 puzzels geladen".
- [ ] Werkt ook op de pc.

Na een wijziging kan het tot ±10 minuten duren voordat je telefoon de nieuwe versie laat zien (cache van GitHub Pages).

## Opbouw

| Map/bestand | Wat |
|---|---|
| `index.html`, `css/app.css` | Pagina en uiterlijk |
| `js/app.js` | Puzzellogica, tests |
| `js/opslag.js` | Logboek van pogingen op het toestel, export/import |
| `js/rating.js` | Puzzelrating (Glicko-1) |
| `js/kiezen.js` | Kiest de volgende puzzel rond je rating |
| `js/engine.js` | Praat met Stockfish |
| `lib/` | Bibliotheken: chessground (bord), chess.js (regels), Stockfish 19 lite |
| `data/puzzles.json` | Puzzels (wordt door de Action gevuld) |
| `tools/maak_puzzels.py` | Filter voor de Lichess-database |
| `.github/workflows/puzzels.yml` | De Action die de puzzels ophaalt |

## Licenties

- chessground en de cburnett-stukken: GPL-3.0 / GPL-2.0+. Stockfish: GPL-3.0. chess.js: BSD-2.
  GPL betekent hier: de broncode moet openbaar blijven. Dat is zo, want de repository is public.
- Puzzels: Lichess-puzzeldatabase, CC0 (vrij te gebruiken).
- Geen logo's, stukken of afbeeldingen van Chess.com; alleen een vergelijkbaar kleurenschema.
