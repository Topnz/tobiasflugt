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

  const pageAt = way => links[here - Math.sign(way)]; // the finger goes left to the page on the right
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
      if (Math.abs(way) < 10) return;
      Object.assign(swipe, { going: true, x: e.clientX, last: e }); // from here, so nothing jumps
      const next = pageAt(way);
      if (next) fetch(next.href).catch(() => {}); // so it is here when you let go
      document.documentElement.classList.add('swiping');
      return;
    }
    const time = e.timeStamp - swipe.last.timeStamp;
    if (time > 0) swipe.speed = 0.6 * ((e.clientX - swipe.last.clientX) / time) + 0.4 * swipe.speed;
    swipe.last = e;
    swipe.way = e.clientX - swipe.x;
    if (!lessMotion.matches) move(swipe.way * (pageAt(swipe.way) ? 0.5 : 0.15)); // it holds back when there is no page there
  });

  addEventListener('pointerup', e => {
    if (e.pointerId !== swipe?.id) return;
    const { way, speed } = swipe;
    const next = way && pageAt(way);
    const onward = speed * Math.sign(way); // towards the next page, or back again
    const enough = (Math.abs(way) > 30 && onward > 0.3) || (Math.abs(way) > innerWidth * 0.3 && onward > -0.2);
    if (!next || !enough) return slideBack();
    swipe = null;
    leaving = true;
    try {
      sessionStorage.setItem('swipe', way < 0 ? 'next' : 'last'); // read by menu.js on the next page
    } catch {}
    location.href = next.href;
  });
  addEventListener('pointercancel', e => {
    if (e.pointerId === swipe?.id) slideBack();
  });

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
