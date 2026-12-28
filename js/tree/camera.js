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
  let rehearsal = null; // the same growth, before you can see it
  const wind = lessMotion.matches ? null : tree.sway(world);
  const painter = wind && tree.painter(stage, world); // paints it from afar, when you stand still
  let painted = false;
  let unseen = false; // before it grows there is nothing to see, so nothing is painted. Then the page itself comes sooner
  let whole; // the last view of the whole beanstalk
  // The height of the window. On phones it changes when the address bar comes and goes, so there it is the height from
  // when you came. Else the clouds and the beanstalk would not be where they were when you go back from a limb
  let high = innerHeight;
  let highFor;
  let heading = 0; // how high the heading is from afar. It is hidden when you are at a limb

  const placeOf = hash => limbs.find(limb => '#' + limb.id === hash) ?? null;
  const scrollToY = y => scrollTo({ top: y, behavior: 'instant' });

  // ---- Where the camera is ----

  // All of it in one window, but never so small that the signs are hard to read. The clouds take the rest
  function afar({ wide, trunk, across, letters }) {
    const line = wide ? CLOUDS : 92;
    const room = Math.max(high - heading - line, 200);
    const fits = room / (TALLEST * (wide ? 1 : 0.9) + trunk);
    return { line, room, k: Math.min((stage.clientWidth - 12) / across, Math.max(fits, 15 / letters), 0.62) };
  }

  // From the heading up to the limbs, and just as far down to the ground
  const gap = () => Math.max(22, Math.min(48, high * 0.052));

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
      const tall = ABOVE + place.height + Math.min(BELOW, high * 0.32);
      return { k: 1, x: x - place.left, y: ABOVE - place.top, high: tall };
    }
    const { k, line, room } = afar(map);
    const tall = line + room + heading;
    return { k, x: width / 2 - map.middle * k, y: tall - map.bottom * k, high: tall, line };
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
    if (now && !unseen) {
      painter.lookAtSigns(map);
      painter.draw();
    }
    page.classList.toggle('painted', now);
  }

  function grown() {
    page.classList.remove('busy');
    rehearsal?.end();
    growing?.end();
    rehearsal = growing = null;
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
      if ((time === null || time > 3000) && page.matches('.busy')) page.classList.remove('busy');
      if (time === null || time > 2600) wind.blow(true);
    }
    // The wind holds its breath while the camera moves. Then the phone only has to move a picture
    if (page.classList.contains('still') && !beside && !climbing) wind.move(step / 1000);
    if (painted && !unseen && scrollY < stage.offsetHeight) painter.draw();
  }

  // Up close you start at the bottom of the limb
  const lowest = () => stage.getBoundingClientRect().bottom + scrollY - innerHeight;
  function stand() {
    scrollToY(here ? lowest() : 0);
    scrolled();
  }

  // While you climb, the bar is only an arrow. And an iPhone shows what is behind the page, both under its own bar and
  // when you pull the page too far: that is ground below, and sky above
  const NEAR = 130; // this close to the ground counts as there, also when a phone's own bars come and go
  function scrolled() {
    if (!climbing) bar.classList.toggle('compact', !!here && lowest() - scrollY > NEAR);
    const behind = scrollY < 0 ? '#121d2b' : '#234a2e';
    if (root.style.getPropertyValue('--behind') !== behind) root.style.setProperty('--behind', behind);
  }
  for (const type of ['scroll', 'scrollend', 'resize']) addEventListener(type, scrolled, { passive: true });
  visualViewport?.addEventListener('resize', scrolled);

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
    for (const link of bar.querySelectorAll('a')) {
      if (here && link.hash === '#' + here.id) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    }
  }

  function go(place, calmly = true) {
    stopClimbing();
    const grip = swipe;
    swipe = null;
    if (place === here) return;
    if (place && here && !map.wide) return slideTo(place, grip);
    calmly &&= !lessMotion.matches;
    if (calmly && !place && lowest() - scrollY > 60) return climbDown(() => leave(place, calmly));
    leave(place, calmly);
  }

  function leave(place, calmly) {
    clearTimeout(arriving);
    endSlide = null;
    if (beside) {
      for (const limb of limbs) limb.style.opacity = '';
      lookBeside(null);
    }
    document.body.classList.toggle('flying', calmly);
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
    document.body.classList.remove('flying');
    scrolled();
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

  // ---- From limb to limb on phones ----

  // The limbs stand beside each other. You slide to the next one at the same height, and it can be seen on the way.
  // Only the world moves then, and nothing in it, so it is easy for the phone
  let swipe = null;
  let beside = null; // the limb that is seen beside the one you are at
  let endSlide = null; // while it slides: ends it at once
  const nextTo = way => limbs[limbs.indexOf(here) + way];

  function lookBeside(limb) {
    if (beside === limb) return;
    for (const part of [beside, limb]) if (part) part.style.opacity = '';
    beside = limb ?? null;
    if (limb) page.classList.add('sliding');
    const nr = String(limbs.indexOf(limb));
    for (const part of [...limbs, ...world.querySelectorAll('.part')])
      part.classList.toggle('beside', part === limb || part.dataset.limb === nr);
    // Its texts are there already, if they are in the window
    for (const item of limb && limb !== here ? limb.querySelectorAll('li') : [])
      item.classList.toggle('seen', item.getBoundingClientRect().bottom > 0);
    if (limb) return;
    void page.offsetHeight; // hidden at once, and not faded out afterwards
    page.classList.remove('sliding');
  }
  // The stalk you leave can still be seen from the next one, so it goes as soon as you let go
  const letGo = (limb, texts = limb.style.opacity || 1) =>
    [limb, ...world.querySelectorAll(`.part[data-limb="${limbs.indexOf(limb)}"]`)].map(part =>
      part.animate({ opacity: [part === limb ? texts : 1, 0] }, { duration: 130, fill: 'forwards' }),
    );
  // The texts of the two limbs would lie on top of each other, so one fades out before the other comes
  const leaving = part => Math.max(0, 1 - 1.7 * part);
  const coming = part => Math.max(0, Math.min(1, 1.7 * part - 0.7));

  // From one limb to another. grip is the swipe that began it, if any
  function slideTo(place, grip) {
    grown();
    const last = here;
    const texts = last.style.opacity || 1;
    const before = grip?.view ?? view();
    const way = grip?.way ?? 0;
    const top = stage.getBoundingClientRect().top;
    const low = lowest() - scrollY < NEAR;
    const sky = document.body.getBoundingClientRect();
    clearTimeout(arriving);
    flights.forEach(flight => flight.cancel());
    endSlide = null;
    for (const limb of limbs) limb.style.opacity = '';

    lookBeside(place);
    here = place;
    mode();
    const end = settle();
    // The same height as before, but the ground stays the ground
    const wanted = scrollY + stage.getBoundingClientRect().top + end.y - top - before.y;
    scrollToY(low ? lowest() : Math.max(0, Math.min(lowest(), wanted)));
    lookBeside(last);
    drawnFor = sizesNow();

    const from = { ...end, x: before.x + way, y: end.y + top + before.y - stage.getBoundingClientRect().top - end.y };
    const all = Math.abs(end.x - before.x);
    const left = Math.abs(end.x - from.x);
    const part = 1 - left / all; // how much of the way the finger has gone
    const speed = Math.abs(grip?.speed ?? 0);
    const duration = grip ? Math.min(420, Math.max(220, (left / Math.max(speed, 0.6)) * 1.5)) : 520;
    const how = { duration, easing: grip ? 'cubic-bezier(0.2, 0.7, 0.3, 1)' : 'cubic-bezier(0.5, 0, 0.2, 1)' };
    const parts = [0, 0.25, 0.5, 0.75, 1].map(n => part + (1 - part) * n);
    const newSky = document.body.getBoundingClientRect();
    flights = [
      world.animate({ transform: [css(from), css(end)] }, how),
      ...letGo(last, texts),
      place.animate({ opacity: parts.map(coming) }, how),
      document.body.animate(
        { transform: [`translateY(${sky.top - newSky.top}px) scaleY(${sky.height / newSky.height})`, 'none'] },
        { ...how, pseudoElement: '::before' },
      ),
    ];
    flights[0].onfinish = endSlide = () => {
      endSlide = null;
      flights[0].onfinish = null;
      last.style.opacity = place.style.opacity = '';
      lookBeside(null);
      flights.forEach(flight => flight.cancel());
      flights = [];
      last.querySelectorAll('.seen').forEach(item => item.classList.remove('seen'));
      arrive();
    };
    if (lessMotion.matches) endSlide();
  }

  // The limb follows the finger to the side. Let go, and you slide on to the next one, or back
  stage.addEventListener('pointerdown', e => {
    if (swipe && e.pointerId !== swipe.id) return slideBack(); // two fingers want something else
    if (!here || map.wide || e.pointerType === 'mouse' || climbing) return;
    // You can take hold of it while it still slides
    const now = new DOMMatrix(getComputedStyle(world).transform).e;
    endSlide?.();
    if (!page.classList.contains('still')) return;
    const at = view();
    swipe = { id: e.pointerId, x: e.clientX, view: at, begin: now - at.x, way: now - at.x, speed: 0, last: e, going: false };
    if (Math.abs(swipe.way) < 1) swipe.way = swipe.begin = 0;
    else follow(swipe.way);
  });
  stage.addEventListener('pointermove', e => {
    if (e.pointerId !== swipe?.id) return;
    if (!swipe.going) {
      if (!sideways || Math.abs(e.clientX - swipe.x) < 8) return;
      swipe.going = true;
      swipe.x = e.clientX; // from here, so nothing jumps
      swipe.last = e;
      return;
    }
    const time = e.timeStamp - swipe.last.timeStamp;
    if (time > 0) swipe.speed = 0.6 * ((e.clientX - swipe.last.clientX) / time) + 0.4 * swipe.speed;
    swipe.last = e;
    follow(swipe.begin + e.clientX - swipe.x);
  });
  function follow(way) {
    const next = nextTo(-Math.sign(way));
    if (way) lookBeside(next);
    swipe.way = next ? way : way * 0.25; // it holds back when there is no limb on that side
    world.style.transform = css({ ...swipe.view, x: swipe.view.x + swipe.way });
    if (!next) return;
    const part = Math.min(1, Math.abs(way) / Math.abs(map.places[1].x - map.places[0].x));
    here.style.opacity = leaving(part);
    next.style.opacity = coming(part);
  }
  // If the phone takes the finger away in the middle, it counts as letting go
  for (const type of ['pointerup', 'pointercancel']) stage.addEventListener(type, release);
  function release(e) {
    if (e.pointerId !== swipe?.id) return;
    const { way, speed } = swipe;
    const to = nextTo(-Math.sign(way));
    const onward = speed * Math.sign(way); // towards the next limb, or back again
    const enough = onward > 0.3 || (Math.abs(way) > stage.clientWidth * 0.18 && onward > -0.2);
    if (way && to && enough) visit(to, false);
    else slideBack();
  }

  function slideBack() {
    const { view, way } = swipe;
    swipe = null;
    endSlide?.();
    world.style.transform = css(view);
    if (!way) return;
    const how = { duration: 280, easing: 'cubic-bezier(0.2, 0.7, 0.3, 1)' };
    const fades = [here.animate({ opacity: [here.style.opacity || 1, 1] }, how), ...(beside ? letGo(beside) : [])];
    flights = [world.animate({ transform: [css({ ...view, x: view.x + way }), css(view)] }, how), ...fades];
    here.style.opacity = '';
    flights[0].onfinish = endSlide = () => {
      endSlide = null;
      flights[0].onfinish = null;
      beside?.querySelectorAll('.seen').forEach(item => item.classList.remove('seen'));
      lookBeside(null);
      flights.forEach(flight => flight.cancel());
      flights = [];
    };
    if (lessMotion.matches) endSlide();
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
      if (map?.wide !== false || highFor !== width) high = innerHeight;
      highFor = width;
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
  if (!here && !lessMotion.matches) {
    page.classList.add('seed');
    unseen = true;
  }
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
  if (unseen) {
    const longEnough = new Promise(done => setTimeout(done, 700));
    const latest = performance.now() + 2000;
    const grow = () => {
      const { k, y, line } = view();
      return tree.grow(world, map, (line - 60 - y) / k, painter.nodeOf);
    };
    let before = 0;
    let steady = 0;
    let calmBy;
    Promise.race([document.fonts.ready, longEnough]).then(() =>
      requestAnimationFrame(function start(now) {
        if (here) {
          unseen = false;
          return page.classList.remove('seed');
        }
        const late = performance.now() > latest;
        if (document.querySelector('nav.moving') && !late) return requestAnimationFrame(start);

        // It grows once quickly where you cannot see it. The first time a phone paints a new kind of thing it needs
        // a moment to get ready, and that moment must not come in the middle of what you see
        if (!calmBy) {
          check();
          unseen = false;
          painter.lookAtSigns(map); // now the font is here
          rehearsal = grow();
          calmBy = Infinity;
        }
        if (rehearsal && !late) {
          if (rehearsal.step(130) === null) rehearsal = null;
          before = now;
          return requestAnimationFrame(start);
        }
        // Then it waits until the phone is calm
        if (calmBy === Infinity) calmBy = performance.now() + 400;
        steady = now - before < 40 ? steady + 1 : 0;
        before = now;
        if (steady < 4 && performance.now() < calmBy && !late) return requestAnimationFrame(start);

        check();
        grown();
        page.classList.add('busy');
        growing = grow();
        painter.draw();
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
