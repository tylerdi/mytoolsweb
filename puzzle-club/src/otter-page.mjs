import { stages } from '../public/assets/otter-engine.mjs';

export const otterMain = `
  <section class="otter-heading">
    <div class="otter-heading-copy">
      <h1>海獭打捞队</h1>
      <p>交换相邻棋子凑三消，把宝箱送到底部的打捞口。</p>
    </div>
    <div class="otter-portrait" aria-hidden="true">
      <div class="otter-waterline"></div>
      <div class="otter-animal"><i></i><i></i><b></b></div>
      <span class="otter-paw left"></span><span class="otter-paw right"></span>
    </div>
  </section>
  <noscript><p>启用 JavaScript 后即可交换贝壳。下方可查看规则。</p></noscript>
  <div class="otter-layout" data-otter hidden>
    <section class="otter-game" aria-labelledby="otter-stage">
      <div class="otter-game-head">
        <div class="otter-stage">
          <p data-stage-meta></p>
          <h2 id="otter-stage" data-stage></h2>
        </div>
        <div class="otter-hud" aria-label="打捞状态">
          <div><span>步数</span><b data-moves></b></div>
          <div data-cargo-hud><span>宝箱</span><b data-cargo></b></div>
          <div data-score-hud><span>分数</span><b data-score></b></div>
        </div>
      </div>
      <div class="otter-water">
        <div class="otter-board" data-board role="grid" aria-labelledby="otter-stage" aria-describedby="otter-how"></div>
        <div class="otter-exits" data-exits aria-hidden="true"></div>
        <canvas class="otter-splash" data-splash aria-hidden="true"></canvas>
        <output class="otter-combo" data-combo aria-hidden="true" hidden></output>
        <div class="otter-outcome" data-outcome hidden>
          <div>
            <h3 data-outcome-title></h3>
            <p data-outcome-detail></p>
            <button class="otter-primary" type="button" data-next></button>
          </div>
        </div>
      </div>
      <p id="otter-how" class="otter-tip" data-lesson></p>
      <div class="otter-game-foot">
        <p data-status role="status" aria-atomic="true"></p>
        <div class="otter-controls">
          <button type="button" data-hint>提示</button>
          <button type="button" data-restart>重开</button>
        </div>
      </div>
    </section>
    <aside class="otter-missions" aria-labelledby="otter-missions">
      <div class="otter-missions-head"><h2 id="otter-missions">闯关地图</h2><span data-progress></span></div>
      <ol>
        ${stages.map((stage, index) => `<li><button type="button" data-level="${index}" disabled><span class="otter-level-num">${index + 1}</span><span>${stage.name}</span><small></small></button></li>`).join('')}
      </ol>
      <p class="otter-unlock">通关后解锁下一关，已通关的关卡可以重玩。</p>
      <a href="#otter-rules">查看玩法 <span aria-hidden="true">↓</span></a> · <a href="../harbor/#lighthouse">灯塔攻略</a>
    </aside>
  </div>
  <article id="otter-rules" class="otter-rules">
    <h2>怎么玩</h2>
    <p><a href="../harbor/">返回海獭港</a></p>
    <div>
      <section><h3>交换 · 三消</h3><p>点两枚相邻棋子，也可以往邻格划。横排或竖排凑齐三个同款就会消除。棋子落下来还能接着连消，无效交换会自动弹回。</p></section>
      <section><h3>下沉 · 打捞</h3><p>把箱子下方的棋子消掉，让它掉到蓝色打捞口。箱子也可以和旁边的棋子横向交换。打捞所有箱子就能过关。</p></section>
      <section><h3>破冰 · 横流</h3><p>冻结的棋子可以参与三消，每消一次少一层冰。四连变出带波纹的横流水贝，和任意相邻棋子交换就能扫过一整行，还会把同排宝箱朝最近的打捞口推动一格。</p></section>
    </div>
  </article>
`;
