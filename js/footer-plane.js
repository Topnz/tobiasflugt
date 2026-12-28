// The little plane in the footer: in from the left, calmly over the drawings with a few loops, out to the right, and again.
// Without this script, or if you prefer less motion, it hangs still in the air.

{
  // The route: where across the page, how high above the ground, and the size of the loop, if there is one.
  // Uneven on purpose, with wide turns: it should fly like an airliner, not a fighter
  const wideRoute = [
    [0.06, 36],
    [0.17, 48, 19],
    [0.27, 31],
    [0.355, 60],
    [0.47, 58, 25],
    [0.575, 42],
    [0.665, 76],
    [0.74, 38],
    [0.85, 50, 21],
    [0.94, 34],
  ];
  const middleRoute = [
    [0.19, 48, 19],
    [0.37, 40],
    [0.54, 58, 24],
    [0.7, 46],
    [0.86, 50, 20],
  ];
  const smallRoute = [
    [0.24, 48, 18],
    [0.49, 45],
    [0.75, 54, 22],
  ];

  const land = document.querySelector('.land');
  const plane = land.querySelector('.lander');
  const lessMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let width;

  function fly() {
    plane.getAnimations().forEach(animation => animation.cancel());
    land.classList.toggle('flying', !lessMotion.matches);
    if (lessMotion.matches) return;

    const { curve, loop, gate } = flight;
    const ground = land.clientHeight;
    const route = width < 700 ? smallRoute : width < 1100 ? middleRoute : wideRoute;

    let path = `M-50 ${ground - 52}`;
    let points = [{ x: -50, y: ground - 52 }];
    for (const [part, up, r] of route) {
      const x = part * width;
      const y = ground - up - 8;
      if (r) {
        path += curve([...points, gate(x, y, r, 1, -1)]) + loop(x, y, r);
        points = [gate(x, y, r, 1, 1)];
      } else points.push({ x, y }); // just a climb or a dip
    }
    // It ends well outside the page, which gives a little break before the next round
    path += curve([...points, { x: width + 190, y: ground - 66 }]);

    // The same speed on all screens, so a longer route takes longer
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    line.setAttribute('d', path);
    plane.style.offsetPath = `path("${path}")`;
    plane.animate({ offsetDistance: ['0%', '100%'] }, { duration: line.getTotalLength() * 14, iterations: Infinity });
  }

  new ResizeObserver(() => {
    if (width === land.clientWidth) return;
    width = land.clientWidth;
    fly();
  }).observe(land);
  lessMotion.addEventListener('change', fly);
}
