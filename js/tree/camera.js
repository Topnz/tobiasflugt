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
  document.body.insertAdjacentHTML('beforeend', '<svg class="stars" aria-hidden="true"></svg>');
  const stars = document.body.lastElementChild;
  const CLOUDS = 108; // how far down the clouds reach, on wide screens
  const TALLEST = 1200; // how much of a limb you see at most, from afar
  const ABOVE = 90; // free space over the tip when you are close
  const BELOW = 230; // how much of the wood you see under the sign

  let map; // where things are in the world (draw.js)
  let here = null; // the limb you are at, or null for the whole beanstalk
  let flights = [];
  let arriving;
  let growing = null; // while it grows for the first time (grow.js)
  const wind = lessMotion.matches ? null : tree.sway(world);
  const painter = wind && tree.painter(stage, world); // paints it from afar, when you stand still
  let painted = false;
  let whole; // the last view of the whole beanstalk
  let heading = 0; // how high the heading is from afar. It is hidden when you are at a limb

  const placeOf = hash => limbs.find(limb => '#' + limb.id === hash) ?? null;
  const scrollToY = y => scrollTo({ top: y, behavior: 'instant' });

  // ---- Where the camera is ----

  // All of it in one window, but never so small that the signs are hard to read. The clouds take the rest
  function afar({ wide, trunk, across, letters }) {
    const line = wide ? CLOUDS : 92;
    const room = Math.max(innerHeight - heading - line, 200);
    const fits = room / (TALLEST * (wide ? 1 : 0.9) + trunk);
    return { line, room, k: Math.min((stage.clientWidth - 12) / across, Math.max(fits, 15 / letters), 0.62) };
  }

  // From the heading up to the limbs, and just as far down to the ground
  const gap = () => Math.max(22, Math.min(48, innerHeight * 0.052));

  // How far up you see, as a place in the world
  const skyOf = (measures, bottom) => {
    const { k, room } = afar(measures);
    return bottom - (room + heading) / k;
  };

  // k: how large, x and y: where the corner of the world is on the stage, high: the height of the stage
  function view() {
    const width = stage.clientWidth;
    if (here) {
      const place = map.places[limbs.indexOf(here)];
      const x = map.wide ? (width - place.width) / 2 : parseFloat(getComputedStyle(ask).paddingLeft);
      const high = ABOVE + place.height + Math.min(BELOW, innerHeight * 0.32);
      return { k: 1, x: x - place.left, y: ABOVE - place.top, high };
    }
    const { k, line, room } = afar(map);
    const high = line + room + heading;
    return { k, x: width / 2 - map.middle * k, y: high - map.bottom * k, high, line };
  }

  const css = ({ k, x, y }) => `translate(${x}px, ${y}px) scale(${k})`;

  function settle() {
    const now = view();
    stage.style.height = now.high + 'px';
    stage.style.marginBottom = '';
    world.style.transform = css(now);
    // The heading lies on the trunk, in the middle between the limbs and the ground
    const island = here ? 0 : map.island * now.k + gap();
    foot.style.marginTop = here ? '' : -foot.offsetHeight - island + 'px';
    foot.style.marginBottom = here ? '' : island + 'px';
    if (here) tree.stars(stars, stage.clientWidth, now.high);
    else {
      whole = now;
      tree.clouds(clouds, stage.clientWidth, now.line);
      // What is above the clouds is gone, also for a mouse or a screen reader
      for (const mark of world.querySelectorAll('.mark')) mark.classList.toggle('hid', heightOf(mark, now) < now.line - 26);
      painter?.place(now, map);
    }
    return now;
  }
  const heightOf = (mark, { k, y }) => {
    if (map.tops.has(mark)) return map.tops.get(mark) * k + y;
    const item = mark.closest('li');
    return (map.places[limbs.indexOf(item.closest('.limb'))].top + item.offsetTop) * k + y;
  };

  // From the SVG to the canvas, or back
  function paint(now) {
    if (!painter || painted === now) return;
    painted = now;
    wind.paint(now);
    if (now) painter.draw();
    page.classList.toggle('painted', now);
  }

  function grown() {
    page.classList.remove('busy');
    growing?.end();
    growing = null;
  }

  // Everything that moves has the same clock. If the phone cannot keep up, it all goes slower together
  let lastFrame = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    const step = Math.min(now - lastFrame, 50);
    lastFrame = now;
    if (growing) {
      const time = growing.step(step);
      if (time === null) growing = null;
      if (time === null || time > 3000) page.classList.remove('busy');
      if (time === null || time > 2600) wind.blow(true);
    }
    wind.move(step / 1000);
    if (painted && scrollY < stage.offsetHeight) painter.draw();
  }

  // Up close you start at the bottom of the limb
  const lowest = () => stage.getBoundingClientRect().bottom + scrollY - innerHeight;
  function stand() {
    scrollToY(here ? lowest() : 0);
    atTop();
  }

  // The menu comes back when you have climbed all the way up
  function atTop() {
    document.body.classList.toggle('top', scrollY < 60);
  }
  addEventListener('scroll', atTop, { passive: true });

  // Before you leave a limb you climb down it, and the camera leaves from the ground
  let climbing = 0;
  function climbDown(then) {
    const from = scrollY;
    const way = lowest() - from;
    const time = Math.min(1100, 400 + way * 0.3);
    let part = 0;
    let last = performance.now();
    climbing = requestAnimationFrame(function step(now) {
      part += Math.min(Math.max(now - last, 0), 40) / time;
      last = now;
      if (part > 0.94) {
        climbing = 0;
        return then();
      }
      scrollToY(from + way * slowly(part));
      climbing = requestAnimationFrame(step);
    });
  }
  function stopClimbing() {
    cancelAnimationFrame(climbing);
    climbing = 0;
  }

  // ---- The flights ----

  const slowly = t => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2);

  // From one view of the world to another. The point that stands still on the way does so all the time
  function fly(a, b, withClouds) {
    const middle = { x: stage.clientWidth / 2, y: innerHeight / 2 - stage.getBoundingClientRect().top };
    const views = [];
    for (let n = 0; n <= 40; n++) {
      const e = slowly(n / 40);
      if (Math.abs(a.k - b.k) > 0.05) {
        const k = a.k * (b.k / a.k) ** e;
        const part = (k - a.k) / (b.k - a.k);
        views.push({ k, x: a.x + (b.x - a.x) * part, y: a.y + (b.y - a.y) * part });
      } else {
        // From limb to limb: a little back, over, and in again
        const k = b.k * (1 - 0.22 * Math.sin(Math.PI * e));
        const from = { x: (middle.x - a.x) / a.k, y: (middle.y - a.y) / a.k };
        const to = { x: (middle.x - b.x) / b.k, y: (middle.y - b.y) / b.k };
        const at = { x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e };
        views.push({ k, x: middle.x - at.x * k, y: middle.y - at.y * k });
      }
    }
    const flight = world.animate(views.map(view => ({ transform: css(view) })), { duration: FLIGHT });
    if (!withClouds || !whole) return [flight];

    // The clouds hang on to the beanstalk, so you fly in below them. The last of them fades, if the limb is short
    const steps = views.map(({ k, x, y }, n) => {
      const size = k / whole.k;
      const left = here ? 40 - n : n; // how far it is from being close
      return { transform: css({ k: size, x: x - whole.x * size, y: y - whole.y * size }), opacity: Math.min(1, left / 14) };
    });
    return [flight, clouds.animate(steps, { duration: FLIGHT })];
  }

  // ---- The texts come when you get to them ----

  const seer = new IntersectionObserver(
    entries => entries.forEach(entry => entry.isIntersecting && entry.target.classList.add('seen')),
    { rootMargin: '-5% 0px -4% 0px' },
  );

  function show() {
    seer.disconnect();
    here?.querySelectorAll('li').forEach(item => seer.observe(item));
  }

  // ---- Going somewhere ----

  function mode() {
    page.classList.toggle('whole', !here);
    page.classList.toggle('close', !!here);
    document.body.classList.toggle('climbing', !!here); // no menu and no footer up there
    page.classList.remove('still');
    for (const limb of limbs) {
      limb.classList.toggle('here', limb === here);
      limb.inert = !!here && limb !== here;
      limb.querySelector('ol').inert = limb !== here;
    }
    for (const part of world.querySelectorAll('.part')) part.classList.toggle('here', limbs[part.dataset.limb] === here);

    stars.classList.toggle('out', !!here);
    bar.hidden = !here;
    for (const link of bar.children) {
      if (here && link.hash === '#' + here.id) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    }
  }

  function go(place, calmly = true) {
    stopClimbing();
    swipe = null;
    if (place === here) return;
    calmly &&= !lessMotion.matches;
    if (calmly && !place && lowest() - scrollY > 60) return climbDown(() => leave(place, calmly));
    leave(place, calmly);
  }

  function leave(place, calmly) {
    clearTimeout(arriving);
    grown();
    paint(false);
    wind?.at(null);
    wind?.blow(!place);

    if (calmly && !here) leaveHeading();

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
    flights = fly({ k: now.a, x: now.e, y: now.f + moved }, end, !hop);
    flights[0].onfinish = arrive;
    arriving = setTimeout(show, FLIGHT * 0.6);

    // On the way out the stage goes on below its texts, down to the bottom of the window. Else it would cut the limb off
    if (!here) {
      const below = Math.max(0, innerHeight - stage.getBoundingClientRect().bottom);
      stage.style.height = stage.offsetHeight + below + 'px';
      stage.style.marginBottom = -below + 'px';
    }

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

  // A copy of the heading stays on the trunk while the camera leaves, and fades
  function leaveHeading() {
    const { a: k, e: x, f: y } = new DOMMatrix(getComputedStyle(world).transform);
    const at = foot.getBoundingClientRect();
    const from = stage.getBoundingClientRect();
    const copy = foot.cloneNode(true);
    copy.classList.replace('foot', 'left-behind');
    copy.setAttribute('aria-hidden', 'true');
    copy.style.cssText = `left: ${(at.left - from.left - x) / k}px; top: ${(at.top - from.top - y) / k}px; width: ${at.width}px; scale: ${1 / k}`;
    world.append(copy);
    copy.animate({ opacity: [getComputedStyle(foot).opacity, 0] }, { duration: 380, fill: 'forwards' }).onfinish = () => copy.remove();
  }

  function arrive() {
    if (!here) settle();
    paint(!here);
    wind?.at(here);
    page.classList.add('still');
    show();
  }

  // Go there and put it in the address, and let the keyboard come along
  function visit(place, keyboard) {
    if (place === here && !climbing) return;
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

  // ---- From limb to limb with a finger ----

  // The limb follows the finger to the side. Let go, and you are on the next one, or it slides back
  let swipe = null;
  const nextTo = way => limbs[limbs.indexOf(here) + way];

  stage.addEventListener('pointerdown', e => {
    if (swipe && e.pointerId !== swipe.id) return slideBack(); // two fingers want something else
    if (!here || e.pointerType === 'mouse' || !page.classList.contains('still') || climbing) return;
    swipe = { id: e.pointerId, x: e.clientX, y: e.clientY, view: view(), way: 0, speed: 0, last: e };
  });
  stage.addEventListener('pointermove', e => {
    if (e.pointerId !== swipe?.id) return;
    const way = e.clientX - swipe.x;
    if (!swipe.way && Math.abs(way) < 10) return;
    const time = e.timeStamp - swipe.last.timeStamp;
    if (time > 0) swipe.speed = 0.6 * ((e.clientX - swipe.last.clientX) / time) + 0.4 * swipe.speed;
    swipe.last = e;
    swipe.way = nextTo(-Math.sign(way)) ? way : way * 0.25; // it holds back when there is no limb on that side
    world.style.transform = css({ ...swipe.view, x: swipe.view.x + swipe.way });
  });
  stage.addEventListener('pointerup', e => {
    if (e.pointerId !== swipe?.id) return;
    const { way, speed } = swipe;
    const to = nextTo(-Math.sign(way));
    const enough = Math.abs(way) > stage.clientWidth * 0.22 || (Math.abs(way) > 24 && speed * Math.sign(way) > 0.35);
    if (!way || !to || !enough) return slideBack();
    swipe = null;
    visit(to, false);
  });
  stage.addEventListener('pointercancel', e => {
    if (e.pointerId === swipe?.id) slideBack();
  });

  function slideBack() {
    const { view, way } = swipe;
    swipe = null;
    world.style.transform = css(view);
    if (!way || lessMotion.matches) return;
    const from = css({ ...view, x: view.x + way });
    flights = [world.animate({ transform: [from, css(view)] }, { duration: 260, easing: 'ease-out' })];
  }

  // ---- Start ----

  // On phones the height changes all the time, when the address bar comes and goes, so there it does not count
  const sizesNow = () =>
    [stage.clientWidth, map.wide && innerHeight, !here && foot.offsetHeight, ...limbs.map(limb => limb.offsetHeight)].join();
  let drawnFor;

  // As it is from afar, also when you are at a limb
  function measureHeading() {
    const isNew = page.classList.contains('new');
    page.classList.add('new', 'whole'); // new: nothing starts to fade because of this
    page.classList.remove('close');
    heading = foot.offsetHeight;
    page.classList.toggle('whole', !here);
    page.classList.toggle('close', !!here);
    void foot.offsetHeight;
    page.classList.toggle('new', isNew);
  }

  // Draws again when the window or the font changes, and keeps you as far from the bottom as you were
  function draw() {
    const kept = root.scrollHeight - scrollY;
    flights.forEach(flight => flight.cancel());
    grown();
    paint(false);
    // Twice if the first time brought a scroll bar, which takes some of the width
    for (let width, n = 0; n < 2 && width !== stage.clientWidth; n++) {
      width = stage.clientWidth;
      measureHeading();
      mode();
      map = tree.draw(world, limbs, width, measures => (heading + 2 * gap()) / afar(measures).k, skyOf);
      mode();
      settle();
    }
    wind?.look(map);
    painter?.look(map);
    arrive();
    if (here) scrollToY(root.scrollHeight - kept);
    drawnFor = sizesNow();
  }

  history.scrollRestoration = 'manual';
  page.classList.add('climb', 'new'); // new: everything is in its place at once, and nothing slides there from the plain list
  here = placeOf(location.hash);
  mode();
  draw();
  stand();

  if (here) wind?.blow(false);

  // With an address such as #karriere the browser goes to the top of the limb when the page has loaded, but you begin at the bottom
  if (here) {
    let touched = false;
    for (const type of ['wheel', 'touchstart', 'keydown', 'pointerdown']) addEventListener(type, () => (touched = true), { once: true, passive: true });
    const again = () => requestAnimationFrame(() => touched || stand());
    if (document.readyState !== 'complete') addEventListener('load', again, { once: true });
    again();
  }
  requestAnimationFrame(() => requestAnimationFrame(() => page.classList.remove('new')));
  if (wind) requestAnimationFrame(frame);

  // The first time, it all grows up from the ground (grow.js). It waits for the font, because that may move things,
  // and for the mark in the menu to slide here (menu.js), because the browser cannot do both smoothly at once
  if (!here && !lessMotion.matches) {
    page.classList.add('seed');
    const longEnough = new Promise(done => setTimeout(done, 700));
    const latest = performance.now() + 1500;
    let before = 0;
    let steady = 0;
    let calmBy;
    Promise.race([document.fonts.ready, longEnough]).then(() =>
      requestAnimationFrame(function start(now) {
        // The canvas already paints, although you cannot see it. When that goes smoothly, the phone is ready
        const sliding = document.querySelector('nav.moving');
        if (!sliding) calmBy ??= performance.now() + 400;
        steady = now - before < 40 ? steady + 1 : 0;
        before = now;
        const waiting = sliding || (steady < 4 && performance.now() < calmBy);
        if (waiting && performance.now() < latest) return requestAnimationFrame(start);
        check();
        if (!here) {
          const { k, y, line } = view();
          page.classList.add('busy');
          growing = tree.grow(world, map, (line - 60 - y) / k, painter.nodeOf);
          painter.draw();
        }
        page.classList.remove('seed');
      }),
    );
  }

  function check() {
    if (sizesNow() !== drawnFor) draw();
  }
  const sizes = new ResizeObserver(check);
  addEventListener('resize', check);
  for (const element of [stage, foot, ...limbs]) sizes.observe(element);
}
