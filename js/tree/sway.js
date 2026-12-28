// A little wind, all the time. It comes in from the left, so everything moves a moment after what stands before it.
// The limbs turn around their signs, so the top moves the most and the signs keep still.
// Up close the limbs stand still, so you can read, and only the leaves move.

tree.sway = world => {
  let limbs, leaves, grass;
  let awake = false; // nothing moves until it has grown
  let leafing = 0; // how much the leaves move, from 0 to 1
  let bending = 0; // how much the limbs move
  let goal = 0;
  let time = 0;
  let painted = false; // the drawing is on the canvas (paint.js), so the SVG need not move
  let pointed = []; // the limbs you point at, or are at with the keyboard
  let only = null; // the limb you are at. The others cannot be seen

  // From about -1 to 1, and never quite the same twice
  const wind = (t, x) => {
    const at = t - x * 0.0011;
    return (Math.sin(at * 1.05) + 0.55 * Math.sin(at * 1.73 + 1.3) + 0.3 * Math.sin(at * 2.9 + 0.4)) / 1.6;
  };
  const turn = (element, degrees) => {
    element.turned = degrees;
    // On the canvas the page stands still, but the sign you point at is the real one
    if (!painted || pointed.some(limb => limb.contains(element))) element.style.rotate = degrees.toFixed(3) + 'deg';
  };

  // Everything, some seconds later
  function move(step) {
    if (!awake) return;
    const t = (time += step);
    pointed = [...world.querySelectorAll('.limb:is(:hover, :focus-within)')];
    bending += (goal - bending) * (1 - Math.exp(-step * (goal ? 1.1 : 5)));

    leafing += (1 - leafing) * (1 - Math.exp(-step * 1.1));

    for (const { x, limb, upper, sign } of limbs) {
      const degrees = bending < 0.002 ? 0 : 1.15 * bending * wind(t, x);
      turn(limb, degrees);
      turn(upper, degrees);
      turn(sign, -degrees);
    }
    for (const leaf of leaves) {
      if (only && leaf.limb !== only) continue;
      // The one you point at leans towards you
      const lean = leaf.item?.matches(':hover') ? leaf.lean : 0;
      leaf.now += (lean - leaf.now) * (1 - Math.exp(-step * 14));
      turn(leaf.element, leaf.now + leaf.much * leafing * wind(t * 1.5, leaf.x));
    }
    if (bending > 0.002) for (const { element, x, much } of grass) turn(element, much * leafing * wind(t * 1.3, x * 2.2));
  }

  return {
    // Finds everything again, after it has been drawn
    look({ places }) {
      const uppers = [...world.querySelectorAll('.upper')];
      limbs = [...world.querySelectorAll('.limb')].map((limb, i) => ({
        limb,
        x: places[i].x,
        upper: uppers.find(upper => Number(upper.dataset.limb) === i),
        sign: limb.querySelector('h2 span'),
      }));
      leaves = limbs.flatMap(({ limb, upper, x }) =>
        [
          ...[...limb.querySelectorAll('.mark')].map((element, n) => ({
            element,
            x: x + n * 900,
            much: 3.2,
            item: element.closest('li'),
            lean: getComputedStyle(element).transformOrigin.startsWith('0') ? -10 : 10,
          })),
          ...[...upper.querySelectorAll('.leaf')].map((element, n) => ({ element, x: x + n * 640, much: 5 })),
          ...[...world.querySelectorAll(`.sprout[data-limb="${upper.dataset.limb}"] .leaf`)].map((element, n) => ({ element, x: x + n * 410, much: 4 })),
          { element: upper.querySelector('.bud'), x: x - 500, much: 4 },
        ].map(leaf => ({ ...leaf, limb })),
      );
      for (const leaf of leaves) leaf.now = 0;
      grass = [...world.querySelectorAll('.tuft')].map(element => ({ element, x: Number(element.dataset.x), much: Number(element.dataset.much) }));
    },
    move,
    // Is it on the canvas now? If not, the SVG gets the same turns
    paint(now) {
      painted = now;
      if (now) return;
      const all = [...limbs.flatMap(({ limb, upper, sign }) => [limb, upper, sign]), ...[...leaves, ...grass].map(one => one.element)];
      for (const element of all) turn(element, element.turned ?? 0);
    },
    at(limb) {
      only = limb;
    },
    // From now on it blows, and maybe the limbs move too
    blow(may) {
      awake = true;
      goal = may ? 1 : 0;
    },
  };
};
