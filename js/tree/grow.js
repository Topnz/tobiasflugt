// The first time you see the beanstalk, it grows. Everything follows the tips of the three stalks:
// a leaf unfolds when the tip has passed the place where it sits, its stem first, and a tendril rolls up.
// draw.js has noted how far along the stalk each thing sits (data-s), and that decides when it comes.
// All of it follows one clock, both what is painted (paint.js) and the large leaves in the page.
// If a phone cannot keep up, the clock goes slower, so nothing ever comes before the wood it sits on.

tree.grow = (world, { limbs, sprouts }, highest, nodeOf) => {
  const TIME = 2300; // from the ground to the clouds
  const LATER = 170; // from one stalk to the next
  const FIRST = 260; // the ground comes before the stalks

  // An easing like cubic-bezier() in CSS
  const bezier = (x1, y1, x2, y2) => {
    const at = (t, a, b) => 3 * a * t * (1 - t) ** 2 + 3 * b * t * t * (1 - t) + t ** 3;
    return x => {
      if (x <= 0 || x >= 1) return Math.min(1, Math.max(0, x));
      let [low, high] = [0, 1];
      for (let n = 0; n < 14; n++) {
        const t = (low + high) / 2;
        if (at(t, x1, x2) < x) low = t;
        else high = t;
      }
      return at(low, y1, y2);
    };
  };
  const springy = bezier(0.3, 1.7, 0.5, 1);
  const calmly = t => 1 - (1 - t) ** 3;

  // move(part) is called with 0 until the delay is over, on the way, and with 1 at the end
  let moves = [];
  const play = (move, delay, duration, easing = t => t) => {
    moves.push({ move, delay, duration, easing });
    move(0);
  };

  // Fast out of the ground, and calmer towards the top
  const POWER = 1.7;
  const farAt = t => 1 - (1 - t) ** POWER;
  const timeOf = part => 1 - (1 - Math.min(1, part)) ** (1 / POWER);

  const hill = nodeOf(world.querySelector('.hill'));
  play(p => ((hill.wide = p), (hill.tall = 0.4 + 0.6 * p)), 0, 450, calmly);

  // The grass comes up from the middle and out
  for (const element of world.querySelectorAll('.tuft')) {
    const plant = nodeOf(element);
    play(p => ((plant.wide = 0.4 + 0.6 * p), (plant.tall = p)), 120 + 650 * element.dataset.far, 700, springy);
  }

  [1, 0, 2].forEach((i, turn) => {
    const { points, start, marks } = sprouts[i];
    const group = [...world.querySelectorAll(`.part[data-limb="${i}"]`)];
    const find = kind =>
      group
        .flatMap(part => (part.matches(kind) ? [part] : [...part.querySelectorAll(kind)]))
        .map(nodeOf)
        .filter(Boolean);
    const begin = FIRST + turn * LATER;

    // Only as far as you can see. What is above the clouds does not need any time
    const last = points.findIndex(p => p.y < highest);
    const end = points[last < 0 ? points.length - 1 : last].s;
    const when = s => begin + TIME * timeOf(s / end);
    const nearest = s => points[Math.max(0, points.findIndex(p => p.s >= s))];
    const placeOf = node => when(Number(node.element.dataset.s));

    // The stalk: piece by piece where the three wind around each other, and then from below
    for (const piece of find('.piece')) play(p => (piece.show = p), placeOf(piece) - 70, 60);
    const [vine] = find('.vine');
    play(
      p => {
        const { y, s } = nearest(farAt(p) * end);
        vine.show = s > start ? 1 : 0;
        vine.top = p < 1 ? y : null;
      },
      begin,
      TIME,
    );

    // The bud leads the way
    const [bud] = find('.bud');
    const tip = points[points.length - 1];
    play(
      t => {
        const p = nearest(farAt(t) * end);
        const next = points[Math.min(points.length - 1, points.indexOf(p) + 6)];
        const done = t === 1;
        bud.show = t > 0 ? 1 : 0;
        bud.dx = done ? 0 : p.x - tip.x;
        bud.dy = done ? 0 : p.y - tip.y;
        bud.turn = done || next === p ? 0 : (Math.atan2(next.x - p.x, p.y - next.y) * 180) / Math.PI;
        bud.wide = bud.tall = 0.75 + 0.25 * t;
      },
      begin,
      TIME,
    );

    // Leaves, stems and tendrils
    for (const leaf of find('.leaf')) {
      const way = leaf.element.dataset.way;
      play(p => ((leaf.turn = -60 * way * (1 - p)), (leaf.wide = leaf.tall = p)), placeOf(leaf) + 40, 620, springy);
    }
    for (const line of find('.stem, .tendril')) {
      const slow = line.element.matches('.tendril');
      play(p => (line.drawn = p), placeOf(line), slow ? 900 : 260, calmly);
    }

    // The large leaves with the pictures unfold from the end of their stems
    limbs[i].querySelectorAll('.mark').forEach((mark, n) => {
      if (mark.matches('.hid')) return;
      const way = getComputedStyle(mark).transformOrigin.startsWith('0') ? -1 : 1;
      const unfold = p => (mark.style.transform = p === 1 ? '' : `rotate(${75 * way * (1 - p)}deg) scale(${0.05 + 0.95 * p}, ${p})`);
      play(unfold, when(marks[n]) + 200, 720, springy);
    });
    const sign = limbs[i].querySelector('h2 span');
    play(p => (sign.style.transform = p === 1 ? '' : `scale(${p})`), when(start) - 60, 520, springy);

    // And when it has all come up, it sways and comes to rest
    const [upper] = find('.upper');
    const swing = p => {
      upper.turn = p === 0 || p === 1 ? 0 : (i === 1 ? -1.7 : 1.7) * Math.sin(p * 3 * Math.PI) * (1 - p) ** 1.4;
      limbs[i].style.transform = upper.turn ? `rotate(${upper.turn}deg)` : '';
    };
    play(swing, begin + TIME * 0.72, 2400);
  });

  let time = 0;
  return {
    // Some milliseconds later. Says how long it has grown, or null when all of it has come up
    step(more) {
      time += more;
      for (const { move, delay, duration, easing } of moves) if (time > delay) move(easing(Math.min(1, (time - delay) / duration)));
      moves = moves.filter(({ delay, duration }) => time < delay + duration);
      return moves.length ? time : null;
    },
    // All of it at once
    end() {
      for (const { move } of moves) move(1);
      moves = [];
    },
  };
};
