// The camera that looks at the tree. There are three places to stand:
//   outside  you see the tree with all its leaves (outside.js)
//   inside   you have gone through the leaves and see the three limbs
//   a limb   you are close to one limb and can read what is on it. You start at the oldest and scroll up
// Each has its own address, such as #karriere, so the back button and links work.

{
  const page = document.querySelector('main');
  const stage = page.querySelector('.stage');
  const world = page.querySelector('.world');
  const limbs = [...page.querySelectorAll('.limb')];
  const bar = page.querySelector('.branches');
  const foot = page.querySelector('.foot');
  const ask = page.querySelector('.ask');
  const door = page.querySelector('.door');
  const picture = door.querySelector('canvas');
  const lessMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const root = document.documentElement;

  const FLIGHT = 1150;
  const MENU = 76; // the height of the menu
  const ABOVE = 90; // free space over the tip when you are close
  const BELOW = 230; // how much of the wood you see under the sign

  let map; // where things are in the world (draw.js)
  let here = 'outside'; // or 'inside', or a limb
  let flights = [];
  let arriving;

  const addressOf = place => (place === 'outside' ? '' : place === 'inside' ? '#grene' : '#' + place.id);
  const placeOf = hash => limbs.find(limb => '#' + limb.id === hash) ?? (hash === '#grene' ? 'inside' : 'outside');
  const isLimb = place => typeof place !== 'string';
  const scrollToY = y => scrollTo({ top: y, behavior: 'instant' });

  // ---- Where the camera is ----

  // k: how large, x and y: where the corner of the world is on the stage, high: the height of the stage
  function view() {
    const width = stage.clientWidth;
    const tall = innerHeight;
    if (isLimb(here)) {
      const place = map.places[limbs.indexOf(here)];
      const x = map.wide ? (width - place.width) / 2 : parseFloat(getComputedStyle(ask).paddingLeft);
      const high = ABOVE + place.height + Math.min(BELOW, tall * 0.32);
      return { k: 1, x: x - place.left, y: ABOVE - place.top, high };
    }
    // All of the limbs in one window, unless the signs get too small to read
    const fits = (tall - MENU - 10) / (map.bottom - map.top);
    const k = Math.min((width - 12) / map.across, Math.max(fits, 15 / map.letters), 0.6);
    const high = Math.max(tall, MENU + (map.bottom - map.top) * k);
    return { k, x: width / 2 - map.middle * k, y: high - map.bottom * k, high };
  }

  const css = ({ k, x, y }) => `translate(${x}px, ${y}px) scale(${k})`;

  function settle() {
    const now = view();
    if (here === 'outside') {
      const room = innerHeight - foot.offsetHeight;
      const side = Math.round(Math.min(stage.clientWidth - 12, Math.max(room - MENU, 230)));
      now.high = Math.max(room, side + MENU);
      if (side + 'px' !== picture.style.width) {
        picture.style.width = picture.style.height = side + 'px';
        outside.draw(picture, side);
      }
    }
    stage.style.height = now.high + 'px';
    world.style.transform = css(now);
    return now;
  }

  // Up close and inside you start at the bottom. Outside you see all of the tree at once
  function stand() {
    scrollToY(here === 'outside' ? 0 : stage.getBoundingClientRect().bottom + scrollY - innerHeight);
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
        const k = b.k * (1 - 0.45 * Math.sin(Math.PI * e));
        const from = { x: (middle.x - a.x) / a.k, y: (middle.y - a.y) / a.k };
        const to = { x: (middle.x - b.x) / b.k, y: (middle.y - b.y) / b.k };
        const at = { x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e };
        steps.push({ transform: css({ k, x: middle.x - at.x * k, y: middle.y - at.y * k }) });
      }
    }
    return world.animate(steps, { duration: FLIGHT });
  }

  // Through the leaves, in or out. The picture comes towards you and fades, and the limbs grow behind it
  function through(end, moved, inwards) {
    const way = { duration: FLIGHT, direction: inwards ? 'normal' : 'reverse', fill: 'backwards' };
    const leaves = [];
    for (let n = 0; n <= 30; n++) {
      const t = n / 30;
      const e = slowly(t);
      leaves.push({
        transform: `translateY(${moved * (inwards ? 1 : 0)}px) scale(${3.4 ** e})`,
        opacity: 1 - Math.min(1, Math.max(0, (t - 0.42) / 0.33)),
      });
    }
    // The world is smaller to begin with, seen from the middle of the window
    const x = stage.clientWidth / 2;
    const y = innerHeight / 2 - stage.getBoundingClientRect().top;
    const small = { k: end.k * 0.45, x: x + (end.x - x) * 0.45, y: y + (end.y - y) * 0.45 };
    const grown = [];
    for (let n = 0; n <= 30; n++) {
      const t = n / 30;
      const k = 0.45 ** (1 - slowly(t));
      const part = (k - 0.45) / 0.55;
      grown.push({
        transform: css({ k: end.k * k, x: small.x + (end.x - small.x) * part, y: small.y + (end.y - small.y) * part }),
        opacity: Math.min(1, Math.max(0, (t - 0.4) / 0.3)),
      });
    }
    return [world.animate(grown, way), door.animate(leaves, way)];
  }

  // ---- The texts come when you get to them ----

  const seer = new IntersectionObserver(
    entries => entries.forEach(entry => entry.isIntersecting && entry.target.classList.add('seen')),
    { rootMargin: '-14% 0px -4% 0px' },
  );

  function show() {
    seer.disconnect();
    if (isLimb(here)) here.querySelectorAll('li').forEach(item => seer.observe(item));
  }

  // ---- Going somewhere ----

  function mode() {
    page.classList.toggle('outside', here === 'outside');
    page.classList.toggle('inside', here === 'inside');
    page.classList.toggle('close', isLimb(here));
    page.classList.remove('still');
    document.body.classList.toggle('leafy', here !== 'outside');
    door.inert = here !== 'outside';
    world.inert = here === 'outside';
    for (const limb of limbs) {
      limb.classList.toggle('here', limb === here);
      limb.inert = isLimb(here) && limb !== here;
      limb.querySelector('ol').inert = limb !== here;
    }
    world.querySelectorAll('.part').forEach((part, i) => part.classList.toggle('here', limbs[i] === here));

    // The first button in the bar always takes you one step out
    bar.hidden = here === 'outside';
    const [out, ...others] = bar.children;
    out.textContent = isLimb(here) ? 'Alle grene' : 'Ud af træet';
    out.setAttribute('href', isLimb(here) ? '#grene' : location.pathname);
    others.forEach((link, i) => {
      link.hidden = !isLimb(here);
      if (limbs[i] === here) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    });
  }

  function go(place, calmly = true) {
    if (place === here) return;
    calmly &&= !lessMotion.matches;
    clearTimeout(arriving);

    // Before: where is everything in the window? It may be in the middle of a flight
    const now = new DOMMatrix(getComputedStyle(world).transform);
    const stageTop = stage.getBoundingClientRect().top;
    const crossing = (place === 'outside') !== (here === 'outside');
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
    if (crossing) flights = through(end, moved, place !== 'outside');
    else flights = [fly({ k: now.a, x: now.e, y: now.f + moved }, end)];
    flights[0].onfinish = arrive;
    arriving = setTimeout(show, FLIGHT * 0.6);
    for (const part of [foot, ask, bar, document.querySelector('footer')])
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
    history.pushState(null, '', addressOf(place) || location.pathname + location.search);
    go(place);
    const next = isLimb(place) ? place : isLimb(last) ? last : limbs[0];
    const link = place === 'outside' ? door : next.querySelector('h2 a');
    link.focus({ preventScroll: true, focusVisible: keyboard });
  }

  addEventListener('click', e => {
    const link = e.target.closest?.('.door, .limb h2 a, .branches a');
    if (!link || e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
    e.preventDefault();
    visit(placeOf(link.hash), e.detail === 0);
  });
  addEventListener('keydown', e => {
    if (e.key === 'Escape' && here !== 'outside') visit(isLimb(here) ? 'inside' : 'outside', true);
  });
  addEventListener('popstate', () => go(placeOf(location.hash)));

  // ---- Start ----

  // On phones the height changes all the time, when the address bar comes and goes, so there it does not count
  const sizesNow = () =>
    [stage.clientWidth, map.wide && innerHeight, here === 'outside' && foot.offsetHeight, ...limbs.map(limb => limb.offsetHeight)].join();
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
    if (here !== 'outside') scrollToY(root.scrollHeight - kept);
    drawnFor = sizesNow();
  }

  history.scrollRestoration = 'manual';
  page.classList.add('climb');
  door.hidden = false;
  here = placeOf(location.hash);
  mode();
  draw();
  stand();

  // The first time, the tree grows up from the ground
  if (here === 'outside' && !lessMotion.matches) {
    const grown = { duration: 1100, easing: 'cubic-bezier(0.2, 0.9, 0.3, 1)' };
    picture.animate({ transform: ['scale(0.25, 0)', 'scale(1.03, 1.03)', 'none'], offset: [0, 0.75, 1] }, grown);
  }

  function check() {
    if (sizesNow() !== drawnFor) draw();
  }
  const sizes = new ResizeObserver(check);
  addEventListener('resize', check);
  for (const element of [stage, foot, ...limbs]) sizes.observe(element);
}
