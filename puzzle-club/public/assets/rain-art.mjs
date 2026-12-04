export const places = [
  {
    name: '风停的山坡', flower: '雏菊', waiting: '山坡上的小芽低着头。', growing: '小芽接住了雨，慢慢抬起头。',
    ending: '山坡上，多了一朵等到雨的雏菊。',
    sky: ['#a5c9d1', '#f4e8bc'], hills: ['#92af94', '#5d8e77', '#315d50'], petals: '#fff6d8',
  },
  {
    name: '傍晚的屋顶', flower: '金盏花', waiting: '楼顶的旧花盆还空着。', growing: '雨顺着盆沿流下，叶子从土里探出来。',
    ending: '收衣服的人，明天会多带一只小水壶。',
    sky: ['#b4a6c0', '#f8cca3'], hills: ['#ada2a5', '#806e81', '#535266'], petals: '#ffc455',
  },
  {
    name: '海边的石缝', flower: '滨菊', waiting: '海风吹动叶子，石缝还是干的。', growing: '一股淡水沿岩面流到小芽脚边。',
    ending: '风还是很大。石缝里，多了一小点白色。',
    sky: ['#8abbd4', '#e9e8cc'], hills: ['#8eb1bb', '#4b929a', '#47665d'], petals: '#f9f3ff',
  },
];

const ellipse = (ctx, x, y, rx, ry, fill, rotation = 0) => {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rotation, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
};

function gradient(ctx, x1, y1, x2, y2, colors) {
  const result = ctx.createLinearGradient(x1, y1, x2, y2);
  colors.forEach((color, i) => result.addColorStop(i / (colors.length - 1), color));
  return result;
}

function random(i) {
  const raw = Math.sin(i * 53.619 + 7.3) * 43758.5453;
  return raw - Math.floor(raw);
}

function hill(ctx, width, height, peaks, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, peaks[0]);
  ctx.bezierCurveTo(width * .24, peaks[1], width * .31, peaks[2], width * .53, peaks[3]);
  ctx.bezierCurveTo(width * .72, peaks[4], width * .84, peaks[5], width, peaks[6]);
  ctx.lineTo(width, height);
  ctx.lineTo(0, height);
  ctx.fill();
}

function terrain(ctx, width, height, index, scene) {
  const sunX = width * .77;
  const glow = ctx.createRadialGradient(sunX, 95, 20, sunX, 95, 110);
  glow.addColorStop(0, '#fff6c8c4');
  glow.addColorStop(1, '#fff6c800');
  ellipse(ctx, sunX, 95, 110, 110, glow);
  ellipse(ctx, sunX, 95, 32, 32, '#fff2c995');
  for (let i = 0; i < 9; i++) {
    ellipse(ctx, width * (.08 + .12 * i), 51 + (i % 4) * 36, 15 + random(i) * 39, 2.5, '#f8fff33d');
  }

  if (index === 1) {
    for (let i = 0; i * 59 < width; i++) {
      const top = 230 + random(i + 8) * 109;
      ctx.fillStyle = i % 2 ? scene.hills[0] : scene.hills[1];
      ctx.fillRect(i * 59, top, 53, height - top);
      for (let y = top + 17; y < 380; y += 22) {
        ctx.fillStyle = '#fbce8884';
        ctx.fillRect(i * 59 + 10, y, 9, 7);
        ctx.fillRect(i * 59 + 34, y, 9, 7);
      }
    }
    hill(ctx, width, height, [378, 364, 365, 369, 368, 363, 377], scene.hills[2]);
  } else if (index === 2) {
    hill(ctx, width, height, [266, 206, 254, 273, 250, 247, 261], scene.hills[0]);
    ctx.fillStyle = scene.hills[1];
    ctx.fillRect(0, 292, width, 107);
    for (let i = 0; i < 46; i++) ellipse(ctx, random(i) * width, 293 + random(i + 50) * 114, 9 + random(i + 8) * 24, 1.3, '#e1efdd61');
    hill(ctx, width, height, [413, 361, 414, 373, 355, 417, 375], scene.hills[2]);
  } else {
    hill(ctx, width, height, [297, 222, 241, 292, 280, 178, 258], scene.hills[0]);
    hill(ctx, width, height, [321, 297, 283, 333, 362, 268, 303], scene.hills[1]);
    hill(ctx, width, height, [400, 356, 368, 367, 348, 367, 386], scene.hills[2]);
  }
  for (let i = 0; i < 95; i++) {
    const x = random(i + 31) * width;
    const y = 397 + random(i + 156) * 76;
    ellipse(ctx, x, y, 1 + random(i + 3) * 3, .8, i % 2 ? '#f4edb064' : '#163f365c');
  }
}

function plant(ctx, x, y, progress, index, petals) {
  ellipse(ctx, x, y + 4, 96, 12, '#17392c65');
  if (index === 1) {
    ctx.fillStyle = '#9e5949';
    ctx.beginPath();
    ctx.moveTo(x - 47, y - 22);
    ctx.lineTo(x + 47, y - 22);
    ctx.lineTo(x + 34, y + 12);
    ctx.lineTo(x - 34, y + 12);
    ctx.fill();
    ellipse(ctx, x, y - 22, 49, 9, '#c8795c');
    ellipse(ctx, x, y - 22, 40, 6, '#43352d');
    y -= 23;
  } else if (index === 2) {
    ellipse(ctx, x - 45, y + 1, 52, 16, '#68736e', -.13);
    ellipse(ctx, x + 45, y - 2, 53, 14, '#7a8175', .15);
  } else {
    ellipse(ctx, x, y + 2, 64, 12, '#86674c');
    ellipse(ctx, x, y, 55, 8, '#a08359');
  }
  const tall = 23 + 62 * progress;
  const bend = (1 - progress) * 23;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x - 11, y - tall * .47, x + bend, y - tall);
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#3e854c';
  ctx.stroke();
  ellipse(ctx, x - 11, y - tall * .38, 17 + progress * 4, 5 + progress * 3, '#71a45f', .42);
  ellipse(ctx, x + 10, y - tall * .58, 14 + progress * 6, 5 + progress * 3, '#8db76d', -.53);
  const top = y - tall;
  const bloom = Math.max(0, (progress - .74) / .26);
  if (bloom > 0) {
    const count = index === 1 ? 10 : 8;
    for (let i = 0; i < count; i++) {
      const angle = i * Math.PI * 2 / count;
      ellipse(ctx, x + bend + Math.cos(angle) * 17 * bloom, top + Math.sin(angle) * 17 * bloom, 4 + 12 * bloom, 2 + 6 * bloom, petals, angle);
    }
  }
  ellipse(ctx, x + bend, top, 4 + 8 * bloom, 4 + 7 * bloom, bloom ? '#d8893b' : '#93b66a');
  if (bloom > .4) ellipse(ctx, x + bend - 2, top - 2, 2.4, 1.7, '#f8d066');
}

function cloud(ctx, x, y, progress, time, hold, still) {
  ctx.save();
  ctx.translate(x, y);
  const size = 1 - progress * .33;
  const wobble = still ? 0 : Math.sin(time * .007) * (hold ? .024 : .006);
  ctx.scale(size * (1 + wobble + .04 * hold), size * (1 - wobble - .13 * hold));
  ellipse(ctx, 0, 41, 140, 26, '#425b7629');
  ctx.beginPath();
  ctx.moveTo(-104, 51);
  ctx.bezierCurveTo(-163, 51, -168, -24, -106, -33);
  ctx.bezierCurveTo(-100, -78, -55, -92, -29, -57);
  ctx.bezierCurveTo(-5, -109, 78, -98, 96, -44);
  ctx.bezierCurveTo(159, -55, 178, 26, 126, 46);
  ctx.bezierCurveTo(103, 61, -69, 65, -104, 51);
  ctx.closePath();
  ctx.fillStyle = gradient(ctx, 0, -70, 0, 60, ['#fffcef', '#edf4eb', '#bccee0']);
  ctx.fill();
  ctx.strokeStyle = '#f9fff6ce';
  ctx.lineWidth = 3;
  ctx.stroke();
  ellipse(ctx, -49, 27, 13, 6, '#eeb8b56b');
  ellipse(ctx, 49, 27, 13, 6, '#eeb8b56b');
  for (const eye of [-25, 25]) {
    if (hold) {
      ctx.beginPath();
      ctx.arc(eye, 20, 6, Math.PI, Math.PI * 2);
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = '#384e60';
      ctx.stroke();
    } else {
      ellipse(ctx, eye, 17, 4.5, 5.4, '#384e60');
    }
  }
  ctx.beginPath();
  ctx.arc(0, 22, 9, 0, Math.PI);
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#384e60';
  ctx.stroke();
  ctx.restore();
}

export function drawLandscape(ctx, width, height, index, progress, rain, time, still = false, surprise = 0) {
  const scene = places[index];
  ctx.save();
  ctx.scale(height / 480, height / 480);
  width = width * 480 / height;
  height = 480;
  ctx.fillStyle = gradient(ctx, 0, 0, 0, height, scene.sky);
  ctx.fillRect(0, 0, width, height);
  terrain(ctx, width, height, index, scene);
  const x = width / 2;
  const y = 129 + (still ? 0 : Math.sin(time / 950) * 4);
  for (let i = 0; i < 100 && rain > .01 && !still; i++) {
    const phase = (random(i + 54) + time * (.00051 + random(i + 5) * .00039)) % 1;
    if (random(i + 118) > rain) continue;
    const dx = (random(i + 1) - .5) * (200 - progress * 68);
    const px = x + dx * (1 - .61 * phase);
    const py = y + 35 + phase * 229;
    ctx.strokeStyle = i % 4 ? '#eafaffb2' : '#437c9e9c';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px - Math.sign(dx) * 2.3, py + 9 + phase * 10);
    ctx.stroke();
  }
  if (still && rain > .01) {
    for (let i = 0; i < 12; i++) ellipse(ctx, x + (random(i) - .5) * 140, y + 65 + random(i + 32) * 145, 2, 6, '#f1fffaaf', .09);
  }
  if (progress > .04) {
    ellipse(ctx, x, 399, 63 * progress, 9, '#b1e1dd72');
    if (rain > .2 && !still) {
      const ripple = time % 660 / 660;
      ctx.strokeStyle = '#f2fcdb' + (Math.floor(130 * (1 - ripple))).toString(16).padStart(2, '0');
      ctx.beginPath();
      ctx.ellipse(x, 396, 3 + 52 * ripple, 1 + 7 * ripple, 0, 0, 2 * Math.PI);
      ctx.stroke();
    }
  }
  plant(ctx, x, 387, progress, index, scene.petals);
  cloud(ctx, x, y, progress, time, progress < 1 ? rain : 0, still);
  if (surprise > 0 && !still) {
    ctx.globalAlpha = surprise;
    for (let i = 0; i < 6; i++) {
      const angle = -.35 + i * .43;
      const distance = 55 + 59 * (1 - surprise);
      ellipse(ctx, x + Math.cos(angle) * distance, y + Math.sin(angle) * distance, 5, 2.2, '#fffdf0', angle);
    }
  }
  ctx.restore();
}
