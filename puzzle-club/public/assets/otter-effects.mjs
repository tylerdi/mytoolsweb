const palette = ['#ff9b9a', '#ffd879', '#a5ffb8', '#9ee6ff', '#e7a4ff'];

export function createWaterEffects(canvas, reducedMotion) {
  const context = canvas.getContext('2d');
  const atlas = new Image();
  atlas.src = new URL('./otter-sprites.webp', import.meta.url).href;
  let effects = [];
  let frame = 0;
  let bounds;

  function reset() {
    cancelAnimationFrame(frame);
    frame = 0;
    effects = [];
    if (context && bounds) context.clearRect(0, 0, bounds.width, bounds.height);
  }

  function prepare() {
    if (!context || reducedMotion.matches) return false;
    const next = canvas.getBoundingClientRect();
    if (!next.width || !next.height) return false;
    const scale = Math.min(devicePixelRatio || 1, 2);
    const width = Math.round(next.width * scale);
    const height = Math.round(next.height * scale);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
      context.setTransform(scale, 0, 0, scale, 0, 0);
    }
    bounds = next;
    return true;
  }

  function position(cell) {
    const { left, top, width, height } = cell.getBoundingClientRect();
    return { x: left - bounds.left + width / 2, y: top - bounds.top + height / 2, size: width };
  }

  function add(duration, draw, delay = 0) {
    effects.push({ from: performance.now() + delay, duration, draw });
    if (!frame) frame = requestAnimationFrame(paint);
  }

  function paint(now) {
    frame = 0;
    if (reducedMotion.matches) {
      reset();
      return;
    }
    context.clearRect(0, 0, bounds.width, bounds.height);
    effects = effects.filter(({ from, duration, draw }) => {
      const ratio = (now - from) / duration;
      if (ratio > 1) return false;
      if (ratio >= 0) {
        context.save();
        draw(ratio);
        context.restore();
      }
      return true;
    });
    if (effects.length) frame = requestAnimationFrame(paint);
  }

  function burst(origin, tone, style, amount, delay = 0) {
    const { x, y, size } = origin;
    const travel = size * (style === 'gold' ? 1.35 : .82);
    const particles = Array.from({ length: amount }, (_, index) => {
      const angle = (index / amount) * Math.PI * 2 + (Math.random() - .5) * .4;
      return { angle, radius: travel * (.42 + Math.random() * .6), size: (1 + Math.random() * 2) * Math.max(size / 57, .65) };
    });

    add(style === 'gold' ? 510 : 330, (ratio) => {
      const expanded = 1 - (1 - ratio) ** 2;
      context.fillStyle = tone;
      context.strokeStyle = tone;
      context.globalAlpha = (1 - ratio) * .86;
      context.lineWidth = 1.25;
      if (style !== 'ice') {
        context.beginPath();
        context.arc(x, y, Math.max(1, size * (.12 + .6 * expanded)), 0, Math.PI * 2);
        context.stroke();
      }
      for (const mote of particles) {
        const px = x + Math.cos(mote.angle) * mote.radius * expanded;
        const py = y + Math.sin(mote.angle) * mote.radius * expanded + ratio * ratio * size * .19;
        const r = mote.size * (1 - ratio * .35);
        context.beginPath();
        if (style === 'ice' || style === 'gold') {
          context.moveTo(px + Math.cos(mote.angle) * r * 2.9, py + Math.sin(mote.angle) * r * 2.9);
          context.lineTo(px - r, py - r * .7);
          context.lineTo(px + r * .75, py + r * 1.2);
          context.closePath();
          context.fill();
        } else {
          context.arc(px, py, r, 0, Math.PI * 2);
          context.stroke();
        }
      }
    }, delay);
  }

  function clear(data, cells, size) {
    if (!prepare()) return;
    for (const index of data.cleared.slice(0, 22)) {
      const target = position(cells[index]);
      const ice = data.ice[index];
      const color = palette[data.board[index] % 10] ?? '#baffff';
      burst(target, ice ? '#d7faff' : color, ice ? 'ice' : 'bubble', ice ? 9 : Math.min(4 + data.chain, 8));
    }
    for (const row of data.rows) {
      const first = position(cells[row * size]);
      const last = position(cells[(row + 1) * size - 1]);
      add(310, (ratio) => {
        const start = first.x - first.size / 2;
        const end = last.x + last.size / 2;
        const head = start + (end - start) * ratio;
        const length = (end - start) * .48;
        const gradient = context.createLinearGradient(head - length, first.y, head, first.y);
        gradient.addColorStop(0, '#5cf6f500');
        gradient.addColorStop(.72, '#70edfaad');
        gradient.addColorStop(1, '#eaffff');
        context.globalAlpha = Math.sin(Math.PI * ratio);
        context.strokeStyle = gradient;
        context.lineCap = 'round';
        for (const band of [-1, 0, 1]) {
          const y = first.y + band * first.size * .19;
          context.lineWidth = band ? 1.6 : 4;
          context.beginPath();
          context.moveTo(head - length, y);
          context.bezierCurveTo(head - length * .58, y - 12, head - length * .37, y + 10, head, y - 3);
          context.stroke();
        }
      });
    }
  }

  function cargo(chests, cells) {
    if (!chests.length || !prepare()) return;
    for (const { from, to } of chests) {
      const start = position(cells[from]);
      const exit = position(cells[to]);
      const splash = { ...exit, y: exit.y + exit.size * .48 };
      burst(splash, '#ffe1a1', 'gold', 18, 225);
      add(290, (ratio) => {
        const y = start.y + (splash.y - start.y) * ratio ** 1.5;
        const size = exit.size * (1.08 - .46 * ratio);
        if (atlas.complete && atlas.naturalWidth) {
          const side = atlas.naturalHeight;
          context.globalAlpha = Math.min(1, (1 - ratio) * 4);
          context.drawImage(atlas, side * 5, 0, side, side, start.x - size / 2, y - size / 2, size, size);
        }
      });
    }
  }

  reducedMotion.addEventListener('change', (event) => { if (event.matches) reset(); });
  return { reset, clear, cargo };
}
