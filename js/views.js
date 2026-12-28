// The front page changes what Tobias is looking at, by itself until you press a button.
// The name dives behind the mountains, the view changes, and the name comes up again in the same place.
// The places themselves are in views.css.

{
  const EVERY = 8000; // from one view to the next
  const DIVE = 560; // the name on its way down
  const FADE = 720; // from one photo to the other

  const row = document.querySelector('.places');
  const buttons = [...row.children];
  const name = document.querySelector('h1');
  const lessMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wait = time => new Promise(done => setTimeout(done, lessMotion ? 0 : time));

  let wanted = 'nuuk'; // the view that is shown, or on its way
  let changing = false; // has the view been changed at all?
  let timer;

  // ---- The buttons ----

  // The white mark slides to the pressed button, like the one in the menu
  const mark = document.createElement('i');

  function press(place, slide) {
    const button = buttons.find(one => one.dataset.place === place);
    for (const one of buttons) one.setAttribute('aria-pressed', one === button);
    row.classList.toggle('sliding', slide);
    Object.assign(mark.style, {
      left: button.offsetLeft + 'px',
      top: button.offsetTop + 'px',
      width: button.offsetWidth + 'px',
      height: button.offsetHeight + 'px',
    });
  }

  const pressed = () => buttons.find(one => one.getAttribute('aria-pressed') === 'true').dataset.place;

  // ---- The views ----

  // Done when both the photo and the shape of its ridge are here, so a view never fades in half finished
  function fetched(view) {
    const style = getComputedStyle(view);
    return Promise.all(
      [style.backgroundImage, style.maskImage].map(css => {
        const url = /url\("(.+?)"\)/.exec(css ?? '');
        if (!url) return;
        return new Promise(done => {
          const picture = new Image();
          picture.onload = picture.onerror = done;
          picture.src = url[1];
        });
      }),
    );
  }

  // The view behind the name and its ridge in front of the name, both invisible at first
  function add(place) {
    const [back, ridge] = ['view', 'view ridge'].map(kind => {
      const view = document.createElement('div');
      view.className = `${kind} ${place} away`;
      return view;
    });
    name.before(back);
    document.querySelector('main').append(ridge);
    return [back, ridge];
  }

  // calmly: with the whole animation. byItself: nobody pressed a button, so fetch the photo before anything moves
  async function look(place, calmly, byItself) {
    if (place === wanted) return;
    wanted = place;
    if (!byItself) press(place, calmly);
    changing ||= calmly;
    try {
      sessionStorage.setItem('place', place);
    } catch {}

    const old = [...document.querySelectorAll('.view')];
    const fresh = add(place);

    if (calmly) {
      if (byItself) await fetched(fresh[1]);
      if (wanted === place) {
        name.classList.add('down');
        press(place, true);
      }
      await Promise.all([fetched(fresh[1]), wait(DIVE)]);
    }
    if (wanted !== place) return fresh.forEach(view => view.remove()); // another button was pressed meanwhile

    // The colour behind the page follows the sky
    const sky = getComputedStyle(fresh[0]).getPropertyValue('--sky').trim();
    document.documentElement.style.setProperty('--behind', sky);
    document.querySelector('meta[name="theme-color"]').content = sky;

    // From the old view to the new one
    if (!calmly) old.forEach(view => view.remove());
    fresh[0].offsetWidth; // makes the browser start from invisible
    if (!calmly) fresh.forEach(view => (view.style.transition = 'none'));
    fresh.forEach(view => view.classList.remove('away'));
    for (const view of old) {
      if (view.classList.contains('ridge')) view.classList.add('away');
      setTimeout(() => view.remove(), 800);
    }

    if (!calmly) return;
    await wait(FADE); // not before the new ridge can hide the name
    if (wanted === place) name.classList.remove('down');
  }

  function next() {
    if (document.hidden || row.matches(':hover, :focus-within')) return;
    const now = buttons.findIndex(button => button.dataset.place === wanted);
    look(buttons[(now + 1) % buttons.length].dataset.place, true, true);
  }

  // ---- Start ----

  row.hidden = false; // the buttons do nothing without this script
  row.prepend(mark);
  row.addEventListener('click', e => {
    const place = e.target.dataset.place;
    if (!place) return;
    clearInterval(timer); // your own choice stays
    look(place, true);
  });

  // The same view as last time when you come back from another page
  try {
    const last = sessionStorage.getItem('place');
    if (buttons.some(button => button.dataset.place === last)) look(last, false);
  } catch {}

  // The name comes up when the first view is here, or after 4 seconds on a slow connection
  Promise.race([fetched(document.querySelector('.ridge')), wait(4000)]).then(() =>
    requestAnimationFrame(() => {
      if (!changing) name.classList.remove('down');
    }),
  );

  // Keep the mark in place when the font arrives or the window changes
  const sizes = new ResizeObserver(() => press(pressed(), false));
  for (const element of [row, ...buttons]) sizes.observe(element);

  if (!lessMotion && !navigator.connection?.saveData) timer = setInterval(next, EVERY);
}
