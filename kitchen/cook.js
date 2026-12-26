// The kitchen's rules, with no graphics: what is done in which order, and the math in each recipe. One minute on the timer is one second.
export const MAX = 60, DOGS = 3
const pick = (a, r) => a[Math.floor(r() * a.length)], between = (a, b, r) => a + Math.floor(r() * (b - a + 1))

/** Each dish is a row of steps. photo: a picture is kept for telling the story at the end */
export const DISHES = {
  spaghetti: { name: 'Spaghetti', steps: ['fill', 'heat', 'add', 'timer', 'drain', 'serve', 'pour', 'deal', 'sprinkle', 'eat', 'grind'], photo: { fill: 'We filled the pot', timer: 'We boiled the spaghetti', sprinkle: 'We put on the sauce and cheese', eat: 'We ate it all up' },
    thing: ['meatball', 'meatballs'], topping: 'cheese', sauce: 'sauce' },
  omelet: { name: 'Omelet', steps: ['crack', 'whisk', 'chop', 'heat', 'add', 'timer', 'fold', 'serve', 'sprinkle', 'eat', 'grind'], photo: { crack: 'We cracked the eggs', whisk: 'We mixed them up', fold: 'We cooked and folded', eat: 'We ate it all up' },
    veg: 'pepper', thing: ['egg', 'eggs'], topping: 'ketchup' },
  noodles: { name: 'Noodles', steps: ['fill', 'heat', 'chop', 'add', 'timer', 'serve', 'pour', 'deal', 'sprinkle', 'eat', 'grind'], photo: { chop: 'We chopped the carrot', timer: 'We boiled the noodles', sprinkle: 'We put on the toppings', eat: 'We slurped it all up' },
    veg: 'carrot', thing: ['egg half', 'egg halves'], topping: 'onion', sauce: 'soup' },
}
/** The math of one meal; level (0, 1, 2) goes up with each kind solved */
export function makeRecipe(dish, level, r = Math.random) {
  const steps = DISHES[dish].steps, q = {}
  if (steps.includes('fill')) {                             // how many small scoops make this much?
    const den = level.fill < 1 ? 2 : level.fill < 2 ? pick([3, 4], r) : 4, count = level.fill < 1 ? 2 * between(1, 3, r) : level.fill < 2 ? den * between(1, 2, r) : pick([5, 6, 7, 9, 10], r)
    q.fill = { den, count }
  }
  const eggs = steps.includes('crack'), each = level.each < 1 ? between(1, 2, r) : level.each < 2 ? between(2, eggs ? 3 : 4, r) : between(3, eggs ? 4 : 5, r)
  q[eggs ? 'crack' : 'deal'] = { dogs: DOGS, each, count: DOGS * each }
  if (steps.includes('chop')) q.chop = { count: level.chop < 1 ? between(4, 6, r) : between(7, 10, r) }
  // Minus: it takes this long, this much is done. First without borrowing, then with
  for (;;) {
    const all = level.timer < 1 ? between(12, 29, r) : level.timer < 2 ? between(21, 45, r) : between(41, 60, r), done = between(level.timer < 1 ? 2 : 4, level.timer < 2 ? 19 : 38, r), left = all - done, borrow = done % 10 > all % 10
    if (left >= 6 && left <= 30 && borrow === level.timer > 0 && left % 10 !== 0) { q.timer = { all, done, count: left }; break }
  }
  return q
}
/** 6 quarters is 1½ */
export function cups(n, den) { const whole = Math.floor(n / den), rest = n % den, half = rest * 2 === den ? '½' : { '1/3': '⅓', '2/3': '⅔', '1/4': '¼', '3/4': '¾' }[`${rest}/${den}`] || ''; return `${whole || (rest ? '' : 0)}${rest ? half : ''}` }
export const gap = (now, want) => now === want ? '' : now < want ? `${want - now} more to go` : `${now - want} too many`

/** An omelet folds along its middle: a point at x across and h up, folded by angle a, as [x, y]. The bend is round, so it never creases */
export function foldAt(x, h, a, bend = .34) {
  if (x <= 0 || a < .001) return [x, h]
  const r = bend / a, t = Math.min(x, bend) / r, over = Math.max(0, x - bend), s = Math.sin(t), c = Math.cos(t)
  return [r * s + over * c - h * s, r - r * c + over * s + h * c]
}
