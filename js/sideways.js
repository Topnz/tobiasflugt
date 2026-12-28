// Is the finger on its way to the side, or up and down? It is decided once, after the first few pixels, and then it stays so.
// Safari on iPhones needs this: it takes a swipe back and scrolls as soon as the finger also moves a little up or down.
// swipe.js (from page to page) and tree/camera.js (from limb to limb) both ask here.

let sideways = null; // null: not decided yet

{
  let begin = null;

  const start = (x, y) => {
    begin = { x, y };
    sideways = null;
  };
  // Before Safari decides for itself, at about 10 pixels. A slanting swipe is still a swipe
  const decide = (x, y) => {
    if (!begin || sideways !== null) return;
    const [across, along] = [Math.abs(x - begin.x), Math.abs(y - begin.y)];
    if (Math.max(across, along) >= 6) sideways = across > along * 0.7;
  };

  addEventListener('pointerdown', e => e.isPrimary && start(e.clientX, e.clientY), true);
  addEventListener('pointermove', e => e.isPrimary && decide(e.clientX, e.clientY), true);

  // passive: false, or the browser would not listen when we say that it must not scroll
  addEventListener(
    'touchmove',
    e => {
      if (e.touches.length > 1 || visualViewport?.scale > 1.01) return; // two fingers zoom, and then one finger moves the page
      decide(e.touches[0].clientX, e.touches[0].clientY);
      if (sideways && e.cancelable) e.preventDefault();
    },
    { passive: false },
  );
}
