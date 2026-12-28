// On a touch screen a finger to the side goes to the next page in the menu, or the one before.
// The page follows the finger a little. Let go, and the next page slides in (base.css), or this one slides back.
// Where a finger to the side already means something, it still does: the limbs in "Om mig", and the map when it is zoomed.

{
  const links = [...document.querySelectorAll('nav a')];
  const here = links.findIndex(link => link.getAttribute('aria-current'));
  const parts = [...document.querySelectorAll('main, body > footer')];
  const lessMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const EDGE = 24; // the phone's own swipe back begins at the edge
  let swipe = null;
  let leaving = false;

  // The finger goes left to the page on the right. The pages go in a ring: after the last comes the first
  const pageAt = way => links[(here - Math.sign(way) + links.length) % links.length];
  const move = x => parts.forEach(part => (part.style.translate = x ? x + 'px' : ''));

  const taken = element => {
    if (document.body.matches('.climbing, .flying') || visualViewport?.scale > 1.01) return true;
    for (; element; element = element.parentElement) if (getComputedStyle(element).touchAction === 'none') return true;
  };

  addEventListener('pointerdown', e => {
    if (swipe) return slideBack(); // two fingers want something else
    if (e.pointerType !== 'touch' || !e.isPrimary || leaving || here < 0) return;
    if (e.clientX < EDGE || e.clientX > innerWidth - EDGE || taken(e.target)) return;
    swipe = { id: e.pointerId, x: e.clientX, way: 0, speed: 0, last: e, going: false };
  });

  addEventListener('pointermove', e => {
    if (e.pointerId !== swipe?.id) return;
    if (!swipe.going) {
      const way = e.clientX - swipe.x;
      if (!sideways || Math.abs(way) < 10) return;
      Object.assign(swipe, { going: true, x: swipe.x + 10 * Math.sign(way) }); // from here, so nothing jumps
      fetch(pageAt(way).href).catch(() => {}); // so it is here when you let go
      document.documentElement.classList.add('swiping');
    }
    const time = e.timeStamp - swipe.last.timeStamp;
    if (time > 0) swipe.speed = 0.6 * ((e.clientX - swipe.last.clientX) / time) + 0.4 * swipe.speed;
    swipe.last = e;
    swipe.way = e.clientX - swipe.x;
    if (!lessMotion.matches) move(swipe.way * 0.5);
  });

  // If the phone takes the finger away in the middle, it counts as letting go
  for (const type of ['pointerup', 'pointercancel']) addEventListener(type, letGo);
  function letGo(e) {
    if (e.pointerId !== swipe?.id) return;
    const { way, speed } = swipe;
    const onward = speed * Math.sign(way); // towards the next page, or back again
    const enough = (Math.abs(way) > 20 && onward > 0.25) || (Math.abs(way) > innerWidth * 0.18 && onward > -0.2);
    if (!enough) return slideBack();
    swipe = null;
    leaving = true;
    try {
      sessionStorage.setItem('swipe', way < 0 ? 'next' : 'last'); // read by menu.js on the next page
    } catch {}
    location.href = pageAt(way).href;
  }

  function slideBack() {
    swipe = null;
    for (const part of parts) {
      const from = part.style.translate;
      if (from) part.animate({ translate: [from, '0px'] }, { duration: 260, easing: 'cubic-bezier(0.2, 0.7, 0.3, 1)' });
    }
    move(0);
  }

  // Back again with the browser's own button: the page must not still be to the side
  addEventListener('pageshow', e => {
    if (!e.persisted) return;
    leaving = false;
    move(0);
  });
}
