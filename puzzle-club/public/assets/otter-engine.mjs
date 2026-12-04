export const chest = 6;
export const current = 10;
export const color = (tile) => tile % current;
export const shells = ['珊瑚枝', '金扇贝', '海草螺', '月亮贝', '紫海星'];

export const stages = [
  {
    id: 'first-find', name: '第一只宝箱', difficulty: '入门', size: 6, moves: 6, seed: 18, exits: [2],
    rows: ['013240', '241031', '032104', '324210', '24X320', '112104'],
    lesson: '把发光的两枚贝壳交换，凑出横排三个金扇贝。',
  },
  {
    id: 'deeper', name: '沙底亮光', difficulty: '入门', size: 7, moves: 12, seed: 21, exits: [3],
    cargo: [[2, 3]],
    lesson: '优先消掉宝箱下面的贝壳。箱子顺着水往下沉，到蓝色打捞口就能收走。',
  },
  {
    id: 'thin-ice', name: '碎冰水道', difficulty: '进阶', size: 7, moves: 14, seed: 5, exits: [1, 5],
    cargo: [[2, 1], [3, 5]], ice: [[4, 1, 1], [5, 5, 2], [5, 4, 1]],
    lesson: '冰格里的贝壳照样能凑三消。每消一次裂一层，两层冰得消两次。',
  },
  {
    id: 'cross-tide', name: '横流礁湾', difficulty: '进阶', size: 7, moves: 15, seed: 20, exits: [1, 5],
    cargo: [[2, 2], [3, 4]], ice: [[5, 2, 2], [5, 4, 1], [5, 5, 1]],
    lesson: '四连会造出横流水贝。把它和邻贝交换，清掉整行，还能把同排宝箱推向打捞口。',
  },
  {
    id: 'two-mouths', name: '双口沉船', difficulty: '挑战', size: 8, moves: 19, seed: 6, exits: [1, 6],
    cargo: [[1, 1], [2, 3], [2, 6]], ice: [[4, 1, 2], [5, 2, 2], [6, 3, 1], [6, 6, 2]],
    lesson: '三只箱子、两个打捞口。可以把间隔一列的宝箱横移一格，每移一次花一步。',
  },
  {
    id: 'last-cargo', name: '沉船最深处', difficulty: '挑战', size: 8, moves: 22, seed: 12, exits: [2, 5],
    cargo: [[1, 1], [2, 4], [3, 6]], ice: [[3, 2, 2], [4, 4, 2], [5, 5, 1], [5, 6, 2], [6, 2, 2], [6, 5, 2]],
    lesson: '先看打捞口上方的两层冰，再决定哪只箱子值得绕路。',
  },
];

export function adjacent(size, a, b) {
  return Math.abs(Math.floor(a / size) - Math.floor(b / size)) + Math.abs(a % size - b % size) === 1;
}

function runs(board, size) {
  const groups = [];
  for (const stride of [1, size]) {
    for (let lane = 0; lane < size; lane++) {
      const start = stride === 1 ? lane * size : lane;
      for (let offset = 0; offset < size;) {
        const first = start + offset * stride;
        const tile = board[first];
        let end = offset + 1;
        if (tile >= 0 && tile !== chest) {
          while (end < size) {
            const next = board[start + end * stride];
            if (next < 0 || color(next) !== color(tile)) break;
            end++;
          }
        }
        if (end - offset >= 3) groups.push(Array.from({ length: end - offset }, (_, i) => first + i * stride));
        offset = end;
      }
    }
  }
  return groups;
}

function nextColor(state) {
  state.random = (Math.imul(state.random, 1664525) + 1013904223) >>> 0;
  return (state.random >>> 16) % shells.length;
}

function swapped(board, a, b) {
  const next = [...board];
  [next[a], next[b]] = [next[b], next[a]];
  return next;
}

function inspect(state, a, b) {
  const { stage, board, ice } = state;
  const size = stage.size;
  if (a < 0 || b < 0 || a >= board.length || b >= board.length || !adjacent(size, a, b) || ice[a] || ice[b]) return null;
  if (board[a] === chest || board[b] === chest) {
    if (board[a] === board[b] || b - a === size || a - b === size) return null;
    return { board: swapped(board, a, b), groups: [], powered: [] };
  }
  const next = swapped(board, a, b);
  const powered = [a, b].filter((index) => next[index] >= current);
  const groups = runs(next, size);
  return powered.length || groups.length ? { board: next, groups, powered } : null;
}

export function movesFor(state) {
  const size = state.stage.size;
  const moves = [];
  for (let a = 0; a < state.board.length; a++) {
    for (const b of [a + 1, a + size]) {
      if (inspect(state, a, b)) moves.push([a, b]);
    }
  }
  return moves;
}

function fillWithoutMatches(state) {
  const { stage, board, ice } = state;
  const size = stage.size;
  do {
    for (let index = 0; index < board.length; index++) {
      if (board[index] === chest || (ice[index] && board[index] >= 0) || board[index] >= current) continue;
      const blocked = [];
      for (const step of [1, size]) {
        if ((step === size && index >= size * 2) || (step === 1 && index % size >= 2)) {
          const previous = board[index - step];
          if (previous === board[index - step * 2]) blocked.push(color(previous));
        }
      }
      do board[index] = nextColor(state); while (blocked.includes(board[index]));
    }
  } while (runs(board, size).length || !movesFor(state).length);
}

export function startStage(stage) {
  const { size } = stage;
  const state = {
    stage, board: Array(size * size).fill(-1), ice: Array(size * size).fill(0),
    random: stage.seed, moves: stage.moves, rescued: 0, score: 0, bestChain: 0,
  };
  for (const [row, column, layers] of stage.ice ?? []) state.ice[row * size + column] = layers;
  if (stage.rows) state.board = stage.rows.join('').split('').map((tile) => tile === 'X' ? chest : Number(tile));
  else {
    for (const [row, column] of stage.cargo) state.board[row * size + column] = chest;
    fillWithoutMatches(state);
  }
  return state;
}

export const cargoTotal = (stage) => stage.cargo?.length ?? 1;

function settle(state, animate) {
  const { stage, board, ice } = state;
  const size = stage.size;
  const fall = animate ? Array(board.length).fill(null) : null;
  const cargo = animate ? [] : null;
  let rescued = 0;
  for (let column = 0; column < size; column++) {
    let write = size - 1;
    const canCollect = stage.exits.includes(column);
    for (let row = size - 1; row >= 0; row--) {
      const from = row * size + column;
      const tile = board[from];
      if (ice[from]) {
        while (write > row) {
          const to = write * size + column;
          board[to] = nextColor(state);
          if (fall) fall[to] = row + 0.25;
          write--;
        }
        write = row - 1;
      } else if (tile >= 0) {
        if (tile === chest && canCollect && write === size - 1) {
          rescued++;
          if (cargo) cargo.push({ from, to: write * size + column });
        } else {
          const to = write * size + column;
          board[to] = tile;
          if (fall && row !== write) fall[to] = row;
          write--;
        }
      }
    }
    const gap = write + 1;
    while (write >= 0) {
      const to = write * size + column;
      board[to] = nextColor(state);
      if (fall) fall[to] = write - gap;
      write--;
    }
  }
  state.rescued += rescued;
  state.score += rescued * 250;
  return { fall, rescued, cargo };
}

function activateCurrents(state, cleared, powered) {
  const { board, ice, stage } = state;
  const size = stage.size;
  const rows = new Set();
  const shifts = [];
  for (const index of new Set([...cleared, ...powered])) {
    if (board[index] >= current) rows.add(Math.floor(index / size));
  }
  for (const row of rows) {
    const start = row * size;
    const cargo = [];
    for (let column = 0; column < size; column++) {
      const index = start + column;
      if (board[index] === chest) cargo.push(column);
      else cleared.add(index);
    }
    for (const column of cargo) {
      const exit = stage.exits.reduce((best, candidate) => Math.abs(column - candidate) < Math.abs(column - best) ? candidate : best);
      const from = start + column;
      const to = from + Math.sign(exit - column);
      if (to !== from && !ice[to] && board[to] !== chest) {
        board[to] = chest;
        board[from] = -1;
        cleared.delete(to);
        shifts.push({ from, to });
      }
    }
  }
  return { rows: [...rows], shifts };
}

export function playMove(origin, a, b, animate = false) {
  if (!origin.moves || origin.rescued === cargoTotal(origin.stage)) return null;
  const change = inspect(origin, a, b);
  if (!change) return null;
  const state = { ...origin, board: change.board, ice: [...origin.ice], moves: origin.moves - 1 };
  const frames = [];
  const frame = (event, detail = {}) => {
    if (animate) frames.push({ event, board: [...state.board], ice: [...state.ice], ...detail });
  };
  frame('swap', { a, b });
  let { groups, powered } = change;
  let chain = 0;
  let currentWaves = 0;
  let formed = 0;
  let broken = 0;
  do {
    if (groups.length || powered.length) {
      chain++;
      const cleared = new Set(groups.flat());
      const specials = new Map();
      for (const group of groups) {
        if (group.length < 4 || group.some((index) => state.board[index] >= current)) continue;
        const anchor = [b, a, ...group].find((index) => group.includes(index) && !state.ice[index]);
        if (anchor !== undefined) specials.set(anchor, state.board[anchor] + current);
      }
      const { rows, shifts } = activateCurrents(state, cleared, powered);
      const waves = rows.length;
      currentWaves += waves;
      frame('clear', { cleared: [...cleared], chain, waves, rows, shifts });
      for (const index of cleared) {
        if (state.ice[index]) {
          state.ice[index]--;
          broken++;
        }
        if (!state.ice[index]) state.board[index] = -1;
      }
      for (const [index, tile] of specials) {
        if (state.board[index] === -1) {
          state.board[index] = tile;
          formed++;
        }
      }
      state.score += cleared.size * 10 * chain + waves * 30;
    }
    const settled = settle(state, animate);
    frame('fall', settled);
    if (state.rescued === cargoTotal(state.stage)) break;
    groups = runs(state.board, state.stage.size);
    powered = [];
  } while (groups.length);
  state.bestChain = Math.max(chain, state.bestChain);
  if (state.moves && state.rescued < cargoTotal(state.stage) && !movesFor(state).length) {
    fillWithoutMatches(state);
    frame('shuffle');
  }
  return { state, frames, chain, currentWaves, formed, broken };
}

export function hintFor(state) {
  const size = state.stage.size;
  const evaluate = (move) => {
    const outcome = playMove(state, ...move).state;
    const chestPosition = outcome.board.reduce((sum, tile, index) => {
      if (tile !== chest) return sum;
      const distance = Math.min(...state.stage.exits.map((exit) => Math.abs(exit - index % size)));
      return sum + Math.floor(index / size) * 4 - distance * 5;
    }, 0);
    return outcome.rescued * size * 9 + chestPosition - outcome.ice.reduce((sum, value) => sum + value * 3, 0) + outcome.score / 150;
  };
  const ranked = movesFor(state).map((move) => ({ move, rating: evaluate(move) }));
  ranked.sort((a, b) => b.rating - a.rating);
  return ranked[0]?.move;
}
