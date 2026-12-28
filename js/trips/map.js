// Shows the name of the country under the mouse, or the one you tap.
// On phones the map is small, so there are two buttons that move it between the world and Europe.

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

  // ---- The world or Europe, on phones ----

  const svg = map.querySelector('svg');
  const world = map.querySelector('#world');
  const phone = matchMedia('(max-width: 43.99rem)');
  const lessMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const all = svg.getAttribute('viewBox');
  // The corner, how wide it is, and how thick the borders are. The height is two thirds of the width
  const views = { Verden: [170, -105, 2230, 1.6], Europa: [1050, 148, 455, 0.7] };
  let now = views.Verden;
  let flight = 0;

  const buttons = document.createElement('div');
  buttons.className = 'views-of-map';
  buttons.setAttribute('role', 'group');
  buttons.setAttribute('aria-label', 'Vis på kortet');
  for (const name in views) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = name;
    button.addEventListener('click', () => look(name));
    buttons.append(button);
  }
  svg.after(buttons);

  function place(view) {
    now = view;
    const [x, y, wide, line] = view;
    svg.setAttribute('viewBox', [x, y, wide, (wide * 2) / 3].join(' '));
    world.style.strokeWidth = line;
  }

  function look(name, calmly = !lessMotion.matches) {
    for (const button of buttons.children) button.setAttribute('aria-pressed', button.textContent === name);
    label.hidden = true;
    cancelAnimationFrame(flight);
    const from = now;
    const to = views[name];
    if (!calmly || from === to) return place(to);

    let part = 0;
    let last = performance.now();
    flight = requestAnimationFrame(function fly(time) {
      part = Math.min(1, part + Math.min(Math.max(time - last, 0), 40) / 900);
      last = time;
      if (part === 1) return place(to);
      const e = part < 0.5 ? 4 * part ** 3 : 1 - (2 - 2 * part) ** 3 / 2;
      const wide = from[2] * (to[2] / from[2]) ** e; // the same speed all the way in
      const far = (wide - from[2]) / (to[2] - from[2]);
      place(from.map((start, n) => (n === 2 ? wide : start + (to[n] - start) * far)));
      flight = requestAnimationFrame(fly);
    });
  }

  function fit() {
    if (phone.matches) return look('Verden', false);
    cancelAnimationFrame(flight);
    svg.setAttribute('viewBox', all);
    world.style.strokeWidth = '';
  }
  phone.addEventListener('change', fit);
  fit();

  map.addEventListener('pointermove', show);
  map.addEventListener('pointerdown', show);
  map.addEventListener('pointerleave', e => {
    if (e.pointerType === 'mouse') show(e);
  });
}
