// The browser tab follows the flight: the plane in the icon turns, and the title says where we are.

{
  const icon = document.querySelector('link[rel=icon][type="image/svg+xml"]');
  const title = document.title;
  let drawing; // the icon as text
  let turned = 0;
  let waiting;

  fetch(icon.href)
    .then(response => response.text())
    .then(text => {
      drawing = text;
    })
    .catch(() => {}); // then the icon just stands still

  // turn: the plane's direction. trip: the last trip it has reached, if any
  flight.showInTab = (turn, trip) => {
    if (waiting) return;
    waiting = setTimeout(() => {
      waiting = 0;
    }, 150); // browsers redraw the tab slowly

    const text = selector => trip.querySelector(selector).textContent;
    const name = trip && scrollY > 200 ? `${text('h2')}, ${text('.when').toLowerCase()}` : title;
    if (document.title !== name) document.title = name;

    const eighths = Math.round((turn / Math.PI) * 4) * 45;
    if (!drawing || eighths === turned) return;
    turned = eighths;
    icon.href = 'data:image/svg+xml,' + encodeURIComponent(drawing.replace('rotate(-45', `rotate(${eighths}`));
  };
}
