// One long flight down the travel page. The plane follows the scrolling, and draws its line and every drawing on the way.
// Without this script each trip has a straight line. The route itself is planned in route.js.

{
  const SVG = 'http://www.w3.org/2000/svg';
  const main = document.querySelector('.trips main');
  const trips = [...main.querySelectorAll('.trip')];
  const lessMotion = matchMedia('(prefers-reduced-motion: reduce)');

  // The sky is one big drawing on top of the whole page
  const sky = document.createElementNS(SVG, 'svg');
  sky.setAttribute('class', 'sky');
  sky.setAttribute('aria-hidden', 'true');
  const plane = trips[0].querySelector('.plane').cloneNode(true);
  plane.setAttribute('class', 'pilot');
  main.append(sky, plane);
  main.classList.add('fly');

  let legs = []; // the route in pieces: { start, size, path } in the air, { start, size, stop } along a drawing
  let keys = []; // how far the plane has come (way) at some places on the page (page)
  let at = 0; // how far the plane has come now

  // ---- The plan: made again when the page changes size ----

  function plan() {
    const home = main.getBoundingClientRect();
    sky.replaceChildren();
    sky.setAttribute('viewBox', `0 0 ${home.width} ${home.height}`);

    let length = 0;
    legs = flight.planRoute(trips, home, innerHeight).map(({ path, stop }) => {
      const leg = { start: length, stop };
      if (stop) leg.size = stop.w;
      else {
        leg.path = document.createElementNS(SVG, 'path');
        leg.path.setAttribute('d', path);
        sky.append(leg.path);
        leg.size = leg.path.getTotalLength();
        leg.path.style.strokeDasharray = `${leg.size} ${leg.size + 9}`; // one dash, pulled out as the plane flies
      }
      length += leg.size;
      return leg;
    });

    keys = planTime(home, length);
    at = lessMotion.matches ? length : flight.wayAt();
    draw();
  }

  // Where on the page the plane reaches each drawing
  function planTime(home, length) {
    const tall = innerHeight;
    const top = home.top + scrollY;
    const last = document.documentElement.scrollHeight - tall - 2;
    const stops = legs.filter(leg => leg.stop);

    const keys = [{ page: top + stops[0].stop.top - tall * 0.75, way: 0 }];
    for (const { stop, start, size } of stops)
      for (const way of [start, start + size]) {
        // The plane is here some time while this place is between 86 % and 38 % down the window, and earlier for the last row
        const y = top + stop.y;
        const lowest = y > last + tall * 0.6 ? 0.96 : 0.86;
        keys.push({
          way,
          from: Math.min(y - tall * lowest, last - 60),
          to: Math.min(y - tall * 0.38, last - 20),
          page: Math.min(y - tall * 0.65, last - 40),
        });
      }
    keys.push({ page: last, way: length });

    // Pull it tight like a string, so the plane flies as evenly as the window allows
    for (let round = 0; round < 400; round++)
      for (let n = 1; n < keys.length - 1; n++) {
        const before = keys[n - 1];
        const key = keys[n];
        const after = keys[n + 1];
        const part = (key.way - before.way) / (after.way - before.way);
        const even = before.page + (after.page - before.page) * part;
        key.page = Math.min(Math.max(even, key.from), key.to);
      }
    return keys;
  }

  // How far the plane should be at this place on the page. The speed changes softly at every key, and it never turns back
  flight.wayAt = (page = scrollY) => {
    const n = keys.findIndex(key => key.page > page);
    if (n === 0) return 0;
    if (n < 0) return keys.at(-1).way;

    const speedAfter = i => (keys[i + 1].way - keys[i].way) / (keys[i + 1].page - keys[i].page);
    const speedAt = i => (i === 0 || i === keys.length - 1 ? 0 : 2 / (1 / speedAfter(i - 1) + 1 / speedAfter(i)));

    // A soft curve from one key to the next (cubic Hermite)
    const a = keys[n - 1];
    const b = keys[n];
    const long = b.page - a.page;
    const t = (page - a.page) / long;
    const u = 1 - t;
    return (
      a.way * u * u * (1 + 2 * t) +
      speedAt(n - 1) * long * t * u * u +
      b.way * t * t * (3 - 2 * t) -
      speedAt(n) * long * t * t * u
    );
  };

  // ---- The drawing ----

  function draw() {
    for (const leg of legs) {
      const done = Math.min(Math.max(at - leg.start, 0), leg.size);
      if (leg.done !== done) {
        leg.done = done;
        if (leg.path) drawPath(leg);
        else drawStop(leg);
      }
      if (at >= leg.start && at <= leg.start + leg.size) placePlane(leg);
    }
  }

  function drawPath({ path, size, done }) {
    path.style.strokeDashoffset = size - done;
    path.style.visibility = done ? '' : 'hidden';
  }

  function drawStop({ stop, size, done }) {
    const shown = `inset(-3rem ${100 - (done / size) * 100}% -3rem -3px)`;
    for (const part of [stop.art, stop.label])
      if (part) part.style.clipPath = !done ? 'inset(100%)' : done < size ? shown : 'none';
  }

  function placePlane({ path, stop, size, done }) {
    let x, y;
    let turn = 0;
    if (path) {
      ({ x, y } = path.getPointAtLength(done));
      const before = path.getPointAtLength(Math.max(done - 9, 0));
      const after = path.getPointAtLength(Math.min(done + 9, size));
      turn = Math.atan2(after.y - before.y, after.x - before.x);
    } else {
      x = stop.x + done;
      y = stop.y;
    }
    plane.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%) rotate(${turn}rad)`;
    flight.showInTab(turn, legs.findLast(leg => leg.stop && leg.done)?.stop.trip);
  }

  // ---- The movement ----

  // Glide after the scrolling like something heavy: it takes a moment to get going and to slow down
  const STIFF = 7;
  let speed = 0;
  let lastFrame = 0;
  let frame = 0; // 0 when the plane stands still

  function glide(now) {
    const time = Math.min((now - lastFrame) / 1000 || 0.016, 0.04);
    lastFrame = now;

    const left = flight.wayAt() - at;
    if (Math.abs(left) > 6000) {
      at = flight.wayAt(); // a long jump on the page
      speed = 0;
    }
    speed += (left * STIFF * STIFF - speed * 2 * STIFF) * time;
    at += speed * time;

    const done = Math.abs(flight.wayAt() - at) < 0.5 && Math.abs(speed) < 4;
    if (done) {
      at = flight.wayAt();
      speed = 0;
    }
    draw();
    frame = done ? 0 : requestAnimationFrame(glide);
  }

  addEventListener(
    'scroll',
    () => {
      if (frame || lessMotion.matches) return;
      lastFrame = performance.now();
      frame = requestAnimationFrame(glide);
    },
    { passive: true },
  );

  // ---- When to plan ----

  lessMotion.addEventListener('change', plan);
  new ResizeObserver(plan).observe(main);
  document.fonts.ready.then(plan);

  let height = innerHeight;
  addEventListener('resize', () => {
    if (Math.abs(innerHeight - height) <= 130) return; // a phone that hides its address bar
    height = innerHeight;
    plan();
  });
}
