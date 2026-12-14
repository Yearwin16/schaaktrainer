"""
Maakt data/puzzles.json uit de Lichess-puzzeldatabase (CC0).

Gebruik (dit doet de GitHub Action automatisch):
    curl -sL https://database.lichess.org/lichess_db_puzzle.csv.zst \
      | zstd -dc | python3 tools/maak_puzzels.py > data/puzzles.json

Selectie:
- rating 400-1999, verdeeld over 16 banden van 100 punten (gelijk aantal per band)
- bij voorkeur betrouwbare, populaire puzzels (veel gespeeld, lage ratingonzekerheid)
- komt een band tekort (vooral rond 400), dan wordt hij aangevuld met puzzels die
  door een iets ruimere filter komen
- vaste 'seed', zodat dezelfde invoer altijd dezelfde selectie geeft
"""
import csv
import json
import random
import sys

MIN_RATING = 400
MAX_RATING = 2000          # exclusief
BAND = 100
TOTAAL = 4000

# Strenge filter (eerste keus)
STRENG = dict(pop=85, plays=1000, rd=90)
# Ruimere filter (alleen om tekorten aan te vullen)
RUIM = dict(pop=70, plays=300, rd=110)

aantal_banden = (MAX_RATING - MIN_RATING) // BAND
per_band = -(-TOTAAL // aantal_banden)  # naar boven afgerond
rng = random.Random(2026)


def voldoet(f, pop, plays, rd):
    return pop >= f["pop"] and plays >= f["plays"] and rd <= f["rd"]


class Reservoir:
    """Reservoir sampling: willekeurige steekproef zonder alles in het geheugen te houden."""

    def __init__(self, grootte):
        self.grootte, self.items, self.gezien = grootte, [], 0

    def voeg_toe(self, item):
        self.gezien += 1
        if len(self.items) < self.grootte:
            self.items.append(item)
        else:
            j = rng.randrange(self.gezien)
            if j < self.grootte:
                self.items[j] = item


streng = [Reservoir(per_band) for _ in range(aantal_banden)]
ruim = [Reservoir(per_band) for _ in range(aantal_banden)]

for rij in csv.reader(sys.stdin):
    if not rij or rij[0] == "PuzzleId":
        continue  # kopregel
    try:
        pid, fen, zetten, rating, rd, pop, plays, themas = rij[:8]
        rating, rd, pop, plays = int(rating), int(rd), int(pop), int(plays)
    except (ValueError, IndexError):
        continue
    if not (MIN_RATING <= rating < MAX_RATING):
        continue
    b = (rating - MIN_RATING) // BAND
    item = {"id": pid, "fen": fen, "moves": zetten, "rating": rating, "themes": themas.split()}
    if voldoet(STRENG, pop, plays, rd):
        streng[b].voeg_toe(item)
    elif voldoet(RUIM, pop, plays, rd):
        ruim[b].voeg_toe(item)

puzzels = []
verslag = []
for b in range(aantal_banden):
    gekozen = list(streng[b].items)
    tekort = per_band - len(gekozen)
    if tekort > 0:
        gekozen += ruim[b].items[:tekort]
    puzzels += gekozen
    verslag.append(f"{MIN_RATING + b * BAND}: {len(gekozen)} ({len(streng[b].items)} streng)")

puzzels.sort(key=lambda p: p["rating"])

print(f"{len(puzzels)} puzzels geselecteerd. Per band: " + ", ".join(verslag), file=sys.stderr)
if len(puzzels) < 500:
    sys.exit("Te weinig puzzels gevonden; is het downloaden gelukt?")

json.dump(puzzels, sys.stdout, separators=(",", ":"), ensure_ascii=False)
