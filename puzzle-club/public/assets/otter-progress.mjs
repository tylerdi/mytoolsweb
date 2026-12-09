import { stages } from './otter-engine.mjs';

export const scoresKey = 'puzzle-club:otter:v1';

export function readScores() {
  try {
    const stored = JSON.parse(localStorage.getItem(scoresKey));
    return Object.fromEntries(stages.flatMap(({ id }) =>
      Number.isSafeInteger(stored?.[id]) && stored[id] > 0 ? [[id, stored[id]]] : []));
  } catch {
    return {};
  }
}

export function nextUncleared(scores) {
  const index = stages.findIndex(({ id }) => !scores[id]);
  return index < 0 ? stages.length : index;
}

export function isUnlocked(scores, index) {
  return index >= 0 && index < stages.length && (Boolean(scores[stages[index].id]) || index <= nextUncleared(scores));
}
