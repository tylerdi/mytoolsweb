import { buoys, connections, harborRadius, lanePoint, lanes, sail, sailingScale, startVoyage, voyages, voyageStatus, weightOnBoard } from './harbor-voyage.mjs';

export function mountVoyages(port, onBegin) {
  const get = (name) => port.querySelector('[data-voyage-' + name + ']');
  const frame = port.querySelector('.harbor-map');
  const intro = port.querySelector('[data-harbor-intro]');
  const map = get('map');
  const canvas = get('lines');
  const ctx = canvas.getContext('2d');
  const controls = port.querySelector('[data-harbor-controls]');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const storeKey = 'puzzle-club:harbor-voyages:v1';
  let records = {};
  let scene;
  let index = 0;
  let state;
  let passage;
  let lastLeg = [];
  let animating = 0;
  let width = 1;
  let height = 1;
  let scale = 1;

  function readRecords() {
    try {
      const previous = JSON.parse(localStorage.getItem(storeKey));
      for (const voyage of voyages) {
        const fuel = previous?.[voyage.id];
        if (Number.isInteger(fuel) && fuel >= 0 && fuel < voyage.fuel)
          records[voyage.id] = Math.max(records[voyage.id] ?? 0, fuel);
      }
    } catch { /* Progress remains available in memory. */ }
  }

  function renderRecords() {
    readRecords();
    let cleared = 0;
    for (const voyage of voyages) {
      const best = records[voyage.id];
      const done = Number.isInteger(best);
      if (done) cleared++;
      port.querySelector('[data-voyage-best="' + voyage.id + '"]').textContent = done ? '纪录 · 剩 ' + best + ' 格油' : '待出航';
    }
    get('records').textContent = '出海纪录 · 完成 ' + cleared + ' / ' + voyages.length + ' 个航次';
    get('records').hidden = false;
  }

  function point({ x, z }) {
    return [width / 2 + x * scale, height / 2 + z * scale];
  }

  const markers = new Map();
  const spotList = get('buoys');
  for (const [id, location] of Object.entries(buoys)) {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.buoy = id;
    button.className = 'harbor-buoy';
    const sign = document.createElement('span');
    sign.setAttribute('aria-hidden', 'true');
    const cost = document.createElement('small');
    button.append(sign, cost);
    button.addEventListener('click', () => choose(id));
    button.title = location.name;
    spotList.append(button);
    markers.set(id, { button, sign, cost });
  }
  const boat = document.createElement('span');
  boat.className = 'harbor-chart-boat';
  boat.setAttribute('aria-hidden', 'true');
  spotList.append(boat);

  function outline() {
    ctx.beginPath();
    for (let n = 0; n <= 64; n++) {
      const angle = n / 64 * Math.PI * 2;
      const radius = harborRadius(angle);
      const place = point({ x: Math.cos(angle) * radius * 1.28, z: Math.sin(angle) * radius * .91 });
      if (n === 0) ctx.moveTo(...place);
      else ctx.lineTo(...place);
    }
    ctx.closePath();
    ctx.fillStyle = '#476e61';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#8aa47e';
    ctx.stroke();
  }

  function trace(from, to, color, thickness, dashed) {
    ctx.beginPath();
    for (let i = 0; i <= 20; i++) {
      const place = point(lanePoint(from, to, i / 20));
      if (!i) ctx.moveTo(...place);
      else ctx.lineTo(...place);
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = thickness;
    ctx.setLineDash(dashed ? [4, 5] : []);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  function plot() {
    if (!state) return;
    const next = new Map(connections(state.at).map((leg) => [leg.to, leg.cost]));
    if (ctx) {
      ctx.clearRect(0, 0, width, height);
      if (!scene) outline();
      for (const [from, to] of lanes) trace(from, to, '#c5e7dc75', 1.25, true);
      if (lastLeg.length) trace(...lastLeg, '#71d6c3', 2.2, false);
      if (voyageStatus(state) === 'sailing' && !passage) {
        for (const [to, cost] of next) {
          if (cost <= state.fuel) trace(state.at, to, '#ffd98f', 2.7, false);
        }
      }
    }
    for (const [id, { button }] of markers) {
      const [x, y] = point(buoys[id]);
      button.style.left = x + 'px';
      button.style.top = y + 'px';
    }
  }

  function resize() {
    if (!state || map.hidden) return;
    width = map.clientWidth;
    height = map.clientHeight;
    scale = sailingScale(width, height);
    const dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
    plot();
    updateBoat();
  }

  function updateBoat() {
    const moving = passage ? lanePoint(passage.from, passage.to, passage.progress) : buoys[state.at];
    const ahead = passage ? lanePoint(passage.from, passage.to, Math.min(1, passage.progress + .02)) : null;
    scene?.moveBoat(moving, ahead);
    const [x, y] = point(moving);
    boat.style.left = x + 'px';
    boat.style.top = y + 'px';
    boat.classList.toggle('is-moored', !passage);
    boat.hidden = Boolean(scene && passage);
  }

  function render(message) {
    const { voyage } = state;
    const onward = new Map(connections(state.at).map(({ to, cost }) => [to, cost]));
    const phase = voyageStatus(state);
    get('title').textContent = voyage.name;
    get('advice').textContent = voyage.advice;
    get('fuel').textContent = state.fuel + ' / ' + voyage.fuel;
    get('weight').textContent = weightOnBoard(state) + ' / ' + voyage.capacity;
    get('delivered').textContent = state.delivered.length + ' / ' + voyage.cargo.length;
    get('status').textContent = message;
    get('panel').dataset.phase = phase;
    get('next').hidden = phase !== 'won' || index >= voyages.length - 1;
    const badges = voyage.cargo.map((item) => {
      const entry = document.createElement('li');
      const label = state.delivered.includes(item) ? '已卸货' : state.loaded.includes(item) ? '在船上' : buoys[item.buoy].name;
      entry.textContent = item.name + ' · ' + label + ' · ' + item.weight + ' 格';
      return entry;
    });
    get('cargo').replaceChildren(...badges);

    for (const [id, { button, sign, cost }] of markers) {
      const cargo = voyage.cargo.find((item) => item.buoy === id && !state.delivered.includes(item) && !state.loaded.includes(item));
      const price = onward.get(id);
      const reachable = phase === 'sailing' && !passage && Number.isInteger(price) && price <= state.fuel;
      button.setAttribute('aria-disabled', String(!reachable));
      button.tabIndex = reachable ? 0 : -1;
      button.classList.toggle('is-reachable', reachable);
      button.classList.toggle('is-current', state.at === id);
      button.classList.toggle('has-cargo', Boolean(cargo));
      sign.textContent = id === 'home' ? '⚓' : cargo ? '◆' : '•';
      cost.textContent = reachable ? String(price) : '';
      cost.hidden = !reachable;
      button.setAttribute('aria-label', [buoys[id].name, cargo && cargo.name, reachable && '耗油 ' + price + ' 格'].filter(Boolean).join('，'));
      button.title = button.getAttribute('aria-label');
    }
    plot();
  }

  function finish(result, keyboard) {
    lastLeg = [state.at, result.state.at];
    state = result.state;
    passage = null;
    const phase = voyageStatus(state);
    let note = result.message;
    if (phase === 'won') {
      readRecords();
      const previous = records[state.voyage.id];
      records[state.voyage.id] = Math.max(previous ?? 0, state.fuel);
      try { localStorage.setItem(storeKey, JSON.stringify(records)); } catch { /* Keep the record in memory. */ }
      renderRecords();
      note = '全数送回码头，剩余 ' + state.fuel + ' 格油' + (previous === undefined || state.fuel > previous ? '，刷新纪录。' : '。');
    } else if (phase === 'failed') {
      note = '剩余燃油开不到下一个浮标，重新出航再试一条路线。';
    }
    render(note);
    updateBoat();
    if (keyboard) {
      if (phase !== 'sailing') (get('next').hidden ? get('retry') : get('next')).focus({ preventScroll: true });
      else [...markers.values()].find(({ button }) => button.tabIndex === 0)?.button.focus({ preventScroll: true });
    }
  }

  function choose(id) {
    if (!state || passage) return;
    const result = sail(state, id);
    if (!result) return;
    const keyboard = markers.get(id).button.matches(':focus-visible');
    if (reduced.matches) {
      finish(result, keyboard);
      return;
    }
    const from = state.at;
    passage = { from, to: id, progress: 0 };
    render('正在驶向' + buoys[id].name + '…');
    updateBoat();
    const duration = 370 + Math.hypot(buoys[from].x - buoys[id].x, buoys[from].z - buoys[id].z) * 18;
    const start = performance.now();
    function tick(now) {
      if (!passage) return;
      const ratio = Math.min((now - start) / duration, 1);
      passage.progress = ratio * ratio * (3 - 2 * ratio);
      updateBoat();
      if (ratio < 1) animating = requestAnimationFrame(tick);
      else finish(result, keyboard);
    }
    animating = requestAnimationFrame(tick);
  }

  function begin(choice) {
    onBegin();
    cancelAnimationFrame(animating);
    index = choice;
    state = startVoyage(voyages[index]);
    passage = null;
    lastLeg = [];
    map.hidden = false;
    intro.hidden = true;
    get('panel').hidden = false;
    frame.classList.add('is-sailing');
    controls.hidden = true;
    get('title').focus({ preventScroll: true });
    scene?.setSailing(true);
    render('点亮起的浮标出航。浮标旁的数字是这一段的油耗。');
    resize();
    updateBoat();
  }

  function returnToPort(focus = true) {
    if (!state) return;
    cancelAnimationFrame(animating);
    passage = null;
    state = null;
    get('panel').hidden = true;
    map.hidden = true;
    frame.classList.remove('is-sailing');
    intro.hidden = false;
    scene?.setSailing(false);
    controls.hidden = !scene;
    if (focus) get('start').focus({ preventScroll: true });
  }

  get('start').hidden = false;
  get('section').hidden = false;
  get('start').addEventListener('click', () => {
    renderRecords();
    const unfinished = voyages.findIndex(({ id }) => records[id] === undefined);
    begin(unfinished < 0 ? 0 : unfinished);
  });
  get('exit').addEventListener('click', () => returnToPort());
  get('retry').addEventListener('click', () => begin(index));
  get('next').addEventListener('click', () => begin(index + 1));
  port.querySelectorAll('[data-voyage-select]').forEach((button) => {
    button.addEventListener('click', () => {
      begin(Number(button.dataset.voyageSelect));
      frame.scrollIntoView({ block: 'start' });
    });
  });
  new ResizeObserver(resize).observe(map);
  addEventListener('pageshow', renderRecords);
  addEventListener('storage', (event) => {
    if (event.key === storeKey || event.key === null) renderRecords();
  });
  renderRecords();

  return {
    exit: () => returnToPort(false),
    attach(renderer) {
      scene = renderer;
      map.classList.toggle('has-scene', Boolean(scene));
      controls.hidden = Boolean(state) || !scene;
      if (state) {
        scene?.setSailing(true);
        plot();
        updateBoat();
      }
    },
  };
}
