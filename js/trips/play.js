// The play button: it rolls slowly down through the trips, until you take over yourself.

{
  const button = document.createElement('button');
  button.className = 'play';
  button.type = 'button';
  document.querySelector('.trips main').append(button);

  let playing = false;
  let place = 0; // where on the page, more exact than the browser's own number
  let pace = 0; // pixels a second
  let lastFrame = 0;
  let awake;

  const atEnd = () => scrollY > document.documentElement.scrollHeight - innerHeight - 4;

  function show() {
    const [name, shape] = playing
      ? ['Pause', 'M7 5v14M17 5v14']
      : atEnd()
        ? [say('Tag turen igen'), 'M5 12a7 7 0 1 0 2-5M7 3v4h4']
        : [say('Afspil turen'), 'M7 5l12 7-12 7z'];
    if (button.title === name) return;
    button.title = name;
    button.classList.toggle('playing', playing);
    button.innerHTML = `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${shape}"/></svg><span>${name}</span>`;
  }

  function roll(now) {
    if (!playing) return;
    const time = Math.min((now - lastFrame) / 1000, 0.05);
    lastFrame = now;

    // Slower where the plane has a long way to go
    const planePerPixel = (flight.wayAt(place + 30) - flight.wayAt(place)) / 30;
    const full = Math.min(Math.max(innerHeight * 0.12, 70), 120, 330 / planePerPixel);
    pace += (full - pace) * Math.min(time * 1.2, 1); // a soft start
    place += pace * time;
    scrollTo({ top: place, behavior: 'instant' });

    if (atEnd()) stop();
    else requestAnimationFrame(roll);
  }

  function start() {
    if (atEnd()) scrollTo({ top: 0, behavior: 'instant' });
    playing = true;
    place = scrollY;
    pace = 0;
    lastFrame = performance.now();
    awake = navigator.wakeLock?.request('screen').catch(() => {}); // so a phone does not go dark on the way
    show();
    requestAnimationFrame(roll);
  }

  function stop() {
    if (!playing) return;
    playing = false;
    awake?.then(lock => lock?.release());
    show();
  }

  button.addEventListener('click', () => (playing ? stop() : start()));

  // You take over by scrolling, touching or pressing a key, but the button must still work with the keyboard
  for (const type of ['wheel', 'touchmove', 'pointerdown', 'keydown'])
    addEventListener(
      type,
      e => {
        const onButton = button.contains(e.target);
        const scrolls = type === 'wheel' || e.key?.startsWith('Arrow') || e.key?.startsWith('Page');
        if (!onButton || scrolls) stop();
      },
      { passive: true },
    );

  addEventListener('scroll', show, { passive: true });
  show();
}
