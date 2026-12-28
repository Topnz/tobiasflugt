// Draws the tree as you see it from outside: a trunk, and a crown so full of leaves that you cannot see what is in it.
// It is one picture on a canvas, so the camera can fly through it without redrawing thousands of leaves.
// To change its shape, move the clumps. They are measured in a square of 1000 x 1000.

const outside = {
  // Clumps of leaves from the back to the front: x, y, size
  clumps: [
    [500, 330, 250], [330, 400, 190], [680, 400, 190], [500, 480, 200],
    [250, 560, 135], [755, 565, 130], [400, 590, 135], [610, 595, 135],
    [165, 470, 125], [840, 470, 122], [505, 570, 120],
    [205, 335, 130], [800, 330, 130], [320, 215, 135], [685, 205, 135], [505, 140, 130],
    [330, 480, 130], [680, 480, 128], [420, 330, 140], [600, 340, 135], [500, 440, 120],
    [270, 400, 105], [745, 390, 100], [400, 200, 105], [590, 190, 95],
  ],
  greens: ['#1f5a3d', '#2a6b43', '#3a7f49', '#4f9150', '#6fae4c', '#8cc067', '#a9cf6a', '#c3dd84'],

  draw(canvas, side) {
    const sharp = Math.min(devicePixelRatio || 1, 2) * 1.25; // a little extra for the start of the flight
    canvas.width = canvas.height = Math.round(side * sharp);
    const pen = canvas.getContext('2d');
    pen.scale(canvas.width / 1000, canvas.width / 1000);

    let seed = 11;
    const chance = (from = 0, to = 1) => {
      seed = (seed * 16807) % 2147483647;
      return from + (seed / 2147483647) * (to - from);
    };

    // The ground
    pen.fillStyle = '#3f7a45';
    pen.beginPath();
    pen.ellipse(500, 968, 330, 24, 0, 0, 7);
    pen.fill();

    // The trunk and the boughs that disappear into the leaves
    const wood = new Path2D(
      `M400 972C446 960 462 925 464 850C465 780 440 735 330 640L365 610C440 660 478 690 492 720L488 600H524L522 715
       C540 680 580 650 645 605L678 636C575 725 540 780 540 850C541 925 556 960 604 972C570 976 545 974 528 966C510 976 484 976 468 966C450 975 425 976 400 972Z`,
    );
    pen.fillStyle = '#8cc067';
    pen.fill(wood);
    pen.save(); // the side away from the light
    pen.clip(wood);
    pen.fillStyle = 'rgb(20 70 50 / 0.28)';
    pen.fill(new Path2D('M512 1000C520 900 505 800 520 700L700 560V1000Z'));
    pen.restore();

    // The leaves. The light comes from the upper left
    const leaf = new Path2D('M0 0C-11-8-10-21 0-30C10-21 11-8 0 0Z');
    this.clumps.forEach(([x, y, r], n) => {
      const front = n / this.clumps.length;
      pen.fillStyle = this.greens[front < 0.4 ? 0 : 1];
      pen.beginPath();
      pen.arc(x, y, r * 0.9, 0, 7);
      pen.fill();

      const many = Math.round((r * r) / 85);
      for (let i = 0; i < many; i++) {
        const angle = chance(0, 2 * Math.PI);
        const far = Math.sqrt(chance(0, 1.08));
        const [dx, dy] = [Math.cos(angle) * far, Math.sin(angle) * far];
        // Lit by where the leaf is in its clump, and where the clump is in the tree
        const light = 0.42 - dx * 0.2 - dy * 0.34 + (430 - y) / 1500 + (500 - x) / 3200 + front * 0.12 + chance(-0.13, 0.13);
        const shade = Math.max(0, Math.min(7, Math.floor(light * 8)));
        pen.save();
        pen.translate(x + dx * r, y + dy * r);
        pen.rotate(Math.atan2(dx, -dy) * 0.75 + chance(-0.7, 0.7));
        const size = chance(0.75, 1.2);
        pen.scale(size, size);
        pen.fillStyle = this.greens[shade];
        pen.fill(leaf);
        pen.restore();
      }
    });
  },
};
