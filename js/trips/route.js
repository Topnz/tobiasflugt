// Plans the plane's route down the travel page: through every drawing, and with loops between them.

{
  // The same "random" numbers every time, so the route does not change when the window does
  const chance = n => {
    const x = Math.sin(n * 127.1) * 43758.5453;
    return x - Math.floor(x);
  };
  const between = (n, a, b) => a + (b - a) * chance(n);

  const besideEachOther = (a, b) => a && b && Math.abs(a.y - b.y) < 8;

  // Where each trip's drawing is on the page. y is the ground the drawing stands on
  function findStops(trips, home) {
    return trips.map(trip => {
      const art = trip.querySelector('.draw svg');
      const box = art.getBoundingClientRect();
      return {
        trip,
        art,
        label: trip.querySelector('.draw p'),
        x: box.left - home.left,
        y: box.top - home.top + box.height * 0.9,
        w: box.width,
        h: box.height,
        top: trip.getBoundingClientRect().top - home.top,
        words: trip.querySelector('.words').getBoundingClientRect().top - home.top,
      };
    });
  }

  // A path begins at the right end of the drawing it leaves
  const leave = stop => `M${stop.x + stop.w} ${stop.y}`;

  // Away from a drawing: lift off, and a loop if there is room for it.
  // room: how far there is to go. part: where in the room the loop is.
  // Gives the path so far, and the points to go on from
  function takeOff(stop, room, part) {
    const { curve, loop, gate } = flight;
    const start = { x: stop.x + stop.w, y: stop.y, dx: Math.min(room * 0.16, 70), dy: 0 };
    const r = Math.min(stop.h * 0.31, room * 0.125, 36);
    if (r < 9) return ['', [start]];

    const x = start.x + room * part;
    const y = stop.y - r * 1.3;
    const soft = room > 250 ? 1.9 : 1;
    return [curve([start, gate(x, y, r, 1, -1, soft)]) + loop(x, y, r), [gate(x, y, r, 1, 1, soft)]];
  }

  // To the trip beside this one
  function across(last, stop, i) {
    const room = stop.x - last.x - last.w;
    const [path, points] = takeOff(last, room, between(i, 0.42, 0.56));
    return (
      leave(last) + path + flight.curve([...points, { x: stop.x, y: stop.y, dx: Math.min(room * 0.16, 70), dy: 0 }])
    );
  }

  // To the next row: round the corner in a wide turn, down across the picture with a loop, and in from the left
  function down(last, stop, nextStop, i, wide, tall, edge) {
    const { curve, loop, gate } = flight;
    const low = (besideEachOther(nextStop, stop) ? Math.min(stop.words, nextStop.words) : stop.words) - 26;
    const high = Math.min(stop.top + Math.min(70, tall * 0.08), low - 50); // the plane stays between high and low
    const deep = low - high;
    const left = edge * 0.4;
    const right = wide - Math.max(10, edge * 0.42);

    // The first trip has no drawing to leave, so the plane comes in from the right
    let path = `M${wide + 40} ${high}`;
    let points = [{ x: wide + 40, y: high }];
    if (last) {
      const [start, from] = takeOff(last, wide - last.x - last.w, between(i, 0.36, 0.5));
      path = leave(last) + start;
      points = [...from, { x: right, y: last.y + (high - last.y) * 0.52, dx: 0, dy: (high - last.y) * 0.34 }];
    }

    // The loop in the middle of the picture, or just a point to pass if there is no room
    const x = wide * between(i + 40, 0.42, 0.62);
    const y = high + deep * between(i + 9, 0.52, 0.68);
    const r = Math.min(deep * 0.23, wide * 0.075, 80);
    const soft = wide < 700 ? 1.2 : 1.7;
    points.push({ x: x + (wide - x) * between(i + 20, 0.5, 0.62), y: high + deep * between(i + 30, 0.2, 0.42) });
    if (r > 15) {
      path += curve([...points, gate(x, y, r, -1, -1, soft)]) + loop(x, y, r, -1);
      points = [gate(x, y, r, -1, 1, soft)];
    } else points.push({ x, y: high + deep * 0.6 });

    if (wide >= 700) points.push({ x: wide * between(i + 50, 0.2, 0.28), y: high + deep * between(i + 70, 0.2, 0.45) });
    points.push(
      { x: left, y: low + 30, dx: 0, dy: Math.min(70, (stop.y - low) * 0.2) },
      { x: left * 1.45, y: low + (stop.y - low) * 0.5 }, // a little sway on the way down
      { x: left, y: stop.y - 62, dx: 0, dy: 34 },
      { x: stop.x, y: stop.y, dx: (stop.x - left) * 0.8, dy: 0 },
    );
    return path + curve(points);
  }

  // The whole route in order: { path } through the air, and { stop } along the ground of a drawing.
  // home: the box of the page's main part. tall: the height of the window
  flight.planRoute = (trips, home, tall) => {
    const wide = home.width;
    const stops = findStops(trips, home);
    const edge = stops[0].x;
    const route = [];

    stops.forEach((stop, i) => {
      const last = stops[i - 1];
      const path = besideEachOther(last, stop)
        ? across(last, stop, i)
        : down(last, stop, stops[i + 1], i, wide, tall, edge);
      route.push({ path }, { stop });
    });

    // Out of the page at the end
    const end = stops.at(-1);
    const [path, points] = takeOff(end, wide - end.x - end.w, 0.46);
    const out = flight.curve([...points, { x: wide + 60, y: end.y - 34 }]);
    route.push({ path: leave(end) + path + out });
    return route;
  };
}
