/* 点名器 · 未来星海皮肤：整页旋转银河 + 霓虹科技 + 立体悬浮控制台 */
(function () {
  'use strict';

  const NamePicker = window.NamePicker;

  // 银河组件实例（设置变化时通过它即时调速/换向）
  let galaxy = null;

  const TEMPLATE = `
    <div class="sf-app">
      <div class="sf-sky" aria-hidden="true">
        <div class="sf-nebula"></div>
        <canvas class="sf-galaxy" data-np-galaxy></canvas>
        <div class="sf-milky"></div>
        <div class="sf-orbits"><span></span><span></span></div>
        <div class="sf-horizon"></div>
        <div class="sf-floor"></div>
      </div>

      <div class="sf-floaters" aria-hidden="true">
        <span class="is-1"></span>
        <span class="is-2"></span>
        <span class="is-3"></span>
      </div>

      <header class="sf-top">
        <span class="sf-stat" data-np-role="roster-stat">名单 0 人</span>
        <h1 class="sf-title">
          <span class="sf-mark" aria-hidden="true"></span>
          <span class="sf-title-text">
            点名器
            <span class="sf-title-sub" aria-hidden="true">NEBULA · SYSTEM</span>
          </span>
        </h1>
        <div class="sf-actions" data-np-role="top-actions">
          <button class="sf-icon" data-np-role="settings-trigger" type="button" aria-label="设置" aria-expanded="false" aria-controls="settingsMenu">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="3"/>
              <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>
            </svg>
          </button>
        </div>
      </header>

      <main class="sf-panel" data-np-role="panel">
        <span class="sf-sweep" aria-hidden="true"></span>
        <div class="sf-name is-placeholder" data-np-role="name" aria-live="polite">准备开始</div>
      </main>

      <section class="sf-controls" aria-label="点名操作">
        <button class="sf-btn sf-btn-primary" id="toggleBtn" data-np-role="toggle" type="button" aria-pressed="false">开始随机</button>
        <button class="sf-btn" id="resetBtn" data-np-role="reset" type="button">重置记录</button>
      </section>

      <section class="sf-history">
        <h2 class="sf-history-title">已点名</h2>
        <div class="sf-chips" data-np-role="history"></div>
        <p class="sf-empty" data-np-role="history-empty">暂无记录</p>
      </section>
    </div>

    <div class="sf-drop" data-np-role="drop-mask"><span>松开即可导入</span></div>
    <div class="toast" data-np-role="toast" role="status"></div>
  `;

  NamePicker.skins.register({
    id: 'scifi',
    label: '未来星海',
    css: 'css/skins/scifi.css',
    themeColor: '#05030f',
    create: NamePicker.createSimpleSkin({
      id: 'scifi',
      template: TEMPLATE,
      classes: { chip: 'sf-chip' },
      fit: { min: 26, max: 100, step: 4 },
      celebrateClass: 'is-celebrating',
      sections: [
        NamePicker.ui.createGalaxyMotionSection({
          skinId: 'scifi',
          onChange(motion) {
            if (galaxy) galaxy.setMotion(motion);
          }
        })
      ],
      onMount({ root, disposer }) {
        const canvas = root.querySelector('[data-np-galaxy]');
        const motion = NamePicker.ui.readGalaxyMotion('scifi');
        galaxy = NamePicker.ui.createGalaxy(canvas, {
          disposer,
          direction: motion.direction,
          speed: motion.speed,
          twinkle: motion.twinkle,
          brightness: motion.brightness
        });
        if (galaxy && canvas) canvas.__galaxy = galaxy;
        disposer.add(() => { galaxy = null; });
      }
    })
  });
})();
