/* 点名器 · 霓虹赛博朋克皮肤：深空底 + 透视网格 + 青/品红霓虹光 */
(function () {
  'use strict';

  const NamePicker = window.NamePicker;

  const TEMPLATE = `
    <div class="neon-app">
      <div class="neon-aurora" aria-hidden="true"></div>
      <div class="neon-grid" aria-hidden="true"></div>
      <div class="neon-scanlines" aria-hidden="true"></div>

      <header class="neon-top">
        <span class="neon-stat" data-np-role="roster-stat">名单 0 人</span>
        <h1 class="neon-title" data-text="点名器">点名器</h1>
        <div class="neon-actions" data-np-role="top-actions">
          <button class="neon-icon" data-np-role="settings-trigger" type="button" aria-label="设置" aria-expanded="false" aria-controls="settingsMenu">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="3"/>
              <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>
            </svg>
          </button>
        </div>
      </header>

      <main class="neon-panel" data-np-role="panel">
        <span class="neon-corner is-tl" aria-hidden="true"></span>
        <span class="neon-corner is-tr" aria-hidden="true"></span>
        <span class="neon-corner is-bl" aria-hidden="true"></span>
        <span class="neon-corner is-br" aria-hidden="true"></span>
        <div class="neon-beam" aria-hidden="true"></div>
        <div class="neon-name is-placeholder" data-np-role="name" aria-live="polite">准备开始</div>
      </main>

      <section class="neon-controls" aria-label="点名操作">
        <button class="neon-btn neon-btn-primary" id="toggleBtn" data-np-role="toggle" type="button" aria-pressed="false">开始随机</button>
        <button class="neon-btn" id="resetBtn" data-np-role="reset" type="button">重置记录</button>
      </section>

      <section class="neon-history">
        <h2 class="neon-history-title"><span aria-hidden="true">//</span>已点名</h2>
        <div class="neon-chips" data-np-role="history"></div>
        <p class="neon-empty" data-np-role="history-empty">暂无记录</p>
      </section>
    </div>

    <div class="neon-drop" data-np-role="drop-mask"><span>松开即可导入</span></div>
    <div class="toast" data-np-role="toast" role="status"></div>
  `;

  NamePicker.skins.register({
    id: 'neon',
    label: '霓虹赛博',
    css: 'css/skins/neon.css',
    themeColor: '#06010f',
    create: NamePicker.createSimpleSkin({
      id: 'neon',
      template: TEMPLATE,
      classes: { chip: 'neon-chip' },
      fit: { min: 26, max: 100, step: 4 },
      celebrateClass: 'is-celebrating'
    })
  });
})();
