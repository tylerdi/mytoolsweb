import { errands, paths, startErrand, stops, targets, tideAt, walk } from './harbor-courier-engine.mjs';

const directions = {
  ArrowUp: 'up', ArrowLeft: 'left', ArrowDown: 'down', ArrowRight: 'right',
  w: 'up', a: 'left', s: 'down', d: 'right',
};

export function mountCourier(port, onBegin) {
  const get = (name) => port.querySelector('[data-courier-' + name + ']');
  const intro = port.querySelector('[data-harbor-intro]');
  const controls = port.querySelector('[data-harbor-controls]');
  const frame = port.querySelector('.harbor-map');
  const viewport = port.querySelector('[data-harbor-view]');
  const panel = get('panel');
  const chart = get('chart').getContext('2d');
  const buttons = [...port.querySelectorAll('[data-courier-direction]')];
  const recordsKey = 'puzzle-club:harbor-courier:v1';
  const keys = new Set();
  const pointers = new Map();
  const pulses = new Map();
  const records = {};
  let scene;
  let state;
  let index = 0;
  let animation = 0;
  let previous = 0;
  let started = false;
  let visible = true;

  function renderRecords() {
    try {
      const old = JSON.parse(localStorage.getItem(recordsKey));
      for (const task of errands) {
        const value = old?.[task.id];
        if (Number.isInteger(value) && value > 0) records[task.id] = Math.min(records[task.id] ?? Infinity, value);
      }
    } catch { /* Use the records already in memory. */ }
    for (const task of errands) {
      const record = records[task.id];
      port.querySelector('[data-courier-best="' + task.id + '"]').textContent =
        record ? (record <= task.target * 1000 ? '达成目标 · ' : '最快 · ') + (record / 1000).toFixed(1) + ' 秒' : '待送货';
    }
  }

  function plot(low, remaining) {
    if (!chart) return;
    const point = ({ x, z }) => [x * 10 + 67, z * 9 + 54];
    chart.clearRect(0, 0, 134, 115);
    chart.lineCap = 'round';
    for (const path of paths) {
      chart.beginPath();
      chart.moveTo(...point(path.from));
      chart.lineTo(...point(path.to));
      chart.lineWidth = path.tidal ? 2.5 : 3;
      chart.strokeStyle = path.tidal ? low ? '#8ddace' : '#5f8ca4' : '#d4b470';
      chart.setLineDash(path.tidal ? [3, 3] : []);
      chart.stroke();
    }
    chart.setLineDash([]);
    for (const [id, stop] of Object.entries(stops)) {
      const [x, y] = point(stop);
      chart.fillStyle = remaining.includes(id) ? '#ffe69a' : '#95a9a3';
      chart.fillRect(x - 3, y - 3, 6, 6);
    }
    chart.beginPath();
    chart.arc(...point(state), 4, 0, Math.PI * 2);
    chart.fillStyle = '#fafff5';
    chart.fill();
  }

  function render() {
    const tide = tideAt(state.task, state.elapsed);
    const remaining = targets(state);
    get('tide').textContent = (tide.low ? '浅滩开放' : '浅滩被淹') + ' · ' + Math.ceil(tide.remaining) + ' 秒';
    const time = state.elapsed.toFixed(1);
    get('clock').textContent = time + (state.task.limit ? ' / ' + state.task.limit : '') + ' 秒';
    const finished = state.status !== 'walking';
    get('target').textContent = finished ? '' : remaining[0] === 'dock'
      ? '回到码头交回签收单。'
      : '送往 ' + remaining.map((id) => stops[id].name).join('、') + '（' + state.deliveries.length + ' / ' + state.task.destinations.length + '）';
    get('overlay').dataset.status = state.status;
    panel.dataset.phase = state.status;
    get('next').hidden = state.status !== 'won' || index === errands.length - 1;
    plot(tide.low, finished ? [] : remaining);
    scene.updateWalk(state, tide.low, finished ? [] : remaining);
  }

  function finish(message) {
    if (state.status === 'won') {
      renderRecords();
      const time = Math.round(state.elapsed * 1000);
      const personalBest = time < (records[state.task.id] ?? Infinity);
      if (personalBest) {
        records[state.task.id] = time;
        try { localStorage.setItem(recordsKey, JSON.stringify(records)); } catch { /* Keep the time for this visit. */ }
        renderRecords();
      }
      message += ' 用时 ' + (time / 1000).toFixed(1) + ' 秒。' +
        (time <= state.task.target * 1000 ? '达成目标。' : '') + (personalBest ? '刷新个人纪录。' : '');
    }
    clearInputs();
    get('status').textContent = message;
  }

  function clearInputs() {
    keys.clear();
    pointers.clear();
    pulses.clear();
    for (const button of buttons) button.classList.remove('is-pressed');
  }

  function request() {
    if (state?.status === 'walking' && !animation && visible && !document.hidden)
      animation = requestAnimationFrame(tick);
  }

  function tick(time) {
    animation = 0;
    const delta = previous ? Math.min(.06, (time - previous) / 1000) : 0;
    previous = time;
    const held = new Set([...keys].map((key) => directions[key]));
    for (const direction of pointers.values()) held.add(direction);
    for (const [direction, until] of pulses) {
      if (time < until) held.add(direction);
      else pulses.delete(direction);
    }
    const horizontal = Number(held.has('right')) - Number(held.has('left'));
    const vertical = Number(held.has('down')) - Number(held.has('up'));
    started ||= Boolean(horizontal || vertical);
    if (started) {
      const result = walk(state, delta, horizontal, vertical);
      state = result.state;
      if (state.status !== 'walking') finish(result.message);
      else if (result.message) get('status').textContent = result.message;
      render();
    }
    if (started || held.size) request();
    else previous = 0;
  }

  function begin(choice) {
    if (!scene) return;
    onBegin();
    cancelAnimationFrame(animation);
    animation = 0;
    previous = 0;
    started = false;
    clearInputs();
    index = choice;
    state = startErrand(errands[choice]);
    intro.hidden = true;
    panel.hidden = false;
    controls.hidden = true;
    get('overlay').hidden = false;
    frame.classList.add('is-walking');
    get('title').textContent = state.task.name;
    get('status').textContent = '货已装好。开始移动后计时。';
    scene.setWalking(true);
    render();
    get('title').focus({ preventScroll: true });
  }

  function exit(focus = true) {
    if (!state) return;
    state = null;
    cancelAnimationFrame(animation);
    animation = 0;
    clearInputs();
    scene?.setWalking(false);
    frame.classList.remove('is-walking');
    intro.hidden = false;
    panel.hidden = true;
    get('overlay').hidden = true;
    controls.hidden = !scene;
    if (focus) get('start').focus({ preventScroll: true });
  }

  addEventListener('keydown', (event) => {
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    const direction = directions[key];
    if (state?.status !== 'walking' || !direction || event.altKey || event.metaKey || event.ctrlKey) return;
    event.preventDefault();
    keys.add(key);
    request();
  });
  addEventListener('keyup', (event) => keys.delete(event.key.length === 1 ? event.key.toLowerCase() : event.key));
  addEventListener('blur', clearInputs);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) clearInputs();
    previous = 0;
    if (started) request();
  });
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (!visible) {
      cancelAnimationFrame(animation);
      animation = 0;
      previous = 0;
      clearInputs();
    } else request();
  }).observe(viewport);

  for (const button of buttons) {
    const direction = button.dataset.courierDirection;
    button.addEventListener('pointerdown', (event) => {
      if (event.button !== 0 || state?.status !== 'walking') return;
      button.setPointerCapture(event.pointerId);
      pointers.set(event.pointerId, direction);
      pulses.set(direction, performance.now() + 90);
      button.classList.add('is-pressed');
      request();
    });
    button.addEventListener('lostpointercapture', (event) => {
      pointers.delete(event.pointerId);
      button.classList.remove('is-pressed');
    });
    button.addEventListener('click', (event) => {
      if (event.detail !== 0 || state?.status !== 'walking') return;
      pulses.set(direction, performance.now() + 180);
      request();
    });
  }

  get('start').addEventListener('click', () => {
    renderRecords();
    const unfinished = errands.findIndex(({ id }) => !records[id]);
    begin(unfinished < 0 ? 0 : unfinished);
  });
  get('exit').addEventListener('click', () => exit());
  get('retry').addEventListener('click', () => begin(index));
  get('next').addEventListener('click', () => begin(index + 1));
  port.querySelectorAll('[data-courier-select]').forEach((button) => {
    button.addEventListener('click', () => {
      begin(Number(button.dataset.courierSelect));
      frame.scrollIntoView({ block: 'start' });
    });
  });
  addEventListener('pageshow', renderRecords);
  addEventListener('storage', (event) => {
    if (event.key === recordsKey || event.key === null) renderRecords();
  });

  return {
    exit: () => exit(false),
    attach(renderer) {
      scene = renderer;
      if (!renderer) exit(false);
      get('start').hidden = !renderer;
      get('section').hidden = !renderer;
      renderRecords();
    },
  };
}
