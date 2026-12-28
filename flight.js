// One long flight down the travel page. The plane loops between the trips and always
// meets the line exactly where a drawing begins. Without this script each trip has a straight line.
(() => {
const { curve, loop, gate } = window.flight;
const main = document.querySelector('.trips main');
const trips = [...main.querySelectorAll('.trip')];
const plane = trips[0].querySelector('.plane').cloneNode(true);
const still = matchMedia('(prefers-reduced-motion: reduce)');
const SVG = 'http://www.w3.org/2000/svg';
const sky = document.createElementNS(SVG, 'svg');
sky.setAttribute('class', 'sky');
sky.setAttribute('aria-hidden', 'true');
plane.setAttribute('class', 'pilot');
main.append(sky, plane);
main.classList.add('fly');

let legs = [], keys = [], at = 0, frame = 0, drawn;

// The same "random" numbers every time, so the route does not change when the window does
const chance = n => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
const between = (n, a, b) => a + (b - a) * chance(n);

function plan() {
  const home = main.getBoundingClientRect(), wide = home.width, tall = innerHeight;
  const stops = trips.map(trip => {
    const art = trip.querySelector('.draw svg'), box = art.getBoundingClientRect(), area = trip.getBoundingClientRect();
    return { trip, art, label: trip.querySelector('.draw p'), x: box.left - home.left, w: box.width, h: box.height,
      y: box.top - home.top + box.height * .9, left: area.left - home.left, right: area.right - home.left, top: area.top - home.top,
      words: trip.querySelector('.words').getBoundingClientRect().top - home.top };
  });
  const edge = stops[0].x, route = [];

  // Away from a drawing: lift off, and a loop if there is room. Gives the path so far and where it goes on from
  const takeOff = (stop, room, part) => {
    const x = stop.x + stop.w, r = Math.min(stop.h * .31, room * .125, 36), at = x + room * part, y = stop.y - r * 1.3, soft = room > 250 ? 1.9 : 1;
    const start = { x, y: stop.y, dx: Math.min(room * .16, 70), dy: 0 };
    if (r < 9) return ['', [start]];
    return [curve([start, gate(at, y, r, 1, -1, soft)]) + loop(at, y, r), [gate(at, y, r, 1, 1, soft)]];
  };

  stops.forEach((stop, i) => {
    const last = stops[i - 1], beside = other => other && Math.abs(other.y - stop.y) < 8;
    let d = last ? `M${last.x + last.w} ${last.y}` : '';
    if (beside(last)) { // the trip beside
      const room = stop.x - last.x - last.w, [path, points] = takeOff(last, room, between(i, .42, .56));
      d += path + curve([...points, { x: stop.x, y: stop.y, dx: Math.min(room * .16, 70), dy: 0 }]);
    } else { // the next row: round the corner in a wide turn and down across the picture
      const low = (beside(stops[i + 1]) ? Math.min(stop.words, stops[i + 1].words) : stop.words) - 26;
      const high = Math.min(stop.top + Math.min(70, tall * .08), low - 50), deep = low - high, out = edge * .4, side = wide - Math.max(10, edge * .42);
      let points = [{ x: wide + 40, y: high }];
      if (last) {
        const [path, from] = takeOff(last, wide - last.x - last.w, between(i, .36, .5));
        d += path;
        points = [...from, { x: side, y: last.y + (high - last.y) * .52, dx: 0, dy: (high - last.y) * .34 }];
      } else d = `M${wide + 40} ${high}`;
      const x = wide * between(i + 40, .42, .62), r = Math.min(deep * .23, wide * .075, 80), y = high + deep * between(i + 9, .52, .68), soft = wide < 700 ? 1.2 : 1.7;
      points.push({ x: x + (wide - x) * between(i + 20, .5, .62), y: high + deep * between(i + 30, .2, .42) });
      if (r > 15) {
        d += curve([...points, gate(x, y, r, -1, -1, soft)]) + loop(x, y, r, -1);
        points = [gate(x, y, r, -1, 1, soft)];
      } else points.push({ x, y: high + deep * .6 });
      d += curve([...points,
        ...wide < 700 ? [] : [{ x: wide * between(i + 50, .2, .28), y: high + deep * between(i + 70, .2, .45) }],
        { x: out, y: low + 30, dx: 0, dy: Math.min(70, (stop.y - low) * .2) },
        { x: out * 1.45, y: low + (stop.y - low) * .5 }, // a little sway on the way down
        { x: out, y: stop.y - 62, dx: 0, dy: 34 },
        { x: stop.x, y: stop.y, dx: (stop.x - out) * .8, dy: 0 }]);
    }
    route.push({ d }, { stop });
  });
  const end = stops.at(-1), [path, points] = takeOff(end, wide - end.x - end.w, .46);
  route.push({ d: `M${end.x + end.w} ${end.y}` + path + curve([...points, { x: wide + 60, y: end.y - 34 }]) });

  sky.replaceChildren();
  sky.setAttribute('viewBox', `0 0 ${wide} ${home.height}`);
  let length = 0;
  legs = route.map(({ d, stop }) => {
    const leg = { start: length, stop };
    if (stop) leg.size = stop.w;
    else {
      leg.path = document.createElementNS(SVG, 'path');
      leg.path.setAttribute('d', d);
      sky.append(leg.path);
      leg.size = leg.path.getTotalLength();
      leg.path.style.strokeDasharray = `${leg.size} ${leg.size + 9}`;
    }
    length += leg.size;
    return leg;
  });

  // How far the plane has come at each place on the page
  const top = home.top + scrollY, last = document.documentElement.scrollHeight - tall - 2, first = top + stops[0].top - tall * .75;
  keys = [{ page: first, way: 0 }];
  for (const { stop, start, size } of legs) if (stop) for (const way of [start, start + size]) {
    const y = top + stop.y; // the plane is here some time while this place is between 86 % and 38 % down the window, and earlier for the last row
    keys.push({ way, from: Math.min(y - tall * (y > last + tall * .6 ? .96 : .86), last - 60), to: Math.min(y - tall * .38, last - 20), page: Math.min(y - tall * .65, last - 40) });
  }
  keys.push({ page: last, way: length });
  // Pull it tight like a string, so the plane flies as evenly as the window allows
  for (let round = 0; round < 400; round++) for (let n = 1; n < keys.length - 1; n++) {
    const before = keys[n - 1], key = keys[n], after = keys[n + 1];
    const even = before.page + (after.page - before.page) * (key.way - before.way) / (after.way - before.way);
    key.page = Math.min(Math.max(even, key.from), key.to);
  }
  drawn = undefined;
  at = still.matches ? length : goal();
  draw();
}

// Which way the plane should be at this place on the page. The speed changes softly at every key, and it never turns back
function goal(page = scrollY) {
  const n = keys.findIndex(k => k.page > page);
  if (n === 0) return 0;
  if (n < 0) return keys.at(-1).way;
  const speed = i => (keys[i + 1].way - keys[i].way) / (keys[i + 1].page - keys[i].page);
  const through = i => i === 0 || i === keys.length - 1 ? 0 : 2 / (1 / speed(i - 1) + 1 / speed(i));
  const a = keys[n - 1], b = keys[n], long = b.page - a.page, t = (page - a.page) / long, u = 1 - t;
  return a.way * u * u * (1 + 2 * t) + through(n - 1) * long * t * u * u + b.way * t * t * (3 - 2 * t) - through(n) * long * t * t * u;
}

function draw() {
  for (const leg of legs) {
    const done = Math.min(Math.max(at - leg.start, 0), leg.size);
    if (leg.done !== done) {
      leg.done = done;
      if (leg.path) { leg.path.style.strokeDashoffset = leg.size - done; leg.path.style.visibility = done ? '' : 'hidden'; }
      else for (const part of [leg.stop.art, leg.stop.label]) if (part) part.style.clipPath = !done ? 'inset(100%)' : done < leg.size ? `inset(-3rem ${100 - done / leg.size * 100}% -3rem -3px)` : 'none';
    }
    if (at >= leg.start && at <= leg.start + leg.size) {
      let x, y, turn = 0;
      if (leg.path) {
        const p = leg.path.getPointAtLength(done), a = leg.path.getPointAtLength(Math.max(done - 9, 0)), b = leg.path.getPointAtLength(Math.min(done + 9, leg.size));
        x = p.x; y = p.y; turn = Math.atan2(b.y - a.y, b.x - a.x);
      } else { x = leg.stop.x + done; y = leg.stop.y; }
      tab(turn);
      plane.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%) rotate(${turn}rad)`;
    }
  }
}

// The tab follows along: the plane in the icon turns, and the title says where we are
const icon = document.querySelector('link[rel=icon][type="image/svg+xml"]'), title = document.title;
let drawing, turned = 0, waiting;
fetch(icon.href).then(r => r.text()).then(t => { drawing = t; }).catch(() => {});
function tab(turn) {
  const next = Math.round(turn / Math.PI * 4) * 45;
  if (waiting) return;
  waiting = setTimeout(() => { waiting = 0; }, 150); // browsers redraw the tab slowly
  const here = legs.findLast(leg => leg.stop && leg.done)?.stop.trip;
  const name = here && scrollY > 200 ? `${here.querySelector('h2').textContent}, ${here.querySelector('.when').textContent.toLowerCase()}` : title;
  if (document.title !== name) document.title = name;
  if (!drawing || next === turned) return;
  turned = next;
  icon.href = 'data:image/svg+xml,' + encodeURIComponent(drawing.replace('rotate(-45', `rotate(${next}`));
}

// Glide towards the goal like something heavy: it takes a moment to get going and to slow down
let speed = 0, before = 0;
function glide(now) {
  const time = Math.min((now - before) / 1000 || .016, .04), stiff = 7;
  before = now;
  const left = goal() - at;
  if (Math.abs(left) > 6000) { at = goal(); speed = 0; }
  speed += (left * stiff * stiff - speed * 2 * stiff) * time;
  at += speed * time;
  const done = Math.abs(goal() - at) < .5 && Math.abs(speed) < 4;
  if (done) { at = goal(); speed = 0; }
  draw();
  frame = done ? 0 : requestAnimationFrame(glide);
}
addEventListener('scroll', () => { if (!frame && !still.matches) { before = performance.now(); frame = requestAnimationFrame(glide); } }, { passive: true });
still.addEventListener('change', plan);
new ResizeObserver(plan).observe(main);
let height = innerHeight;
addEventListener('resize', () => { if (Math.abs(innerHeight - height) > 130) { height = innerHeight; plan(); } }); // not when a phone hides its address bar
document.fonts.ready.then(plan);

// The play button rolls slowly down through the trips, until you take over yourself
const button = document.createElement('button');
button.className = 'play';
button.type = 'button';
main.append(button);
let playing = false, place = 0, pace = 0, then = 0, awake;
const atEnd = () => scrollY > document.documentElement.scrollHeight - innerHeight - 4;

function show() {
  const [name, shape] = playing ? ['Pause', 'M7 5v14M17 5v14'] : atEnd() ? ['Tag turen igen', 'M5 12a7 7 0 1 0 2-5M7 3v4h4'] : ['Afspil turen', 'M7 5l12 7-12 7z'];
  if (button.title === name) return;
  button.title = name;
  button.classList.toggle('playing', playing);
  button.innerHTML = `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${shape}"/></svg><span>${name}</span>`;
}
function roll(now) {
  if (!playing) return;
  const time = Math.min((now - then) / 1000, .05);
  const ahead = (goal(place + 30) - goal(place)) / 30; // how far the plane flies for each pixel
  const full = Math.min(Math.max(innerHeight * .12, 70), 120, 330 / ahead); // slower where the plane has a long way to go
  then = now;
  pace += (full - pace) * Math.min(time * 1.2, 1); // a soft start
  place += pace * time;
  scrollTo({ top: place, behavior: 'instant' });
  if (atEnd()) stop(); else requestAnimationFrame(roll);
}
function stop() {
  if (!playing) return;
  playing = false;
  awake?.then(lock => lock?.release());
  show();
}
button.addEventListener('click', () => {
  if (playing) return stop();
  if (atEnd()) scrollTo({ top: 0, behavior: 'instant' });
  playing = true;
  place = scrollY;
  pace = 0;
  then = performance.now();
  awake = navigator.wakeLock?.request('screen').catch(() => {}); // so a phone does not go dark on the way
  show();
  requestAnimationFrame(roll);
});
for (const type of ['wheel', 'touchmove', 'pointerdown', 'keydown'])
  addEventListener(type, e => { if (!button.contains(e.target) || type === 'wheel' || e.key?.startsWith('Arrow') || e.key?.startsWith('Page')) stop(); }, { passive: true });
addEventListener('scroll', show, { passive: true });
show();
})();
