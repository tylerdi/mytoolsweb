import { cargoTotal, stages } from './otter-engine.mjs';
import { isUnlocked, nextUncleared, readScores, scoresKey } from './otter-progress.mjs';
import { mountVoyages } from './harbor-play.mjs';
import { mountCourier } from './harbor-courier.mjs';

function updateLog() {
  const scores = readScores();
  const completed = stages.filter(({ id }) => scores[id]);
  const total = completed.reduce((sum, stage) => sum + cargoTotal(stage), 0);
  document.querySelector('[data-harbor-total]').textContent = '已打捞 ' + total + ' 只宝箱';
  const next = nextUncleared(scores);
  document.querySelector('[data-harbor-frontier]').textContent = next < stages.length
    ? '已完成 ' + completed.length + ' / ' + stages.length + ' 关。下一站是第 ' + (next + 1) + ' 关「' + stages[next].name + '」。'
    : '六关全部通关。你可以重玩任意一关，刷新自己的打捞纪录。';

  stages.forEach((stage, index) => {
    const entry = document.querySelector('[data-harbor-stage="' + stage.id + '"]');
    const guideLink = document.querySelector('[data-harbor-guide="' + stage.id + '"]');
    const unlocked = isUnlocked(scores, index);
    entry.classList.toggle('is-salvaged', Boolean(scores[stage.id]));
    entry.querySelector('[data-harbor-score]').textContent = scores[stage.id]
      ? cargoTotal(stage) + ' 只已打捞 · 最高 ' + scores[stage.id].toLocaleString('zh-CN') + ' 分'
      : cargoTotal(stage) + ' 只待打捞';
    guideLink.hidden = !unlocked;
  });
}

updateLog();
addEventListener('pageshow', updateLog);
addEventListener('storage', (event) => {
  if (event.key === scoresKey || event.key === null) updateLog();
});

const port = document.querySelector('main');
const voyage = mountVoyages(port, () => courier.exit());
const courier = mountCourier(port, () => voyage.exit());
const viewport = document.querySelector('[data-harbor-view]');
const controls = document.querySelector('[data-harbor-controls]');
try {
  const { startHarbor } = await import('./harbor-scene.mjs');
  const scene = startHarbor(viewport, controls, () => {
    voyage.attach(null);
    courier.attach(null);
  });
  voyage.attach(scene);
  courier.attach(scene);
} catch {
  // The map links and the harbor log also work with the illustrated poster.
}
