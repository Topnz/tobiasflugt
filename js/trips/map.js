// Shows the name of the country under the mouse, or the one you tap.
// On phones the map is small, so there you can pinch it, drag it and tap twice, and two buttons show the world or Europe.

{
  const map = document.querySelector('.map');
  const label = map.querySelector('.name');
  let lit; // the country that is lit up now

  // The names are written in the map as <title>. They are taken out here, or the browser would show them too
  const lands = [...map.querySelectorAll('#world title')].reverse().map(title => {
    const land = { shape: title.parentNode, name: title.textContent };
    title.remove();
    return land;
  });

  function landAt(e) {
    const land = lands.find(({ shape }) => shape === e.target);
    const svg = e.target.closest('.map svg');
    if (land || !svg) return land;

    // Small islands: find it from the place on the map
    const at = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse());
    const isSmallAndNear = ({ shape }) => {
      const box = shape.getBBox();
      const away = Math.hypot(box.x + box.width / 2 - at.x, box.y + box.height / 2 - at.y);
      return box.width < 14 && box.height < 14 && away < 9;
    };
    return lands.find(({ shape }) => shape.isPointInFill(at)) || lands.find(isSmallAndNear);
  }

  function show(e) {
    const land = landAt(e);
    if (lit !== land?.shape) {
      lit?.classList.remove('on');
      lit = land?.shape;
      lit?.classList.add('on');
    }
    label.hidden = !land;
    if (!land) return;

    // Just above the mouse, but never outside the page
    label.textContent = land.name;
    const box = map.getBoundingClientRect();
    const half = label.offsetWidth / 2 + 8;
    label.style.left = Math.min(Math.max(e.clientX - box.left, half), box.width - half) + 'px';
    label.style.top = e.clientY - box.top + 'px';
  }

  // ---- Moving the map, on phones ----

  const svg = map.querySelector('svg');
  const world = map.querySelector('#world');
  const phone = matchMedia('(max-width: 43.99rem)');
  const lessMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const all = svg.getAttribute('viewBox');
  // What you see: the corner, and how wide it is. The height is two thirds of the width
  const views = { Verden: { x: 170, y: -105, wide: 2230 }, Europa: { x: 1050, y: 148, wide: 455 } };
  const CLOSEST = 130;
  let now = views.Verden;
  let gliding = 0; // the next step of a movement, or 0

  const buttons = document.createElement('div');
  buttons.className = 'views-of-map';
  buttons.setAttribute('role', 'group');
  buttons.setAttribute('aria-label', say('Vis på kortet'));
  for (const name in views) {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.view = name;
    button.textContent = say(name);
    button.addEventListener('click', () => {
      press(name);
      fly(views[name]);
    });
    buttons.append(button);
  }
  svg.after(buttons);

  function press(name) {
    for (const button of buttons.children) button.setAttribute('aria-pressed', button.dataset.view === name);
  }

  // Never so far out or to the side that the map leaves the window
  function inside({ x, y, wide }) {
    wide = Math.min(Math.max(wide, CLOSEST), views.Verden.wide);
    const high = (wide * 2) / 3;
    const within = (value, low, top) => (low > top ? (low + top) / 2 : Math.min(Math.max(value, low), top));
    return { x: within(x, 170, 2400 - wide), y: within(y, 20, 1257 - high), wide };
  }

  function place(view) {
    now = view;
    const { x, y, wide } = view;
    svg.setAttribute('viewBox', [x, y, wide, (wide * 2) / 3].join(' '));
    world.style.strokeWidth = 0.7 * (wide / 455) ** 0.52; // thinner borders when it is close
    // Seen as a whole, a finger on the map scrolls the page. Closer, it moves the map
    svg.style.touchAction = wide > 2200 ? 'pan-y' : 'none';
  }

  function hideName() {
    label.hidden = true;
    lit?.classList.remove('on');
    lit = null;
  }

  function fly(to) {
    hideName();
    cancelAnimationFrame(gliding);
    const from = now;
    if (lessMotion.matches || from.wide === to.wide) return place(to);

    let part = 0;
    let last = performance.now();
    gliding = requestAnimationFrame(function step(time) {
      part = Math.min(1, part + Math.min(Math.max(time - last, 0), 40) / 900);
      last = time;
      if (part === 1) return place(to);
      const e = part < 0.5 ? 4 * part ** 3 : 1 - (2 - 2 * part) ** 3 / 2;
      const wide = from.wide * (to.wide / from.wide) ** e; // the same speed all the way in
      const far = (wide - from.wide) / (to.wide - from.wide);
      place({ x: from.x + (to.x - from.x) * far, y: from.y + (to.y - from.y) * far, wide });
      gliding = requestAnimationFrame(step);
    });
  }

  // ---- Fingers ----

  const fingers = new Map();
  let grip; // where the fingers took hold: the view, the place on the map between them, and how far apart they were
  let moved = false;
  let lastTap = { time: 0 };

  // Where the middle of the fingers is in the window, from 0 to 1, and how far there is between them
  function hold() {
    const box = svg.getBoundingClientRect();
    const [a, b = a] = [...fingers.values()];
    return {
      u: ((a.x + b.x) / 2 - box.left) / box.width,
      v: ((a.y + b.y) / 2 - box.top) / box.height,
      apart: Math.hypot(a.x - b.x, a.y - b.y),
    };
  }
  function take() {
    if (!fingers.size) return;
    const { u, v, apart } = hold();
    grip = { x: now.x + u * now.wide, y: now.y + (v * now.wide * 2) / 3, wide: now.wide, apart };
  }

  // The place that was taken stays under the fingers
  function drag() {
    gliding = 0;
    if (!fingers.size) return;
    const { u, v, apart } = hold();
    const wide = fingers.size > 1 && grip.apart ? (grip.wide * grip.apart) / Math.max(apart, 1) : grip.wide;
    const { wide: real } = inside({ x: 0, y: 0, wide });
    place(inside({ x: grip.x - u * real, y: grip.y - (v * real * 2) / 3, wide: real }));
    press(now.wide > 2200 ? 'Verden' : '');
  }

  svg.addEventListener('pointerdown', e => {
    if (!phone.matches || fingers.size > 1) return;
    cancelAnimationFrame(gliding);
    gliding = 0;
    if (!fingers.size) moved = false;
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY, from: [e.clientX, e.clientY] });
    svg.setPointerCapture(e.pointerId);
    take();
  });
  svg.addEventListener('pointermove', e => {
    const finger = fingers.get(e.pointerId);
    if (!finger) return;
    finger.x = e.clientX;
    finger.y = e.clientY;
    if (!moved && fingers.size < 2 && Math.hypot(e.clientX - finger.from[0], e.clientY - finger.from[1]) < 8) return;
    if (!moved) take();
    moved = true;
    hideName();
    gliding ||= requestAnimationFrame(drag);
  });
  svg.addEventListener('pointerup', e => {
    if (!fingers.delete(e.pointerId)) return;
    take();
    if (moved || fingers.size) return;

    // Two taps at the same place: closer, or all the way out again
    const twice = e.timeStamp - lastTap.time < 320 && Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < 30;
    lastTap = { time: twice ? 0 : e.timeStamp, x: e.clientX, y: e.clientY };
    if (!twice) return show(e);
    if (now.wide <= CLOSEST * 1.1) {
      press('Verden');
      return fly(views.Verden);
    }
    const box = svg.getBoundingClientRect();
    const [u, v] = [(e.clientX - box.left) / box.width, (e.clientY - box.top) / box.height];
    const wide = Math.max(now.wide / 2.4, CLOSEST);
    press('');
    fly(inside({ x: now.x + u * (now.wide - wide), y: now.y + (v * (now.wide - wide) * 2) / 3, wide }));
  });
  svg.addEventListener('pointercancel', e => {
    fingers.delete(e.pointerId);
    take();
  });

  function fit() {
    cancelAnimationFrame(gliding);
    fingers.clear();
    hideName();
    press('Verden');
    if (phone.matches) return place(views.Verden);
    svg.setAttribute('viewBox', all);
    svg.style.touchAction = '';
    world.style.strokeWidth = '';
  }
  phone.addEventListener('change', fit);
  fit();

  // ---- The names ----

  // A finger must let go first, because it may be on its way to move the map
  const showNow = e => {
    if (!phone.matches || (e.pointerType === 'mouse' && !fingers.size)) show(e);
  };
  map.addEventListener('pointermove', showNow);
  map.addEventListener('pointerdown', showNow);
  map.addEventListener('pointerleave', e => {
    if (e.pointerType === 'mouse') show(e);
  });
}
