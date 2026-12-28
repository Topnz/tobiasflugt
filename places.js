// The front page changes what Tobias is looking at, by itself until you press a button. The name and the rocks stay where they are
{
  const row = document.querySelector('.places'), buttons = [...row.children], name = document.querySelector('h1');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, wait = time => new Promise(done => setTimeout(done, still ? 0 : time));
  let wanted = 'nuuk', timer, changing = false;

  // The yellow mark slides to the pressed button, like the one in the menu
  const mark = document.createElement('i');
  function press(place, slide) {
    const button = buttons.find(one => one.dataset.place === place);
    for (const one of buttons) one.setAttribute('aria-pressed', one === button);
    row.classList.toggle('sliding', slide);
    Object.assign(mark.style, { left: button.offsetLeft + 'px', top: button.offsetTop + 'px', width: button.offsetWidth + 'px', height: button.offsetHeight + 'px' });
  }
  const pressed = () => buttons.find(one => one.getAttribute('aria-pressed') === 'true').dataset.place;

  // The new view is fetched first, so it never fades in half finished
  const fetched = view => Promise.all([getComputedStyle(view).backgroundImage, getComputedStyle(view).maskImage].map(css => {
    const url = /url\("(.+?)"\)/.exec(css ?? '');
    if (!url) return;
    return new Promise(done => {
      const picture = new Image();
      picture.onload = picture.onerror = done;
      picture.src = url[1];
    });
  }));

  async function look(place, calmly, byItself) {
    if (place === wanted) return;
    wanted = place;
    if (!byItself) press(place, calmly);
    changing ||= calmly;
    try { sessionStorage.setItem('place', place); } catch {}

    const old = [...document.querySelectorAll('.view')], [back, ridge] = old.filter(view => !view.classList.contains('away')).slice(-2);
    const fresh = [back, ridge].map((view, n) => {
      const next = document.createElement('div');
      next.className = `view ${n ? 'ridge ' : ''}${place} away`;
      return next;
    });
    name.before(fresh[0]);
    document.querySelector('main').append(fresh[1]);
    if (calmly) {
      if (byItself) await fetched(fresh[1]);
      if (wanted === place) {
        name.classList.add('down');
        press(place, true);
      }
      await Promise.all([fetched(fresh[1]), wait(560)]);
    }
    if (wanted !== place) return fresh.forEach(view => view.remove()); // another button was pressed meanwhile

    const sky = getComputedStyle(fresh[0]).getPropertyValue('--sky').trim();
    document.documentElement.style.setProperty('--behind', sky);
    document.querySelector('meta[name="theme-color"]').content = sky;
    if (!calmly) old.forEach(view => view.remove());
    fresh[0].offsetWidth; // start from invisible
    if (!calmly) fresh.forEach(view => view.style.transition = 'none');
    fresh.forEach(view => view.classList.remove('away'));
    for (const view of old) {
      if (view.classList.contains('ridge')) view.classList.add('away');
      setTimeout(() => view.remove(), 800);
    }
    if (!calmly) return;
    await wait(720); // not before the new ridge can hide the name
    if (wanted === place) name.classList.remove('down');
  }

  function next() {
    if (document.hidden || row.matches(':hover, :focus-within')) return;
    look(buttons[(buttons.findIndex(button => button.dataset.place === wanted) + 1) % buttons.length].dataset.place, true, true);
  }

  row.hidden = false;
  row.prepend(mark);
  row.addEventListener('click', e => {
    const place = e.target.dataset.place;
    if (!place) return;
    clearInterval(timer); // your own choice stays
    look(place, true);
  });
  try { // the same view when you come back from another page
    const last = sessionStorage.getItem('place');
    if (buttons.some(button => button.dataset.place === last)) look(last, false);
  } catch {}
  Promise.race([fetched(document.querySelector('.ridge')), wait(4000)]).then(() => requestAnimationFrame(() => { if (!changing) name.classList.remove('down'); }));
  const sizes = new ResizeObserver(() => press(pressed(), false)); // the font arrives, or the window changes
  for (const button of [row, ...buttons]) sizes.observe(button);
  if (!still && !navigator.connection?.saveData) timer = setInterval(next, 8000);
}
