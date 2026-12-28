// The white mark in the menu slides from the page you came from to the page you are on.
// Every page calls slideMenu() right after its menu. It waits until the page is ready, so it looks the same every time.

function slideMenu() {
  const menu = document.querySelector('nav');
  const links = [...menu.querySelectorAll('a')];
  const here = links.findIndex(link => link.getAttribute('aria-current'));

  // Which page did we come from? The browser may refuse to remember it, and then nothing slides
  let from = -1;
  try {
    from = Number(sessionStorage.getItem('page') ?? -1);
    sessionStorage.setItem('page', here);
  } catch {}
  // Swiped to this page (swipe.js)? Then it slides in from that side (base.css)
  let side = null;
  try {
    side = sessionStorage.getItem('swipe');
    sessionStorage.removeItem('swipe');
  } catch {}
  const root = document.documentElement;
  if (side) root.dataset.swiped = side;
  else delete root.dataset.swiped;

  if (from < 0 || from === here || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const last = links[from];
  const now = links[here];
  const placeOf = link => ({ left: link.offsetLeft + 'px', width: link.offsetWidth + 'px' });

  // Begin at the last page
  const mark = document.createElement('i');
  Object.assign(mark.style, placeOf(last));
  menu.append(mark);
  menu.classList.add('moving');
  last.classList.add('left');

  function slide() {
    const how = { duration: 420, easing: 'cubic-bezier(.3, .1, .2, 1)', fill: 'forwards' };
    Object.assign(mark.style, placeOf(last)); // the font may have arrived since
    now.animate({ color: ['#fff', '#15212e'] }, how);
    last.animate({ color: ['#15212e', '#fff'] }, how);

    const way = now.offsetLeft - last.offsetLeft;
    const stretch = now.offsetWidth / last.offsetWidth;
    const move = [{ transform: 'none' }, { transform: `translateX(${way}px) scaleX(${stretch})` }];
    mark.animate(move, how).finished.then(() => {
      menu.classList.remove('moving');
      last.classList.remove('left');
      mark.remove();
      for (const link of [last, now]) link.getAnimations().forEach(animation => animation.cancel());
    });
  }

  // Wait for the page and the font, but never more than 700 ms, and then for two frames
  const pageReady =
    document.readyState === 'loading'
      ? new Promise(done => addEventListener('DOMContentLoaded', done))
      : Promise.resolve();
  const longEnough = new Promise(done => setTimeout(done, 700));
  Promise.race([pageReady.then(() => document.fonts.ready), longEnough]).then(() =>
    requestAnimationFrame(() => requestAnimationFrame(slide)),
  );
}

// Back and forward: the browser shows the page as it was, so slide again
addEventListener('pageshow', e => {
  if (e.persisted) slideMenu();
});
