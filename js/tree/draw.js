// Draws the beanstalk around the three limbs in the page: three stalks that wind around each other at the ground,
// a stem to each thing on them, and leaves and tendrils.
// The world is as large as when you stand close to a limb. camera.js makes it smaller to show all of it.
// Nothing here is random: the beanstalk looks the same every time.

const tree = {
  // Places the limbs in the world, draws everything, and tells the camera where things are.
  // roomFor() gets the measures, and says how much room the heading needs between the limbs and the ground.
  // skyOf() also gets where the drawing ends, and says how far up you can see from afar, below the clouds
  draw(world, limbs, screen, roomFor, skyOf) {
    const wide = matchMedia('(min-width: 48rem)').matches;
    const size = wide ? 1 : 0.62; // of stalks and leaves
    const edge = parseFloat(getComputedStyle(document.querySelector('.ask')).paddingLeft);
    const width = Math.min(screen - 2 * edge, 1088);

    for (const limb of limbs) limb.style.width = width + 'px';
    for (const mark of world.querySelectorAll('.mark')) mark.classList.remove('left');
    const signs = limbs.map(limb => limb.querySelector('h2 span').offsetWidth);
    const apart = Math.max(wide ? 620 : 0, Math.max(...signs) + 14); // from one limb to the next
    const trunk = wide ? 330 : 250; // from the ground to the outer limbs
    const lift = wide ? 60 : 95; // the limb in the middle sits higher
    const axis = wide ? width / 2 : parseFloat(getComputedStyle(limbs[0]).getPropertyValue('--axis')) * 16;

    // ---- Where the limbs are ----

    const heights = limbs.map(limb => limb.offsetHeight);
    const high = Math.max(heights[0], heights[1] + lift, heights[2]) + 200;
    const letters = parseFloat(getComputedStyle(limbs[0].querySelector('h2')).fontSize);
    const measures = { wide, trunk: trunk + 140 * size, across: 3 * apart, letters, island: 140 * size };
    const fork = high + trunk; // here the ground would be without the heading
    // The outer limbs rise, level out and rise again: how far above the straight way they are, u of the way out
    const archAt = u => (wide ? 30 : 17) * Math.sin(2 * Math.PI * u) + (wide ? 5 : 2) * Math.sin(5 * Math.PI * u);
    const level = 0.3; // here the limb is clear of the trunk
    const root = fork + 20 * size;
    const underLimbs = root - (root - (high - 20)) * (0.42 + 0.58 * level) - archAt(level) + 23 * size;
    const ground = Math.max(fork, underLimbs + roomFor(measures));
    const middle = 1.5 * apart;
    const sky = skyOf(measures, ground + 140 * size);
    const tops = new Map(); // how high up each large leaf reaches from afar, on phones
    const large = new Map(); // where the large leaves are from afar: the corner they grow from, how large, and to which side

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
    const sprouts = []; // how each limb grows (grow.js)

    limbs.forEach((limb, i) => {
      const place = places[i];
      const { x, bottom, top } = place;
      const start = bottom - 20; // from here the limb goes up, and below it comes from the ground
      const tip = top - 56 * size;
      const sway = wide ? 24 : 7;
      const wave = wide ? 250 : 210;
      const turned = i % 2 ? -1 : 1;
      const at = y => x + turned * sway * Math.min(1, (start - y) / 160) * Math.sin(((start - y) / wave) * Math.PI);
      const thick = y => size * (44 - 34 * ((start - y) / (start - tip)));
      const kind = `stalk s${i}`;
      const group = (svg, kind, more = '') => `<g class="part ${kind}" data-limb="${i}" ${more}>${svg}</g>`;

      // From the ground, around the others, and out to the limb
      const low = [];
      const foot = fork + 20 * size;
      const below = (ground - fork) / (foot - start); // the longer trunk comes before t = 0
      const many = Math.round(90 * (1 + below));
      for (let n = 0; n <= many; n++) {
        const t = -below + (n / many) * (1 + below);
        const turn = (i * 2 * Math.PI) / 3 + t * (t < 0 ? 1.9 : 2.5) * Math.PI;
        const u = Math.max(0, (t - 0.42) / 0.58); // how far out on the limb
        const out = soft(u);
        const up = (t + below) * (foot - start); // how far from the ground
        // The trunk leans a little from side to side. The limbs rise, level out and rise again, and the middle one bends
        const lean = 20 * size * Math.sin(up / (150 * size)) * Math.min(1, up / (120 * size));
        const bend = i === 1 ? 17 * size * Math.sin(2 * Math.PI * u) : 0;
        const arch = i === 1 ? 0 : archAt(u);
        low.push({
          x: (middle + lean + 33 * size * Math.sin(turn)) * (1 - out) + x * out + bend,
          y: foot - (foot - start) * t - arch,
          // Thinner where the three wind around each other, so they lie side by side and do not cut into each other
          w: size * (47 - 3 * out + 2.5 * Math.sin(up / (38 * size) + i) + 34 * Math.exp(-up / (17 * size))),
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
        pieces.push({ depth: p.depth, svg: group(stalk(piece, kind) + around, 'piece', `data-s="${n * 5 * size}"`) });
      }

      // The limb, with a thin stalk that winds around it: half of the way behind it, half in front
      const up = [];
      for (let y = start + 6; y > tip; y -= 14) up.push({ x: at(Math.min(y, start)), y, w: thick(Math.min(y, start)) });

      // How far it is along the stalk to each point, all the way from the ground
      const points = [];
      for (const { x, y } of [...low, ...up]) {
        const before = points[points.length - 1];
        points.push({ x, y, s: before ? before.s + Math.hypot(x - before.x, y - before.y) : 0 });
      }
      const far = y => round((points.find(p => p.y <= y) ?? points[points.length - 1]).s);
      const marks = [];
      // Leaves and tendrils that know where they sit, and turn around that place
      const leafAt = (y, turn, long, light) =>
        `<g class="leaf" data-s="${far(y)}" data-way="${Math.sign(turn)}" style="transform-origin: ${round(at(y))}px ${round(y)}px">${leaf(at(y), y, turn, long, light)}</g>`;
      const tendrilAt = (y, way, long) => tendril(at(y), y, way, long).replace('<path ', `<path pathLength="1" data-s="${far(y)}" `);

      // Small things that sprout from the wood between the ground and the sign, but not behind the heading.
      // t is how far up they sit, and way is to which side of the wood
      const sprout = (t, way, what, length) => {
        const long = length * 1.4;
        const n = Math.round(((t + below) / (1 + below)) * many);
        const [p, next] = [low[n], low[Math.min(n + 2, many)]];
        const along = (Math.atan2(next.x - p.x, p.y - next.y) * 180) / Math.PI; // 0 is straight up
        const lean = ((along + way * 62) * Math.PI) / 180;
        const [x0, y0] = [p.x + Math.cos((along * Math.PI) / 180) * way * p.w * 0.36, p.y + Math.sin((along * Math.PI) / 180) * way * p.w * 0.36];
        const s = points[n].s;
        const small = (x, y, turn, size, light, later = 0) =>
          `<g class="leaf" data-s="${round(s + later)}" data-way="${way}" style="transform-origin: ${round(x)}px ${round(y)}px">${leaf(x, y, turn, size, light)}</g>`;
        let svg = '';
        if (what === 'leaf') svg = small(x0, y0, along + way * 58, long * size, way > 0);
        else if (what === 'curl') svg = tendril(x0, y0, way, long * size).replace('<path ', `<path pathLength="1" data-s="${round(s)}" `);
        else {
          // A little branch with three leaves
          const [ex, ey] = [x0 + Math.sin(lean) * long * size, y0 - Math.cos(lean) * long * size];
          const [mx, my] = [(x0 + ex) / 2 + Math.cos(lean) * way * 7 * size, (y0 + ey) / 2 + Math.sin(lean) * way * 7 * size];
          const turn = (lean * 180) / Math.PI;
          svg =
            `<path class="stem" pathLength="1" data-s="${round(s)}" stroke-width="${round(6 * size)}" d="M${round(x0)} ${round(y0)}Q${round(mx)} ${round(my)} ${round(ex)} ${round(ey)}"/>` +
            small(mx, my, turn - 60, 34 * size, false, 40) + small(mx, my, turn + 55, 31 * size, true, 60) + small(ex, ey, turn - way * 12, 44 * size, true, 90);
        }
        pieces.push({ depth: what === 'leaf' ? 5 : -5, svg: group(svg, 'sprout') });
      };
      const spots = [
        [[0.22, -1, 'twig', 46], [0.5, -1, 'leaf', 30], [0.6, 1, 'twig', 50], [0.72, 1, 'curl', 40], [0.8, 1, 'leaf', 34], [0.87, -1, 'leaf', 26]],
        [[0.3, 1, 'leaf', 30], [0.52, -1, 'leaf', 28], [0.64, 1, 'twig', 44], [0.74, -1, 'curl', 40]],
        [[0.2, 1, 'curl', 42], [0.48, 1, 'leaf', 28], [0.66, -1, 'twig', 50], [0.7, 1, 'leaf', 32], [0.78, -1, 'curl', 40], [0.87, 1, 'leaf', 28]],
      ];
      for (const spot of spots[i]) sprout(...spot);
      // and one right above the grass
      sprout(-below + 0.2, [-1, 1, 1][i], ['leaf', 'leaf', 'curl'][i], 30);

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
      const vine = thin('behind') + stalk(up, kind) + bands + `<path class="shine" stroke-width="${4 * size}" d="${line(shine)}"/>` + thin('front');
      let svg = `<g class="vine">${vine}</g>`;

      // A stem to each thing on the limb. Its leaf is the round mark in the page (climb.css)
      const items = [...limb.querySelectorAll('li')];
      let last = start - 20;
      let near = ''; // on phones this is only seen up close
      items.forEach((item, n) => {
        const style = getComputedStyle(item.querySelector('.mark'));
        const box = parseFloat(style.width);
        const right = !wide || getComputedStyle(item).textAlign !== 'right';
        const way = right ? 1 : -1;
        const tipX = x + way * (parseFloat(style[right ? 'left' : 'right']) - axis + 3);
        const tipY = top + item.offsetTop + parseFloat(style.top) + box - 3;
        const from = tipY + (wide ? 46 : 22);
        const wx = at(from);
        if (wide) {
          marks.push(far(from));
          large.set(item.querySelector('.mark'), { x: tipX - 3 * way, y: tipY + 3, box, big: 1.55, way });
          item.querySelector('.mark').style.setProperty('--big', 1.55);
        }
        near += `<path class="stem" pathLength="1" data-s="${far(from)}" stroke-width="${wide ? 8 : 5}" d="M${round(wx)} ${round(from)}Q${round(wx + (tipX - wx) * 0.7)} ${round(from - 4)} ${round(tipX)} ${round(tipY)}"/>`;

        // Between the things: a leaf to the other side, and now and then a tendril
        const between = (last + from) / 2;
        near += leafAt(from - 30 * size, -way * chance(52, 74), chance(50, 64) * size);
        if (last - from > 90) near += leafAt(between, way * chance(50, 72), chance(38, 50) * size);
        if ((n + i) % 2 === 0) near += tendrilAt(between + 34 * size, -way, chance(44, 56) * size);
        last = from;
      });
      svg += wide ? near : `<g class="near">${near}</g><g class="afar">${fromAfar(items)}</g>`;

      // On phones there is only room for texts on one side, but from afar you do not see the texts.
      // So there the large leaves sit closer together and to both sides, and slide into place on the way in
      function fromAfar(items) {
        const styles = items.map(item => getComputedStyle(item.querySelector('.mark')));
        const box = parseFloat(styles[0].width);
        const lowest = start - limb.querySelector('h2').offsetHeight - 34;
        const highest = sky + box * 1.5 + 40;
        const gap = Math.max((lowest - highest) / (items.length - 1), box * 0.8);
        const big = Math.min(1.6, (gap * 2) / (box * 1.12), (apart / 2 - 12) / box);
        const reach = Math.max(8, Math.min(24, apart / 2 - box * big - 3));
        let svg = '';
        items.forEach((item, n) => {
          const mark = item.querySelector('.mark');
          const way = (n + i) % 2 ? -1 : 1;
          const y = lowest - n * gap;
          const from = y + 20;
          const tipX = at(from) + way * reach;
          const corner = place.left + parseFloat(styles[n].left) + (way < 0 ? box : 0);
          mark.classList.toggle('left', way < 0);
          mark.style.setProperty('--x', round(tipX - corner) + 'px');
          mark.style.setProperty('--y', round(y - (top + item.offsetTop + parseFloat(styles[n].top) + box)) + 'px');
          mark.style.setProperty('--big', big.toFixed(3));
          tops.set(mark, y - box * big);
          large.set(mark, { x: tipX, y, box, big, way });
          marks.push(far(from));

          // Its stem, a leaf on the other side, and leaves and tendrils in between
          svg += `<path class="stem" pathLength="1" data-s="${far(from)}" stroke-width="5" d="M${round(at(from))} ${round(from)}Q${round(at(from) + way * reach * 0.8)} ${round(from - 2)} ${round(tipX + way * 3)} ${round(y - 3)}"/>`;
          svg += leafAt(from - gap * 0.12, -way * chance(56, 74), chance(66, 78) * size);
          svg += leafAt(from - gap * 0.52, way * chance(48, 62), chance(48, 58) * size);
          if (gap > box * 1.3) svg += leafAt(from - gap * 0.8, -way * chance(50, 66), chance(44, 54) * size);
          if ((n + i) % 3 === 0) svg += tendrilAt(from - gap * 0.4, -way, chance(56, 66) * size);
        });
        return svg;
      }

      // The tip
      svg += tendrilAt(tip + 50 * size, -turned, 58 * size);
      const bud = leaf(at(tip), tip + 6, -46, 46 * size, false) + leaf(at(tip), tip + 6, 44, 52 * size, true) + leaf(at(tip), tip + 6, -3, 40 * size, true);
      const end = points[points.length - 1];
      svg += `<g class="bud" style="transform-origin: ${round(end.x)}px ${round(end.y)}px">${bud}</g>`;
      limbsDrawn += group(svg, 'upper', `style="transform-origin: ${x}px ${start}px"`);
      limb.style.transformOrigin = `${axis}px ${start - top}px`;
      sprouts.push({ points, start: far(start), marks });
    });

    pieces.sort((a, b) => a.depth - b.depth);

    // ---- The ground: a few large shapes with straight edges, and one half of each in the shade ----

    const far = 430 * size;
    const shape = (kind, points) => `<path class="${kind}" d="M${points.map(([x, y]) => `${round(x)} ${round(y)}`).join('L')}Z"/>`;
    const on = (x, y) => [middle + x * far, ground + y * size]; // x from -1 to 1
    const top = [[-1, 30], [-0.62, 13], [-0.24, 3], [0.2, 0], [0.6, 11], [1, 30]];
    // Both edges below are uneven, from the right to the left: where the grass ends, and where the earth ends
    const turf = [[0.9, 45], [0.76, 35], [0.62, 52], [0.45, 38], [0.27, 56], [0.1, 40], [-0.08, 54], [-0.26, 38], [-0.44, 55], [-0.6, 37], [-0.77, 50], [-0.9, 38]];
    const earth = [[0.84, 58], [0.66, 66], [0.55, 84], [0.4, 74], [0.24, 104], [0.1, 86], [-0.06, 112], [-0.2, 88], [-0.36, 98], [-0.5, 74], [-0.66, 80], [-0.84, 54]];
    const hill =
      `<g class="hill" style="transform-origin: ${middle}px ${ground + 34 * size}px">` +
      shape('earth', [[-0.94, 32], [0.94, 32], ...earth].map(p => on(...p))) +
      shape('half', [[0.1, 32], [0.94, 32], ...earth.slice(0, 7)].map(p => on(...p))) +
      shape('turf', [...top, ...turf].map(p => on(...p))) +
      shape('half', [[0.2, 0], [0.6, 11], [1, 30], ...turf.slice(0, 6)].map(p => on(...p))) +
      '</g>';
    const surface = x => {
      const n = top.findIndex(p => p[0] >= x);
      const [a, b] = [top[n - 1], top[n]];
      return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]);
    };

    // Something that stands on the ground, and sways that much
    function plant(kind, x, much, svg) {
      const [px, py] = on(x, surface(x) + 8);
      return `<g class="tuft ${kind}" data-x="${round(px)}" data-much="${much}" data-far="${Math.abs(x)}" style="transform-origin: ${round(px)}px ${round(py)}px">${svg((dx, dy) => [px + dx * size, py + dy * size])}</g>`;
    }
    // Three blades: { lean to the side, height }
    const grass = (x, tall, kind = 'green') =>
      plant('grass', x, 4, at =>
        [[-26, 0.68, -9], [27, 0.6, 9], [3, 1, 0]]
          .map(([lean, part, foot]) => {
            const tip = at(foot + lean, -tall * part);
            return shape(kind, [at(foot - 8, 0), tip, at(foot + 8, 0)]) + shape('half', [at(foot, 0), tip, at(foot + 8, 0)]);
          })
          .join(''),
      );
    const stone = (x, wide) =>
      plant('stone', x, 0, at => {
        const points = [[-1, 0], [-0.75, -0.6], [-0.1, -0.95], [0.6, -0.7], [1, 0]].map(([a, b]) => at(a * wide, b * wide));
        return shape('rock', points) + shape('half', [points[2], points[3], points[4], at(0.15 * wide, 0)]);
      });
    const behind = grass(-0.3, 62) + grass(0.29, 58);
    const before =
      grass(-0.74, 36, 'light') + stone(-0.5, 25) + grass(-0.17, 34, 'light') +
      grass(0.17, 38, 'light') + stone(0.56, 30) + grass(0.7, 40, 'light');

    world.querySelector('.wood')?.remove();
    world.insertAdjacentHTML(
      'afterbegin',
      `<svg class="wood" width="1" height="1" aria-hidden="true">${behind}${pieces.map(piece => piece.svg).join('')}${hill}${before}${limbsDrawn}</svg>`,
    );

    return { limbs, sprouts, places, tops, large, ...measures, middle, bottom: ground + 140 * size };
  },

  // A few quiet stars high up along a limb: most at the top, and none in the lower half. Some of them twinkle
  stars(svg, width, high) {
    let seed = 11;
    const chance = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const reach = high * 0.55;
    const many = Math.min(70, Math.round((width * reach) / 17000));
    let dots = '';
    for (let n = 0; n < many; n++) {
      const down = chance() ** 1.6; // 0 is the top
      const size = 0.7 + chance() ** 3 * 1.3;
      const light = (0.35 + 0.5 * chance()) * (1 - down);
      const twinkle = n % 3 ? '' : ` class="twinkle" style="animation-delay: ${(-9 * chance()).toFixed(1)}s"`;
      dots += `<g opacity="${light.toFixed(2)}"><circle${twinkle} cx="${Math.round(chance() * width)}" cy="${Math.round(down * reach)}" r="${size.toFixed(1)}"/></g>`;
    }
    svg.style.height = Math.round(reach) + 'px';
    svg.innerHTML = dots;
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
