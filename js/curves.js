// The shapes a plane flies in. Used by the plane in the footer and by the one on the travel page.
// They give pieces of an SVG path. A point is { x, y }, and may have a direction { dx, dy }.

const flight = {
  // A soft curve through all the points
  curve(points) {
    // The direction in a point: its own, or along the line between the points beside it
    const direction = (point, before = point, after = point) =>
      point.dx === undefined ? [(after.x - before.x) / 6, (after.y - before.y) / 6] : [point.dx, point.dy];

    return points
      .slice(1)
      .map((b, i) => {
        const a = points[i];
        const [ax, ay] = direction(a, points[i - 1], b);
        const [bx, by] = direction(b, a, points[i + 2]);
        return `C${a.x + ax} ${a.y + ay} ${b.x - bx} ${b.y - by} ${b.x} ${b.y}`;
      })
      .join('');
  },

  // A wide loop with the radius r, entered on the way up and left on the way down. way: 1 flies right, -1 flies left
  loop(x, y, r, way = 1) {
    const quarters = [
      [-0.7, 0.1, 1.05, -0.4, 1.05, -1.2],
      [1.05, -1.85, 0.55, -2.2, 0, -2.2],
      [-0.55, -2.2, -1.05, -1.85, -1.05, -1.2],
      [-1.05, -0.4, 0.7, 0.1, 1.7, 0.55],
    ];
    return quarters
      .map(numbers => 'C' + numbers.map((v, n) => (n % 2 ? y + v * r : x + way * v * r)).join(' '))
      .join('');
  },

  // The point where a loop begins (side -1) or ends (side 1), and the direction there.
  // soft: how long before and after the loop the plane starts to turn
  gate(x, y, r, way, side, soft = 1) {
    return { x: x + side * way * 1.7 * r, y: y + 0.55 * r, dx: way * r * soft, dy: side * 0.45 * r * soft };
  },
};
