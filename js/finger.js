// What the finger on the screen is doing, for swipe.js (from page to page) and tree/camera.js (from limb to limb).
// Is it on its way to the side, or up and down? It is decided once, after the first few pixels, and then it stays so.
// Safari on iPhones needs this: it takes a swipe back and scrolls as soon as the finger also moves a little up or down.

const finger = {
  sideways: null, // null: not decided yet
  speed: 0, // to the side, in pixels a millisecond. Below 0 is to the left
};

{
  let begin = null;
  let last = null;

  // Before Safari decides for itself, at about 10 pixels. A slanting swipe is still a swipe
  const decide = (x, y) => {
    if (!begin || finger.sideways !== null) return;
    const [across, along] = [Math.abs(x - begin.x), Math.abs(y - begin.y)];
    if (Math.max(across, along) >= 6) finger.sideways = across > along * 0.7;
  };

  // true: before the scripts that ask
  addEventListener(
    'pointerdown',
    e => {
      if (!e.isPrimary) return;
      begin = { x: e.clientX, y: e.clientY };
      last = e;
      Object.assign(finger, { sideways: null, speed: 0 });
    },
    true,
  );
  addEventListener(
    'pointermove',
    e => {
      if (!e.isPrimary || !last) return;
      decide(e.clientX, e.clientY);
      const time = e.timeStamp - last.timeStamp;
      if (time > 0) finger.speed = 0.6 * ((e.clientX - last.clientX) / time) + 0.4 * finger.speed;
      last = e;
    },
    true,
  );

  // passive: false, or the browser would not listen when we say that it must not scroll
  addEventListener(
    'touchmove',
    e => {
      if (e.touches.length > 1 || visualViewport?.scale > 1.01) return; // two fingers zoom, and then one finger moves the page
      decide(e.touches[0].clientX, e.touches[0].clientY);
      if (finger.sideways && e.cancelable) e.preventDefault();
    },
    { passive: false },
  );
}
