// The school day and its questions, with no graphics.
export const DOGS = ['Alii', 'Khaan', 'Pisa'], MAX = 60
export const DAY = [
  { id: 'play', name: 'Playtime', at: [9, 0], photo: 'we played with blocks' }, { id: 'learn', name: 'Learn', at: [10, 0], photo: 'we learned at our desks' }, { id: 'lunch', name: 'Lunch', at: [12, 0], photo: 'we ate our lunch' },
  { id: 'recess', name: 'Recess', at: [12, 30], photo: 'we ran around at recess' }, { id: 'home', name: 'Go home', at: [3, 0], photo: 'we rode the bus home' }]
export const WHEN = ['First,', 'Then', 'Next,', 'After that,', 'Last,']
const pick = (a, r) => a[Math.floor(r() * a.length)], between = (a, b, r) => a + Math.floor(r() * (b - a + 1)), shuffle = (a, r) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a }

/** A number question for the blackboard: { kind, text, a, b, op, answer, cards (three), right } */
export function makeSum(level, r = Math.random) {
  let a, b, op, answer
  if (level > 2 && r() < .4) { a = between(2, 9, r); b = between(2, 6, r); op = '×'; answer = a * b }
  else if (r() < .4) { op = '+'; do { a = between(level < 1 ? 5 : 14, level < 1 ? 14 : 49, r); b = between(3, level < 1 ? 9 : 39, r) } while (level > 0 && (a % 10 + b % 10 < 10 || a + b > 90)); answer = a + b }
  else { op = '−'; do { a = between(level < 1 ? 8 : 21, level < 1 ? 19 : level < 2 ? 50 : 90, r); b = between(2, level < 1 ? 9 : a - 4, r) } while (level < 1 ? b % 10 > a % 10 || a - b < 3 : b % 10 <= a % 10 || a - b < 4); answer = a - b }                // from level 1 with borrowing
  const near = shuffle([answer + 10, answer - 10, answer + 1, answer - 1, answer + 2, op === '−' && level ? answer + 2 * (b % 10 - a % 10) : answer - 2], r).filter((n, i, l) => n > 0 && n !== answer && l.indexOf(n) === i), cards = shuffle([answer, near[0], near[1]], r).map(String)
  return { kind: 'sum', text: `${a} ${op} ${b}`, a, b, op, answer, cards, right: cards.indexOf(String(answer)) }
}
const THINGS = [['a red ball', 'red ball'], ['a blue hat', 'blue hat'], ['a book', 'book'], ['a drum', 'drum'], ['a kite', 'kite'], ['a teddy bear', 'teddy bear'], ['a green truck', 'green truck']]
const FOODS = [['an apple', 'apple'], ['a cookie', 'cookie'], ['a sandwich', 'sandwich'], ['a banana', 'banana'], ['a carrot', 'carrot']]
const DEEDS = [['went down the slide', 'slide'], ['ate an apple', 'apple'], ['took a nap', 'nap'], ['read a book', 'book'], ['played with a ball', 'ball'], ['washed the dishes', 'dishes'], ['rode the bus', 'bus']]
/** A tiny story with a question about it: { kind, lines, ask, cards, right }. When the question is who, each dog's own card shows its name */
export function makeStory(level, r = Math.random) {
  if (level > 1) {                                          // what came first, next, last
    const who = pick(DOGS, r), d = shuffle(DEEDS, r).slice(0, 3), i = between(0, 2, r), cards = shuffle(d.map(x => x[1]), r)
    return { kind: 'story', lines: [`First, ${who} ${d[0][0]}.`, `Then ${who} ${d[1][0]}.`, `Last, ${who} ${d[2][0]}.`], ask: `What came ${['first', 'in the middle', 'last'][i]}?`, cards, right: cards.indexOf(d[i][1]) }
  }
  const food = level > 0 && r() < .5, things = shuffle(food ? FOODS : THINGS, r).slice(0, 3), dogs = shuffle(DOGS, r), n = level < 1 ? 2 : 3, i = between(0, n - 1, r), lines = dogs.slice(0, n).map((d, k) => `${d} ${food ? 'ate' : 'has'} ${things[k][0]}.`)
  if (r() < .5) return { kind: 'story', lines, ask: food ? `Who ate the ${things[i][1]}?` : `Who has the ${things[i][1]}?`, cards: [...DOGS], right: DOGS.indexOf(dogs[i]), who: true }
  const cards = shuffle(things.map(t => t[1]), r); return { kind: 'story', lines, ask: food ? `What did ${dogs[i]} eat?` : `What does ${dogs[i]} have?`, cards, right: cards.indexOf(things[i][1]) }
}
export const FOOD = ['Sandwich', 'Apple', 'Cookie']
/** What each dog wants for lunch: [{ want: [sandwiches, apples, cookies], text: [...] }]. Later the numbers are little sums */
export function makeOrders(level, r = Math.random) {
  return DOGS.map(() => { let want; do want = FOOD.map(() => between(0, level < 1 ? 2 : 3, r)); while (want.reduce((a, b) => a + b) < 2 || want.reduce((a, b) => a + b) > (level < 1 ? 4 : 6)); return { want, text: want.map(n => { if (!n || level < 1) return String(n); const k = between(1, 5, r); return r() < .5 && n > 1 ? `${n - 1} + 1` : `${n + k} − ${k}` }) } })
}
