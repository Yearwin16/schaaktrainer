"""
Maakt data/puzzles.json uit de Lichess-puzzeldatabase (CC0).

Gebruik (dit doet de GitHub Action automatisch):
    curl -sL https://database.lichess.org/lichess_db_puzzle.csv.zst \
      | zstd -dc | python3 tools/maak_puzzels.py > data/puzzles.json

Selectie:
- rating 400-1599, verdeeld over 12 banden van 100 punten (gelijk aantal per band)
- alleen betrouwbare, populaire puzzels (veel keer gespeeld, lage ratingonzekerheid)
- vaste 'seed', zodat dezelfde invoer altijd dezelfde selectie geeft
"""
import csv
import json
import random
import sys

MIN_RATING = 400
MAX_RATING = 1600          # exclusief
BAND = 100
TOTAAL = 1000
MIN_POPULARITY = 85        # Lichess-score -100..100 (duim omhoog/omlaag)
MIN_PLAYS = 1000
MAX_RATING_DEVIATION = 90

aantal_banden = (MAX_RATING - MIN_RATING) // BAND
per_band = -(-TOTAAL // aantal_banden)  # naar boven afgerond
rng = random.Random(2026)

# Reservoir sampling per band: we hoeven niet alle miljoenen regels in het geheugen te houden.
reservoirs = [[] for _ in range(aantal_banden)]
gezien = [0] * aantal_banden

lezer = csv.reader(sys.stdin)
for rij in lezer:
    if not rij or rij[0] == "PuzzleId":
        continue  # kopregel
    try:
        pid, fen, zetten, rating, rd, pop, plays, themas = rij[:8]
        rating, rd, pop, plays = int(rating), int(rd), int(pop), int(plays)
    except (ValueError, IndexError):
        continue
    if not (MIN_RATING <= rating < MAX_RATING):
        continue
    if pop < MIN_POPULARITY or plays < MIN_PLAYS or rd > MAX_RATING_DEVIATION:
        continue
    b = (rating - MIN_RATING) // BAND
    gezien[b] += 1
    item = {"id": pid, "fen": fen, "moves": zetten, "rating": rating, "themes": themas.split()}
    if len(reservoirs[b]) < per_band:
        reservoirs[b].append(item)
    else:
        j = rng.randrange(gezien[b])
        if j < per_band:
            reservoirs[b][j] = item

puzzels = [p for r in reservoirs for p in r]
puzzels.sort(key=lambda p: p["rating"])
puzzels = puzzels[: TOTAAL] if len(puzzels) > TOTAAL else puzzels

print(f"{len(puzzels)} puzzels geselecteerd; per band beschikbaar: {gezien}", file=sys.stderr)
if len(puzzels) < 100:
    sys.exit("Te weinig puzzels gevonden; is het downloaden gelukt?")

json.dump(puzzels, sys.stdout, separators=(",", ":"), ensure_ascii=False)
