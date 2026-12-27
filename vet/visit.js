// The vet visit's rules, with no graphics: the steps, the note about what hurts, and the math.
export const STEPS = ['ride', 'scale', 'sore', 'heart', 'shot', 'pills', 'home'], MAX = 40
export const SPOTS = { ear: { say: 'ear', fix: 'ear drops' }, front: { say: 'front paw', fix: 'a bandage' }, back: { say: 'back paw', fix: 'a bandage' }, tail: { say: 'tail', fix: 'a good brush' } }
const pick = (a, r) => a[Math.floor(r() * a.length)], between = (a, b, r) => a + Math.floor(r() * (b - a + 1))
const POUNDS = { Alii: [21, 26], Khaan: [27, 32], Pisa: [32, 38] }          // Pisa is the big one
const WHY = { ear: 'The {} is itchy', front: 'There is a thorn in the {}', back: 'There is a thorn in the {}', tail: 'A burr is stuck on the {}' }
const FINE = { ear: 'The ears are fine.', front: 'The front paws are fine.', back: 'The back paws are fine.', tail: 'The tail is fine.' }
const PLAYED = ['played in the tall grass', 'ran in the woods', 'dug in the garden', 'rolled down the hill']

/** The note: what hurts, in one sentence, then two, then three */
export function makeNote(dog, level, r = Math.random, not) {
  const spots = Object.keys(SPOTS).filter(s => s !== not), spot = pick(spots, r), why = WHY[spot].replace('{}', SPOTS[spot].say) + '.', other = FINE[pick(Object.keys(SPOTS).filter(s => s !== spot), r)], start = `${dog} ${pick(PLAYED, r)}.`
  return { spot, lines: level < 1 ? [start, why] : level < 2 ? [start, ...(r() < .5 ? [other, why] : [why, other])] : r() < .5 ? [start, other, why] : [why, start, other] }
}
/** How many pounds more than before? Pounds then and now; from level 1 with borrowing */
export function makeWeight(dog, level, r = Math.random) {
  for (;;) { const now = between(...POUNDS[dog], r), was = between(5, now - 3, r), borrow = was % 10 > now % 10; if (borrow === level > 0 && now % 10) return { now, was, count: now - was } }
}
/** So many pills each day, for so many days */
export function makePills(level, r = Math.random) { const each = level < 1 ? 2 : level < 2 ? 3 : pick([3, 4], r), days = level < 1 ? between(3, 5, r) : level < 2 ? between(3, 5, r) : between(4, 5, r); return { each, days, count: each * days } }
export const makeVisit = (dog, level, r = Math.random, last) => ({ weight: makeWeight(dog, level.weight, r), note: makeNote(dog, level.note, r, last), pills: makePills(level.pills, r) })
export const gap = (now, want) => now === want ? '' : now < want ? `${want - now} more to go` : `${now - want} too many`
