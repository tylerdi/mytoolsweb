import { cargoTotal, stages } from '../public/assets/otter-engine.mjs';
import { voyages } from '../public/assets/harbor-voyage.mjs';
import { errands } from '../public/assets/harbor-courier-engine.mjs';

const guides = [
  ['从宝箱下面下手', '让底行第三列的海草螺和右边的金扇贝交换。底行的三个金扇贝消掉后，正上方的宝箱直落打捞口。', '观察宝箱和打捞口是否在同一列。这一关只需要一次交换。'],
  ['最底部的三消更省步', '宝箱和打捞口都在第四列。优先找靠下的横排三消，让消除线穿过这一列。一次纵向三消也可能腾出三格。', '开局可以交换第五行第一列和第六行第一列。先看掉落后第四列下面出现了哪些组合。'],
  ['用一场消除同时削冰', '第二列和第六列各有一个打捞口。冰里的棋子可以参与匹配，先在冰格旁布置同款。一次碰到多个冰格的横消，比在两边轮流补棋子省步。', '双层冰第一次只裂开外层。它里面的棋子还在，下一次消除可以继续利用。'],
  ['把横流水贝留在宝箱同一行', '四个同款连起来会留下横流水贝。把它和旁边的棋子交换，可以清整排，顺手把同排宝箱往最近的打捞口推一格。', '发动前看一下箱子侧面。冰格或另一个箱子会挡住横推。也可以花一步手动横移宝箱。'],
  ['先让两边分别有活路', '三个宝箱分别靠近第二列与第七列的出口。开局先找下半盘能同时裂冰和腾空落点的三消。中间的箱子可先往一侧靠，再由连消送下去。', '推箱前看新列下面有几层冰。路程近一点，未必比下方已经畅通的路线快。'],
  ['两处打捞口都要提前清理', '终关的两个打捞口在第三列和第六列，下半盘两侧都有双层冰。先裂开其中一边，再看连消后的盘面，决定哪只箱子顺势走那一列。', '宝箱对准打捞口后，再发动同排横流时它会留在那一列。可以利用横流继续清出周围的活动空间。'],
];

const locations = [
  { id: 'dock', name: '码头', description: '从这里出航，继续六关三消打捞。' },
  { id: 'shipyard', name: '船坞', description: '查看本机已经打捞到的宝箱。' },
  { id: 'lighthouse', name: '灯塔', description: '翻阅六关攻略，找到破冰和横流的用法。' },
];

export const harborMain = `
  <section class="harbor-map" aria-labelledby="harbor-title">
    <div class="harbor-viewport" data-harbor-view>
      <div class="harbor-pins" aria-label="港口地点">
        ${locations.map(({ id, name }) => `<a class="harbor-pin" data-harbor-pin="${id}" href="#${id}"><span aria-hidden="true"></span>${name}</a>`).join('')}
      </div>
      <div class="harbor-course" data-voyage-map hidden>
        <canvas data-voyage-lines aria-hidden="true"></canvas>
        <div class="harbor-buoys" data-voyage-buoys aria-label="航道浮标"></div>
        <div class="harbor-route-legend" aria-hidden="true"><span><i></i>可航行</span><span><b>◆</b>待打捞</span><span><b>⚓</b>码头</span></div>
      </div>
      <div class="harbor-walk-overlay" data-courier-overlay hidden>
        <canvas class="harbor-walk-chart" width="134" height="115" data-courier-chart aria-hidden="true"></canvas>
        <div class="harbor-walk-marker" data-courier-markers aria-hidden="true">
          <span data-stop="dock">码头</span><span data-stop="shipyard">船坞</span><span data-stop="lighthouse">灯塔</span>
        </div>
        <div class="harbor-walk-dpad" aria-label="方向控制">
          <button type="button" data-courier-direction="up" aria-label="向上">↑</button>
          <button type="button" data-courier-direction="left" aria-label="向左">←</button>
          <button type="button" data-courier-direction="down" aria-label="向下">↓</button>
          <button type="button" data-courier-direction="right" aria-label="向右">→</button>
        </div>
      </div>
    </div>
    <div class="harbor-intro" data-harbor-intro>
      <p class="harbor-breadcrumb"><a href="../">三分钟谜题社</a><span aria-hidden="true">/</span> 海獭港</p>
      <h1 id="harbor-title">海獭港</h1>
      <p>到港口送货，趁退潮抄近路。也可以开船追回被卷走的航海货物。</p>
      <div class="harbor-intro-actions">
        <button class="harbor-primary" type="button" data-courier-start hidden>上岸送货 <span aria-hidden="true">↗</span></button>
        <button class="harbor-quiet" type="button" data-voyage-start hidden>出海捞货</button><a href="../otter/">玩三消 <span aria-hidden="true">↗</span></a>
      </div>
    </div>
    <div class="harbor-intro harbor-walk" data-courier-panel hidden>
      <div class="harbor-voyage-heading"><h2 tabindex="-1" data-courier-title></h2><button type="button" class="harbor-quiet" data-courier-exit>返回港口</button></div>
      <dl class="harbor-walk-stats">
        <div><dt>潮位</dt><dd data-courier-tide></dd></div><div><dt>用时</dt><dd data-courier-clock></dd></div>
      </dl>
      <p class="harbor-walk-hint" data-courier-target></p>
      <p class="harbor-walk-help">用方向键、WASD 或按住屏幕方向键移动。沿金色小路走，走到收货地点就会自动交件。</p>
      <p class="harbor-voyage-status" role="status" data-courier-status></p>
      <div class="harbor-voyage-end"><button type="button" class="harbor-quiet" data-courier-retry>重来</button><button type="button" class="harbor-primary" data-courier-next hidden>下一件货 <span aria-hidden="true">↗</span></button></div>
    </div>
    <div class="harbor-intro harbor-voyage" data-voyage-panel hidden>
      <div class="harbor-voyage-heading"><h2 data-voyage-title tabindex="-1">出海捞货</h2><button type="button" class="harbor-quiet" data-voyage-exit>返港</button></div>
      <p class="harbor-voyage-advice" data-voyage-advice></p>
      <dl class="harbor-voyage-stats">
        <div><dt>剩余燃油</dt><dd data-voyage-fuel></dd></div>
        <div><dt>货舱</dt><dd data-voyage-weight></dd></div>
        <div><dt>已卸货</dt><dd data-voyage-delivered></dd></div>
      </dl>
      <ul class="harbor-voyage-cargo" data-voyage-cargo aria-label="本次货物"></ul>
      <p class="harbor-voyage-status" data-voyage-status role="status" aria-atomic="true"></p>
      <div class="harbor-voyage-end">
        <button type="button" class="harbor-quiet" data-voyage-retry>重新出航</button>
        <button type="button" class="harbor-primary" data-voyage-next hidden>下一航次 <span aria-hidden="true">↗</span></button>
      </div>
    </div>
    <div class="harbor-controls" aria-label="地图视角" data-harbor-controls hidden>
      <span class="harbor-drag-note">拖动地图</span>
      <button type="button" data-harbor-view-action="left" aria-label="向左旋转地图" title="向左旋转">↶</button>
      <button type="button" data-harbor-view-action="home">重置视角</button>
      <button type="button" data-harbor-view-action="right" aria-label="向右旋转地图" title="向右旋转">↷</button>
    </div>
    <nav class="harbor-index" aria-label="港口索引">
      ${locations.map(({ id, name, description }) => `<a href="#${id}"><strong>${name} <span aria-hidden="true">↘</span></strong><span>${description}</span></a>`).join('')}
    </nav>
  </section>
  <section class="harbor-section" id="courier" aria-labelledby="courier-title" data-courier-section hidden>
    <div class="harbor-section-head"><div><h2 id="courier-title">港口送货</h2><p>浅滩每隔八秒在涨潮与退潮之间切换。水涨时可以走高处小路。</p></div></div>
    <div class="harbor-voyage-select">
      ${errands.map((task, index) => `<button type="button" data-courier-select="${index}"><strong>${task.name}</strong><span>目标 ${task.target} 秒${task.limit ? ' · ' + task.limit + ' 秒后封港' : ''}</span><small data-courier-best="${task.id}">待送货</small></button>`).join('')}
    </div>
  </section>
  <section class="harbor-section" id="voyages" aria-labelledby="voyages-title" data-voyage-section hidden>
    <div class="harbor-section-head"><div><h2 id="voyages-title">选择航次</h2><p>每段航道都有油耗。重玩时可以换个捞货顺序，看看能省多少油。</p></div></div>
    <div class="harbor-voyage-select">
      ${voyages.map((voyage, index) => `<button type="button" data-voyage-select="${index}"><strong>${voyage.name}</strong><span>${voyage.cargo.length} 件货物 · ${voyage.fuel} 格油</span><small data-voyage-best="${voyage.id}">待出航</small></button>`).join('')}
    </div>
  </section>
  <section class="harbor-section harbor-dock" id="dock" tabindex="-1" aria-labelledby="dock-title">
    <div><h2 id="dock-title">码头</h2><p data-harbor-frontier>六关打捞，从单箱出航到双打捞口。每局在本机保留进度，回港后也可以接着玩。</p></div>
    <a class="harbor-primary" href="../otter/">开始打捞 <span aria-hidden="true">↗</span></a>
  </section>
  <section class="harbor-section" id="shipyard" tabindex="-1" aria-labelledby="shipyard-title">
    <div class="harbor-section-head"><div><h2 id="shipyard-title">船坞</h2><p>每关首次通关后，宝箱就会进入船坞。重玩可以刷新最高分。</p></div><p class="harbor-total" data-harbor-total aria-live="polite"></p></div>
    <ul class="harbor-cargo">
      ${stages.map((stage, index) => `<li data-harbor-stage="${stage.id}">
        <div class="harbor-chest" aria-hidden="true"></div><div><h3>第 ${index + 1} 关 · ${stage.name}</h3><p data-harbor-score>${cargoTotal(stage)} 只宝箱</p></div>
      </li>`).join('')}
    </ul>
    <p class="harbor-voyage-records" data-voyage-records hidden></p>
  </section>
  <section class="harbor-section" id="lighthouse" tabindex="-1" aria-labelledby="lighthouse-title">
    <div class="harbor-section-head"><div><h2 id="lighthouse-title">灯塔攻略</h2><p>先找出箱子的落点，再决定在哪一列花步数。</p></div></div>
    <div class="harbor-guides">${stages.map((stage, index) => `
      <details id="guide-${stage.id}"${index === 0 ? ' open' : ''}>
        <summary><span>第 ${index + 1} 关 · ${stage.name}</span><small>${stage.difficulty}</small></summary>
        <div class="harbor-guide-body"><h3>${guides[index][0]}</h3><p>${guides[index][1]}</p><p>${guides[index][2]}</p><a href="../otter/?level=${stage.id}" data-harbor-guide="${stage.id}">玩这一关 <span aria-hidden="true">↗</span></a></div>
      </details>`).join('')}
    </div>
  </section>
  <p class="harbor-credits">拖动漫游镜头改编自 <a href="https://github.com/xiaowuzicode/xiaodao-island">小岛AI / xiaodao-island</a>，使用 Three.js 绘制。<a href="../assets/harbor-licenses.txt">开源许可</a></p>
`;
