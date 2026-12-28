// The camera that looks at the beanstalk. You see all of it, or you are close to one limb and can read what is on it.
// Up close you start at the bottom and climb, from the oldest to the newest.
// The whole beanstalk is never higher than the window: what is above the clouds is only seen when you climb the limb.
// Each limb has its own address, such as #karriere, so the back button and links work.

{
  const page = document.querySelector('main');
  const stage = page.querySelector('.stage');
  const world = page.querySelector('.world');
  const limbs = [...page.querySelectorAll('.limb')];
  const bar = page.querySelector('.branches');
  const foot = page.querySelector('.foot');
  const ask = page.querySelector('.ask');
  const clouds = page.querySelector('.clouds');
  const lessMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const root = document.documentElement;

  const FLIGHT = 1150;
  const CLOUDS = 108; // how far down the clouds reach, on wide screens
  const TALLEST = 1200; // how much of a limb you see at most, from afar
  const ABOVE = 90; // free space over the tip when you are close
  const BELOW = 230; // how much of the wood you see under the sign

  let map; // where things are in the world (draw.js)
  let here = null; // the limb you are at, or null for the whole beanstalk
  let flights = [];
  let arriving;

  const placeOf = hash => limbs.find(limb => '#' + limb.id === hash) ?? null;
  const scrollToY = y => scrollTo({ top: y, behavior: 'instant' });

  // ---- Where the camera is ----

  // k: how large, x and y: where the corner of the world is on the stage, high: the height of the stage
  function view() {
    const width = stage.clientWidth;
    const tall = innerHeight;
    if (here) {
      const place = map.places[limbs.indexOf(here)];
      const x = map.wide ? (width - place.width) / 2 : parseFloat(getComputedStyle(ask).paddingLeft);
      const high = ABOVE + place.height + Math.min(BELOW, tall * 0.32);
      return { k: 1, x: x - place.left, y: ABOVE - place.top, high };
    }
    // All of it in one window, but never so small that the signs are hard to read. The clouds take the rest
    const line = map.wide ? CLOUDS : 92;
    const room = Math.max(tall - foot.offsetHeight - line, 200);
    const fits = room / (TALLEST * (map.wide ? 1 : 0.9) + map.trunk);
    const k = Math.min((width - 12) / map.across, Math.max(fits, 15 / map.letters), 0.62);
    const high = line + room;
    return { k, x: width / 2 - map.middle * k, y: high - map.bottom * k, high, line };
  }

  const css = ({ k, x, y }) => `translate(${x}px, ${y}px) scale(${k})`;

  function settle() {
    const now = view();
    stage.style.height = now.high + 'px';
    world.style.transform = css(now);
    if (!here) {
      tree.clouds(clouds, stage.clientWidth, now.line);
      // What is above the clouds is gone, also for a mouse or a screen reader
      for (const mark of world.querySelectorAll('.mark')) mark.classList.toggle('hid', heightOf(mark, now) < now.line - 26);
    }
    return now;
  }
  const heightOf = (mark, { k, y }) => {
    const item = mark.closest('li');
    return (map.places[limbs.indexOf(item.closest('.limb'))].top + item.offsetTop) * k + y;
  };

  // Up close you start at the bottom of the limb
  function stand() {
    scrollToY(here ? stage.getBoundingClientRect().bottom + scrollY - innerHeight : 0);
  }

  // ---- The flights ----

  const slowly = t => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2);

  // From one view of the world to another. The point that stands still on the way does so all the time
  function fly(a, b) {
    const middle = { x: stage.clientWidth / 2, y: innerHeight / 2 - stage.getBoundingClientRect().top };
    const steps = [];
    for (let n = 0; n <= 40; n++) {
      const e = slowly(n / 40);
      if (Math.abs(a.k - b.k) > 0.05) {
        const k = a.k * (b.k / a.k) ** e;
        const part = (k - a.k) / (b.k - a.k);
        steps.push({ transform: css({ k, x: a.x + (b.x - a.x) * part, y: a.y + (b.y - a.y) * part }) });
      } else {
        // From limb to limb: a little back, over, and in again
        const k = b.k * (1 - 0.22 * Math.sin(Math.PI * e));
        const from = { x: (middle.x - a.x) / a.k, y: (middle.y - a.y) / a.k };
        const to = { x: (middle.x - b.x) / b.k, y: (middle.y - b.y) / b.k };
        const at = { x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e };
        steps.push({ transform: css({ k, x: middle.x - at.x * k, y: middle.y - at.y * k }) });
      }
    }
    return world.animate(steps, { duration: FLIGHT });
  }

  // ---- The texts come when you get to them ----

  const seer = new IntersectionObserver(
    entries => entries.forEach(entry => entry.isIntersecting && entry.target.classList.add('seen')),
    { rootMargin: '-14% 0px -4% 0px' },
  );

  function show() {
    seer.disconnect();
    here?.querySelectorAll('li').forEach(item => seer.observe(item));
  }

  // ---- Going somewhere ----

  function mode() {
    page.classList.toggle('whole', !here);
    page.classList.toggle('close', !!here);
    page.classList.remove('still');
    for (const limb of limbs) {
      limb.classList.toggle('here', limb === here);
      limb.inert = !!here && limb !== here;
      limb.querySelector('ol').inert = limb !== here;
    }
    for (const part of world.querySelectorAll('.part')) part.classList.toggle('here', limbs[part.dataset.limb] === here);

    bar.hidden = !here;
    for (const link of bar.children) {
      if (here && link.hash === '#' + here.id) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    }
  }

  function go(place, calmly = true) {
    if (place === here) return;
    calmly &&= !lessMotion.matches;
    clearTimeout(arriving);

    // Before: where is everything in the window? It may be in the middle of a flight
    const now = new DOMMatrix(getComputedStyle(world).transform);
    const stageTop = stage.getBoundingClientRect().top;
    const hop = place && here; // from limb to limb
    const sky = document.body.getBoundingClientRect();
    flights.forEach(flight => flight.cancel());

    here = place;
    page.querySelectorAll('.seen').forEach(item => item.classList.remove('seen'));
    mode();
    show();
    seer.disconnect();
    const end = settle();
    stand();
    drawnFor = sizesNow();
    if (!calmly) return arrive();

    const moved = stageTop - stage.getBoundingClientRect().top;
    flights = [fly({ k: now.a, x: now.e, y: now.f + moved }, end)];
    flights[0].onfinish = arrive;
    arriving = setTimeout(show, FLIGHT * 0.6);

    // The sky follows, and what is around the beanstalk fades in
    const newSky = document.body.getBoundingClientRect();
    const from = `translateY(${sky.top - newSky.top}px) scaleY(${sky.height / newSky.height})`;
    flights.push(
      document.body.animate(
        { transform: [from, 'none'] },
        { duration: FLIGHT, easing: 'ease-in-out', pseudoElement: '::before' },
      ),
    );
    for (const part of hop ? [] : [foot, ask, bar, document.querySelector('footer')])
      flights.push(part.animate({ opacity: [0, 0, 1] }, { duration: FLIGHT }));
  }

  function arrive() {
    page.classList.add('still');
    show();
  }

  // Go there and put it in the address, and let the keyboard come along
  function visit(place, keyboard) {
    if (place === here) return;
    const last = here;
    history.pushState(null, '', place ? '#' + place.id : location.pathname + location.search);
    go(place);
    (place ?? last).querySelector('h2 a').focus({ preventScroll: true, focusVisible: keyboard });
  }

  addEventListener('click', e => {
    const link = e.target.closest?.('.limb h2 a, .branches a');
    if (!link || e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
    e.preventDefault();
    visit(placeOf(link.hash), e.detail === 0);
  });
  addEventListener('keydown', e => {
    if (e.key === 'Escape' && here) visit(null, true);
  });
  addEventListener('popstate', () => go(placeOf(location.hash)));

  // ---- Start ----

  // On phones the height changes all the time, when the address bar comes and goes, so there it does not count
  const sizesNow = () =>
    [stage.clientWidth, map.wide && innerHeight, !here && foot.offsetHeight, ...limbs.map(limb => limb.offsetHeight)].join();
  let drawnFor;

  // Draws again when the window or the font changes, and keeps you as far from the bottom as you were
  function draw() {
    const kept = root.scrollHeight - scrollY;
    flights.forEach(flight => flight.cancel());
    // Twice if the first time brought a scroll bar, which takes some of the width
    for (let width, n = 0; n < 2 && width !== stage.clientWidth; n++) {
      width = stage.clientWidth;
      map = tree.draw(world, limbs, width);
      mode();
      settle();
    }
    arrive();
    if (here) scrollToY(root.scrollHeight - kept);
    drawnFor = sizesNow();
  }

  history.scrollRestoration = 'manual';
  page.classList.add('climb');
  here = placeOf(location.hash);
  mode();
  draw();
  stand();

  // The first time, the beanstalk shoots up from the ground
  if (!here && !lessMotion.matches) {
    const { high } = view();
    const shoot = { duration: 1400, easing: 'cubic-bezier(0.25, 0.7, 0.3, 1)', fill: 'backwards' };
    world.querySelector('.wood').animate(
      { clipPath: [`inset(${map.bottom}px -9999px -200px -9999px)`, `inset(-200px -9999px -200px -9999px)`] },
      shoot,
    );
    for (const part of world.querySelectorAll('.mark, h2 span')) {
      const up = (high - part.getBoundingClientRect().top + stage.getBoundingClientRect().top) / high;
      part.animate({ scale: [0, 1.15, 1] }, { duration: 420, delay: 250 + Math.min(up, 1) * 650, easing: 'ease-out', fill: 'backwards', composite: 'replace' });
    }
  }

  function check() {
    if (sizesNow() !== drawnFor) draw();
  }
  const sizes = new ResizeObserver(check);
  addEventListener('resize', check);
  for (const element of [stage, foot, ...limbs]) sizes.observe(element);
}
