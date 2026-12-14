/*!
 * «صُنع في SD GENESIS» — الإطار المتوّج · بوابة الزمن · صفحة تثبيت التطبيقات
 * بلا مكتبات. الفضاء يُرسم مرة واحدة ثم يحرّكه CSS (transform)، ومشهد العبور يعمل فقط خلال ثواني الانتقال.
 */
(function () {
  'use strict';
  var W = window, D = document;
  var REDUCED = !!(W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var ORB = '/brand/sd-genesis-orb.png';
  var MARK = '/brand/sd-mark.png';
  var SLUG_RE = /^[a-z0-9](?:[a-z0-9-]{0,46}[a-z0-9])?$/;
  var PKG_RE = /^[a-zA-Z][a-zA-Z0-9_]*(?:\.[a-zA-Z][a-zA-Z0-9_]*)+$/;
  var SCHEME_RE = /^[a-z][a-z0-9+.-]{1,31}$/;
  var BAD_SCHEMES = /^(https?|javascript|data|file|intent|vbscript|blob|about|content)$/;

  /* ───────────── أدوات ───────────── */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }
  /** صور المشاريع: https فقط أو ملفات الموقع نفسه تحت /brand/ */
  function safeImg(u) {
    var s = String(u || '').trim();
    if (/^\/brand\/[A-Za-z0-9/_.-]+$/.test(s) && s.indexOf('..') < 0) return s;
    try { var x = new URL(s); return x.protocol === 'https:' ? x.href : ''; } catch (e) { return ''; }
  }
  function safeHttps(u) {
    try { var x = new URL(String(u || '')); return x.protocol === 'https:' ? x.href : ''; } catch (e) { return ''; }
  }
  function safeDownload(u) {
    var s = String(u || '');
    if (/^\/api\/apps\/[A-Za-z0-9%_-]+\/download$/.test(s)) return s;
    return safeHttps(s);
  }
  function isAndroid() { return /Android/i.test(navigator.userAgent || ''); }
  function el(tag, cls, text) { var e = D.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

  /* ───────────── رسم الفضاء (Canvas 2D) ───────────── */
  function rng(seed) {
    var s = seed >>> 0;
    return function () {
      s = (s + 0x6d2b79f5) >>> 0;
      var t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function gauss(r) { return (r() + r() + r() + r() - 2) / 2; }
  function fit(canvas, maxDpr, maxPx) {
    var dpr = Math.min(W.devicePixelRatio || 1, maxDpr);
    var big = Math.max(canvas.clientWidth, canvas.clientHeight) * dpr, cap = maxPx || 2400;
    if (big > cap) dpr *= cap / big;     // مجرات كبيرة جداً: دقة أقل (تبقى ناعمة) بدل استهلاك ذاكرة الرسوميات
    var w = Math.max(1, Math.round(canvas.clientWidth * dpr));
    var h = Math.max(1, Math.round(canvas.clientHeight * dpr));
    canvas.width = w; canvas.height = h;
    return { ctx: canvas.getContext('2d'), w: w, h: h, dpr: dpr };
  }

  var GALAXY = {
    main: { seed: 2026, arms: 3, twist: 4.4, squash: 0.78, density: 32, max: 7000, dpr: 1, core: [255, 236, 190] },
    v1: { seed: 11, arms: 2, twist: 5.6, squash: 1, density: 14, max: 2600, dpr: 1.5, core: [255, 246, 214] },
    v2: { seed: 23, arms: 4, twist: 4.8, squash: 1, density: 14, max: 2800, dpr: 1.5, core: [230, 255, 235] },
    v3: { seed: 37, arms: 2, twist: 6.2, squash: 1, density: 12, max: 1400, dpr: 1.5, core: [255, 255, 255] },
  };
  var PALETTE = [[252, 211, 80], [255, 236, 190], [233, 230, 227], [110, 230, 170], [66, 194, 84], [190, 150, 255], [120, 190, 255], [255, 140, 220]];

  /** مجرة حلزونية: نواة ذهبية وأذرع بألوان الهوية مع لمسات بنفسجية وزرقاء */
  function drawGalaxy(canvas, kind) {
    var o = GALAXY[kind] || GALAXY.main;
    var f = fit(canvas, o.dpr, 1400), ctx = f.ctx, w = f.w, h = f.h;
    if (!ctx || w < 8) return;
    var cx = w / 2, cy = h / 2, R = Math.min(w, h) * 0.48, r = rng(o.seed);
    ctx.clearRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'lighter';
    var core = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * 0.5);
    core.addColorStop(0, 'rgba(' + o.core.join(',') + ',0.9)');
    core.addColorStop(0.12, 'rgba(252,211,80,0.5)');
    core.addColorStop(0.42, 'rgba(66,194,84,0.16)');
    core.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = core;
    ctx.fillRect(0, 0, w, h);
    var count = Math.round(Math.min(o.max, (w * h) / o.density));
    for (var i = 0; i < count; i++) {
      var arm = i % o.arms;
      var t = Math.pow(r(), 0.75);
      var rad = t * R;
      var ang = arm * ((Math.PI * 2) / o.arms) + t * o.twist + gauss(r) * (0.35 - t * 0.18);
      var x = cx + Math.cos(ang) * rad + gauss(r) * R * 0.03;
      var y = cy + Math.sin(ang) * rad * o.squash + gauss(r) * R * 0.025;
      var c = t < 0.16 ? PALETTE[1] : PALETTE[Math.floor(r() * PALETTE.length)];
      var a = (1 - t) * 0.7 + 0.2;
      var s = r() < 0.04 ? 1.9 : r() * 1.1 + 0.35;
      ctx.fillStyle = 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a.toFixed(3) + ')';
      ctx.fillRect(x, y, s, s);
    }
    for (var k = 0; k < 22; k++) {
      var tt = 0.2 + r() * 0.75, am = k % o.arms;
      var an = am * ((Math.PI * 2) / o.arms) + tt * o.twist;
      var nx = cx + Math.cos(an) * tt * R, ny = cy + Math.sin(an) * tt * R * o.squash;
      var cc = PALETTE[k % PALETTE.length];
      var g = ctx.createRadialGradient(nx, ny, 0, nx, ny, R * 0.16);
      g.addColorStop(0, 'rgba(' + cc[0] + ',' + cc[1] + ',' + cc[2] + ',0.16)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(nx - R * 0.16, ny - R * 0.16, R * 0.32, R * 0.32);
    }
    ctx.globalCompositeOperation = 'source-over';
  }

  /** مراحل العبور بالثواني من بدايته */
  var WARP = { warp: 5.0, flash: 7.6, end: 8.6 };

  /**
   * مشهد السفر عبر الزمن: انجراف هادئ أثناء قراءة الجملة، ثم اندفاع تتحول فيه النجوم الملونة إلى خطوط ضوء،
   * وتمر الكواكب بجانبنا وحلقات الزمن تندفع نحونا، ثم ضوء أبيض ناصع.
   */
  function createWarp(canvas, reduced) {
    var mobile = Math.min(W.innerWidth, W.innerHeight) < 600;
    var f = fit(canvas, mobile ? 1.25 : 1.6), ctx = f.ctx, w = f.w, h = f.h, dpr = f.dpr;
    if (!ctx) return function () {};
    var r = rng(7);
    var N = reduced ? 160 : mobile ? 420 : 720;
    var colors = ['255,255,255', '255,255,255', '252,211,80', '120,200,255', '200,160,255', '110,230,170', '244,114,182', '103,232,249', '233,230,227'];
    var stars = [];
    for (var i = 0; i < N; i++) stars.push({ x: (r() - 0.5) * 2, y: (r() - 0.5) * 2, z: r() * 0.95 + 0.05, c: colors[Math.floor(r() * colors.length)] });
    var rings = []; for (var j = 0; j < 7; j++) rings.push({ z: 0.15 + j * 0.13 });
    var tones = [['255,246,204', '252,211,80', '138,90,6'], ['230,251,233', '66,194,84', '11,74,27'], ['255,255,255', '211,209,208', '95,90,92'], ['243,232,255', '181,123,255', '42,11,82'], ['236,254,255', '103,232,249', '8,51,68'], ['255,228,243', '244,114,182', '74,4,35']];
    var planets = [];
    for (var p = 0; p < (reduced ? 0 : 6); p++) {
      var ang = r() * Math.PI * 2, d = 0.55 + r() * 0.7;
      planets.push({ x: Math.cos(ang) * d, y: Math.sin(ang) * d, z: 0.35 + p * 0.16, s: 0.045 + r() * 0.05, t: tones[p % tones.length], ring: p % 3 === 0 });
    }
    var raf = 0, start = 0, last = 0;
    function speedAt(t) {
      if (reduced) return 0.02;
      if (t < WARP.warp) return 0.035;
      var k = Math.min(1, (t - WARP.warp) / (WARP.flash - WARP.warp));
      return 0.035 + k * k * 2.6;
    }
    function drawPlanet(pl, cx, cy, fl) {
      var px = cx + (pl.x / pl.z) * fl * 0.5, py = cy + (pl.y / pl.z) * fl * 0.5;
      var rad = (pl.s / pl.z) * fl * 0.5;
      if (rad < 0.6 || rad > Math.max(w, h)) return;
      var a = Math.min(1, (1 - pl.z) * 1.6);
      ctx.globalCompositeOperation = 'source-over';
      var halo = ctx.createRadialGradient(px, py, rad * 0.6, px, py, rad * 2.4);
      halo.addColorStop(0, 'rgba(' + pl.t[1] + ',' + (0.35 * a).toFixed(3) + ')');
      halo.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = halo;
      ctx.fillRect(px - rad * 2.4, py - rad * 2.4, rad * 4.8, rad * 4.8);
      var g = ctx.createRadialGradient(px - rad * 0.35, py - rad * 0.4, rad * 0.1, px, py, rad);
      g.addColorStop(0, 'rgba(' + pl.t[0] + ',' + a.toFixed(3) + ')');
      g.addColorStop(0.45, 'rgba(' + pl.t[1] + ',' + a.toFixed(3) + ')');
      g.addColorStop(1, 'rgba(' + pl.t[2] + ',' + a.toFixed(3) + ')');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(px, py, rad, 0, Math.PI * 2); ctx.fill();
      if (pl.ring) {
        ctx.strokeStyle = 'rgba(255,241,184,' + (0.8 * a).toFixed(3) + ')';
        ctx.lineWidth = Math.max(1, rad * 0.08);
        ctx.beginPath(); ctx.ellipse(px, py, rad * 1.9, rad * 0.5, -0.3, 0, Math.PI * 2); ctx.stroke();
      }
    }
    function frame(now) {
      raf = requestAnimationFrame(frame);
      if (!start) start = now;
      var t = (now - start) / 1000;
      var dt = last ? Math.min((now - last) / 1000, 0.05) : 0.016;
      last = now;
      var v = speedAt(t);
      var warpK = Math.max(0, Math.min(1, (t - WARP.warp) / (WARP.flash - WARP.warp)));
      var cx = w / 2, cy = h * 0.4, fl = Math.min(w, h) * 0.6;

      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = 'rgba(0,0,0,' + (0.5 - warpK * 0.32).toFixed(3) + ')';
      ctx.fillRect(0, 0, w, h);

      var tunnel = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(w, h) * (0.25 + warpK * 0.55));
      tunnel.addColorStop(0, 'rgba(255,255,255,' + (0.06 + warpK * 0.45).toFixed(3) + ')');
      tunnel.addColorStop(0.25, 'rgba(252,211,80,' + (0.04 + warpK * 0.16).toFixed(3) + ')');
      tunnel.addColorStop(0.5, 'rgba(66,194,84,' + (0.03 + warpK * 0.12).toFixed(3) + ')');
      tunnel.addColorStop(0.75, 'rgba(140,90,255,' + (0.02 + warpK * 0.08).toFixed(3) + ')');
      tunnel.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = tunnel;
      ctx.fillRect(0, 0, w, h);

      ctx.lineCap = 'round';
      for (var i = 0; i < stars.length; i++) {
        var s = stars[i], pz = s.z;
        s.z -= v * dt * (0.6 + (1 - s.z));
        if (s.z <= 0.02) { s.x = (r() - 0.5) * 2; s.y = (r() - 0.5) * 2; s.z = 1; continue; }
        var x1 = cx + (s.x / pz) * fl * 0.5, y1 = cy + (s.y / pz) * fl * 0.5;
        var x2 = cx + (s.x / s.z) * fl * 0.5, y2 = cy + (s.y / s.z) * fl * 0.5;
        var a = Math.min(1, (1 - s.z) * 1.3);
        ctx.strokeStyle = 'rgba(' + s.c + ',' + a.toFixed(3) + ')';
        ctx.lineWidth = Math.max(0.6, (1 - s.z) * 2.4) * dpr;
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2 + (x2 === x1 ? 0.5 : 0), y2); ctx.stroke();
      }

      // كواكب تمر بجانبنا (تقترب ببطء أثناء القراءة، وتندفع أثناء العبور)
      for (var q = 0; q < planets.length; q++) {
        var pl = planets[q];
        pl.z -= v * dt * 0.42;
        if (pl.z <= 0.06) { var an = r() * Math.PI * 2, dd = 0.6 + r() * 0.7; pl.x = Math.cos(an) * dd; pl.y = Math.sin(an) * dd; pl.z = 1; continue; }
        drawPlanet(pl, cx, cy, fl);
      }
      ctx.globalCompositeOperation = 'lighter';

      if (warpK > 0) {
        for (var k = 0; k < rings.length; k++) {
          var ring = rings[k];
          ring.z -= v * dt * 0.6;
          if (ring.z <= 0.05) ring.z += 0.91;
          var rad = (0.12 / ring.z) * fl;
          if (rad > Math.max(w, h)) continue;
          var ra = Math.min(0.7, (1 - ring.z) * warpK);
          ctx.strokeStyle = (k % 3 === 1 ? 'rgba(66,194,84,' : k % 3 === 2 ? 'rgba(233,230,227,' : 'rgba(252,211,80,') + ra.toFixed(3) + ')';
          ctx.lineWidth = Math.max(1, rad * 0.012);
          ctx.setLineDash([rad * 0.05, rad * 0.11]);
          ctx.beginPath(); ctx.arc(cx, cy, rad, t * 0.8, t * 0.8 + Math.PI * 2); ctx.stroke();
        }
        ctx.setLineDash([]);
      }

      if (t >= WARP.flash) {
        var fk = Math.min(1, (t - WARP.flash) / (WARP.end - WARP.flash));
        ctx.globalCompositeOperation = 'source-over';
        var fg = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(w, h) * (0.2 + fk * 1.2));
        fg.addColorStop(0, 'rgba(255,255,255,1)');
        fg.addColorStop(Math.min(0.99, 0.35 + fk * 0.6), 'rgba(255,255,255,' + Math.min(1, fk * 1.4).toFixed(3) + ')');
        fg.addColorStop(1, 'rgba(255,255,255,' + (fk * fk).toFixed(3) + ')');
        ctx.fillStyle = fg;
        ctx.fillRect(0, 0, w, h);
      }
    }
    function onResize() { var n = fit(canvas, mobile ? 1.25 : 1.6); ctx = n.ctx; w = n.w; h = n.h; dpr = n.dpr; }
    W.addEventListener('resize', onResize);
    raf = requestAnimationFrame(frame);
    return function () { cancelAnimationFrame(raf); W.removeEventListener('resize', onResize); };
  }

  /* ───────────── عناصر مشتركة ───────────── */
  var HUB_PLANETS = [
    { tone: 'gold', a: 0.8, b: 0.2, d: 16, tilt: -12, size: 0.15, ring: 1 },
    { tone: 'emerald', a: 0.6, b: 0.15, d: 9, tilt: -30, size: 0.1 },
    { tone: 'silver', a: 0.7, b: 0.22, d: 12, tilt: 28, size: 0.075 },
    { tone: 'cyan', a: 0.88, b: 0.26, d: 21, tilt: 8, size: 0.11, ring: 1 },
    { tone: 'violet', a: 0.66, b: 0.18, d: 11.5, tilt: 44, size: 0.1 },
    { tone: 'aurora', a: 0.84, b: 0.16, d: 19, tilt: -42, size: 0.13 },
    { tone: 'sun', a: 0.56, b: 0.1, d: 24, tilt: 14, size: 0.055 },
    { tone: 'magenta', a: 0.75, b: 0.24, d: 14, tilt: 60, size: 0.08 },
  ];
  var PORTAL_PLANETS = [
    { tone: 'gold', a: 0.7, b: 0.24, d: 16, tilt: -14, size: 0.17, ring: 1 },
    { tone: 'violet', a: 0.62, b: 0.2, d: 11, tilt: 20, size: 0.13 },
    { tone: 'cyan', a: 0.74, b: 0.3, d: 20, tilt: 6, size: 0.12, ring: 1 },
    { tone: 'emerald', a: 0.56, b: 0.16, d: 8.5, tilt: -32, size: 0.11 },
    { tone: 'magenta', a: 0.68, b: 0.27, d: 13.5, tilt: 38, size: 0.095 },
    { tone: 'red', a: 0.52, b: 0.14, d: 6.5, tilt: -6, size: 0.085 },
    { tone: 'aurora', a: 0.72, b: 0.18, d: 18, tilt: -40, size: 0.14 },
    { tone: 'silver', a: 0.6, b: 0.22, d: 9.5, tilt: 52, size: 0.07 },
    { tone: 'sun', a: 0.66, b: 0.12, d: 24, tilt: 12, size: 0.06 },
  ];
  function planetsHTML(list) {
    return list.map(function (p, i) {
      var dl = (-i * 1.7).toFixed(2) + 's';
      return '<span class="fx-orbit" style="--a:' + p.a + ';--b:' + p.b + ';--d:' + p.d + 's;--tilt:' + p.tilt + 'deg;--ps:' + p.size + ';animation-delay:' + dl + '">' +
        '<span class="fx-orbit__x" style="animation-delay:' + dl + '"><span class="fx-orbit__y" style="animation-delay:' + (-i * 1.7 - p.d / 4).toFixed(2) + 's">' +
        '<span class="fx-planet fx-planet--' + p.tone + '">' + (p.ring ? '<span class="fx-planet__ring"></span>' : '') + '</span></span></span></span>';
    }).join('');
  }
  /** شعار دائري بحلقات معدنية. src يمر دائماً عبر safeImg */
  function orbHTML(src, alt, fitMode) {
    var s = safeImg(src) || ORB;
    return '<span class="fx-orb"><span class="fx-orb__halo"></span><span class="fx-orb__ring fx-orb__ring--outer"></span>' +
      '<span class="fx-orb__ring fx-orb__ring--a"></span><span class="fx-orb__ring fx-orb__ring--b"></span><span class="fx-orb__sheen"></span>' +
      '<span class="fx-orb__core' + (fitMode ? ' fx-orb__core--fit' : '') + '"><img src="' + esc(s) + '" alt="' + esc(alt || '') + '" width="192" height="192" decoding="async" loading="lazy"></span></span>';
  }
  var COMETS = [
    { y: '8%', d: '9s', delay: '0s', rot: '18deg', len: '150px' },
    { y: '38%', d: '12s', delay: '-4.5s', rot: '24deg', len: '110px', c: 'rgba(200,255,215,.95)', g: 'rgba(66,194,84,.9)' },
    { y: '64%', d: '10s', delay: '-7s', rot: '14deg', len: '170px', g: 'rgba(233,230,227,.9)' },
    { y: '20%', d: '14s', delay: '-2s', rot: '30deg', len: '90px', g: 'rgba(181,123,255,.9)' },
    { y: '82%', d: '11s', delay: '-9s', rot: '10deg', len: '130px', g: 'rgba(103,232,249,.9)' },
  ];
  function skyHTML(withDigits) {
    var c = COMETS.map(function (k) {
      return '<i class="fx-comet" style="--y:' + k.y + ';--d:' + k.d + ';--delay:' + k.delay + ';--rot:' + k.rot + ';--len:' + k.len + (k.c ? ';--c:' + k.c : '') + (k.g ? ';--g:' + k.g : '') + '"></i>';
    }).join('');
    return '<span class="fx-sky__nebula fx-sky__nebula--a"></span><span class="fx-sky__nebula fx-sky__nebula--b"></span><span class="fx-sky__nebula fx-sky__nebula--c"></span>' +
      '<span class="fx-sky__galaxy"><canvas data-galaxy="main"></canvas></span>' +
      '<span class="fx-sky__vortex fx-sky__vortex--1"><canvas data-galaxy="v1"></canvas></span>' +
      '<span class="fx-sky__vortex fx-sky__vortex--2"><canvas data-galaxy="v2"></canvas></span>' +
      '<span class="fx-sky__vortex fx-sky__vortex--3"><canvas data-galaxy="v3"></canvas></span>' +
      '<span class="fx-sky__stars"></span><span class="fx-sky__stars fx-sky__stars--b"></span>' +
      (withDigits ? '<span class="fx-sky__digits"></span>' : '') + c;
  }
  /** يرسم مجرات السماء عند ظهورها، ويعيد رسمها إذا تغيّر الحجم كثيراً */
  function paintSky(sky) {
    var list = sky.querySelectorAll('canvas[data-galaxy]');
    for (var i = 0; i < list.length; i++) {
      var cv = list[i], wNow = cv.clientWidth;
      if (!wNow) continue;
      var prev = Number(cv.getAttribute('data-w') || 0);
      if (prev && Math.abs(prev - wNow) / prev < 0.2) continue;
      cv.setAttribute('data-w', String(wNow));
      try { drawGalaxy(cv, cv.getAttribute('data-galaxy')); } catch (e) { /* رسم تجميلي فقط */ }
    }
  }
  var uid = 0;
  function crownHTML() {
    var p = 'fxc' + (++uid) + '-';
    var FRONT = 'M18 96 L24 52 Q36 70 46 84 Q58 58 70 34 Q83 60 95 78 Q108 46 120 18 Q132 46 145 78 Q157 60 170 34 Q182 58 194 84 Q204 70 216 52 L222 96 Q120 113 18 96 Z';
    var BACK = 'M30 97 L46 60 L70 90 L95 48 L120 88 L145 48 L170 90 L194 60 L210 97 Z';
    var BAND = 'M18 96 Q120 113 222 96 L222 121 Q120 141 18 121 Z';
    var tips = [[24, 52, 6.5], [70, 34, 7], [170, 34, 7], [216, 52, 6.5]].map(function (t) { return '<circle cx="' + t[0] + '" cy="' + t[1] + '" r="' + t[2] + '" fill="url(#' + p + 'pearl)"/>'; }).join('');
    return '<span class="fx-crown__shadow"></span><div class="fx-crown__obj">' +
      '<svg viewBox="0 0 240 150" class="fx-crown__layer fx-crown__layer--back" aria-hidden="true"><defs><linearGradient id="' + p + 'in" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a86d07"/><stop offset="1" stop-color="#3d2602"/></linearGradient></defs><path d="' + BACK + '" fill="url(#' + p + 'in)"/></svg>' +
      '<svg viewBox="0 0 240 150" class="fx-crown__layer fx-crown__layer--body" aria-hidden="true"><defs>' +
      '<linearGradient id="' + p + 'gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff6cc"/><stop offset=".28" stop-color="#fcd350"/><stop offset=".62" stop-color="#e2a31f"/><stop offset="1" stop-color="#8a5a06"/></linearGradient>' +
      '<linearGradient id="' + p + 'cyl" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".45"/><stop offset=".22" stop-color="#000" stop-opacity=".05"/><stop offset=".45" stop-color="#fff" stop-opacity=".22"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/><stop offset=".82" stop-color="#000" stop-opacity=".08"/><stop offset="1" stop-color="#000" stop-opacity=".5"/></linearGradient>' +
      '<linearGradient id="' + p + 'band" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".3" stop-color="#e9e6e3"/><stop offset=".62" stop-color="#b6b1b5"/><stop offset="1" stop-color="#6f6a6c"/></linearGradient></defs>' +
      '<path d="' + FRONT + '" fill="url(#' + p + 'gold)"/><path d="' + FRONT + '" fill="url(#' + p + 'cyl)"/><path d="' + BAND + '" fill="url(#' + p + 'band)"/><path d="' + BAND + '" fill="url(#' + p + 'cyl)"/>' +
      '<path d="M18 96 Q120 113 222 96" fill="none" stroke="#fff8dc" stroke-opacity=".9" stroke-width="1.6"/><path d="M22 108.5 Q120 127 218 108.5" fill="none" stroke="#189231" stroke-width="2.4" stroke-opacity=".85"/><path d="M18 121 Q120 141 222 121" fill="none" stroke="#4a4547" stroke-opacity=".8" stroke-width="1.4"/>' +
      '<path d="M24 52 Q36 70 46 84 M70 34 Q83 60 95 78 M120 18 Q132 46 145 78 M170 34 Q182 58 194 84" fill="none" stroke="#fffbe8" stroke-opacity=".55" stroke-width="1.2" stroke-linecap="round"/></svg>' +
      '<svg viewBox="0 0 240 150" class="fx-crown__layer fx-crown__layer--gems" aria-hidden="true"><defs>' +
      '<radialGradient id="' + p + 'pearl" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="#fff"/><stop offset=".35" stop-color="#fff1b8"/><stop offset=".75" stop-color="#e2a31f"/><stop offset="1" stop-color="#7a4d05"/></radialGradient>' +
      '<radialGradient id="' + p + 'em" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fff"/><stop offset=".25" stop-color="#c4f2cc"/><stop offset=".6" stop-color="#42c254"/><stop offset="1" stop-color="#0b4a1b"/></radialGradient>' +
      '<linearGradient id="' + p + 'dia" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".5" stop-color="#d3d1d0"/><stop offset="1" stop-color="#6f6a6c"/></linearGradient>' +
      '<clipPath id="' + p + 'sd"><circle cx="120" cy="116" r="16.6"/></clipPath></defs>' + tips +
      '<circle cx="120" cy="16" r="9.5" fill="url(#' + p + 'em)"/><circle cx="116.5" cy="12.5" r="2.6" fill="#fff" fill-opacity=".9"/>' +
      '<circle cx="120" cy="116" r="20" fill="url(#' + p + 'pearl)"/><circle cx="120" cy="116" r="18.1" fill="#189231"/><circle cx="120" cy="116" r="16.6" fill="#050507"/>' +
      '<image href="' + MARK + '" x="101.5" y="107.7" width="37" height="16.6" preserveAspectRatio="xMidYMid meet" clip-path="url(#' + p + 'sd)"/>' +
      '<path d="M106 105 A16 16 0 0 1 130 103" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="1.2" stroke-linecap="round"/>' +
      '<path d="M72 104 L80 112 L72 120 L64 112 Z" fill="url(#' + p + 'dia)" stroke="#fcd350" stroke-width="1.3"/><path d="M168 104 L176 112 L168 120 L160 112 Z" fill="url(#' + p + 'dia)" stroke="#fcd350" stroke-width="1.3"/>' +
      '<circle cx="40" cy="109" r="3.2" fill="url(#' + p + 'pearl)"/><circle cx="200" cy="109" r="3.2" fill="url(#' + p + 'pearl)"/></svg></div>';
  }
  /** الكمبيوتر: التاج يميل نحو المؤشر · الهاتف: دورة كاملة عند اللمس */
  function bindCrown(c) {
    c.innerHTML = crownHTML();
    c.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      var r = c.getBoundingClientRect();
      c.style.setProperty('--ry', (((e.clientX - r.left) / r.width - 0.5) * 36).toFixed(1) + 'deg');
      c.style.setProperty('--rx', ((-((e.clientY - r.top) / r.height - 0.5)) * 22).toFixed(1) + 'deg');
      c.setAttribute('data-tilt', 'on');
    });
    c.addEventListener('pointerleave', function () { c.removeAttribute('data-tilt'); });
    c.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' || c.getAttribute('data-spin')) return;
      c.setAttribute('data-spin', 'on');
      setTimeout(function () { c.removeAttribute('data-spin'); }, 1200);
    });
  }
  /** «كل شيء صُنع في [شعار SD] أتى من المستقبل — أنت على وشك رؤية ماذا يوجد في المستقبل» */
  function futureLinesHTML(id) {
    return '<div class="fx-warp__msg" id="' + id + '">' +
      '<p class="fx-line fx-line--1"><span class="fx-cycle">كل شيء صُنع في</span><span class="fx-mark" role="img" aria-label="SD"><img src="' + MARK + '" alt="" decoding="async"></span><span class="fx-cycle">أتى من المستقبل</span></p>' +
      '<p class="fx-line fx-line--2"><span class="fx-cycle">أنت على وشك رؤية ماذا يوجد في المستقبل</span></p></div>';
  }
  /** يوقف حركة العنصر حين يخرج من الشاشة (يوفّر البطارية والمعالج) */
  function pauseOffscreen(target, onShow) {
    if (!('IntersectionObserver' in W)) { if (onShow) onShow(); return; }
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) { target.removeAttribute('data-paused'); if (onShow) onShow(); }
        else target.setAttribute('data-paused', 'on');
      });
    }, { rootMargin: '200px 0px' });
    io.observe(target);
  }
  function mountSky(sky, withDigits, pauseTarget) {
    if (!sky) return;
    sky.innerHTML = skyHTML(withDigits);
    var t;
    pauseOffscreen(pauseTarget || sky, function () { paintSky(sky); });
    W.addEventListener('resize', function () { clearTimeout(t); t = setTimeout(function () { paintSky(sky); }, 250); });
  }

  /* ───────────── بوابة الزمن ───────────── */
  var active = null;

  function closePortal() {
    if (!active) return;
    var a = active; active = null;
    a.timers.forEach(clearTimeout);
    if (a.stop) a.stop();
    D.removeEventListener('keydown', a.onKey, true);
    if (a.onVis) D.removeEventListener('visibilitychange', a.onVis);
    if (a.el.parentNode) a.el.parentNode.removeChild(a.el);
    D.documentElement.classList.remove('fx-lock');
    if (a.from && a.from.focus) { try { a.from.focus({ preventScroll: true }); } catch (e) { /* ignore */ } }
  }

  /**
   * يفتح شاشة العبور ثم ينفّذ go() بعد الضوء الأبيض.
   * project: { name, logo_url } لعرض الوجهة · go(): الانتقال الفعلي
   */
  function openPortal(project, go, opts) {
    if (active) return;
    opts = opts || {};
    var ov = el('div', 'fx-warp');
    ov.setAttribute('role', 'dialog');
    ov.setAttribute('aria-modal', 'true');
    ov.setAttribute('aria-label', 'بوابة الزمن — العبور إلى ' + (project.name || 'المستقبل'));
    ov.setAttribute('aria-describedby', 'fx-warp-msg');
    ov.setAttribute('data-phase', 'read');
    ov.innerHTML =
      '<div class="fx-sky" aria-hidden="true">' + skyHTML(false) + '</div>' +
      '<canvas class="fx-warp__canvas" aria-hidden="true"></canvas>' +
      '<span class="fx-portal fx-portal--warp" aria-hidden="true"><span class="fx-portal__glow"></span>' + planetsHTML(PORTAL_PLANETS) +
      '<span class="fx-portal__ring fx-portal__ring--metal"></span><span class="fx-portal__ring fx-portal__ring--ticks"></span><span class="fx-portal__vortex"></span>' +
      '<span class="fx-portal__core"><img src="' + ORB + '" alt="" width="192" height="192" decoding="async"></span></span>' +
      futureLinesHTML('fx-warp-msg') +
      '<span class="fx-warp__flash" aria-hidden="true"></span>';
    // الوجهة (نصوص المشروع تُضاف كنص فقط)
    var dest = el('div', 'fx-warp__dest');
    var logo = safeImg(project.logo_url);
    if (logo) { var im = el('img'); im.src = logo; im.alt = ''; dest.appendChild(im); }
    dest.appendChild(el('small', null, opts.label || 'الوجهة'));
    dest.appendChild(el('b', null, project.name || ''));
    ov.appendChild(dest);
    var skip = el('button', 'fx-warp__btn fx-warp__skip', 'العبور الآن');
    skip.type = 'button';
    var close = el('button', 'fx-warp__btn fx-warp__close', '✕');
    close.type = 'button';
    close.setAttribute('aria-label', 'إلغاء العبور');
    ov.appendChild(skip);
    ov.appendChild(close);

    var state = { el: ov, timers: [], stop: null, from: D.activeElement, onKey: null, onVis: null, done: false };
    active = state;
    D.documentElement.classList.add('fx-lock');
    D.body.appendChild(ov);
    paintSky(ov.querySelector('.fx-sky'));
    state.stop = createWarp(ov.querySelector('.fx-warp__canvas'), REDUCED);

    function finish() {
      if (state.done || active !== state) return;
      state.done = true;
      try { go(state); } catch (e) { closePortal(); }
    }
    function flashThenGo(delay) {
      if (active !== state || state.done) return;
      ov.setAttribute('data-phase', 'flash');
      state.timers.push(setTimeout(finish, delay));
    }
    if (REDUCED) {
      state.timers.push(setTimeout(function () { flashThenGo(700); }, 3800));
    } else {
      state.timers.push(setTimeout(function () { if (active === state) ov.setAttribute('data-phase', 'warp'); }, WARP.warp * 1000));
      state.timers.push(setTimeout(function () { flashThenGo((WARP.end - WARP.flash) * 1000); }, WARP.flash * 1000));
    }
    skip.addEventListener('click', function () { flashThenGo(650); });
    close.addEventListener('click', closePortal);
    state.onKey = function (e) {
      if (e.key === 'Escape' && ov.getAttribute('data-phase') !== 'flash') { e.preventDefault(); closePortal(); }
      else if (e.key === 'Tab') {
        e.preventDefault();
        (D.activeElement === skip ? close : skip).focus();
      }
    };
    D.addEventListener('keydown', state.onKey, true);
    setTimeout(function () { try { skip.focus({ preventScroll: true }); } catch (e) { /* ignore */ } }, 50);
    return state;
  }

  /** بعد العودة بزر «رجوع» تُستعاد الصفحة من الذاكرة: نغلق شاشة العبور */
  W.addEventListener('pageshow', function (e) { if (e.persisted) closePortal(); });

  function appIntent(app, fallbackUrl) {
    var pkg = String(app.android_package || ''), sch = String(app.app_scheme || '').toLowerCase();
    if (!PKG_RE.test(pkg) || !SCHEME_RE.test(sch) || BAD_SCHEMES.test(sch)) return '';
    return 'intent://open#Intent;scheme=' + sch + ';package=' + pkg + ';S.browser_fallback_url=' + encodeURIComponent(fallbackUrl) + ';end';
  }
  function getPage(p) { return '/get/' + encodeURIComponent(p.slug); }

  /**
   * الانتقال بعد البوابة:
   *  موقع ← يفتح الموقع.
   *  تطبيق على أندرويد (مع اسم الحزمة ورابط الفتح) ← يفتح التطبيق مباشرة إن كان مثبتاً، وإلا صفحة التثبيت.
   *  غير ذلك ← صفحة التثبيت.
   */
  function travel(p, opts) {
    opts = opts || {};
    if (p.type === 'site') {
      var url = safeHttps(p.url);
      return function () { if (url) W.location.assign(url); else closePortal(); };
    }
    var page = getPage(p) + '?from=portal';
    var intent = isAndroid() && p.app ? appIntent(p.app, W.location.origin + page) : '';
    if (!intent) return function () { if (opts.onNoApp) { closePortal(); opts.onNoApp(); } else W.location.assign(page); };
    return function (state) {
      var left = false;
      state.onVis = function () {
        if (D.visibilityState === 'hidden') left = true;
        else if (left) closePortal();          // عاد المستخدم من التطبيق
      };
      D.addEventListener('visibilitychange', state.onVis);
      W.location.href = intent;
      state.timers.push(setTimeout(function () {
        if (left || active !== state || D.visibilityState !== 'visible') return;
        // لم يُفتح التطبيق (غير مثبت أو المتصفح لا يدعم الفتح المباشر)
        if (opts.onNoApp) { closePortal(); opts.onNoApp(); } else W.location.assign(page);
      }, 2600));
    };
  }

  /* ───────────── الإطار المتوّج في الصفحة الرئيسية ───────────── */
  function validProject(p) {
    return p && typeof p === 'object' && SLUG_RE.test(String(p.slug || '')) && p.name &&
      ((p.type === 'site' && safeHttps(p.url)) || (p.type === 'app' && p.app));
  }
  function projectItem(p) {
    var li = el('li');
    var a = el('a', 'fx-proj');
    a.href = p.type === 'site' ? safeHttps(p.url) : getPage(p);
    a.setAttribute('data-slug', p.slug);
    a.setAttribute('aria-label', (p.type === 'site' ? 'زيارة موقع ' : 'تطبيق ') + p.name + ' عبر بوابة الزمن');
    var logo = el('span', 'fx-proj__logo');
    var src = safeImg(p.logo_url);
    if (src) { var im = el('img'); im.src = src; im.alt = ''; im.loading = 'lazy'; im.decoding = 'async'; im.width = 64; im.height = 64; logo.appendChild(im); }
    else logo.appendChild(el('span', 'fx-proj__initial fx-cycle', String(p.name).trim().charAt(0)));
    var link = el('span', 'fx-proj__link');
    link.setAttribute('aria-hidden', 'true');
    var frame = el('span', 'fx-proj__frame');
    var text = el('span', 'fx-proj__text');
    text.appendChild(el('span', 'fx-proj__name', p.name));
    if (p.name_en) text.appendChild(el('span', 'fx-proj__en', p.name_en));
    var meta = el('span', 'fx-proj__meta');
    var type = el('span', 'fx-proj__type' + (p.type === 'app' ? ' fx-proj__type--app' : ''));
    var ic = el('i', p.type === 'app' ? 'fa-solid fa-mobile-screen-button' : 'fa-solid fa-globe');
    ic.setAttribute('aria-hidden', 'true');
    type.appendChild(ic);
    type.appendChild(D.createTextNode(p.type === 'app' ? 'تطبيق' : 'موقع'));
    meta.appendChild(type);
    if (p.tagline) meta.appendChild(el('span', 'fx-proj__tag', p.tagline));
    text.appendChild(meta);
    frame.appendChild(text);
    var go = el('span', 'fx-proj__go');
    go.setAttribute('aria-hidden', 'true');
    go.appendChild(el('i', 'fa-solid fa-arrow-left'));
    frame.appendChild(go);
    a.appendChild(logo); a.appendChild(link); a.appendChild(frame);
    li.appendChild(a);
    return li;
  }
  function skeleton(list) {
    list.innerHTML = '';
    for (var i = 0; i < 2; i++) {
      var li = el('li');
      li.innerHTML = '<span class="fx-proj fx-proj--skeleton" aria-hidden="true"><span class="fx-proj__logo"></span><span class="fx-proj__link"></span><span class="fx-proj__frame"><span class="fx-proj__text"><span class="fx-skel-line"></span><span class="fx-skel-line"></span></span></span></span>';
      list.appendChild(li);
    }
  }
  function initShowcase(root) {
    if (!root || root.getAttribute('data-fx-ready')) return;
    root.setAttribute('data-fx-ready', '1');
    var crown = root.querySelector('[data-fx-crown]');
    if (crown) bindCrown(crown);
    var hub = root.querySelector('[data-fx-hub]');
    if (hub) hub.innerHTML = '<span class="fx-hub__glow"></span>' + planetsHTML(HUB_PLANETS) + orbHTML(ORB, 'SD GENESIS');
    var seal = root.querySelector('[data-fx-seal]');
    if (seal) seal.innerHTML = orbHTML(ORB, '');
    mountSky(root.querySelector('[data-fx-sky]'), true, root);
    var list = root.querySelector('[data-fx-projects]');
    if (!list) return;
    var projects = {};
    skeleton(list);
    fetch('/api/projects', { headers: { Accept: 'application/json' }, credentials: 'same-origin' })
      .then(function (r) { return r.ok ? r.json() : []; })
      .catch(function () { return []; })
      .then(function (items) {
        items = Array.isArray(items) ? items.filter(validProject) : [];
        list.innerHTML = '';
        list.setAttribute('aria-busy', 'false');
        if (!items.length) {
          var empty = el('p', 'fx-empty', 'مشاريع جديدة في الطريق إليكم من المستقبل… ترقّبوها قريباً.');
          list.parentNode.insertBefore(empty, list.nextSibling);
          list.hidden = true;
          return;
        }
        items.forEach(function (p) { projects[p.slug] = p; list.appendChild(projectItem(p)); });
      });
    list.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a.fx-proj');
      if (!a) return;
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var p = projects[a.getAttribute('data-slug')];
      if (!p) return;
      e.preventDefault();
      openPortal(p, travel(p), { label: p.type === 'app' ? 'التطبيق' : 'الوجهة' });
    });
  }

  /* ───────────── صفحة تثبيت التطبيق /get/<slug> ───────────── */
  function fmtSize(b) {
    var n = Number(b) || 0;
    if (!n) return '';
    return n >= 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB';
  }
  /** احتفال: نجوم ذهبية وفضية وخضراء تنفجر من المركز */
  function burst(canvas) {
    if (REDUCED || !canvas) return;
    var f = fit(canvas, 1.5), ctx = f.ctx, w = f.w, h = f.h;
    if (!ctx) return;
    var cols = ['252,211,80', '255,241,184', '233,230,227', '255,255,255', '66,194,84', '111,224,138', '226,163,31'];
    var parts = [];
    for (var i = 0; i < 190; i++) {
      var a = Math.random() * Math.PI * 2, sp = (0.25 + Math.random() * 0.9) * Math.min(w, h) * 0.9;
      parts.push({ x: w / 2, y: h * 0.42, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - h * 0.25, s: (1 + Math.random() * 2.6) * f.dpr, c: cols[i % cols.length], rot: Math.random() * 6 });
    }
    var t0 = 0;
    function step(now) {
      if (!t0) t0 = now;
      var t = (now - t0) / 1000;
      ctx.clearRect(0, 0, w, h);
      var alive = t < 3.2;
      for (var i = 0; i < parts.length; i++) {
        var p = parts[i];
        var x = p.x + p.vx * t, y = p.y + p.vy * t + 0.5 * h * 0.9 * t * t;
        var al = Math.max(0, 1 - t / 3.2);
        ctx.fillStyle = 'rgba(' + p.c + ',' + al.toFixed(3) + ')';
        ctx.save(); ctx.translate(x, y); ctx.rotate(p.rot + t * 4);
        ctx.beginPath();
        for (var k = 0; k < 4; k++) { var an = k * Math.PI / 2; ctx.lineTo(Math.cos(an) * p.s * 2.4, Math.sin(an) * p.s * 2.4); ctx.lineTo(Math.cos(an + Math.PI / 4) * p.s * 0.7, Math.sin(an + Math.PI / 4) * p.s * 0.7); }
        ctx.closePath(); ctx.fill(); ctx.restore();
      }
      if (alive) requestAnimationFrame(step); else ctx.clearRect(0, 0, w, h);
    }
    requestAnimationFrame(step);
  }
  function initGet(root) {
    if (!root || root.getAttribute('data-fx-ready')) return;
    root.setAttribute('data-fx-ready', '1');
    var sky = D.querySelector('[data-fx-page-sky]');
    if (sky) { sky.innerHTML = skyHTML(false); paintSky(sky); var rt; W.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { paintSky(sky); }, 250); }); }
    var crown = root.querySelector('[data-fx-crown]');
    if (crown) bindCrown(crown);
    var frameSky = root.querySelector('[data-fx-sky]');
    mountSky(frameSky, true, root);
    var seal = root.querySelector('[data-fx-seal]');
    if (seal) seal.innerHTML = orbHTML(ORB, '');
    var body = root.querySelector('[data-fx-body]');
    var parts = W.location.pathname.split('/').filter(Boolean);
    var slug = '';
    try { slug = decodeURIComponent(parts[0] === 'get' ? (parts[1] || '') : '') || new URLSearchParams(W.location.search).get('p') || ''; } catch (e) { slug = ''; }
    slug = slug.toLowerCase();

    function notFound(msg) {
      body.innerHTML = '';
      var hub = el('div', 'fx-hub'); hub.setAttribute('aria-hidden', 'true'); hub.innerHTML = '<span class="fx-hub__glow"></span>' + planetsHTML(HUB_PLANETS) + orbHTML(ORB, '');
      body.appendChild(hub);
      var p = el('p', 'fx-get__msg', msg);
      body.appendChild(p);
      var back = el('a', 'fx-back', 'العودة إلى SD GENESIS'); back.href = '/#made-in-sdg';
      var wrap = el('div', 'fx-get__actions'); wrap.appendChild(back); body.appendChild(wrap);
    }
    if (!SLUG_RE.test(slug)) { notFound('لم نجد هذا المشروع. ربما تغيّر رابطه.'); return; }

    fetch('/api/projects/' + encodeURIComponent(slug), { headers: { Accept: 'application/json' } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .catch(function () { return null; })
      .then(function (p) {
        if (!validProject(p)) { notFound('لم نجد هذا المشروع. ربما تغيّر رابطه أو أُخفي مؤقتاً.'); return; }
        render(p);
      });

    function render(p) {
      D.title = (p.type === 'app' ? 'ثبّت ' : '') + p.name + ' — صُنع في SD GENESIS';
      body.innerHTML = '';
      var hub = el('div', 'fx-hub'); hub.setAttribute('aria-hidden', 'true');
      hub.innerHTML = '<span class="fx-hub__glow"></span>' + planetsHTML(HUB_PLANETS) + orbHTML(p.logo_url || ORB, '', !!p.logo_url);
      body.appendChild(hub);
      // اسم التطبيق داخل إطار يتغير لونه بين الذهبي والفضي والأخضر
      var nf = el('h1', 'fx-nameframe');
      var inner = el('span', 'fx-nameframe__in');
      inner.appendChild(el('span', 'fx-nameframe__name fx-cycle', p.name));
      if (p.name_en) inner.appendChild(el('span', 'fx-nameframe__en', p.name_en));
      nf.appendChild(inner);
      body.appendChild(nf);
      if (p.type === 'site') {
        var lineS = el('p', 'fx-get__line');
        lineS.appendChild(el('span', 'fx-cycle', 'موقع أتى من المستقبل… اعبر إليه الآن'));
        body.appendChild(lineS);
        if (p.tagline) body.appendChild(el('p', 'fx-get__tag', p.tagline));
        var actS = el('div', 'fx-get__actions');
        var visit = el('a', 'fx-install'); visit.href = safeHttps(p.url);
        visit.innerHTML = '<i class="fa-solid fa-globe" aria-hidden="true"></i>';
        visit.appendChild(el('span', null, 'زيارة الموقع'));
        visit.addEventListener('click', function (e) { if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; e.preventDefault(); openPortal(p, travel(p)); });
        actS.appendChild(visit);
        body.appendChild(actS);
        return;
      }
      var line = el('p', 'fx-get__line');
      line.appendChild(el('span', 'fx-cycle', 'أنت على بعد خطوة واحدة من امتلاك شيء من المستقبل في هاتفك وحياتك'));
      body.appendChild(line);
      if (p.tagline) body.appendChild(el('p', 'fx-get__tag', p.tagline));
      var act = el('div', 'fx-get__actions');
      var dl = safeDownload(p.app.download_url);
      var btn = el('a', 'fx-install');
      btn.href = dl || '#';
      if (!dl) btn.setAttribute('aria-disabled', 'true');
      btn.innerHTML = '<i class="fa-solid fa-download" aria-hidden="true"></i>';
      btn.appendChild(el('span', null, 'ثبّت التطبيق الآن'));
      act.appendChild(btn);
      var meta = el('div', 'fx-get__meta');
      act.appendChild(meta);
      var intentOk = isAndroid() && appIntent(p.app, W.location.href);
      if (intentOk) {
        var open = el('button', 'fx-open');
        open.type = 'button';
        open.innerHTML = '<i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></i>';
        open.appendChild(el('span', null, 'التطبيق مثبّت؟ افتحه'));
        open.addEventListener('click', function () {
          openPortal(p, travel(p, { onNoApp: function () { note.textContent = 'لم يُفتح التطبيق — يبدو أنه غير مثبّت بعد. ثبّته من الزر أعلاه.'; note.className = 'fx-get__note fx-get__note--warn'; } }), { label: 'فتح التطبيق' });
        });
        act.appendChild(open);
      }
      var note = el('p', 'fx-get__note', '');
      act.appendChild(note);
      body.appendChild(act);
      if (p.app.store_slug) {
        fetch('/api/apps/' + encodeURIComponent(p.app.store_slug), { headers: { Accept: 'application/json' } })
          .then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; })
          .then(function (a) {
            if (!a) return;
            if (a.version) meta.appendChild(el('span', null, 'الإصدار ' + a.version));
            var sz = fmtSize(a.size_bytes); if (sz) meta.appendChild(el('span', null, sz));
          });
      }
      btn.addEventListener('click', function (e) {
        if (!dl) { e.preventDefault(); return; }
        if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        if (dl.charAt(0) === '/') W.location.href = dl;          // ملف من متجر الموقع: يبدأ التنزيل وتبقى الصفحة
        else W.open(dl, '_blank', 'noopener');                    // رابط تثبيت خارجي (مثل متجر Google Play)
        note.className = 'fx-get__note';
        note.textContent = 'بدأ التنزيل… افتح الملف من إشعار التنزيل لإكمال التثبيت.';
        setTimeout(function () { showCongrats(p); }, 1300);
      });
    }
  }
  function showCongrats(p) {
    var box = D.querySelector('[data-fx-congrats]');
    if (!box) return;
    var orb = box.querySelector('[data-fx-congrats-orb]');
    if (orb) orb.innerHTML = orbHTML(p.logo_url || ORB, '', !!p.logo_url);
    box.hidden = false;
    burst(box.querySelector('canvas'));
    var btn = box.querySelector('button');
    function hide() { box.hidden = true; D.removeEventListener('keydown', onKey); }
    function onKey(e) { if (e.key === 'Escape') hide(); }
    if (btn) { btn.onclick = hide; try { btn.focus({ preventScroll: true }); } catch (e) { /* ignore */ } }
    D.addEventListener('keydown', onKey);
  }

  W.SDFuture = { openPortal: openPortal, closePortal: closePortal, travel: travel, initShowcase: initShowcase, initGet: initGet, _safeImg: safeImg, _appIntent: appIntent, WARP: WARP };

  function boot() {
    var shows = D.querySelectorAll('[data-fx-show]');
    for (var i = 0; i < shows.length; i++) initShowcase(shows[i]);
    var get = D.querySelector('[data-fx-get]');
    if (get) initGet(get);
  }
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', boot); else boot();
})();
