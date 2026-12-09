// Locations use the same x/z coordinates as the harbor scene.
export const buoys = {
  home: { name: '码头', x: 4.6, z: 11.4 },
  eastNear: { name: '东湾', x: 12.4, z: 8.4 },
  east: { name: '日出礁', x: 15.5, z: 1.7 },
  northEast: { name: '观潮台', x: 12.3, z: -7.9 },
  north: { name: '北灯标', x: .6, z: -11.3 },
  northWest: { name: '风鸣角', x: -10.8, z: -8.8 },
  west: { name: '西礁', x: -15.3, z: -.6 },
  westNear: { name: '浅沙湾', x: -12.6, z: 7.7 },
  south: { name: '南浮标', x: -3.4, z: 11.1 },
};

// Each lane's fuel cost can differ according to the sailing direction.
export const lanes = [
  ['home', 'eastNear', 2, 2], ['eastNear', 'east', 1, 3], ['east', 'northEast', 2, 3],
  ['northEast', 'north', 2, 4], ['north', 'northWest', 1, 3], ['northWest', 'west', 1, 2],
  ['west', 'westNear', 1, 3], ['westNear', 'south', 2, 3], ['south', 'home', 1, 2],
  ['eastNear', 'northEast', 4, 4], ['north', 'west', 4, 4], ['west', 'south', 3, 5],
];

const shortcuts = { 'eastNear/northEast': 1.46, 'north/west': 1.72, 'west/south': 1.65 };

export function harborRadius(angle) {
  return 10 + .83 * Math.cos(3 * angle + .5) + .61 * Math.sin(5 * angle) + .34 * Math.cos(9 * angle);
}

export function sailingScale(width, height) {
  return Math.max(.01, Math.min(width / 38, height / 31));
}

export function lanePoint(from, to, progress) {
  const start = buoys[from];
  const end = buoys[to];
  const bend = shortcuts[from + '/' + to] ?? shortcuts[to + '/' + from] ?? 1.04;
  const mix = (a, b) => {
    const middle = (a + b) * bend / 2;
    const rest = 1 - progress;
    return a * rest ** 2 + 2 * middle * rest * progress + b * progress ** 2;
  };
  return { x: mix(start.x, end.x), z: mix(start.z, end.z) };
}

export const voyages = [
  {
    id: 'bay', name: '湾口试航', fuel: 14, capacity: 2,
    cargo: [{ buoy: 'eastNear', name: '铜罗盘', weight: 1 }, { buoy: 'south', name: '船铃', weight: 1 }],
    advice: '先用相邻浮标练习开船。凑齐两件货物，再回码头卸货。',
  },
  {
    id: 'current', name: '顺着北流', fuel: 18, capacity: 3,
    cargo: [{ buoy: 'east', name: '潮汐表', weight: 1 }, { buoy: 'north', name: '灯塔透镜', weight: 2 }],
    advice: '同一条航道逆行可能更耗油。可以沿着北边绕一圈回港。',
  },
  {
    id: 'cargo', name: '沉船的重箱', fuel: 28, capacity: 3,
    cargo: [{ buoy: 'west', name: '密封重箱', weight: 3 }, { buoy: 'east', name: '航海图盒', weight: 1 }, { buoy: 'westNear', name: '珊瑚标本', weight: 1 }],
    advice: '重箱占满三格货舱。留意收货顺序，必要时先回码头卸一趟。',
  },
];

export function connections(from) {
  return lanes.flatMap(([a, b, ab, ba]) => from === a ? [{ to: b, cost: ab }] : from === b ? [{ to: a, cost: ba }] : []);
}

export function startVoyage(voyage) {
  return { voyage, at: 'home', fuel: voyage.fuel, loaded: [], delivered: [], route: ['home'] };
}

export function weightOnBoard(state) {
  return state.loaded.reduce((total, item) => total + item.weight, 0);
}

export function voyageStatus(state) {
  if (state.delivered.length === state.voyage.cargo.length) return 'won';
  if (!connections(state.at).some(({ cost }) => cost <= state.fuel)) return 'failed';
  return 'sailing';
}

export function sail(state, destination) {
  const leg = connections(state.at).find(({ to }) => to === destination);
  if (voyageStatus(state) !== 'sailing' || !leg || leg.cost > state.fuel) return null;
  const next = { ...state, at: destination, fuel: state.fuel - leg.cost, route: [...state.route, destination] };
  let message = buoys[destination].name + '，耗油 ' + leg.cost + ' 格。';
  if (destination === 'home' && next.loaded.length) {
    message = '靠岸卸下 ' + next.loaded.map(({ name }) => name).join('、') + '。';
    next.delivered = [...next.delivered, ...next.loaded];
    next.loaded = [];
  }
  const salvage = next.voyage.cargo.find(({ buoy }) => buoy === destination);
  if (salvage && !next.loaded.includes(salvage) && !next.delivered.includes(salvage)) {
    if (weightOnBoard(next) + salvage.weight <= next.voyage.capacity) {
      next.loaded = [...next.loaded, salvage];
      message = '已打捞' + salvage.name + '，占 ' + salvage.weight + ' 格货舱。';
    } else {
      message = '货舱装不下' + salvage.name + '，先回码头卸货。';
    }
  }
  return { state: next, message };
}
