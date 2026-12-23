/* 点名器 · 星云旋转组件：离屏烘焙的旋转银河 + 星云旋转设置区 */
(function () {
  'use strict';

  const NamePicker = window.NamePicker;

  const TILT = 0.4;
  const PITCH = 1.85;
  const MAX_DPR = 3;
  const FRAME_INTERVAL = 1000 / 30;
  const BASE_SPEED = 0.00008;
  const DEFAULT_MOTION = { direction: 'cw', speed: 1, twinkle: 100, brightness: 200 };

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

  let SPRITES = null;
  let DUST_SPRITE = null;

  /* 离屏预渲染柔光星点 */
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

  function getSprites() {
    if (!SPRITES) {
      SPRITES = TONES.map(([r, g, b]) => makeStarSprite(r, g, b, 32));
      DUST_SPRITE = makeStarSprite(3, 1, 10, 48);
    }
    return SPRITES;
  }

  function seededRandom(seed) {
    let value = seed >>> 0;
    return () => {
      value = (value * 1664525 + 1013904223) >>> 0;
      return value / 4294967296;
    };
  }

  function clampSpeed(value) {
    const speed = Number(value);
    return Number.isFinite(speed) ? Math.min(2, Math.max(0, speed)) : DEFAULT_MOTION.speed;
  }

  function clampTwinkle(value) {
    const count = Number(value);
    return Number.isFinite(count) ? Math.round(Math.min(100, Math.max(20, count))) : DEFAULT_MOTION.twinkle;
  }

  function clampBrightness(value) {
    const brightness = Number(value);
    return Number.isFinite(brightness)
      ? Math.round(Math.min(1000, Math.max(200, brightness)))
      : DEFAULT_MOTION.brightness;
  }

  /* 闪烁峰值时的体积放大比例：亮度 200% → 1.1 倍，1000% → 10 倍 */
  function twinkleSizeGain(brightness) {
    const t = (clampBrightness(brightness) - 200) / 800;
    return 0.1 + t * 8.9;
  }

  /* 渲染组件：银河烘焙到离屏画布，每帧只做一次变换绘制 */
  function createGalaxy(canvas, options) {
    if (!canvas || typeof canvas.getContext !== 'function') return null;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    const opts = options || {};
    const disposer = opts.disposer || null;
    const reduceMotion = opts.reduceMotion != null
      ? !!opts.reduceMotion
      : window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const motion = {
      direction: opts.direction === 'ccw' ? -1 : 1,
      speed: clampSpeed(opts.speed),
      twinkle: clampTwinkle(opts.twinkle),
      brightness: clampBrightness(opts.brightness)
    };

    let width = 0;
    let height = 0;
    let cx = 0;
    let cy = 0;
    let radius = 0;
    let layer = null;
    let layerSize = 0;
    let fieldStars = [];
    let rayH = null;
    let rayV = null;
    let angle = 0;
    let last = 0;
    let lastPaint = 0;
    let raf = 0;
    let resizeTimer = 0;
    let paintCount = 0;

    /* 生成星系并烘焙到离屏画布（局部坐标以星系中心为原点、正圆） */
    function buildLayer() {
      const sprites = getSprites();
      const rand = seededRandom(2077);
      const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
      layerSize = radius * 2.12;
      const px = Math.max(1, Math.round(layerSize * dpr));
      layer = document.createElement('canvas');
      layer.width = px;
      layer.height = px;
      const lctx = layer.getContext('2d');
      lctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      lctx.translate(layerSize / 2, layerSize / 2);

      const paintStar = (x, y, tone, size, alpha) => {
        const half = size / 2;
        lctx.globalAlpha = alpha;
        lctx.drawImage(sprites[tone], x - half, y - half, size, size);
      };

      // 盘面弥散辉光
      const disc = lctx.createRadialGradient(0, 0, 0, 0, 0, radius * 1.02);
      disc.addColorStop(0, 'rgba(172, 150, 255, 0.5)');
      disc.addColorStop(0.22, 'rgba(128, 170, 255, 0.34)');
      disc.addColorStop(0.5, 'rgba(162, 108, 255, 0.22)');
      disc.addColorStop(0.8, 'rgba(112, 70, 205, 0.11)');
      disc.addColorStop(1, 'rgba(20, 10, 60, 0)');
      lctx.fillStyle = disc;
      lctx.beginPath();
      lctx.arc(0, 0, radius * 1.02, 0, Math.PI * 2);
      lctx.fill();

      // 核球暖光
      const coreGlow = lctx.createRadialGradient(0, 0, 0, 0, 0, radius * 0.34);
      coreGlow.addColorStop(0, 'rgba(255, 252, 238, 0.98)');
      coreGlow.addColorStop(0.3, 'rgba(255, 236, 196, 0.66)');
      coreGlow.addColorStop(0.68, 'rgba(255, 200, 145, 0.24)');
      coreGlow.addColorStop(1, 'rgba(255, 170, 110, 0)');
      lctx.fillStyle = coreGlow;
      lctx.beginPath();
      lctx.arc(0, 0, radius * 0.34, 0, Math.PI * 2);
      lctx.fill();

      const total = Math.round(Math.min(2800, Math.max(850, radius * 5.4)));

      // 核球：向中心急剧聚集的暖色恒星
      const bulgeCount = Math.round(total * 0.22);
      for (let i = 0; i < bulgeCount; i++) {
        const rr = Math.pow(rand(), 2.1) * radius * 0.3;
        const th = rand() * Math.PI * 2;
        const tone = rr < radius * 0.1
          ? (rand() < 0.72 ? 0 : 6)
          : (rand() < 0.5 ? 0 : (rand() < 0.75 ? 6 : 1));
        paintStar(Math.cos(th) * rr, Math.sin(th) * rr, tone,
          3 + Math.pow(rand(), 2) * 7, 0.55 + rand() * 0.45);
      }

      // 盘面弥散恒星：内密外疏
      const discCount = Math.round(total * 0.34);
      for (let i = 0; i < discCount; i++) {
        const rr = radius * (0.06 + Math.pow(rand(), 0.85) * 0.94);
        const th = rand() * Math.PI * 2;
        let tone;
        if (rr < radius * 0.3) tone = rand() < 0.55 ? 1 : 2;
        else if (rr < radius * 0.65) tone = rand() < 0.5 ? 2 : 3;
        else tone = rand() < 0.55 ? 3 : (rand() < 0.7 ? 4 : 5);
        paintStar(Math.cos(th) * rr, Math.sin(th) * rr, tone,
          2 + Math.pow(rand(), 2.4) * 5.2, 0.32 + Math.pow(rand(), 1.7) * 0.6);
      }

      // 旋臂：对数螺旋 + 团块星协，主臂 2 条 + 次臂 2 条
      const armCount = Math.round(total * 0.44);
      const arms = [
        { base: -0.1, share: 0.3, major: true },
        { base: Math.PI + 0.12, share: 0.3, major: true },
        { base: Math.PI * 0.5 + 0.26, share: 0.21, major: false },
        { base: Math.PI * 1.5 + 0.06, share: 0.21, major: false }
      ];
      const dusts = [];
      const brights = [];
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
            const size = (arm.major ? 2 : 1.8) + Math.pow(rand(), 2.6) * (arm.major ? 5.6 : 4.6);
            const alpha = (arm.major ? 0.48 : 0.4) + Math.pow(rand(), 1.4) * (arm.major ? 0.52 : 0.5);
            const a = th + dth;
            paintStar(Math.cos(a) * r2, Math.sin(a) * r2, tone, size, alpha);
          }
          if (rand() < 0.8) {
            dusts.push({
              r: rr + (rand() - 0.5) * radius * 0.03,
              th: th - width * 1.1,
              size: radius * (0.035 + rand() * 0.055),
              alpha: 0.22 + rand() * 0.28
            });
          }
          if (arm.major && rand() < 0.22) {
            const a = th + (rand() - 0.5) * width * 2;
            paintStar(Math.cos(a) * rr, Math.sin(a) * rr, 5,
              radius * (0.025 + rand() * 0.04), 0.14 + rand() * 0.16);
          }
          // 彩色星云光带：蓝 / 紫 / 粉的大片柔光
          if (rand() < 0.34) {
            const nebulaTones = [2, 4, 5];
            const tone = nebulaTones[Math.floor(rand() * nebulaTones.length)];
            const a = th + (rand() - 0.5) * width * 3;
            paintStar(Math.cos(a) * rr, Math.sin(a) * rr, tone,
              radius * (0.05 + rand() * 0.06), 0.08 + rand() * 0.08);
          }
        }
      });

      // 尘埃带压在恒星上，形成旋臂间的暗纹
      for (const d of dusts) {
        const half = d.size / 2;
        lctx.globalAlpha = d.alpha;
        lctx.drawImage(DUST_SPRITE, Math.cos(d.th) * d.r - half, Math.sin(d.th) * d.r - half, d.size, d.size);
      }

      // 明亮核球
      const core = lctx.createRadialGradient(0, 0, 0, 0, 0, radius * 0.1);
      core.addColorStop(0, 'rgba(255, 253, 245, 0.95)');
      core.addColorStop(0.5, 'rgba(255, 230, 185, 0.5)');
      core.addColorStop(1, 'rgba(255, 200, 140, 0)');
      lctx.fillStyle = core;
      lctx.beginPath();
      lctx.arc(0, 0, radius * 0.1, 0, Math.PI * 2);
      lctx.fill();

      // 旋臂亮星
      for (let i = 0; i < 12; i++) {
        const major = i < 8;
        const arm = arms[i % 4];
        const rr = radius * (0.2 + rand() * 0.7);
        const th = arm.base + PITCH * Math.log(rr / (radius * 0.1)) + (rand() - 0.5) * 0.15;
        brights.push({
          r: rr,
          th,
          tone: rand() < 0.7 ? 0 : 1,
          size: major ? 10 + rand() * 12 : 7 + rand() * 7,
          alpha: 0.85 + rand() * 0.15
        });
      }
      for (const b of brights) {
        const half = b.size / 2;
        lctx.globalAlpha = b.alpha;
        lctx.drawImage(sprites[b.tone], Math.cos(b.th) * b.r - half, Math.sin(b.th) * b.r - half, b.size, b.size);
      }
      lctx.globalAlpha = 1;
    }

    /* 覆盖整页、随银河同步公转的场星 */
    function buildFieldStars() {
      const rand = seededRandom(9917);
      const diag = Math.hypot(width, height) / 2 + 60;
      const count = motion.twinkle;
      fieldStars = [];
      for (let i = 0; i < count; i++) {
        const near = i % 5 === 0;
        fieldStars.push({
          r: Math.sqrt(rand()) * diag,
          th: rand() * Math.PI * 2,
          tone: rand() < 0.55 ? 0 : 1,
          size: near ? 3.2 + rand() * 3.2 : 1.7 + rand() * 2.2,
          alpha: near ? 0.6 + rand() * 0.4 : 0.25 + rand() * 0.45,
          phase: rand() * Math.PI * 2,
          speed: 1.4 + rand() * 2.6
        });
      }
    }

    function layout() {
      const parent = canvas.parentElement;
      const rect = parent ? parent.getBoundingClientRect() : null;
      const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
      width = (rect && rect.width) || window.innerWidth;
      height = (rect && rect.height) || window.innerHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      cx = width * 0.5;
      cy = height * 0.5;
      // 星系横向直径约为页面宽度的 80%
      radius = (window.innerWidth || width) * 0.4;

      rayH = ctx.createLinearGradient(cx - radius * 0.45, 0, cx + radius * 0.45, 0);
      rayH.addColorStop(0, 'rgba(255, 250, 235, 0)');
      rayH.addColorStop(0.5, 'rgba(255, 250, 235, 0.6)');
      rayH.addColorStop(1, 'rgba(255, 250, 235, 0)');

      rayV = ctx.createLinearGradient(0, cy - radius * 0.24, 0, cy + radius * 0.24);
      rayV.addColorStop(0, 'rgba(255, 246, 220, 0)');
      rayV.addColorStop(0.5, 'rgba(255, 246, 220, 0.4)');
      rayV.addColorStop(1, 'rgba(255, 246, 220, 0)');

      buildLayer();
      buildFieldStars();
      angle = 0;
      last = 0;
      lastPaint = 0;
      paint();
    }

    function paint() {
      paintCount++;
      ctx.clearRect(0, 0, width, height);

      if (layer) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(1, TILT);
        ctx.rotate(angle);
        ctx.drawImage(layer, -layerSize / 2, -layerSize / 2, layerSize, layerSize);
        ctx.restore();
      }

      const sprites = getSprites();
      const time = (typeof performance !== 'undefined' ? performance.now() : Date.now()) / 1000;
      // 闪烁亮度：200% → 暗态 50%，1000% → 暗态 10%
      const minFactor = 100 / motion.brightness;
      // 体积放大随亮度联动：峰值时 1.1 倍～10 倍
      const sizeGain = twinkleSizeGain(motion.brightness);
      for (const star of fieldStars) {
        const a = star.th + angle;
        const x = cx + Math.cos(a) * star.r;
        const y = cy + Math.sin(a) * star.r;
        const pulse = 0.5 + 0.5 * Math.sin(time * star.speed + star.phase);
        const pulse2 = pulse * pulse;
        const twinkle = minFactor + (1 - minFactor) * pulse2;
        const drawSize = star.size * (1 + sizeGain * pulse2);
        const half = drawSize / 2;
        ctx.globalAlpha = star.alpha * twinkle;
        ctx.drawImage(sprites[star.tone], x - half, y - half, drawSize, drawSize);
      }
      ctx.globalAlpha = 1;

      ctx.fillStyle = rayH;
      ctx.fillRect(cx - radius * 0.45, cy - 0.5, radius * 0.9, 1);
      ctx.fillStyle = rayV;
      ctx.fillRect(cx - 0.5, cy - radius * 0.24, 1, radius * 0.48);
    }

    function stopLoop() {
      cancelAnimationFrame(raf);
      raf = 0;
    }

    function startLoop() {
      if (reduceMotion || raf || document.hidden || motion.speed === 0) return;
      last = 0;
      lastPaint = 0;
      raf = requestAnimationFrame(tick);
    }

    /* 30fps 节流：慢速旋转无需每帧重绘 */
    function tick(now) {
      raf = requestAnimationFrame(tick);
      if (!lastPaint) {
        last = now;
        lastPaint = now;
        return;
      }
      if (now - lastPaint < FRAME_INTERVAL - 2) return;
      const dt = Math.min(now - last, 100);
      last = now;
      lastPaint = now;
      angle += dt * BASE_SPEED * motion.speed * motion.direction;
      paint();
    }

    function cleanup() {
      cancelAnimationFrame(raf);
      raf = 0;
      clearTimeout(resizeTimer);
      layer = null;
      fieldStars = [];
      if (!disposer) {
        window.removeEventListener('resize', onResize);
        document.removeEventListener('visibilitychange', onVisibilityChange);
      }
    }

    function onResize() {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        layout();
        startLoop();
      }, 160);
    }

    /* 页面隐藏时停止绘制，回到页面后从当前角度继续 */
    function onVisibilityChange() {
      if (document.hidden) {
        stopLoop();
        return;
      }
      startLoop();
    }

    if (disposer) {
      disposer.on(window, 'resize', onResize);
      disposer.on(document, 'visibilitychange', onVisibilityChange);
      disposer.add(cleanup);
    } else {
      window.addEventListener('resize', onResize);
      document.addEventListener('visibilitychange', onVisibilityChange);
    }

    layout();
    startLoop();

    return {
      setDirection(direction) {
        motion.direction = direction === 'ccw' ? -1 : 1;
      },
      setSpeed(speed) {
        motion.speed = clampSpeed(speed);
        if (motion.speed === 0) {
          stopLoop();
        } else {
          startLoop();
        }
      },
      setTwinkle(count) {
        const next = clampTwinkle(count);
        if (next === motion.twinkle) return;
        motion.twinkle = next;
        buildFieldStars();
        paint();
      },
      setBrightness(value) {
        const next = clampBrightness(value);
        if (next === motion.brightness) return;
        motion.brightness = next;
        paint();
      },
      setMotion(next) {
        if (!next) return;
        this.setDirection(next.direction);
        this.setTwinkle(next.twinkle);
        this.setBrightness(next.brightness);
        this.setSpeed(next.speed);
      },
      getAngle() {
        return angle;
      },
      getStats() {
        return {
          paints: paintCount,
          fieldStars: fieldStars.length,
          twinkle: motion.twinkle,
          brightness: motion.brightness,
          sizeGain: twinkleSizeGain(motion.brightness),
          layerSize: Math.round(layerSize)
        };
      },
      resize() {
        layout();
      },
      destroy() {
        cleanup();
      }
    };
  }

  /* ---------- 星云旋转设置：存储读写 ---------- */
  function readGalaxyMotion(skinId, defaults) {
    const fallback = Object.assign({}, DEFAULT_MOTION, defaults || {});
    const saved = NamePicker.settings.get(skinId, null);
    const motion = saved && saved.motion && typeof saved.motion === 'object' ? saved.motion : {};
    const speed = Number(motion.speed);
    const twinkle = Number(motion.twinkle);
    const brightness = Number(motion.brightness);
    return {
      direction: motion.direction === 'ccw' ? 'ccw' : fallback.direction,
      speed: Number.isFinite(speed) ? clampSpeed(speed) : fallback.speed,
      twinkle: Number.isFinite(twinkle) ? clampTwinkle(twinkle) : fallback.twinkle,
      brightness: Number.isFinite(brightness) ? clampBrightness(brightness) : fallback.brightness
    };
  }

  function saveGalaxyMotion(skinId, motion) {
    const saved = NamePicker.settings.get(skinId, null);
    const base = saved && typeof saved === 'object' ? saved : {};
    NamePicker.settings.set(skinId, Object.assign({ version: 1 }, base, { motion }));
  }

  function formatSpeed(value) {
    return Number(value).toFixed(2) + '×';
  }

  /* ---------- 星云旋转设置：设置抽屉内的参数区 ---------- */
  function createGalaxyMotionSection(config) {
    const cfg = config || {};
    const skinId = cfg.skinId || 'scifi';
    const defaults = Object.assign({}, DEFAULT_MOTION, cfg.defaults || {});

    return {
      build() {
        const wrap = document.createElement('div');
        wrap.className = 'sf-motion';
        wrap.innerHTML = `
          <h3 class="sf-motion-title">星云旋转</h3>
          <label class="setting">
            <span>旋转方向</span>
            <select class="settings-select" data-sf-dir>
              <option value="cw">顺时针</option>
              <option value="ccw">逆时针</option>
            </select>
          </label>
          <label class="setting">
            <span>旋转速度</span>
            <output class="sf-speed" data-sf-speed-out>1.00×</output>
            <input class="sf-range" type="range" min="0" max="2" step="0.05" data-sf-speed>
          </label>
          <label class="setting">
            <span>闪烁星星数量</span>
            <output class="sf-speed" data-sf-twinkle-out>100</output>
            <input class="sf-range" type="range" min="20" max="100" step="5" data-sf-twinkle>
          </label>
          <label class="setting">
            <span>闪烁亮度</span>
            <output class="sf-speed" data-sf-brightness-out>200%</output>
            <input class="sf-range" type="range" min="200" max="1000" step="50" data-sf-brightness>
          </label>
        `;
        const dirSelect = wrap.querySelector('[data-sf-dir]');
        const speedInput = wrap.querySelector('[data-sf-speed]');
        const speedOut = wrap.querySelector('[data-sf-speed-out]');
        const twinkleInput = wrap.querySelector('[data-sf-twinkle]');
        const twinkleOut = wrap.querySelector('[data-sf-twinkle-out]');
        const brightnessInput = wrap.querySelector('[data-sf-brightness]');
        const brightnessOut = wrap.querySelector('[data-sf-brightness-out]');
        const motion = readGalaxyMotion(skinId, defaults);
        dirSelect.value = motion.direction;
        speedInput.value = String(motion.speed);
        speedOut.textContent = formatSpeed(motion.speed);
        twinkleInput.value = String(motion.twinkle);
        twinkleOut.textContent = String(motion.twinkle);
        brightnessInput.value = String(motion.brightness);
        brightnessOut.textContent = motion.brightness + '%';

        const apply = () => {
          const next = {
            direction: dirSelect.value === 'ccw' ? 'ccw' : 'cw',
            speed: clampSpeed(speedInput.value),
            twinkle: clampTwinkle(twinkleInput.value),
            brightness: clampBrightness(brightnessInput.value)
          };
          speedOut.textContent = formatSpeed(next.speed);
          twinkleOut.textContent = String(next.twinkle);
          brightnessOut.textContent = next.brightness + '%';
          saveGalaxyMotion(skinId, next);
          if (typeof cfg.onChange === 'function') cfg.onChange(next);
        };

        dirSelect.addEventListener('change', apply);
        speedInput.addEventListener('input', apply);
        twinkleInput.addEventListener('input', apply);
        brightnessInput.addEventListener('input', apply);
        return wrap;
      }
    };
  }

  NamePicker.ui = Object.assign(NamePicker.ui || {}, {
    createGalaxy,
    createGalaxyMotionSection,
    readGalaxyMotion
  });
})();
