// Shows the name of the country under the mouse, or the one you tap.

{
  const map = document.querySelector('.map');
  const label = map.querySelector('.name');
  let lit; // the country that is lit up now

  // The names are written in the map as <title>. They are taken out here, or the browser would show them too
  const lands = [...map.querySelectorAll('#world title')].reverse().map(title => {
    const land = { shape: title.parentNode, name: title.textContent };
    title.remove();
    return land;
  });

  function landAt(e) {
    const land = lands.find(({ shape }) => shape === e.target);
    const svg = e.target.closest('.map svg');
    if (land || !svg) return land;

    // Small islands, and the second map on phones: find it from the place on the map
    const at = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse());
    const isSmallAndNear = ({ shape }) => {
      const box = shape.getBBox();
      const away = Math.hypot(box.x + box.width / 2 - at.x, box.y + box.height / 2 - at.y);
      return box.width < 14 && box.height < 14 && away < 9;
    };
    return lands.find(({ shape }) => shape.isPointInFill(at)) || lands.find(isSmallAndNear);
  }

  function show(e) {
    const land = landAt(e);
    if (lit !== land?.shape) {
      lit?.classList.remove('on');
      lit = land?.shape;
      lit?.classList.add('on');
    }
    label.hidden = !land;
    if (!land) return;

    // Just above the mouse, but never outside the page
    label.textContent = land.name;
    const box = map.getBoundingClientRect();
    const half = label.offsetWidth / 2 + 8;
    label.style.left = Math.min(Math.max(e.clientX - box.left, half), box.width - half) + 'px';
    label.style.top = e.clientY - box.top + 'px';
  }

  map.addEventListener('pointermove', show);
  map.addEventListener('pointerdown', show);
  map.addEventListener('pointerleave', e => {
    if (e.pointerType === 'mouse') show(e);
  });
}
