export const stops = {
  dock: { name: '码头', x: 4.65, z: 5.5 },
  shipyard: { name: '船坞', x: -5.1, z: 4.23 },
  lighthouse: { name: '灯塔', x: -.89, z: -3.97 },
};

export const paths = [
  { from: stops.dock, to: { x: .1, z: 2.93 } },
  { from: { x: .1, z: 2.93 }, to: { x: -3.46, z: 1.42 } },
  { from: { x: -3.46, z: 1.42 }, to: stops.shipyard },
  { from: { x: -3.46, z: 1.42 }, to: { x: -3.45, z: -2.15 } },
  { from: { x: -3.45, z: -2.15 }, to: stops.lighthouse },
  { from: stops.dock, to: { x: 4.1, z: 1.4 } },
  { from: { x: 4.1, z: 1.4 }, to: { x: 1.22, z: -.6 }, tidal: true },
  { from: { x: 1.22, z: -.6 }, to: stops.lighthouse },
];

export const errands = [
  { id: 'tools', name: '船坞的维修箱', destinations: ['shipyard'], pace: 3.55, offset: 3, target: 10 },
  { id: 'lens', name: '灯塔的新透镜', destinations: ['lighthouse'], pace: 3.7, offset: 0, target: 7.5 },
  { id: 'night', name: '封港前的交接', destinations: ['shipyard', 'lighthouse'], pace: 3.25, offset: 7, target: 12, limit: 24 },
];

const period = 16;
const lowDuration = 8;
const trailRadius = .72;

function distanceToPathSquared(point, { from, to }) {
  const dx = to.x - from.x;
  const dz = to.z - from.z;
  const projection = Math.max(0, Math.min(1, ((point.x - from.x) * dx + (point.z - from.z) * dz) / (dx * dx + dz * dz)));
  return (point.x - from.x - dx * projection) ** 2 + (point.z - from.z - dz * projection) ** 2;
}

function onTrail(next, lowTide) {
  return paths.some((segment) =>
    (lowTide || !segment.tidal) && distanceToPathSquared(next, segment) <= trailRadius ** 2);
}

export function tideAt(task, elapsed) {
  const cycle = (elapsed + task.offset) % period;
  return { low: cycle < lowDuration, remaining: cycle < lowDuration ? lowDuration - cycle : period - cycle };
}

export function startErrand(task) {
  return { task, x: stops.dock.x, z: stops.dock.z, facing: Math.PI, elapsed: 0, deliveries: [], status: 'walking', safe: stops.dock };
}

export function targets(state) {
  const pending = state.task.destinations.filter((name) => !state.deliveries.includes(name));
  return pending.length ? pending : ['dock'];
}

export function walk(state, delta, horizontal, vertical) {
  if (state.status !== 'walking') return { state, message: '' };
  const next = { ...state, elapsed: state.elapsed + delta };
  const now = tideAt(next.task, next.elapsed);
  let message = '';

  if (!now.low && !onTrail(next, false)) {
    next.x = next.safe.x;
    next.z = next.safe.z;
    next.elapsed += 2;
    message = '潮水漫过了浅滩，已退回入口，计时加 2 秒。';
  }

  const length = Math.max(1, Math.hypot(horizontal, vertical));
  const speed = next.task.pace * delta / length;
  const candidate = { x: next.x + horizontal * speed, z: next.z + vertical * speed };
  const low = tideAt(next.task, next.elapsed).low;
  if (onTrail(candidate, low)) {
    next.x = candidate.x;
    next.z = candidate.z;
    if (horizontal || vertical) next.facing = Math.atan2(horizontal, vertical);
  }
  if (onTrail(next, false)) next.safe = { x: next.x, z: next.z };

  const destination = targets(next).find((id) => Math.hypot(next.x - stops[id].x, next.z - stops[id].z) <= .62);
  if (destination === 'dock') {
    next.status = 'won';
    message = '送货完成，已回到码头。';
  } else if (destination) {
    next.deliveries = [...next.deliveries, destination];
    message = '货物已送到' + stops[destination].name + '。';
  }
  // Reaching the dock on the last frame is a valid finish.
  if (next.status === 'walking' && next.task.limit && next.elapsed >= next.task.limit) {
    next.status = 'failed';
    message = '码头已经封港，重新出发可以换一条路线。';
  }
  return { state: next, message };
}
