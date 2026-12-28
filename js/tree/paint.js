// Paints the whole beanstalk on a canvas while you see it from afar.
// The drawing itself is an SVG (draw.js), and the large leaves and the signs are part of the page, but a phone cannot redraw all that
// many times a second. A canvas is fast enough. Up close you see the SVG and the page itself.
// The SVG is read into nodes, and grow.js changes them: show, turn, wide, tall, dx, dy, top and drawn.

tree.painter = (stage, world) => {
  const canvas = document.createElement('canvas');
  canvas.className = 'paint';
  canvas.setAttribute('aria-hidden', 'true');
  stage.insertBefore(canvas, world);
  const ctx = canvas.getContext('2d');

  let nodes = [];
  let largeOnes = [];
  let signs = [];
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

  // A large leaf with its picture, just as climb.css makes it. x and y is the corner it grows from
  function readLarge(mark, { x, y, box, big, way }) {
    const node = { element: mark, show: 1, turn: 0, wide: 1, tall: 1, dx: 0, dy: 0, top: null, drawn: 1, x, y };
    byElement.set(mark, node);
    const limb = { element: mark.closest('.limb') };
    [limb.x, limb.y] = limb.element.style.transformOrigin.split(' ').map(parseFloat);
    limb.x += parseFloat(limb.element.style.left);
    limb.y += parseFloat(limb.element.style.top);

    const [r, s] = [box * 0.62, box * 0.06]; // the large and the small corners
    const [near, far] = [r * (1 - Math.SQRT1_2), box - r * (1 - Math.SQRT1_2)];
    const upper = `A${r} ${r} 0 0 1 ${r} 0H${box - s}A${s} ${s} 0 0 1 ${box} ${s}V${box - r}A${r} ${r} 0 0 1 ${far} ${far}`;
    const lower = `A${r} ${r} 0 0 1 ${box - r} ${box}H${s}A${s} ${s} 0 0 1 0 ${box - s}V${r}A${r} ${r} 0 0 1 ${near} ${near}`;
    return Object.assign(node, {
      limb,
      big,
      way,
      box,
      leaf: new Path2D(`M${near} ${near}${upper}${lower}Z`),
      light: new Path2D(`M${near} ${near}${upper}Z`),
      icon: new Path2D(mark.querySelector('path').getAttribute('d')),
    });
  }

  // A sign as a picture, with the same letters in the same places as in the page
  function readSign(limb, wide) {
    const element = limb.querySelector('h2 span');
    const style = getComputedStyle(element);
    const number = name => parseFloat(style[name]);
    const [w, h] = [element.offsetWidth, element.offsetHeight];
    const big = wide ? 1.2 : 1; // as in climb.css
    const line = number('borderTopWidth');
    const sharp = camera.k * big;

    const picture = document.createElement('canvas');
    picture.width = Math.ceil(w * sharp);
    picture.height = Math.ceil(h * sharp);
    const pen = picture.getContext('2d');
    pen.scale(picture.width / w, picture.height / h);
    const pill = (gap, colour) => {
      const r = h / 2 - gap;
      pen.fillStyle = colour;
      pen.beginPath();
      pen.arc(h / 2, h / 2, r, Math.PI / 2, -Math.PI / 2);
      pen.arc(w - h / 2, h / 2, r, -Math.PI / 2, Math.PI / 2);
      pen.fill();
    };
    pill(0, style.borderTopColor);
    pill(line, style.backgroundColor);
    pen.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    pen.fillStyle = style.color;
    const text = element.textContent;
    const { fontBoundingBoxAscent: up, fontBoundingBoxDescent: down } = pen.measureText(text);
    const inner = h - 2 * line - number('paddingTop') - number('paddingBottom');
    const base = line + number('paddingTop') + (inner - up - down) / 2 + up;
    [...text].forEach((letter, n) => {
      const before = pen.measureText(text.slice(0, n + 1)).width - pen.measureText(letter).width;
      pen.fillText(letter, line + number('paddingLeft') + before + n * (number('letterSpacing') || 0), base);
    });

    let [x, y] = [w / 2 + (parseFloat(limb.style.getPropertyValue('--middle')) || 0), h / 2];
    for (let part = element; part && part !== limb; part = part.offsetParent) {
      x += part.offsetLeft;
      y += part.offsetTop;
    }
    const [left, top] = [parseFloat(limb.style.left), parseFloat(limb.style.top)];
    const [ox, oy] = limb.style.transformOrigin.split(' ').map(parseFloat);
    const old = byElement.get(element);
    const node = { element, turn: 0, wide: old?.wide ?? 1, tall: old?.tall ?? 1, picture, w: w * big, h: h * big };
    byElement.set(element, node);
    return Object.assign(node, { x: left + x, y: top + y, limb: { element: limb, x: left + ox, y: top + oy } });
  }

  // ---- From nodes to the canvas ----

  // To a place on a limb, which sways in the wind
  function goTo({ limb, x, y, element }) {
    ctx.translate(limb.x, limb.y);
    ctx.rotate((((limb.element.turned || 0) + (limb.element.swing || 0)) * Math.PI) / 180);
    ctx.translate(x - limb.x, y - limb.y);
    ctx.rotate(((element.turned || 0) * Math.PI) / 180);
  }

  function paintSign(node) {
    if (node.wide <= 0 || node.tall <= 0) return;
    ctx.save();
    goTo(node);
    ctx.scale(node.wide, node.tall);
    ctx.drawImage(node.picture, -node.w / 2, -node.h / 2, node.w, node.h);
    ctx.restore();
  }

  function paintLarge(node) {
    const { box, big, way } = node;
    if (!node.wide || !node.tall || node.element.matches('.hid')) return;
    ctx.save();
    goTo(node);
    ctx.scale(big, big);
    ctx.rotate((node.turn * Math.PI) / 180);
    ctx.scale(node.wide, node.tall);
    ctx.save();
    ctx.scale(way, 1); // the leaf is turned around on the left side, but not the picture
    ctx.translate(0, -box);
    ctx.fillStyle = '#3f8a4a';
    ctx.fill(node.leaf);
    ctx.fillStyle = '#4b9a52';
    ctx.fill(node.light);
    ctx.restore();
    ctx.translate(way < 0 ? -box : 0, -box);
    ctx.translate(box * 0.14, box * 0.14);
    ctx.scale((box * 0.72) / 100, (box * 0.72) / 100);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 5;
    ctx.stroke(node.icon);
    ctx.restore();
  }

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
    look({ large }) {
      byElement = new Map();
      const looks = {};
      nodes = [...world.querySelector('.wood').children].map(element => read(element, looks));
      largeOnes = [...large].map(([mark, place]) => readLarge(mark, place));
    },

    // The signs need the right font, and to know how large everything is
    lookAtSigns({ limbs, wide }) {
      signs = limbs.map(limb => readSign(limb, wide));
    },

    // Puts the canvas where the beanstalk is. Nothing is painted far above the clouds
    place({ k, x, y, high, line }, { across, middle }) {
      const sharp = Math.min(devicePixelRatio || 1, 2.5);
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
      for (const node of largeOnes) paintLarge(node);
      for (const node of signs) paintSign(node);
    },
  };
};
