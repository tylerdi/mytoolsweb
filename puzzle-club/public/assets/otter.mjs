import { adjacent, cargoTotal, chest, color, current, hintFor, playMove, shells, stages, startStage } from './otter-engine.mjs';
import { createWaterEffects } from './otter-effects.mjs';

const root = document.querySelector('[data-otter]');
const get = (name) => root.querySelector('[data-' + name + ']');
const board = get('board');
const levelButtons = [...root.querySelectorAll('[data-level]')];
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const water = createWaterEffects(get('splash'), reducedMotion);
const scoresKey = 'puzzle-club:otter:v1';
const checkpointKey = 'puzzle-club:otter:checkpoint:v1';
const tutorial = [32, 33];
const directions = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };

function readScores() {
  try {
    const stored = JSON.parse(localStorage.getItem(scoresKey));
    return Object.fromEntries(stages.flatMap(({ id }) =>
      Number.isSafeInteger(stored?.[id]) && stored[id] > 0 ? [[id, stored[id]]] : []));
  } catch {
    return {};
  }
}

const scores = readScores();
let state;
let levelIndex = 0;
let generation = 0;
let selection = null;
let marked = [];
let busy = false;
let focusIndex = 0;
let cells = [];
let pointer = null;
let pressedNext = false;

function nextUncleared() {
  const index = stages.findIndex(({ id }) => !scores[id]);
  return index < 0 ? stages.length : index;
}

function isUnlocked(index) {
  return Boolean(scores[stages[index]?.id]) || index <= nextUncleared();
}

function readCheckpoint(stage) {
  try {
    const saved = JSON.parse(localStorage.getItem(checkpointKey));
    if (saved?.id !== stage.id || saved.budget !== stage.moves) return null;
    const { board, ice, moves, random, rescued, score, bestChain } = saved;
    const area = stage.size ** 2;
    const total = cargoTotal(stage);
    if (!Array.isArray(board) || board.length !== area ||
        !board.every((tile) => tile === chest || (Number.isInteger(tile) &&
          ((tile >= 0 && tile < shells.length) || (tile >= current && tile < current + shells.length)))) ||
        !Array.isArray(ice) || ice.length !== area ||
        !ice.every((layers, index) => [0, 1, 2].includes(layers) && (!layers || board[index] !== chest)) ||
        ![moves, random, rescued, score, bestChain].every(Number.isSafeInteger) ||
        moves < 1 || moves >= stage.moves || random < 0 || random > 0xffffffff ||
        rescued < 0 || rescued >= total || board.filter((tile) => tile === chest).length + rescued !== total ||
        score < 0 || bestChain < 0) return null;
    return { stage, board, ice, moves, random, rescued, score, bestChain };
  } catch {
    return null;
  }
}

function storeCheckpoint(stage, next = null) {
  try {
    if (next) {
      const { board, ice, moves, random, rescued, score, bestChain } = next;
      localStorage.setItem(checkpointKey, JSON.stringify({
        id: stage.id, budget: stage.moves, board, ice, moves, random, rescued, score, bestChain,
      }));
    } else {
      const saved = JSON.parse(localStorage.getItem(checkpointKey));
      if (saved?.id === stage.id) localStorage.removeItem(checkpointKey);
    }
  } catch { /* Play remains available if storage is disabled. */ }
}

function moveIndex(index, rowDelta, columnDelta) {
  const size = state.stage.size;
  const row = Math.floor(index / size) + rowDelta;
  const column = index % size + columnDelta;
  return row >= 0 && row < size && column >= 0 && column < size ? row * size + column : null;
}

function createBoard() {
  const { size, exits } = state.stage;
  board.style.setProperty('--size', size);
  const children = [];
  cells = [];
  for (let row = 0; row < size; row++) {
    const strip = document.createElement('div');
    strip.className = 'otter-row';
    strip.setAttribute('role', 'row');
    for (let col = 0; col < size; col++) {
      const index = row * size + col;
      const holder = document.createElement('div');
      holder.className = 'otter-cell';
      holder.setAttribute('role', 'gridcell');
      const cell = document.createElement('button');
      cell.type = 'button';
      cell.className = 'otter-tile';
      cell.dataset.square = index;
      cell.tabIndex = index === focusIndex ? 0 : -1;
      const piece = document.createElement('span');
      piece.className = 'otter-piece';
      piece.setAttribute('aria-hidden', 'true');
      cell.append(piece);
      holder.append(cell);
      strip.append(holder);
      cells.push(cell);
    }
    children.push(strip);
  }
  board.replaceChildren(...children);
  const slots = Array.from({ length: size }, (_, col) => {
    const slot = document.createElement('i');
    if (exits.includes(col)) slot.className = 'otter-exit';
    return slot;
  });
  get('exits').style.setProperty('--size', size);
  get('exits').replaceChildren(...slots);
}

const finished = () => state.rescued === cargoTotal(state.stage) || state.moves === 0;

function setFocus(index, focus = true) {
  cells[focusIndex].tabIndex = -1;
  focusIndex = index;
  cells[index].tabIndex = 0;
  if (focus) cells[index].focus({ preventScroll: true });
}

function draw(snapshot = state) {
  const size = state.stage.size;
  cells.forEach((cell, index) => {
    const tile = snapshot.board[index];
    const ice = snapshot.ice[index];
    const piece = cell.firstElementChild;
    piece.dataset.kind = tile === chest ? 'chest' : tile < 0 ? 'empty' : color(tile);
    piece.classList.toggle('wave', tile >= current);
    cell.dataset.ice = ice;
    cell.classList.toggle('marked', marked.includes(index));
    cell.classList.toggle('chosen', index === selection);
    cell.classList.toggle('outlet', Math.floor(index / size) === size - 1 && state.stage.exits.includes(index % size));
    const label = tile === chest ? '宝箱' : tile < 0 ? '空格' : (tile >= current ? '横流水贝 · ' : '') + shells[color(tile)];
    const description = [label, ice && ice + ' 层冰', cell.classList.contains('outlet') && '打捞口'].filter(Boolean);
    cell.setAttribute('aria-label', '第 ' + (Math.floor(index / size) + 1) + ' 行第 ' + (index % size + 1) + ' 格，' + description.join('，'));
    cell.setAttribute('aria-pressed', index === selection);
  });
}

function updateHUD() {
  get('moves').textContent = state.moves;
  get('moves').classList.toggle('low', state.moves <= 3);
  get('cargo').textContent = state.rescued + ' / ' + cargoTotal(state.stage);
  get('score').textContent = state.score.toLocaleString('zh-CN');
  get('progress').textContent = Object.keys(scores).length + ' / ' + stages.length + ' 通关';
  levelButtons.forEach((button, index) => {
    const score = scores[stages[index].id];
    const locked = !isUnlocked(index);
    button.disabled = locked;
    button.setAttribute('aria-current', levelIndex === index ? 'step' : 'false');
    button.querySelector('small').textContent = score ? score + ' 分' : locked ? '未解锁' : '';
  });
}

function setBusy(value) {
  busy = value;
  board.setAttribute('aria-busy', value);
  get('hint').disabled = value || finished();
}

function start(index, resume = false) {
  if (!isUnlocked(index)) return;
  generation++;
  water.reset();
  levelIndex = index;
  const stage = stages[index];
  const checkpoint = resume && index === nextUncleared() ? readCheckpoint(stage) : null;
  if (!resume) storeCheckpoint(stage);
  state = checkpoint ?? startStage(stage);
  selection = null;
  const tutorialOpening = index === 0 && !checkpoint;
  marked = tutorialOpening ? tutorial : [];
  focusIndex = tutorialOpening ? tutorial[0] : 0;
  pointer = null;
  get('stage-meta').textContent = '第 ' + (index + 1) + ' 关 · ' + stage.difficulty;
  get('stage').textContent = state.stage.name;
  get('lesson').textContent = state.stage.lesson;
  get('status').textContent = checkpoint ? '已恢复棋盘，还剩 ' + state.moves + ' 步。' :
    tutorialOpening ? '点亮框里的两个棋子，或从一格划向另一格。' : '点相邻两格交换，或在棋盘上滑动。';
  get('combo').hidden = true;
  get('outcome').hidden = true;
  createBoard();
  draw();
  updateHUD();
  setBusy(false);
}

function playEffects(effects, keyframes, duration) {
  if (reducedMotion.matches || !effects.length) return Promise.resolve();
  return Promise.all(effects.map(({ piece, distance }) =>
    piece.animate(keyframes(distance), { duration, easing: 'ease-out' }).finished.catch(() => {})));
}

function exchangePieces(a, b, reversed = false) {
  const distance = (from, to) => {
    const first = cells[from].getBoundingClientRect();
    const last = cells[to].getBoundingClientRect();
    return 'translate(' + (last.x - first.x) + 'px,' + (last.y - first.y) + 'px)';
  };
  const pieces = [
    { piece: cells[a].firstElementChild, distance: distance(a, b) },
    { piece: cells[b].firstElementChild, distance: distance(b, a) },
  ];
  return playEffects(pieces, (transform) => {
    const frames = [{ transform: 'translate(0,0)' }, { transform }];
    return reversed ? [...frames, frames[0]] : frames;
  }, reversed ? 210 : 140);
}

function showCombo(text, tone) {
  const combo = get('combo');
  combo.getAnimations().forEach((animation) => animation.cancel());
  combo.dataset.tone = tone;
  combo.textContent = text;
  combo.hidden = false;
  if (!reducedMotion.matches) {
    combo.animate([
      { transform: 'translate(-50%, 11px) scale(.78)', opacity: .15 },
      { transform: 'translate(-50%, -2px) scale(1.07)', opacity: 1, offset: .62 },
      { transform: 'translate(-50%, 0) scale(1)', opacity: 1 },
    ], { duration: 250, easing: 'cubic-bezier(.16,.9,.25,1)' });
  }
}

async function animateMove(result, version) {
  for (const frame of result.frames) {
    if (version !== generation) return;
    if (frame.event === 'swap') {
      await exchangePieces(frame.a, frame.b);
      if (version !== generation) return;
      draw(frame);
    } else if (frame.event === 'clear') {
      if (frame.waves) showCombo('横流水贝！', 'wave');
      else if (frame.chain > 1) showCombo(frame.chain + ' 连消！', 'chain');
      draw(frame);
      water.clear(frame, cells, state.stage.size);
      const duration = frame.waves ? 233 : frame.chain > 4 ? 112 : 165;
      const clears = playEffects(frame.cleared.map((index) => ({ piece: cells[index].firstElementChild, distance: frame.ice[index] > 1 })),
        (cracked) => cracked
          ? [{ filter: 'brightness(1)' }, { filter: 'brightness(2.2)' }, { filter: 'brightness(1)' }]
          : [{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(1.15)', opacity: .9 }, { transform: 'scale(.2)', opacity: .08 }],
        duration);
      const shifts = playEffects(frame.shifts.map(({ from, to }) => ({
        piece: cells[to].firstElementChild,
        distance: cells[from].getBoundingClientRect().x - cells[to].getBoundingClientRect().x,
      })), (distance) => [{ transform: 'translateX(' + distance + 'px)' }, { transform: 'translateX(0)' }], duration);
      await Promise.all([clears, shifts]);
    } else if (frame.event === 'fall') {
      draw(frame);
      if (frame.rescued) {
        water.cargo(frame.cargo, cells);
        showCombo('打捞成功！', 'gold');
      }
      const stride = cells[state.stage.size].getBoundingClientRect().y - cells[0].getBoundingClientRect().y;
      const effects = frame.fall.flatMap((from, index) => from === null
        ? [] : [{ piece: cells[index].firstElementChild, distance: (from - Math.floor(index / state.stage.size)) * stride }]);
      await playEffects(effects, (distance) => [
        { transform: 'translateY(' + distance + 'px)' },
        { transform: 'translateY(0) scale(1.03,.93)', offset: .83 },
        { transform: 'translateY(0) scale(1)' },
      ], frame.rescued ? 315 : 176);
    } else {
      draw(frame);
    }
  }
}

function nextStage() {
  const following = levelIndex + 1;
  if (following < stages.length && isUnlocked(following)) return following;
  const unfinished = nextUncleared();
  return unfinished < stages.length ? unfinished : null;
}

function showOutcome() {
  const victory = state.rescued === cargoTotal(state.stage);
  const campaignComplete = nextUncleared() === stages.length;
  const next = victory ? nextStage() : null;
  get('outcome-title').textContent = victory
    ? campaignComplete ? '全部 ' + stages.length + ' 关通关！' : '宝箱全部捞到了！'
    : '步数用完了';
  get('outcome-detail').textContent = victory
    ? state.score + ' 分 · 最长 ' + state.bestChain + ' 连消 · 剩余 ' + state.moves + ' 步'
    : '已打捞 ' + state.rescued + ' / ' + cargoTotal(state.stage) + ' 只宝箱。';
  get('next').textContent = next === null ? '再捞一次' : next === levelIndex + 1 ? '下一关 →' : '继续闯关 →';
  get('outcome').hidden = false;
  get('outcome').dataset.victory = victory;
  get('next').focus({ preventScroll: true });
}

async function trySwap(a, b) {
  if (busy || finished()) return;
  const version = generation;
  const from = state;
  const result = playMove(state, a, b, true);
  selection = null;
  if (result) marked = [];
  draw();
  setBusy(true);
  if (!result) {
    if (state.ice[a] || state.ice[b]) get('status').textContent = '冰格不能交换。用周围的同款棋子凑三消，先裂一层冰。';
    else if (state.board[a] === chest || state.board[b] === chest) get('status').textContent = '宝箱可以横移，消掉下面的棋子就能让它下沉。';
    else get('status').textContent = '这一换凑不出三连，步数没变。';
    await exchangePieces(a, b, true);
    if (version === generation) setBusy(false);
    return;
  }
  if (result.state.rescued === cargoTotal(state.stage)) {
    const stored = readScores();
    for (const [id, score] of Object.entries(stored)) scores[id] = Math.max(scores[id] ?? 0, score);
    scores[state.stage.id] = Math.max(scores[state.stage.id] ?? 0, result.state.score);
    try { localStorage.setItem(scoresKey, JSON.stringify(scores)); } catch { /* Keep the scores for this session. */ }
    storeCheckpoint(state.stage);
  } else if (levelIndex === nextUncleared()) {
    storeCheckpoint(state.stage, result.state.moves ? result.state : null);
  }
  await animateMove(result, version);
  if (version !== generation) return;
  state = result.state;
  const outcome = [];
  if (state.rescued > from.rescued) outcome.push('捞到 ' + (state.rescued - from.rescued) + ' 只宝箱');
  if (result.formed) outcome.push('造出了横流水贝');
  if (result.broken) outcome.push('裂开 ' + result.broken + ' 层冰');
  if (result.chain > 1) outcome.push(result.chain + ' 连消');
  if (result.frames.at(-1)?.event === 'shuffle') outcome.push('水流重新排列了贝壳');
  get('status').textContent = outcome.length ? outcome.join(' · ') : '还剩 ' + state.moves + ' 步。';
  get('combo').hidden = true;
  draw();
  updateHUD();
  if (!reducedMotion.matches) {
    const updated = [state.score > from.score && get('score-hud'), state.rescued > from.rescued && get('cargo-hud')].filter(Boolean);
    updated.forEach((item) => item.animate([
      { backgroundColor: '#fff0af', transform: 'scale(1.09)' },
      { backgroundColor: '#e5efe5', transform: 'scale(1)' },
    ], { duration: 310, easing: 'ease-out' }));
  }
  setBusy(false);
  if (finished()) showOutcome();
}

function choose(index) {
  if (busy || finished()) return;
  setFocus(index);
  if (selection !== null && adjacent(state.stage.size, selection, index)) {
    void trySwap(selection, index);
    return;
  }
  selection = index === selection ? null : index;
  draw();
}

board.addEventListener('pointerdown', (event) => {
  const tile = event.target.closest('[data-square]');
  if (!tile || event.button !== 0 || !event.isPrimary || busy || finished()) return;
  pointer = { id: event.pointerId, index: Number(tile.dataset.square), x: event.clientX, y: event.clientY };
  board.setPointerCapture(event.pointerId);
});

board.addEventListener('pointerup', (event) => {
  if (!pointer || pointer.id !== event.pointerId) return;
  const origin = pointer;
  pointer = null;
  const x = event.clientX - origin.x;
  const y = event.clientY - origin.y;
  if (Math.max(Math.abs(x), Math.abs(y)) < 13) {
    choose(origin.index);
    return;
  }
  const horizontal = Math.abs(x) >= Math.abs(y);
  const target = moveIndex(origin.index, horizontal ? 0 : Math.sign(y), horizontal ? Math.sign(x) : 0);
  if (target !== null) {
    setFocus(target);
    void trySwap(origin.index, target);
  }
});
board.addEventListener('pointercancel', () => { pointer = null; });

board.addEventListener('click', (event) => {
  const tile = event.target.closest('[data-square]');
  if (tile && event.detail === 0) choose(Number(tile.dataset.square));
});

board.addEventListener('keydown', (event) => {
  const offset = directions[event.key];
  if (!offset || busy || finished()) return;
  event.preventDefault();
  const target = moveIndex(focusIndex, ...offset);
  if (target === null) return;
  if (event.shiftKey) {
    const origin = focusIndex;
    setFocus(target);
    void trySwap(origin, target);
  } else {
    setFocus(target);
  }
});

root.addEventListener('pointerdown', (event) => {
  pressedNext = Boolean(event.target.closest('[data-next]'));
});

root.addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (!button) return;
  if (button.hasAttribute('data-level')) {
    const index = Number(button.dataset.level);
    if (!isUnlocked(index) || index === levelIndex) return;
    start(index, true);
    setFocus(focusIndex);
  } else if (button.hasAttribute('data-restart')) {
    start(levelIndex);
    setFocus(focusIndex);
  } else if (button.hasAttribute('data-next')) {
    // A touch ending on the winning tile can produce a click on the newly visible button.
    if (event.detail > 0 && !pressedNext) return;
    const victory = state.rescued === cargoTotal(state.stage);
    const next = victory ? nextStage() : null;
    start(next ?? levelIndex, next !== null);
    setFocus(focusIndex);
  } else if (button.hasAttribute('data-hint')) {
    marked = hintFor(state) ?? [];
    selection = null;
    get('status').textContent = marked.length ? '试着交换两枚亮框里的棋子。' : '当前没有可交换的位置。';
    draw();
  }
});

start(Math.min(nextUncleared(), stages.length - 1), true);
root.hidden = false;
