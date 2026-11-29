/* 点名器 · 未来星海皮肤：星空纵深 + 旋转银河 + 霓虹科技 + 立体悬浮控制台 */
(function () {
  'use strict';

  const NamePicker = window.NamePicker;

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

  /* 固定种子的伪随机：每次生成的银河布局保持一致 */
  function seededRandom(seed) {
    let value = seed >>> 0;
    return () => {
      value = (value * 1664525 + 1013904223) >>> 0;
      return value / 4294967296;
    };
  }

  /* 离屏预渲染柔光星点：比直接画方块更接近真实星图的恒星质感 */
  function makeStarSprite(r, g, b, size) {
    const sprite = document.createElement('canvas');
    sprite.width = size;
    sprite.height = size;
    const sctx = sprite.getContext('2d');
    const half = size / 2;
    const grad = sctx.createRadialGradient(half, half, 0, half, half, half);
    grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, 1)`);
    grad.addColorStop(0.16, `rgba(${r}, ${g}, ${b}, 0.92)`);
    grad.addColorStop(0.4, `rgba(${r}, ${g}, ${b}, 0.3)`);
    grad.addColorStop(0.72, `rgba(${r}, ${g}, ${b}, 0.07)`);
    grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
    sctx.fillStyle = grad;
    sctx.fillRect(0, 0, size, size);
    return sprite;
  }

  /* 旋转银河：倾斜螺旋星系，含核球、尘埃带、星团与场星 */
  function createGalaxy(canvas, disposer) {
    if (!canvas || typeof canvas.getContext !== 'function') return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const TILT = 0.4;
    const PITCH = 1.85;

    // 恒星色温：暖白、青白、浅蓝、蓝紫、紫、粉、橙
    const TONES = [
      [255, 246, 224],
      [226, 245, 255],
      [156, 212, 255],
      [132, 150, 255],
      [186, 142, 255],
      [255, 158, 210],
      [255, 200, 150]
    ];
    const SPRITES = TONES.map(([r, g, b]) => makeStarSprite(r, g, b, 32));
    const DUST_SPRITE = makeStarSprite(3, 1, 10, 48);

    let width = 0;
    let height = 0;
    let cx = 0;
    let cy = 0;
    let radius = 0;
    let discGlow = null;
    let coreGlow = null;
    let rayH = null;
    let rayV = null;
    let bulgeStars = [];
    let armStars = [];
    let fieldStars = [];
    let dust = [];
    let brightStars = [];
    let angle = 0;
    let last = 0;
    let raf = 0;

    function buildStars() {
      const rand = seededRandom(2077);
      const total = Math.round(Math.min(2800, Math.max(850, radius * 5.4)));
      bulgeStars = [];
      armStars = [];
      fieldStars = [];
      dust = [];
      brightStars = [];

      // 1) 核球：向中心急剧聚集的暖色恒星
      const bulgeCount = Math.round(total * 0.22);
      for (let i = 0; i < bulgeCount; i++) {
        const rr = Math.pow(rand(), 2.1) * radius * 0.3;
        const th = rand() * Math.PI * 2;
        const tone = rr < radius * 0.1
          ? (rand() < 0.72 ? 0 : 6)
          : (rand() < 0.5 ? 0 : (rand() < 0.75 ? 6 : 1));
        bulgeStars.push({
          r: rr,
          th,
          tone,
          size: 2.8 + Math.pow(rand(), 2) * 6.5,
          alpha: 0.45 + rand() * 0.55
        });
      }

      // 2) 盘面弥散恒星：内密外疏，颜色随半径由青白转向蓝紫
      const discCount = Math.round(total * 0.34);
      for (let i = 0; i < discCount; i++) {
        const rr = radius * (0.06 + Math.pow(rand(), 0.85) * 0.94);
        const th = rand() * Math.PI * 2;
        let tone;
        if (rr < radius * 0.3) tone = rand() < 0.55 ? 1 : 2;
        else if (rr < radius * 0.65) tone = rand() < 0.5 ? 2 : 3;
        else tone = rand() < 0.55 ? 3 : (rand() < 0.7 ? 4 : 5);
        armStars.push({
          r: rr,
          th,
          tone,
          size: 1.8 + Math.pow(rand(), 2.4) * 5,
          alpha: 0.24 + Math.pow(rand(), 1.7) * 0.6
        });
      }

      // 3) 旋臂：沿对数螺旋布置成团的星协，主臂 2 条 + 次臂 2 条
      const armCount = Math.round(total * 0.44);
      const arms = [
        { base: -0.1, share: 0.3, major: true },
        { base: Math.PI + 0.12, share: 0.3, major: true },
        { base: Math.PI * 0.5 + 0.26, share: 0.21, major: false },
        { base: Math.PI * 1.5 + 0.06, share: 0.21, major: false }
      ];
      arms.forEach(arm => {
        const starTotal = Math.round(armCount * arm.share);
        const clumps = arm.major ? 30 : 18;
        const perClump = Math.ceil(starTotal / clumps);
        const rMin = radius * (arm.major ? 0.14 : 0.2);
        const rMax = radius * (arm.major ? 1 : 0.86);
        for (let c = 0; c < clumps; c++) {
          const rr = rMin + (rMax - rMin) * Math.pow(c / clumps, 0.92) + (rand() - 0.5) * radius * 0.02;
          const th = arm.base + PITCH * Math.log(rr / (radius * 0.1));
          const width = (arm.major ? 0.055 : 0.075) * (0.55 + rr / radius);
          for (let k = 0; k < perClump; k++) {
            const dr = (rand() + rand() + rand() - 1.5) * radius * width * 1.6;
            const dth = (rand() + rand() + rand() - 1.5) * width * 2.2;
            const r2 = Math.max(radius * 0.05, rr + dr);
            let tone;
            if (arm.major) tone = rand() < 0.62 ? 1 : (rand() < 0.82 ? 2 : (rand() < 0.94 ? 3 : 5));
            else tone = rand() < 0.5 ? 2 : (rand() < 0.82 ? 3 : 4);
            armStars.push({
              r: r2,
              th: th + dth,
              tone,
              size: (arm.major ? 1.8 : 1.6) + Math.pow(rand(), 2.6) * (arm.major ? 5.4 : 4.4),
              alpha: (arm.major ? 0.4 : 0.33) + Math.pow(rand(), 1.4) * (arm.major ? 0.6 : 0.55)
            });
          }
          // 沿臂内侧的暗尘埃带
          if (rand() < 0.8) {
            dust.push({
              r: rr + (rand() - 0.5) * radius * 0.03,
              th: th - width * 1.1,
              size: radius * (0.035 + rand() * 0.055),
              alpha: 0.3 + rand() * 0.32
            });
          }
          // 恒星形成区：粉红发光星云
          if (arm.major && rand() < 0.14) {
            armStars.push({
              r: rr,
              th: th + (rand() - 0.5) * width * 2,
              tone: 5,
              size: radius * (0.02 + rand() * 0.03),
              alpha: 0.08 + rand() * 0.1
            });
          }
        }
      });

      // 4) 铺满整页的场星：随银河中心同步旋转
      const diag = Math.hypot(width, height) / 2 + 60;
      const fieldCount = Math.round(Math.min(520, Math.max(220, (width * height) / 3200)));
      for (let i = 0; i < fieldCount; i++) {
        const near = i % 5 === 0;
        fieldStars.push({
          r: Math.sqrt(rand()) * diag,
          th: rand() * Math.PI * 2,
          tone: rand() < 0.55 ? 0 : 1,
          size: near ? 3 + rand() * 3 : 1.5 + rand() * 2,
          alpha: near ? 0.55 + rand() * 0.4 : 0.22 + rand() * 0.4,
          phase: rand() * Math.PI * 2,
          speed: 6 + rand() * 9
        });
      }

      // 5) 旋臂亮星：主臂 8 颗、次臂 4 颗
      for (let i = 0; i < 12; i++) {
        const major = i < 8;
        const arm = arms[i % 4];
        const rr = radius * (0.2 + rand() * 0.7);
        const th = arm.base + PITCH * Math.log(rr / (radius * 0.1)) + (rand() - 0.5) * 0.15;
        brightStars.push({
          r: rr,
          th,
          tone: rand() < 0.7 ? 0 : 1,
          size: major ? 9 + rand() * 10 : 6 + rand() * 6,
          alpha: 0.8 + rand() * 0.2
        });
      }
    }

    function layout() {
      const parent = canvas.parentElement;
      const rect = parent ? parent.getBoundingClientRect() : null;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = (rect && rect.width) || window.innerWidth;
      height = (rect && rect.height) || window.innerHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      cx = width * 0.5;
      cy = height * 0.5;
      // 星系横向直径约为页面宽度的 66%
      radius = (window.innerWidth || width) * 0.33;

      discGlow = ctx.createRadialGradient(0, 0, 0, 0, 0, radius * 1.02);
      discGlow.addColorStop(0, 'rgba(150, 130, 255, 0.36)');
      discGlow.addColorStop(0.22, 'rgba(120, 150, 255, 0.24)');
      discGlow.addColorStop(0.5, 'rgba(140, 100, 230, 0.14)');
      discGlow.addColorStop(0.8, 'rgba(90, 60, 170, 0.07)');
      discGlow.addColorStop(1, 'rgba(20, 10, 60, 0)');

      coreGlow = ctx.createRadialGradient(0, 0, 0, 0, 0, radius * 0.34);
      coreGlow.addColorStop(0, 'rgba(255, 250, 232, 0.9)');
      coreGlow.addColorStop(0.3, 'rgba(255, 228, 180, 0.54)');
      coreGlow.addColorStop(0.68, 'rgba(255, 190, 130, 0.18)');
      coreGlow.addColorStop(1, 'rgba(255, 170, 110, 0)');

      rayH = ctx.createLinearGradient(cx - radius * 0.45, 0, cx + radius * 0.45, 0);
      rayH.addColorStop(0, 'rgba(255, 250, 235, 0)');
      rayH.addColorStop(0.5, 'rgba(255, 250, 235, 0.6)');
      rayH.addColorStop(1, 'rgba(255, 250, 235, 0)');

      rayV = ctx.createLinearGradient(0, cy - radius * 0.24, 0, cy + radius * 0.24);
      rayV.addColorStop(0, 'rgba(255, 246, 220, 0)');
      rayV.addColorStop(0.5, 'rgba(255, 246, 220, 0.4)');
      rayV.addColorStop(1, 'rgba(255, 246, 220, 0)');

      buildStars();
      angle = 0;
      last = 0;
      paint();
    }

    function drawStars(list) {
      for (const star of list) {
        const a = star.th + angle;
        const x = cx + Math.cos(a) * star.r;
        const y = cy + Math.sin(a) * star.r * TILT;
        const half = star.size / 2;
        ctx.globalAlpha = star.alpha;
        ctx.drawImage(SPRITES[star.tone], x - half, y - half, star.size, star.size);
      }
      ctx.globalAlpha = 1;
    }

    function paint() {
      ctx.clearRect(0, 0, width, height);

      // 盘面与核球辉光
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(1, TILT);
      ctx.fillStyle = discGlow;
      ctx.beginPath();
      ctx.arc(0, 0, radius * 1.02, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = coreGlow;
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.34, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 恒星层：核球 → 旋臂/盘面 → 场星
      drawStars(bulgeStars);
      drawStars(armStars);
      drawStars(fieldStars);

      // 尘埃带压在恒星上，形成旋臂间的暗纹
      for (const d of dust) {
        const a = d.th + angle;
        const x = cx + Math.cos(a) * d.r;
        const y = cy + Math.sin(a) * d.r * TILT;
        ctx.globalAlpha = d.alpha;
        ctx.drawImage(DUST_SPRITE, x - d.size / 2, y - d.size / 2, d.size, d.size);
      }
      ctx.globalAlpha = 1;

      // 明亮核球与十字星芒
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(1, TILT);
      const core = ctx.createRadialGradient(0, 0, 0, 0, 0, radius * 0.1);
      core.addColorStop(0, 'rgba(255, 253, 245, 0.95)');
      core.addColorStop(0.5, 'rgba(255, 230, 185, 0.5)');
      core.addColorStop(1, 'rgba(255, 200, 140, 0)');
      ctx.fillStyle = core;
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.fillStyle = rayH;
      ctx.fillRect(cx - radius * 0.45, cy - 0.5, radius * 0.9, 1);
      ctx.fillStyle = rayV;
      ctx.fillRect(cx - 0.5, cy - radius * 0.24, 1, radius * 0.48);

      // 亮星
      drawStars(brightStars);

      // 整页场星：随银河同步自转 + 闪烁
      for (const star of fieldStars) {
        const a = star.th + angle;
        const x = cx + Math.cos(a) * star.r;
        const y = cy + Math.sin(a) * star.r;
        const twinkle = 0.72 + 0.28 * Math.sin(angle * star.speed + star.phase);
        const half = star.size / 2;
        ctx.globalAlpha = star.alpha * twinkle;
        ctx.drawImage(SPRITES[star.tone], x - half, y - half, star.size, star.size);
      }
      ctx.globalAlpha = 1;
    }

    function tick(now) {
      if (!last) last = now;
      const dt = Math.min(now - last, 64);
      last = now;
      angle += dt * 0.00008;
      paint();
      raf = requestAnimationFrame(tick);
    }

    layout();
    if (!reduceMotion) raf = requestAnimationFrame(tick);

    let resizeTimer = 0;
    disposer.on(window, 'resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        layout();
        if (!reduceMotion && !raf) raf = requestAnimationFrame(tick);
      }, 160);
    });

    disposer.add(() => {
      clearTimeout(resizeTimer);
      cancelAnimationFrame(raf);
      raf = 0;
    });
  }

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
      onMount({ root, disposer }) {
        createGalaxy(root.querySelector('[data-np-galaxy]'), disposer);
      }
    })
  });
})();
