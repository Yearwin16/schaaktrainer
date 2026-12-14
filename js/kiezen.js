// Kiest de volgende puzzel rond je rating.
//
// Doel: iets onder je rating (DOEL_ONDER), zodat je ongeveer 2 van de 3 puzzels in één keer
// oplost. Precies op je rating is 50% – dat voelt voor de meeste mensen als vaak falen.
// Puzzels die je al gedaan hebt komen hier niet terug; herhaling van fout gegane puzzels
// komt in een volgende stap van fase 1.

export const DOEL_ONDER = 100;
const BREEDTES = [75, 150, 250, 400];
const MIN_KEUZE = 5;

const willekeurig = (lijst) => lijst[Math.floor(Math.random() * lijst.length)];

export function kiesPuzzel(puzzels, pogingen, rating, vorigeId) {
  const gedaan = new Set(pogingen.map((p) => p.pz));
  const doel = rating - DOEL_ONDER;
  const nieuw = puzzels.filter((p) => !gedaan.has(p.id) && p.id !== vorigeId);

  for (const b of BREEDTES) {
    const k = nieuw.filter((p) => Math.abs(p.rating - doel) <= b);
    if (k.length >= MIN_KEUZE) return willekeurig(k);
  }
  if (nieuw.length) {
    // Weinig nieuwe puzzels in de buurt: neem de dichtstbijzijnde nieuwe.
    nieuw.sort((a, b) => Math.abs(a.rating - doel) - Math.abs(b.rating - doel));
    return willekeurig(nieuw.slice(0, MIN_KEUZE));
  }
  // Alles al gedaan: kies uit de puzzels rond je niveau, ook als je ze kent.
  const rest = puzzels.filter((p) => p.id !== vorigeId)
    .sort((a, b) => Math.abs(a.rating - doel) - Math.abs(b.rating - doel));
  return willekeurig(rest.slice(0, 30)) || puzzels[0];
}
