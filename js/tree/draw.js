// Draws the beanstalk around the three limbs in the page: three stalks that wind around each other at the ground,
// a stem to each thing on them, and leaves and tendrils.
// The world is as large as when you stand close to a limb. camera.js makes it smaller to show all of it.
// Nothing here is random: the beanstalk looks the same every time.

const tree = {
  // Places the limbs in the world, draws everything, and tells the camera where things are
  draw(world, limbs, screen) {
    const wide = matchMedia('(min-width: 48rem)').matches;
    const size = wide ? 1 : 0.62; // of stalks and leaves
    const edge = parseFloat(getComputedStyle(document.querySelector('.ask')).paddingLeft);
    const width = Math.min(screen - 2 * edge, 1088);

    for (const limb of limbs) limb.style.width = width + 'px';
    const signs = limbs.map(limb => limb.querySelector('h2 span').offsetWidth);
    const apart = Math.max(wide ? 620 : 0, Math.max(...signs) + 14); // from one limb to the next
    const trunk = wide ? 330 : 250; // from the ground to the outer limbs
    const lift = wide ? 60 : 95; // the limb in the middle sits higher
    const axis = wide ? width / 2 : parseFloat(getComputedStyle(limbs[0]).getPropertyValue('--axis')) * 16;

    // ---- Where the limbs are ----

    const heights = limbs.map(limb => limb.offsetHeight);
    const high = Math.max(heights[0], heights[1] + lift, heights[2]) + 200;
    const ground = high + trunk;
    const middle = 1.5 * apart;

    const places = limbs.map((limb, i) => {
      const x = middle + (i - 1) * apart;
      const bottom = high - (i === 1 ? lift : 0);
      const place = { x, bottom, top: bottom - heights[i], left: x - axis, height: heights[i], width };
      limb.style.left = place.left + 'px';
      limb.style.top = place.top + 'px';
      limb.style.setProperty('--middle', wide ? '0px' : axis - signs[i] / 2 + 'px');
      limb.style.setProperty('--from', axis - apart / 2 + 'px');
      limb.style.setProperty('--wide', apart + 'px');
      limb.querySelector('h2').style.paddingLeft = wide ? axis - signs[i] / 2 + 'px' : '';
      return place;
    });

    // ---- Shapes ----

    let seed = 5;
    const chance = (from = 0, to = 1) => {
      seed = (seed * 16807) % 2147483647;
      return from + (seed / 2147483647) * (to - from);
    };
    const round = number => Math.round(number * 10) / 10;
    const soft = t => t * t * (3 - 2 * t);
    const line = points => 'M' + points.map(p => `${round(p.x)} ${round(p.y)}`).join('L');

    // A stalk along the points { x, y, w }, where w is how thick it is
    function stalk(points, kind) {
      const sides = points.map((p, i) => {
        const a = points[Math.max(i - 1, 0)];
        const b = points[Math.min(i + 1, points.length - 1)];
        const long = Math.hypot(b.x - a.x, b.y - a.y) || 1;
        const [nx, ny] = [((b.y - a.y) / long) * (p.w / 2), ((a.x - b.x) / long) * (p.w / 2)];
        return [`${round(p.x + nx)} ${round(p.y + ny)}`, `${round(p.x - nx)} ${round(p.y - ny)}`];
      });
      const back = sides.map(side => side[1]).reverse();
      return `<path class="${kind}" d="M${sides.map(side => side[0]).join('L')}L${back.join('L')}Z"/>`;
    }

    // The same points, but equally far from each other
    function even(points, gap) {
      const result = [points[0]];
      let left = gap;
      for (let n = 1; n < points.length; n++) {
        const [a, b] = [points[n - 1], points[n]];
        const long = Math.hypot(b.x - a.x, b.y - a.y);
        let at = left;
        for (; at <= long; at += gap) {
          const mix = key => a[key] + ((b[key] - a[key]) * at) / long;
          result.push({ x: mix('x'), y: mix('y'), w: mix('w'), depth: mix('depth') });
        }
        left = at - long;
      }
      return result;
    }

    // A light band that goes aslant around the stalk at the point p, on its way to the point next
    function band(p, next) {
      const long = Math.hypot(next.x - p.x, next.y - p.y) || 1;
      const [dx, dy] = [(next.x - p.x) / long, (next.y - p.y) / long]; // along the stalk
      const r = p.w / 2;
      const spot = (across, along) => `${round(p.x - dy * across * r + dx * along * r)} ${round(p.y + dx * across * r + dy * along * r)}`;
      return `<path class="band" d="M${spot(-1, -0.62)}Q${spot(0.1, -0.5)} ${spot(1, 0.42)}L${spot(1, 0.8)}Q${spot(0, -0.08)} ${spot(-1, -0.24)}Z"/>`;
    }

    // A bean leaf, with one half in the shade
    const leaf = (x, y, turn, long, light = chance() > 0.5) =>
      `<g transform="translate(${round(x)} ${round(y)}) rotate(${round(turn)}) scale(${round((long / 50) * 100) / 100})">` +
      `<path class="${light ? 'light' : 'green'}" d="M0 0C-6-6-24-6-24-23C-24-38-8-42 0-54C8-42 24-38 24-23C24-6 6-6 0 0Z"/>` +
      `<path class="half" d="M0 0C6-6 24-6 24-23C24-38 8-42 0-54Z"/></g>`;

    // A tendril that rolls up at the end
    function tendril(x, y, way, long) {
      const points = [];
      for (let n = 0; n <= 44; n++) {
        const t = n / 44;
        const angle = Math.PI / 2 + t * 3.4 * Math.PI;
        const r = long * 0.42 * (1 - t * 0.86);
        points.push({ x: x + way * (long * 0.85 + Math.cos(angle) * r), y: y - long * 0.55 + Math.sin(angle) * r });
      }
      return `<path class="tendril" stroke-width="${round(5 * size)}" d="M${round(x)} ${round(y)}Q${round(x + way * long * 0.35)} ${round(y + long * 0.05)} ${line(points).slice(1)}"/>`;
    }

    // ---- The stalks ----

    const pieces = []; // of the three stalks where they wind around each other: { depth, svg }
    let limbsDrawn = '';

    limbs.forEach((limb, i) => {
      const { x, bottom, top } = places[i];
      const start = bottom - 20; // from here the limb goes up, and below it comes from the ground
      const tip = top - 56 * size;
      const sway = wide ? 24 : 7;
      const wave = wide ? 250 : 210;
      const turned = i % 2 ? -1 : 1;
      const at = y => x + turned * sway * Math.min(1, (start - y) / 160) * Math.sin(((start - y) / wave) * Math.PI);
      const thick = y => size * (44 - 34 * ((start - y) / (start - tip)));
      const kind = `stalk s${i}`;
      const group = svg => `<g class="part" data-limb="${i}">${svg}</g>`;

      // From the ground, around the others, and out to the limb
      const low = [];
      for (let n = 0; n <= 90; n++) {
        const t = n / 90;
        const turn = (i * 2 * Math.PI) / 3 + t * 2.6 * Math.PI;
        const out = soft(Math.max(0, (t - 0.42) / 0.58));
        low.push({
          x: (middle + 30 * size * Math.sin(turn)) * (1 - out) + x * out,
          y: ground + 20 * size - (ground + 20 * size - start) * t,
          w: size * (56 - 12 * t + 40 * Math.exp(-t * 22)),
          depth: Math.cos(turn) * (1 - out) + (i === 1 ? 0.2 : 0),
        });
      }
      // In pieces, so each can lie over or under the others, and with a band around each piece
      const PIECE = 6;
      const steps = even(low, 5 * size);
      for (let n = 0; n < steps.length - 1; n += PIECE) {
        const piece = steps.slice(n, n + PIECE + 1);
        const p = piece[Math.min(3, piece.length - 2)];
        const around = n > PIECE ? band(p, piece[piece.length - 1]) : '';
        pieces.push({ depth: p.depth, svg: group(stalk(piece, kind) + around) });
      }

      // The limb, with a thin stalk that winds around it: half of the way behind it, half in front
      const up = [];
      for (let y = start + 6; y > tip; y -= 14) up.push({ x: at(Math.min(y, start)), y, w: thick(Math.min(y, start)) });
      const around = { behind: '', front: '' };
      let run = [];
      let side;
      for (let y = start; y > tip + 60 * size; y -= 5) {
        const turn = ((start - y) / (118 * size)) * Math.PI;
        const now = Math.cos(turn) > 0 ? 'front' : 'behind';
        const point = { x: at(y) + (thick(y) / 2 + 5 * size) * Math.sin(turn), y };
        if (side && now !== side) {
          run.push(point);
          around[side] += line(run);
          run = [];
        }
        run.push(point);
        side = now;
      }
      if (run.length > 1) around[side] += line(run);
      const rings = even(up.map(p => ({ ...p, depth: 0 })), 5 * size);
      const bands = rings.map((p, n) => (n % PIECE === 3 && rings[n + 3] ? band(p, rings[n + 3]) : '')).join('');
      const thin = place => `<path class="thin" stroke-width="${9 * size}" d="${around[place]}"/>`;
      const shine = up.filter((p, n) => n % 2 === 0).map(p => ({ x: p.x - p.w * 0.22, y: p.y }));
      let svg = thin('behind') + stalk(up, kind) + bands + `<path class="shine" stroke-width="${4 * size}" d="${line(shine)}"/>` + thin('front');

      // A stem to each thing on the limb. Its leaf is the round mark in the page (climb.css)
      const items = [...limb.querySelectorAll('li')];
      let last = start - 20;
      items.forEach((item, n) => {
        const style = getComputedStyle(item.querySelector('.mark'));
        const box = parseFloat(style.width);
        const right = !wide || getComputedStyle(item).textAlign !== 'right';
        const way = right ? 1 : -1;
        const tipX = x + way * (parseFloat(style[right ? 'left' : 'right']) - axis + 3);
        const tipY = top + item.offsetTop + parseFloat(style.top) + box - 3;
        const from = tipY + (wide ? 46 : 22);
        const wx = at(from);
        svg += `<path class="stem" stroke-width="${wide ? 8 : 5}" d="M${round(wx)} ${round(from)}Q${round(wx + (tipX - wx) * 0.7)} ${round(from - 4)} ${round(tipX)} ${round(tipY)}"/>`;

        // Between the things: a leaf to the other side, and now and then a tendril
        const between = (last + from) / 2;
        svg += leaf(at(from - 30 * size), from - 30 * size, -way * chance(52, 74), chance(50, 64) * size);
        if (last - from > 90) svg += leaf(at(between), between, way * chance(50, 72), chance(38, 50) * size);
        if ((n + i) % 2 === 0) svg += tendril(at(between + 34 * size), between + 34 * size, -way, chance(44, 56) * size);
        last = from;
      });

      // The tip
      svg += tendril(at(tip + 50 * size), tip + 50 * size, -turned, 58 * size);
      svg += leaf(at(tip), tip + 6, -46, 46 * size, false) + leaf(at(tip), tip + 6, 44, 52 * size, true) + leaf(at(tip), tip + 6, -3, 40 * size, true);
      limbsDrawn += group(svg);
    });

    pieces.sort((a, b) => a.depth - b.depth);
    const g = ground;
    const far = 460 * size;
    const hill = `<path class="hill" d="M${middle - far} ${g + 34 * size}Q${middle} ${g - 44 * size} ${middle + far} ${g + 34 * size}Q${middle} ${g + 62 * size} ${middle - far} ${g + 34 * size}Z"/>`;

    world.querySelector('.wood')?.remove();
    world.insertAdjacentHTML(
      'afterbegin',
      `<svg class="wood" width="1" height="1" aria-hidden="true">${pieces.map(piece => piece.svg).join('')}${hill}${limbsDrawn}</svg>`,
    );

    const letters = parseFloat(getComputedStyle(limbs[0].querySelector('h2')).fontSize);
    return { places, wide, middle, bottom: ground + 50 * size, trunk: trunk + 50 * size, across: 3 * apart, letters };
  },

  // The clouds that hide what is higher up. They cover everything from the top of the window down to the line
  clouds(svg, width, line) {
    const puffs = (up, small, large, shift) => {
      let shape = `M-80-40H${width + 80}V${line - up - 24}H-80Z`;
      for (let x = -40, n = shift; x < width + 80; n++) {
        const r = small + (large - small) * (0.5 + 0.5 * Math.sin(n * 2.4));
        const y = line - up - r * 0.62;
        shape += `M${Math.round(x - r)} ${Math.round(y)}a${Math.round(r)} ${Math.round(r)} 0 1 1 ${Math.round(2 * r)} 0a${Math.round(r)} ${Math.round(r)} 0 1 1 ${Math.round(-2 * r)} 0`;
        x += r * 1.25;
      }
      return shape;
    };
    const big = Math.min(1, 0.55 + width / 2400);
    svg.setAttribute('height', line + 10);
    svg.innerHTML = [puffs(0, 26 * big, 44 * big, 1), puffs(15 * big, 28 * big, 52 * big, 4), puffs(33 * big, 30 * big, 50 * big, 8)]
      .map((shape, n) => `<path class="c${n}" d="${shape}"/>`)
      .join('');
  },
};
