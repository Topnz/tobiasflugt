// The little plane in the footer: in from the left, calmly over the drawing with a few loops, out to the right, and again.
// Without this script, or if you prefer less motion, it hangs still in the air.

(() => {
// A soft curve through all the points. dx and dy give the direction in a point, when it matters
const curve = p => p.slice(1).map((b, i) => {
  const a = p[i], way = (q, before = q, after = q) => q.dx === undefined ? [(after.x - before.x) / 6, (after.y - before.y) / 6] : [q.dx, q.dy];
  const [ax, ay] = way(a, p[i - 1], b), [bx, by] = way(b, a, p[i + 2]);
  return `C${a.x + ax} ${a.y + ay} ${b.x - bx} ${b.y - by} ${b.x} ${b.y}`;
}).join('');

// A wide loop, entered on the way up and left on the way down. way 1 flies right, -1 flies left
const loop = (x, y, r, way = 1) => [[-.7, .1, 1.05, -.4, 1.05, -1.2], [1.05, -1.85, .55, -2.2, 0, -2.2], [-.55, -2.2, -1.05, -1.85, -1.05, -1.2], [-1.05, -.4, .7, .1, 1.7, .55]]
  .map(p => 'C' + p.map((v, n) => n % 2 ? y + v * r : x + way * v * r).join(' ')).join('');
// Where a loop begins (side -1) and ends (side 1), and the direction there. soft: how long before and after the plane starts to turn
const gate = (x, y, r, way, side, soft = 1) => ({ x: x + side * way * 1.7 * r, y: y + .55 * r, dx: way * r * soft, dy: side * .45 * r * soft });

// The route: where across the page, how high above the ground, and the size of the loop, if there is one.
// Uneven on purpose, with wide turns: it should fly like an airliner, not a fighter
const wideRoute = [[.06, 36], [.17, 48, 19], [.27, 31], [.355, 60], [.47, 58, 25], [.575, 42], [.665, 76], [.74, 38], [.85, 50, 21], [.94, 34]];
const middleRoute = [[.19, 48, 19], [.37, 40], [.54, 58, 24], [.7, 46], [.86, 50, 20]];
const smallRoute = [[.24, 48, 18], [.49, 45], [.75, 54, 22]];
const land = document.querySelector('.land'), plane = land.querySelector('.lander');
const still = matchMedia('(prefers-reduced-motion: reduce)');
let width;

function fly() {
  plane.getAnimations().forEach(a => a.cancel());
  land.classList.toggle('flying', !still.matches);
  if (still.matches) return;
  const ground = land.clientHeight;
  let d = `M-50 ${ground - 52}`, points = [{ x: -50, y: ground - 52 }];
  for (const [part, up, r] of width < 700 ? smallRoute : width < 1100 ? middleRoute : wideRoute) {
    const x = part * width, y = ground - up - 8;
    if (!r) { points.push({ x, y }); continue; } // just a climb or a dip
    d += curve([...points, gate(x, y, r, 1, -1)]) + loop(x, y, r);
    points = [gate(x, y, r, 1, 1)];
  }
  // It ends well outside the page, which gives a little break before the next round
  d += curve([...points, { x: width + 190, y: ground - 66 }]);
  plane.style.offsetPath = `path("${d}")`;
  const line = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  line.setAttribute('d', d);
  plane.animate({ offsetDistance: ['0%', '100%'] }, { duration: line.getTotalLength() * 14, iterations: Infinity });
}
new ResizeObserver(() => { if (width !== land.clientWidth) { width = land.clientWidth; fly(); } }).observe(land);
still.addEventListener('change', fly);

window.flight = { curve, loop, gate }; // the travel page uses them too
})();
