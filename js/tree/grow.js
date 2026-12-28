// The first time you see the beanstalk, it grows. Everything follows the tips of the three stalks:
// a leaf unfolds when the tip has passed the place where it sits, its stem first, and a tendril rolls up.
// draw.js has noted how far along the stalk each thing sits (data-s), and that decides when it comes.
// tree.grow gives back all the animations, so that camera.js can stop them.

tree.grow = (world, { limbs, places, sprouts, middle, ground }, highest) => {
  const TIME = 2300; // from the ground to the clouds
  const LATER = 170; // from one stalk to the next
  const FIRST = 260; // the ground comes before the stalks

  const all = [];
  const play = (element, frames, delay, duration, easing = 'linear') =>
    all.push(element.animate(frames, { delay, duration, easing, fill: 'backwards' }));
  const springy = 'cubic-bezier(0.3, 1.7, 0.5, 1)';

  // Fast out of the ground, and calmer towards the top
  const POWER = 1.7;
  const farAt = t => 1 - (1 - t) ** POWER;
  const timeOf = part => 1 - (1 - Math.min(1, part)) ** (1 / POWER);

  play(world.querySelector('.hill'), { transform: ['scale(0, 0.4)', 'none'] }, 0, 450, 'cubic-bezier(0.2, 0.8, 0.3, 1)');

  // The grass comes up from the middle and out
  for (const plant of world.querySelectorAll('.tuft')) {
    play(plant, { transform: ['scale(0.4, 0)', 'none'] }, 120 + 650 * plant.dataset.far, 700, springy);
  }

  [1, 0, 2].forEach((i, turn) => {
    const { points, start } = sprouts[i];
    const group = [...world.querySelectorAll(`.part[data-limb="${i}"]`)];
    const find = kind => group.flatMap(part => (part.matches(kind) ? [part] : [...part.querySelectorAll(kind)]));
    const begin = FIRST + turn * LATER;

    // Only as far as you can see. What is above the clouds does not need any time
    const last = points.findIndex(p => p.y < highest);
    const end = points[last < 0 ? points.length - 1 : last].s;
    const when = s => begin + TIME * timeOf(s / end);

    // The stalk: piece by piece where the three wind around each other, and then from below
    for (const piece of find('.piece')) play(piece, { opacity: [0, 1] }, when(Number(piece.dataset.s)) - 70, 60);
    const [vine] = find('.vine');
    const box = vine.getBBox();
    const from = when(start);
    const up = [];
    const nearest = s => points[Math.max(0, points.findIndex(p => p.s >= s))];
    for (let n = 0; n <= 24; n++) {
      const t = (from - begin) / TIME + (1 - (from - begin) / TIME) * (n / 24);
      const { y } = nearest(farAt(t) * end);
      up.push({ clipPath: `inset(${Math.max(0, y - box.y)}px -60px -60px -60px)` });
    }
    if (from < begin + TIME) play(vine, up, from, begin + TIME - from);
    play(vine, { opacity: [0, 1] }, from, 30);

    // The bud leads the way
    const [bud] = find('.bud');
    const tip = points[points.length - 1];
    const ride = [];
    for (let n = 0; n <= 48; n++) {
      const t = n / 48;
      const p = nearest(farAt(t) * end);
      const next = points[Math.min(points.length - 1, points.indexOf(p) + 6)];
      const lean = next === p ? 0 : (Math.atan2(next.x - p.x, p.y - next.y) * 180) / Math.PI;
      ride.push({ transform: `translate(${p.x - tip.x}px, ${p.y - tip.y}px) rotate(${lean}deg) scale(${0.75 + 0.25 * t})` });
    }
    play(bud, ride, begin, TIME);
    play(bud, { opacity: [0, 1] }, begin, 120);

    // Leaves, stems and tendrils
    for (const leaf of find('.leaf')) {
      const way = leaf.dataset.way;
      play(leaf, { transform: [`rotate(${-60 * way}deg) scale(0)`, 'none'] }, when(Number(leaf.dataset.s)) + 40, 620, springy);
    }
    for (const line of find('.stem, .tendril')) {
      const slow = line.matches('.tendril');
      const draw = { strokeDasharray: ['1 1', '1 1'], strokeDashoffset: [1, 0] };
      play(line, draw, when(Number(line.dataset.s)), slow ? 900 : 260, 'ease-out');
      play(line, { opacity: [0, 1] }, when(Number(line.dataset.s)), 40);
    }

    // The large leaves with the pictures unfold from the end of their stems
    limbs[i].querySelectorAll('.mark').forEach((mark, n) => {
      const right = getComputedStyle(mark).transformOrigin.startsWith('0');
      const folded = `rotate(${right ? -75 : 75}deg) scale(0.05, 0)`;
      play(mark, { transform: [folded, 'none'] }, when(sprouts[i].marks[n]) + 200, 720, springy);
    });
    play(limbs[i].querySelector('h2 span'), { transform: ['scale(0)', 'none'] }, when(start) - 60, 520, springy);

    // And when it has all come up, it sways and comes to rest
    const sway = { transform: ['none', 'rotate(1.5deg)', 'rotate(-0.9deg)', 'rotate(0.4deg)', 'none'].map(s => (i === 1 ? s.replace(/\((-?)/, (m, minus) => (minus ? '(' : '(-')) : s)) };
    const calm = begin + TIME * 0.72;
    play(find('.upper')[0], sway, calm, 2400, 'ease-in-out');
    play(limbs[i], sway, calm, 2400, 'ease-in-out');
  });

  return all;
};
