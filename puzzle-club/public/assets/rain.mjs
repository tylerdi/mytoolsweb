import { drawLandscape, places } from './rain-art.mjs';

const scene = document.querySelector('[data-scene]');
const canvas = scene.querySelector('canvas');
const context = canvas.getContext('2d');
const cloud = scene.querySelector('[data-cloud]');
const cloudHint = cloud.querySelector('span');
const caption = scene.querySelector('[data-caption]');
const landscapeName = scene.querySelector('[data-landscape-name]');
const amount = document.querySelector('[data-amount]');
const progressBar = document.querySelector('#rain-level');
const toggle = document.querySelector('[data-rain-toggle]');
const audioButton = document.querySelector('[data-rain-audio]');
const status = document.querySelector('[data-rain-status]');
const finish = document.querySelector('[data-rain-finish]');
const ending = document.querySelector('[data-rain-ending]');
const record = finish.querySelector('p');
const next = document.querySelector('[data-rain-next]');
const replay = document.querySelector('[data-rain-replay]');
const save = document.querySelector('[data-rain-save]');
const cardStatus = document.querySelector('[data-card-status]');
const picker = [...document.querySelectorAll('[data-place]')];
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const duration = 6800;
const storageKey = 'puzzle-club:rain-garden:v1';
const bloomed = new Set();
try {
  const saved = JSON.parse(localStorage.getItem(storageKey));
  if (Array.isArray(saved)) saved.filter((n) => Number.isInteger(n) && places[n]).forEach((n) => bloomed.add(n));
} catch { /* The current visit can still keep its garden. */ }

let index = 0;
let progress = 0;
let automatic = false;
let held = null;
let paintedRain = 0;
let frame = null;
let previousTime = 0;
let completedAt = 0;
let audio;
let sound = false;

const raining = () => progress < 1 && (automatic || held !== null);

function updatePicker() {
  picker.forEach((button, place) => {
    button.setAttribute('aria-pressed', String(place === index));
    button.querySelector('[data-place-status]').textContent =
      bloomed.has(place) ? places[place].flower + '已开' : '等雨';
  });
}

function updateControls() {
  const active = raining();
  cloud.setAttribute('aria-pressed', String(active));
  toggle.setAttribute('aria-pressed', String(active));
  toggle.textContent = active ? '暂停下雨' : progress > 0 ? '继续下雨' : '点一下开始';
  cloudHint.hidden = active || progress >= 1;
  cloudHint.textContent = progress > 0 ? '再按住一会儿' : '按住云开始下雨';
  setRainSound(active);
}

function paint(time = 0) {
  if (!context) return;
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  if (!width || !height) return;
  if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
  }
  context.setTransform(dpr, 0, 0, dpr, 0, 0);
  const surprise = completedAt ? Math.max(0, 1 - (time - completedAt) / 660) : 0;
  drawLandscape(context, width, height, index, progress, paintedRain, time, motion.matches, surprise);
}

function complete(time) {
  automatic = false;
  held = null;
  completedAt = time;
  bloomed.add(index);
  let stored = false;
  try {
    localStorage.setItem(storageKey, JSON.stringify([...bloomed]));
    stored = true;
  } catch { /* Keep the bloom visible for this visit. */ }
  ending.textContent = places[index].ending;
  record.textContent = stored ? '这场雨已记入本机的雨后花册。' : '这场雨已记入本次游玩的花册。';
  caption.textContent = '最后一滴雨落了下来。';
  status.textContent = places[index].flower + '开了。' + places[index].ending;
  finish.hidden = false;
  cloud.disabled = true;
  toggle.disabled = true;
  toggle.textContent = '雨停了';
  cloudHint.hidden = true;
  cloud.setAttribute('aria-pressed', 'false');
  toggle.setAttribute('aria-pressed', 'false');
  updatePicker();
  setRainSound(false);
  playChime();
}

function tick(time) {
  frame = null;
  const dt = previousTime ? Math.min(time - previousTime, 50) : 0;
  previousTime = time;
  const active = raining();
  paintedRain = motion.matches ? Number(active) : paintedRain + (Number(active) - paintedRain) * Math.min(1, dt / 100);
  if (active) {
    progress = Math.min(1, progress + dt / duration);
    const remaining = Math.ceil((1 - progress) * 100);
    const value = '还有 ' + remaining + '%';
    if (amount.textContent !== value) {
      amount.textContent = value;
      progressBar.value = remaining;
    }
    if (progress > .32) caption.textContent = places[index].growing;
    if (progress === 1) complete(time);
  }
  paint(time);
  if (raining() || paintedRain > .012 || (completedAt && time < completedAt + 660 && !motion.matches)) {
    requestFrame();
  } else {
    previousTime = 0;
  }
}

function requestFrame() {
  if (frame === null) frame = requestAnimationFrame(tick);
}

function stop() {
  if (!raining()) return;
  held = null;
  automatic = false;
  updateControls();
  requestFrame();
}

function selectPlace(place) {
  stop();
  index = place;
  progress = 0;
  completedAt = 0;
  paintedRain = 0;
  progressBar.value = 100;
  amount.textContent = '还有 100%';
  landscapeName.textContent = places[place].name;
  caption.textContent = places[place].waiting;
  status.textContent = places[place].name + '。' + places[place].waiting;
  finish.hidden = true;
  cardStatus.textContent = '';
  cloud.disabled = false;
  toggle.disabled = false;
  updateControls();
  updatePicker();
  requestFrame();
}

cloud.addEventListener('pointerdown', (event) => {
  if (progress === 1 || !event.isPrimary || event.button !== 0) return;
  event.preventDefault();
  cloud.setPointerCapture(event.pointerId);
  automatic = false;
  held = event.pointerId;
  updateControls();
  requestFrame();
});
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
  cloud.addEventListener(type, (event) => {
    if (held === event.pointerId) stop();
  });
}
function tap() {
  if (progress === 1) return;
  if (raining()) stop();
  else {
    automatic = true;
    updateControls();
    requestFrame();
  }
}
cloud.addEventListener('click', (event) => { if (event.detail === 0) tap(); });
toggle.addEventListener('click', tap);
window.addEventListener('blur', stop);
document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
picker.forEach((button, place) => button.addEventListener('click', () => selectPlace(place)));
next.addEventListener('click', () => {
  const order = [1, 2, 3].map((offset) => (index + offset) % places.length);
  selectPlace(order.find((place) => !bloomed.has(place)) ?? order[0]);
  cloud.focus();
});
replay.addEventListener('click', () => {
  selectPlace(index);
  cloud.focus();
});

function createRainSound() {
  const Audio = window.AudioContext || window.webkitAudioContext;
  const ctx = new Audio();
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 2150;
  const gain = ctx.createGain();
  gain.gain.value = 0;
  source.connect(filter).connect(gain).connect(ctx.destination);
  source.start();
  return { ctx, gain };
}

function setRainSound(active) {
  if (!audio) return;
  audio.gain.gain.setTargetAtTime(sound && active ? .16 : 0, audio.ctx.currentTime, .13);
}

function playChime() {
  if (!audio || !sound) return;
  const { ctx } = audio;
  [587.33, 739.99, 880].forEach((hz, step) => {
    const begin = ctx.currentTime + step * .105;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.frequency.value = hz;
    oscillator.type = 'sine';
    gain.gain.setValueAtTime(.001, begin);
    gain.gain.exponentialRampToValueAtTime(.065, begin + .028);
    gain.gain.exponentialRampToValueAtTime(.001, begin + .48);
    oscillator.connect(gain).connect(ctx.destination);
    oscillator.start(begin);
    oscillator.stop(begin + .5);
  });
}

audioButton.addEventListener('click', async () => {
  sound = !sound;
  audioButton.disabled = true;
  try {
    if (sound) {
      audio ??= createRainSound();
      await audio.ctx.resume();
    }
  } catch {
    sound = false;
    status.textContent = '这台设备暂时无法播放雨声。';
  } finally {
    audioButton.setAttribute('aria-pressed', String(sound));
    audioButton.textContent = sound ? '声音开' : '声音关';
    audioButton.disabled = false;
    setRainSound(raining());
  }
});

save.addEventListener('click', () => {
  const place = index;
  const card = document.createElement('canvas');
  card.width = 960;
  card.height = 666;
  const pen = card.getContext('2d');
  if (!pen) return;
  drawLandscape(pen, 960, 480, place, 1, 0, 0, true);
  pen.fillStyle = '#fffbed';
  pen.fillRect(0, 480, 960, 186);
  pen.fillStyle = '#263e36';
  pen.font = 'bold 34px sans-serif';
  pen.fillText(places[place].name + ' · ' + places[place].flower, 36, 540);
  pen.font = '23px sans-serif';
  pen.fillText(places[place].ending, 36, 584);
  pen.fillStyle = '#4d6e63';
  pen.font = '18px sans-serif';
  pen.fillText('给云拧干  /  三分钟谜题社', 36, 630);
  card.toBlob((blob) => {
    if (!blob) {
      cardStatus.textContent = '卡片暂时无法生成。';
      return;
    }
    const url = URL.createObjectURL(blob);
    const download = document.createElement('a');
    download.href = url;
    download.download = '雨后花卡-' + places[place].flower + '.png';
    download.click();
    setTimeout(() => URL.revokeObjectURL(url), 30_000);
    cardStatus.textContent = '雨后卡片已生成。';
  }, 'image/png');
});

new ResizeObserver(() => requestFrame()).observe(scene);
motion.addEventListener('change', requestFrame);
selectPlace(0);
