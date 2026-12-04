export const rainMain = `
<div class="rain-page">
  <section class="rain-intro" aria-labelledby="rain-title">
    <h1 id="rain-title">给云拧干<span aria-hidden="true">.</span></h1>
    <p>把云里的一点雨，留给地上的一株小芽。</p>
  </section>

  <div class="rain-game">
    <div class="rain-scene" data-scene>
      <canvas aria-hidden="true" data-landscape></canvas>
      <div class="rain-scene-label" data-landscape-name>风停的山坡</div>
      <button type="button" class="rain-cloud" aria-label="给云下雨" aria-pressed="false" data-cloud>
        <span class="rain-cloud-hint" aria-hidden="true">按住云开始下雨</span>
      </button>
      <p class="rain-caption" data-caption>山坡上的小芽低着头。</p>
    </div>
    <div class="rain-bar">
      <div class="rain-water">
        <label for="rain-level">雨量<span data-amount>还有 100%</span></label>
        <progress id="rain-level" max="100" value="100">100%</progress>
      </div>
      <button type="button" class="rain-control" aria-pressed="false" data-rain-toggle>点一下开始</button>
      <button type="button" class="rain-control" aria-pressed="false" data-rain-audio>声音关</button>
    </div>
    <p class="rain-sr" data-rain-status role="status"></p>
    <div class="rain-finish" data-rain-finish hidden>
      <div><strong data-rain-ending></strong><p>这场雨已记入本机的雨后花册。</p></div>
      <div class="rain-finish-actions">
        <button type="button" class="rain-control" data-rain-next>换个地方</button>
        <button type="button" class="rain-control" data-rain-replay>再下一次</button>
        <button type="button" class="rain-control" data-rain-save>下载雨后卡片</button>
      </div>
      <p class="rain-sr" data-card-status role="status"></p>
    </div>
    <noscript><p class="rain-note">互动需要 JavaScript。下方仍可阅读三个场景的故事。</p></noscript>
  </div>

  <section class="rain-journal" aria-labelledby="rain-journal-title">
    <div class="rain-section-heading"><h2 id="rain-journal-title">雨后花册</h2><p>选一个还没下过雨的地方</p></div>
    <div class="rain-places" role="group" aria-label="选择下雨的地方">
      <button type="button" class="rain-place" data-place="0" aria-pressed="true"><span class="rain-swatch rain-swatch-hill" aria-hidden="true"></span><span><strong>风停的山坡</strong><small data-place-status>等雨</small></span></button>
      <button type="button" class="rain-place" data-place="1" aria-pressed="false"><span class="rain-swatch rain-swatch-roof" aria-hidden="true"></span><span><strong>傍晚的屋顶</strong><small data-place-status>等雨</small></span></button>
      <button type="button" class="rain-place" data-place="2" aria-pressed="false"><span class="rain-swatch rain-swatch-coast" aria-hidden="true"></span><span><strong>海边的石缝</strong><small data-place-status>等雨</small></span></button>
    </div>
  </section>

  <article class="rain-reading">
    <h2>三封写在雨后的短信</h2>
    <div class="rain-letters">
      <section><h3>风停的山坡</h3><p>小芽一直等风松手。风走了，土还是干的。第一滴雨落到叶尖，它把叶子往里拢了拢，像接住一口水。后来路过的人看见一朵雏菊，没人知道它从早上等到了下午。</p></section>
      <section><h3>傍晚的屋顶</h3><p>楼下有人把最后一件衣服收进屋。楼顶的旧花盆空了很久，只有一粒金盏花的种子贴着盆沿。那一晚，雨水从铁皮上滴滴答答地滑下来。第二天，收衣服的人多带了一只小水壶。</p></section>
      <section><h3>海边的石缝</h3><p>海离它只有几步，可石缝里的小芽等的是淡水。雨顺着岩面，绕了一圈才到它脚边。开花的时候，浪声照旧。海边多了一处白色的小点，得蹲下来才能看清。</p></section>
    </div>
    <h2>云真的能拧出雨吗？</h2>
    <p>这里的云像一块软布，按住就会下雨。现实中，云由许多小水滴或冰晶组成。在适合的条件下，有些水滴会碰撞并长大，长到足以落下来，才变成降水。植物生长也比画面里慢得多。<a href="https://www.usgs.gov/water-science-school/science/precipitation-and-water-cycle">阅读美国地质调查局的降水说明</a></p>
    <p class="rain-note">场景、插画与故事为本站原创。花册进度保存在当前浏览器。雨声由浏览器在本机合成。</p>
  </article>
</div>`;
