// The camera that looks at the tree. From afar you see all of it, and when you choose a limb the camera flies there.
// You start at the foot of the tree and scroll up, from the oldest to the newest.
// Each limb has its own address, such as #karriere, so the back button and links work.

{
  const page = document.querySelector('main');
  const stage = page.querySelector('.stage');
  const world = page.querySelector('.world');
  const limbs = [...page.querySelectorAll('.limb')];
  const bar = page.querySelector('.branches');
  const lessMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const root = document.documentElement;

  const FLIGHT = 1150;
  const ABOVE = 90; // free space over the tip when you are close
  const BELOW = 230; // how much of the wood you see under the sign

  let map; // where things are in the world (draw.js)
  let here = null; // the limb you are at, or null for the whole tree
  let left = 0; // how far from the bottom you were when you left the whole tree
  let flying;
  let arriving;

  const chosen = () => limbs.find(limb => '#' + limb.id === location.hash) ?? null;
  const fromBottom = () => root.scrollHeight - innerHeight - scrollY;
  const scrollToY = y => scrollTo({ top: y, behavior: 'instant' });

  // ---- Where the camera is ----

  // k: how large, x and y: where the corner of the world is on the stage
  function view() {
    const width = stage.clientWidth;
    if (here) {
      const place = map.places[limbs.indexOf(here)];
      const x = map.wide ? (width - place.width) / 2 : parseFloat(getComputedStyle(page.querySelector('.ask')).paddingLeft);
      return { k: 1, x: x - place.left, y: ABOVE - place.top, high: ABOVE + place.height + Math.min(BELOW, innerHeight * 0.32) };
    }
    // So large that the signs are just inside the window when you stand at the foot
    const room = (innerHeight - (map.wide ? 450 : 380)) / (map.ground - map.places[1].bottom + 120);
    const k = Math.min((width - 8) / map.across, Math.max(room, 0.3), 0.7);
    return { k, x: width / 2 - map.middle * k, y: 0, high: map.high * k };
  }

  const css = ({ k, x, y }) => `translate(${x}px, ${y}px) scale(${k})`;

  function settle() {
    const now = view();
    stage.style.height = now.high + 'px';
    world.style.transform = css(now);
    return now;
  }

  // From one view to the other. The point that stands still on the way does so all the time
  function fly(a, b) {
    const middle = { x: stage.clientWidth / 2, y: innerHeight / 2 - stage.getBoundingClientRect().top };
    const steps = [];
    for (let n = 0; n <= 40; n++) {
      const t = n / 40;
      const e = t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2;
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

  // ---- The texts come when you get to them ----

  const seer = new IntersectionObserver(
    entries => entries.forEach(entry => entry.isIntersecting && entry.target.classList.add('seen')),
    { rootMargin: '-14% 0px -4% 0px' },
  );

  function show(limb) {
    seer.disconnect();
    limb?.querySelectorAll('li').forEach(item => seer.observe(item));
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
    world.querySelectorAll('.part').forEach((part, i) => part.classList.toggle('here', limbs[i % 3] === here));
    bar.hidden = !here;
    for (const link of bar.children) {
      if (here && link.hash === '#' + here.id) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    }
  }

  function go(limb, calmly = true) {
    if (limb === here) return;
    calmly &&= !lessMotion.matches;
    clearTimeout(arriving);

    // Before: where is everything on the screen? It may be in the middle of a flight
    const now = new DOMMatrix(getComputedStyle(world).transform);
    const stageTop = stage.getBoundingClientRect().top;
    const sky = document.body.getBoundingClientRect();
    if (!here) left = fromBottom();
    flying?.cancel();

    here = limb;
    mode();
    limbs.forEach(one => one.querySelectorAll('.seen').forEach(item => item.classList.remove('seen')));
    show(null);
    const end = settle();

    // Up close you start at the bottom of the limb, and out again you are where you were
    if (here) scrollToY(stage.getBoundingClientRect().bottom + scrollY - innerHeight);
    else scrollToY(root.scrollHeight - innerHeight - left);

    if (!calmly) return arrive();

    const moved = stageTop - stage.getBoundingClientRect().top;
    flying = fly({ k: now.a, x: now.e, y: now.f + moved }, end);
    flying.onfinish = arrive;
    arriving = setTimeout(() => show(here), FLIGHT * 0.6);

    // The sky follows, and what is under the tree fades in
    const newSky = document.body.getBoundingClientRect();
    document.body.animate(
      { transform: [`translateY(${sky.top - newSky.top}px) scaleY(${sky.height / newSky.height})`, 'none'] },
      { duration: FLIGHT, easing: 'ease-in-out', pseudoElement: '::before' },
    );
    for (const part of page.parentElement.querySelectorAll('.foot, .ask, footer, .branches'))
      part.animate({ opacity: [0, 0, 1] }, { duration: FLIGHT });
  }

  function arrive() {
    page.classList.add('still');
    show(here);
  }

  addEventListener('click', e => {
    const link = e.target.closest?.('.limb h2 a, .branches a');
    if (!link || e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
    e.preventDefault();
    const limb = limbs.find(one => '#' + one.id === link.hash) ?? null;
    if (limb === here) return;
    const last = here;
    history.pushState(null, '', limb ? link.hash : location.pathname + location.search);
    go(limb);
    // The keyboard goes along
    if (link.closest('.branches')) (limb ?? last).querySelector('h2 a').focus({ preventScroll: true, focusVisible: e.detail === 0 });
  });
  addEventListener('popstate', () => go(chosen()));
  addEventListener('keydown', e => {
    if (e.key !== 'Escape' || !here) return;
    const last = here;
    history.pushState(null, '', location.pathname + location.search);
    go(null);
    last.querySelector('h2 a').focus({ preventScroll: true });
  });

  // ---- Start ----

  // Draws again when the window or the font changes, and keeps you as far from the bottom as you were
  // On phones the height changes all the time, when the address bar comes and goes, so there it does not count
  const sizesNow = () => [stage.clientWidth, map.wide && innerHeight, ...limbs.map(limb => limb.offsetHeight)].join();
  let drawnFor;

  function draw() {
    const kept = fromBottom();
    flying?.cancel();
    map = tree.draw(world, limbs, stage.clientWidth);
    mode();
    settle();
    if (here) arrive();
    scrollToY(root.scrollHeight - innerHeight - kept);
    drawnFor = sizesNow();
  }

  history.scrollRestoration = 'manual';
  page.classList.add('climb');
  here = chosen();
  mode();
  draw();
  if (here) {
    scrollToY(stage.getBoundingClientRect().bottom + scrollY - innerHeight);
    arrive();
  } else {
    scrollToY(root.scrollHeight);
    if (!lessMotion.matches) grow();
  }

  // The first time, the tree grows up from the ground
  function grow() {
    const { middle, ground, high } = map;
    const from = `${middle}px ${ground}px`;
    const slow = { duration: 1500, easing: 'cubic-bezier(0.3, 0, 0.3, 1)', fill: 'backwards' };
    for (const drawing of world.querySelectorAll('.wood, .crown')) {
      const late = drawing.matches('.crown') ? 250 : 0;
      drawing.animate({ clipPath: [`circle(0px at ${from})`, `circle(${high * 1.1}px at ${from})`] }, { ...slow, delay: late });
    }
    for (const part of world.querySelectorAll('.mark, h2 span')) {
      const box = part.getBoundingClientRect();
      const stand = stage.getBoundingClientRect();
      const up = (stand.bottom - box.top) / stand.height;
      part.animate(
        { scale: [0, 1.12, 1] },
        { duration: 420, delay: 350 + up * 900, easing: 'ease-out', fill: 'backwards' },
      );
    }
  }

  // Draw again when something it was drawn for has changed
  function check() {
    if (sizesNow() !== drawnFor) draw();
  }
  const sizes = new ResizeObserver(check);
  addEventListener('resize', check);
  for (const element of [stage, ...limbs]) sizes.observe(element);
}
