// Paints the whole beanstalk on a canvas while you see it from afar.
// The drawing itself is an SVG (draw.js), but a phone cannot redraw that many times a second, and then the leaves,
// which are part of the page, come before the wood they sit on. A canvas is fast enough. Up close you see the SVG.
// The SVG is read into nodes, and grow.js changes them: show, turn, wide, tall, dx, dy, top and drawn.

tree.painter = (stage, world) => {
  const canvas = document.createElement('canvas');
  canvas.className = 'paint';
  canvas.setAttribute('aria-hidden', 'true');
  stage.insertBefore(canvas, world);
  const ctx = canvas.getContext('2d');

  let nodes = [];
  let byElement = new Map();
  let camera; // where the canvas is, and how large everything is on it

  // ---- From SVG to nodes ----

  function read(element, looks) {
    if (element.matches('.near')) return null; // only seen up close
    const node = { element, show: 1, turn: 0, wide: 1, tall: 1, dx: 0, dy: 0, top: null, drawn: 1 };
    byElement.set(element, node);
    const [x, y] = element.style.transformOrigin.split(' ').map(parseFloat);
    node.x = x || 0;
    node.y = y || 0;
    node.place = element.transform.baseVal.consolidate()?.matrix;

    if (element.tagName === 'path') {
      const kind = element.getAttribute('class');
      if (!looks[kind]) {
        const style = getComputedStyle(element);
        looks[kind] = { fill: style.fill, stroke: style.stroke, width: parseFloat(style.strokeWidth) };
      }
      const { fill, stroke, width } = looks[kind];
      node.fill = fill === 'none' ? null : fill;
      node.stroke = stroke === 'none' ? null : stroke;
      node.width = parseFloat(element.getAttribute('stroke-width')) || width;
      node.path = new Path2D(element.getAttribute('d'));
      node.kind = kind;
      if (element.hasAttribute('pathLength')) node.long = element.getTotalLength();
      return node;
    }

    // Shapes of the same kind after each other are painted as one
    node.parts = [];
    for (const child of element.children) {
      const part = read(child, looks);
      const last = node.parts[node.parts.length - 1];
      if (!part) continue;
      if (part.kind === 'band' && last?.kind === 'band') last.path.addPath(part.path);
      else node.parts.push(part);
    }
    return node;
  }

  // ---- From nodes to the canvas ----

  function paint(node) {
    if (node.show <= 0 || node.drawn <= 0 || !node.wide || !node.tall) return;
    const turned = node.element.turned || 0;
    ctx.save();
    if (node.show < 1) ctx.globalAlpha *= node.show;
    if (turned || node.turn || node.dx || node.dy || node.wide !== 1 || node.tall !== 1) {
      ctx.translate(node.x, node.y);
      ctx.rotate((turned * Math.PI) / 180);
      ctx.translate(node.dx, node.dy);
      ctx.rotate((node.turn * Math.PI) / 180);
      ctx.scale(node.wide, node.tall);
      ctx.translate(-node.x, -node.y);
    }
    if (node.top !== null) {
      ctx.beginPath();
      ctx.rect(-1e4, node.top, 3e4, 1e5);
      ctx.clip();
    }
    const at = node.place;
    if (at) ctx.transform(at.a, at.b, at.c, at.d, at.e, at.f);

    if (node.path) {
      if (node.fill) {
        ctx.fillStyle = node.fill;
        ctx.fill(node.path);
      }
      if (node.stroke) {
        ctx.strokeStyle = node.stroke;
        ctx.lineWidth = node.width;
        if (node.drawn < 1) ctx.setLineDash([node.long * node.drawn, node.long * 2]);
        ctx.stroke(node.path);
      }
    } else for (const part of node.parts) if (!(part.y && part.y < camera.highest)) paint(part);
    ctx.restore();
  }

  return {
    nodeOf: element => byElement.get(element),

    // Reads the drawing again, after it has been drawn
    look() {
      byElement = new Map();
      const looks = {};
      nodes = [...world.querySelector('.wood').children].map(element => read(element, looks));
    },

    // Puts the canvas where the beanstalk is. Nothing is painted far above the clouds
    place({ k, x, y, high, line }, { across, middle }) {
      const sharp = Math.min(devicePixelRatio || 1, 3);
      const width = Math.min(stage.clientWidth, Math.ceil(across * k + 160));
      const left = Math.max(0, Math.round(middle * k + x - width / 2));
      const top = Math.max(0, Math.round(line - 60));
      canvas.style.cssText = `left: ${left}px; top: ${top}px; width: ${width}px; height: ${high - top}px`;
      canvas.width = Math.round(width * sharp);
      canvas.height = Math.round((high - top) * sharp);
      camera = { k: k * sharp, x: (x - left) * sharp, y: (y - top) * sharp, highest: (top - 60 - y) / k };
    },

    draw() {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(camera.k, 0, 0, camera.k, camera.x, camera.y);
      ctx.lineCap = ctx.lineJoin = 'round';
      for (const node of nodes) paint(node);
    },
  };
};
