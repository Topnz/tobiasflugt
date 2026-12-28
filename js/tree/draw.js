// Draws the tree around the three limbs in the page: the wood, a twig to each round mark, and the leaves.
// The world is as large as when you stand close to a limb. camera.js makes it smaller to show the whole tree.
// Nothing here is random: the tree looks the same every time.

const tree = {
  // Places the limbs in the world, draws everything, and tells the camera where things are
  draw(world, limbs, screen) {
    const wide = matchMedia('(min-width: 48rem)').matches;
    const size = wide ? 1 : 0.55; // of wood and leaves
    const edge = parseFloat(getComputedStyle(document.querySelector('.ask')).paddingLeft);
    const width = Math.min(screen - 2 * edge, 1088);

    for (const limb of limbs) limb.style.width = width + 'px';
    const signs = limbs.map(limb => limb.querySelector('h2 span').offsetWidth);
    const apart = Math.max(wide ? 640 : 0, Math.max(...signs) + 14); // from one limb to the next
    const trunk = wide ? 440 : 300; // from the ground to the outer limbs
    const lift = wide ? 70 : 110; // the limb in the middle sits higher

    // ---- Where the limbs are ----

    const heights = limbs.map(limb => limb.offsetHeight);
    const above = wide ? 170 : 110; // the crown over the tips
    const high = Math.max(heights[0], heights[1] + lift, heights[2]) + above;
    const ground = high + trunk;
    const middle = 1.5 * apart;

    const places = limbs.map((limb, i) => {
      const x = middle + (i - 1) * apart;
      const bottom = high - (i === 1 ? lift : 0);
      const axis = wide ? width / 2 : 8;
      const place = { x, bottom, top: bottom - heights[i], left: x - axis, height: heights[i], width };
      limb.style.left = place.left + 'px';
      limb.style.top = place.top + 'px';
      limb.style.setProperty('--middle', axis - signs[i] / 2 + 'px');
      limb.style.setProperty('--from', axis - apart / 2 + 'px');
      limb.style.setProperty('--wide', apart + 'px');
      limb.querySelector('h2').style.paddingLeft = wide ? axis - signs[i] / 2 + 'px' : '';
      if (wide) limb.style.setProperty('--middle', '0px');
      return place;
    });

    // ---- Helpers ----

    let seed = 7;
    const chance = (from = 0, to = 1) => {
      seed = (seed * 16807) % 2147483647;
      return from + (seed / 2147483647) * (to - from);
    };
    const round = number => Math.round(number * 10) / 10;
    const greens = ['#6fae4c', '#8cc067', '#a9cf6a', '#4f9150'];
    const leaf = (x, y, turn, long, green = greens[Math.floor(chance(0, 4))]) =>
      `<path fill="${green}" transform="translate(${round(x)} ${round(y)}) rotate(${round(turn)}) scale(${round(long) / 30})" d="M0 0C-11-8-10-21 0-30C10-21 11-8 0 0Z"/>`;

    // A piece of wood along the points { x, y, w }, where w is how thick it is
    function wood(points) {
      const sides = points.map((p, i) => {
        const a = points[Math.max(i - 1, 0)];
        const b = points[Math.min(i + 1, points.length - 1)];
        const long = Math.hypot(b.x - a.x, b.y - a.y) || 1;
        const [nx, ny] = [((b.y - a.y) / long) * (p.w / 2), ((a.x - b.x) / long) * (p.w / 2)];
        return [`${round(p.x + nx)} ${round(p.y + ny)}`, `${round(p.x - nx)} ${round(p.y - ny)}`];
      });
      const back = sides.map(side => side[1]).reverse();
      return `<path d="M${sides.map(side => side[0]).join('L')}L${back.join('L')}Z"/>`;
    }

    // ---- The limbs ----

    let front;
    let all = '';
    let shade = '';
    let loose = '';

    limbs.forEach((limb, i) => {
      const { x, bottom, top, height } = places[i];
      front = '';
      const tip = top - 46 * size;
      const start = bottom - 20; // from here the limb goes up, and below it bends in from the trunk
      const sway = wide ? 15 : 4;
      const at = y => x + sway * Math.sin(((start - y) / (wide ? 330 : 260)) * Math.PI) * (i % 2 ? -1 : 1);

      const points = [];
      // The trunk, wider where it meets the ground. All three limbs share it
      const fork = ground - trunk * 0.4;
      for (let n = 0; n <= 16; n++) {
        const y = ground + 14 * size - ((ground + 14 * size - fork) * n) / 16;
        points.push({ x: middle, y, w: size * (84 - 24 * (n / 16) + 120 * Math.exp((y - ground) / (34 * size))) });
      }
      // The bend out to the limb
      const c = [fork, fork - trunk * 0.38, start + trunk * 0.46, start];
      for (let n = 1; n <= 70; n++) {
        const t = n / 70;
        const u = 1 - t;
        const y = u ** 3 * c[0] + 3 * u * u * t * c[1] + 3 * u * t * t * c[2] + t ** 3 * c[3];
        points.push({ x: middle + (x - middle) * (3 * u * t * t + t ** 3), y, w: size * (60 - 26 * t) });
      }
      // The limb itself
      const steps = Math.ceil((start - tip) / 22);
      for (let n = 1; n <= steps; n++) {
        const y = start - ((start - tip) * n) / steps;
        points.push({ x: at(y), y, w: size * (34 - 29 * (n / steps)) });
      }
      front += wood(points);

      // A twig to each round mark, with a few leaves on it
      for (const item of limb.querySelectorAll('li')) {
        const mark = item.querySelector('.mark');
        const box = parseFloat(getComputedStyle(mark).width);
        const right = !wide || getComputedStyle(item).textAlign !== 'right';
        const away = parseFloat(getComputedStyle(mark)[right ? 'left' : 'right']) - (wide ? width / 2 : 8) + box / 2;
        const way = right ? 1 : -1;
        const mx = x + way * away;
        const my = top + item.offsetTop + parseFloat(getComputedStyle(mark).top) + box / 2;
        const from = my + (wide ? 74 : 40);
        const near = mx - (way * box) / 2;
        const wx = at(from);
        front += `<path class="twig" stroke-width="${wide ? 7 : 4}" d="M${round(wx)} ${round(from)}C${round(wx + way * 4)} ${round(from - (from - my) * 0.75)} ${round(near - way * (near - wx) * way * 0.5)} ${round(my)} ${round(near)} ${round(my)}"/>`;
        const bend = [wx + (near - wx) * 0.32, my + (from - my) * 0.2];
        front += leaf(bend[0], bend[1], way * chance(-12, 8), 40 * size);
        front += leaf(bend[0], bend[1], way * chance(28, 48), 32 * size);
        front += leaf(wx, from - 8 * size, -way * chance(40, 62), 36 * size);
      }

      // Leaves along the limb, and at its tip
      for (let y = start - 70 * size, side = 1; y > tip + 40 * size; y -= chance(58, 92) * size, side = -side)
        front += leaf(at(y), y, side * chance(38, 62), chance(24, 34) * size);
      for (const turn of [-52, -4, 46]) front += leaf(at(tip), tip + 4, turn, 44 * size);

      // The crown: a round shape behind the limb, and loose leaves that are only there from afar
      const cy = (top + bottom) / 2 - 40 * size;
      const rx = apart * (wide ? 0.5 : 0.46);
      const ry = height / 2 + 20 * size;
      let blobs = `<ellipse cx="${x}" cy="${cy}" rx="${rx}" ry="${ry}"/>`;
      for (let n = 0; n < 14; n++) {
        const angle = (n / 14) * 2 * Math.PI + chance(-0.1, 0.1);
        const r = apart * chance(0.17, 0.24);
        blobs += `<circle cx="${round(x + Math.cos(angle) * rx * 0.86)}" cy="${round(cy + Math.sin(angle) * ry * 0.92)}" r="${round(r)}"/>`;
      }
      shade += `<g class="shade part">${blobs}</g>`;
      all += `<g class="part">${front}</g>`;
      for (let n = 0; n < 130; n++) {
        const angle = chance(0, 2 * Math.PI);
        const far = Math.sqrt(chance(0.04, 1.12));
        loose += leaf(x + Math.cos(angle) * rx * far, cy + Math.sin(angle) * ry * far, chance(-70, 70), chance(34, 62) * size);
      }
    });

    // ---- The ground ----

    const hill = `<path class="hill" d="M${middle - 520 * size} ${ground + 30 * size}Q${middle} ${ground - 46 * size} ${middle + 520 * size} ${ground + 30 * size}Q${middle} ${ground + 62 * size} ${middle - 520 * size} ${ground + 30 * size}Z"/>`;

    world.querySelectorAll('.crown, .wood').forEach(old => old.remove());
    world.insertAdjacentHTML(
      'afterbegin',
      `<svg class="crown" width="1" height="1" aria-hidden="true"><g>${shade}</g><g class="loose">${loose}</g></svg>` +
        `<svg class="wood" width="1" height="1" aria-hidden="true">${all}${hill}</svg>`,
    );

    return { places, wide, middle, ground, across: 3 * apart, high: ground + 50 * size };
  },
};
