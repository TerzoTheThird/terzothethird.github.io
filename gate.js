/* עמוד השער. בלי ספריות.
 * קודקוד: קווי גובה, אור שהולך אחרי העכבר, והלוגו של וורמיליון שהולך אחרי האור ונשאר מעל הכותרת (בטלפון: במקום, באמצע).
 * ערפל:   ערפל שמתפזר סביב העכבר, שני דגלים ברוח, ו-CLAWD שבונה את האות ל'.
 * לחיצה על CLAWD: קפיצה, ושפם / בלי שפם (כמו בציור שבעמוד "על המחבר(ים)"). בכוונה בלי רמז.
 */
(function () {
  'use strict';
  const gate = document.getElementById('gate'), kod = document.getElementById('kod'), ara = document.getElementById('ara');
  const $ = function (q) { return gate.querySelector(q); };
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  const smooth = function (t) { return t * t * (3 - 2 * t); };
  const rand = (function () { let s = 11; return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; })();
  let dpr = 1;

  function fit(cv, w, h, scale) {
    cv.width = Math.max(1, Math.round(w * scale)); cv.height = Math.max(1, Math.round(h * scale));
    return cv.getContext('2d');
  }

  // רעש חלק שחוזר על עצמו: ממנו קווי הגובה, הרכסים והערפל
  const N = 64, lattice = Array.from({ length: N * N }, rand);
  function noise(x, y) {
    const i = Math.floor(x), j = Math.floor(y), u = smooth(x - i), v = smooth(y - j);
    const at = function (a, b) { return lattice[(((b % N) + N) % N) * N + (((a % N) + N) % N)]; };
    const top = at(i, j) + (at(i + 1, j) - at(i, j)) * u, low = at(i, j + 1) + (at(i + 1, j + 1) - at(i, j + 1)) * u;
    return top + (low - top) * v;
  }

  // ---------- העכבר ----------
  let mouse = null; // במסך, או null כשאין (טלפון, או שהעכבר יצא)
  addEventListener('pointermove', function (e) { mouse = { x: e.clientX, y: e.clientY }; }, { passive: true });
  addEventListener('pointerdown', function (e) { mouse = { x: e.clientX, y: e.clientY }; }, { passive: true });
  addEventListener('pointerup', function (e) { if (e.pointerType !== 'mouse') mouse = null; }, { passive: true });
  addEventListener('pointercancel', function () { mouse = null; }, { passive: true });
  document.documentElement.addEventListener('mouseleave', function () { mouse = null; });
  function inside(el) { // מיקום העכבר בתוך הצד הזה, או null
    if (!mouse || !document.elementFromPoint) return null;
    const hit = document.elementFromPoint(mouse.x, mouse.y);
    if (!hit || !el.contains(hit)) return null;
    const b = el.getBoundingClientRect();
    return { x: mouse.x - b.left, y: mouse.y - b.top };
  }

  // ---------- קודקוד ----------
  const land = $('.land'), scope = { x: 0, y: 0, r: 0, w: 0, h: 0, restX: 0, restY: 0 };
  const emblem = document.getElementById('emblem'), logo = { x: 0, y: 0, minX: 0, maxX: 0, minY: 0, maxY: 0 };
  function buildKod() {
    const w = kod.clientWidth, h = kod.clientHeight, step = 9, scale = 340;
    const stacked = innerWidth <= 1000;
    const cols = Math.ceil(w / step) + 1, rows = Math.ceil(h / step) + 1, f = new Float32Array(cols * rows);
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const x = i * step / scale, y = j * step / scale;
      f[j * cols + i] = noise(x + 3, y + 9) * .68 + noise(x * 2.1 + 20, y * 2.1) * .24 + noise(x * 4.3, y * 4.3 + 31) * .08;
    }
    // marching squares: כל קו גובה הוא נתיב אחד, וכל חמישי עבה, כמו במפה טופוגרפית
    const lines = [];
    for (let k = 0; k < 24; k++) {
      const lv = .12 + k * .034, p = new Path2D();
      for (let j = 0; j < rows - 1; j++) for (let i = 0; i < cols - 1; i++) {
        const a = f[j * cols + i], b = f[j * cols + i + 1], c = f[(j + 1) * cols + i + 1], d = f[(j + 1) * cols + i], hit = [];
        if ((a > lv) !== (b > lv)) hit.push([i + (lv - a) / (b - a), j]);
        if ((b > lv) !== (c > lv)) hit.push([i + 1, j + (lv - b) / (c - b)]);
        if ((d > lv) !== (c > lv)) hit.push([i + (lv - d) / (c - d), j + 1]);
        if ((a > lv) !== (d > lv)) hit.push([i, j + (lv - a) / (d - a)]);
        for (let n = 0; n + 1 < hit.length; n += 2) { p.moveTo(hit[n][0] * step, hit[n][1] * step); p.lineTo(hit[n + 1][0] * step, hit[n + 1][1] * step); }
      }
      lines.push([p, k % 5 === 0]);
    }
    land.querySelectorAll('canvas').forEach(function (cv) {
      const lit = cv.classList.contains('lit'), g = fit(cv, w, h, dpr);
      g.scale(dpr, dpr);
      lines.forEach(function (l) {
        g.strokeStyle = lit ? (l[1] ? '#ff5a40' : '#a33420') : (l[1] ? '#4a2a20' : '#2a1d18');
        g.lineWidth = l[1] ? 1.8 : 1.1; g.stroke(l[0]);
      });
    });
    scope.w = w; scope.h = h;
    // הלוגו יושב בין ראש העמוד לכותרת, ולא עולה עליה ולא על התפר
    const RATIO = 164 / 189.2, room = $('.kod-text').offsetTop, edge = stacked ? 0 : innerWidth * .13, head = stacked ? 14 : 58; // במחשב הלוגו נשאר מתחת לקישור לאינסטגרם
    const lw = Math.min(stacked ? w * .5 : (w - edge) * .62, (stacked ? room - 28 : Math.min((room - 28) * .88, room - head - 10)) / RATIO), lh = lw * RATIO;
    emblem.style.setProperty('--lw', lw.toFixed(1) + 'px'); 
    const file = lw >= 330 ? 'logo-large-animated.svg' : 'logo-animated.svg'; if (emblem.getAttribute('src') !== file) emblem.src = file;
    logo.minX = edge + lw / 2 + 14; logo.maxX = w - lw / 2 - 14; if (stacked) logo.minX = logo.maxX = w / 2; logo.minY = lh / 2 + head; logo.maxY = Math.max(logo.minY, room - lh / 2 - 10);
    scope.r = lw * (stacked ? .85 : .72);
    scope.restX = stacked ? w / 2 : (logo.minX + logo.maxX) / 2; scope.restY = (logo.minY + logo.maxY) / 2;
    scope.x = scope.restX; scope.y = scope.restY;
    land.style.setProperty('--r', scope.r.toFixed(1) + 'px');
    logo.x = scope.x; logo.y = scope.y; placeScope();
  }
  function placeScope() {
    land.style.setProperty('--x', scope.x.toFixed(1) + 'px'); land.style.setProperty('--y', scope.y.toFixed(1) + 'px');
    emblem.style.setProperty('--lx', logo.x.toFixed(1) + 'px'); emblem.style.setProperty('--ly', logo.y.toFixed(1) + 'px');
  }
  function moveScope(t, dt) {
    const p = inside(kod), drift = scope.r * .12;
    const tx = p ? p.x : scope.restX + Math.sin(t * .00031) * drift, ty = p ? p.y : scope.restY + Math.sin(t * .00047 + 1) * drift * .6;
    const k = 1 - Math.exp(-dt / (p ? 110 : 600)), slow = 1 - Math.exp(-dt / 260);
    scope.x += (tx - scope.x) * k; scope.y += (ty - scope.y) * k;
    logo.x += (clamp(scope.x, logo.minX, logo.maxX) - logo.x) * slow; logo.y += (clamp(scope.y, logo.minY, logo.maxY) - logo.y) * slow;
    placeScope();
  }

  // ---------- ערפל: מידות ----------
  // u = "פיקסל" אחד בעולם של CLAWD. הכל באתר הבנייה נמדד בו.
  const A = { w: 0, h: 0, u: 4, ground: 30, wordX: 0, wordW: 0, bar: false };
  const sign = document.getElementById('sign');

  // האותיות: כל # הוא לבנה אחת (2x2 יחידות). אפשר לערוך כאן.
  const GLYPHS = {
    'ע': ['', '', '', '', '.####....####', '.####....####', '.####....####', '.#####...####', '.#####...####', '..####...####', '..####...####', '..#####..####', '..#####..####', '...####..####', '...####.#####', '.###########.', '############.', '###########..', '#########....'],
    'ר': ['', '', '', '', '#######...', '#########.', '#########.', '##########', '.....#####', '......####', '......####', '......####', '......####', '......####', '......####', '......####', '......####', '......####', '......####'],
    'פ': ['', '', '', '', '###########..', '############.', '#############', '#############', '####.....####', '####.....####', '####.....####', '#######..####', '#######..####', '.######..####', '.........####', '#.......#####', '#############', '############.', '###########..'],
    'ל': ['####........', '####........', '####........', '####........', '############', '############', '############', '############', '.......####.', '.......####.', '......#####.', '......####..', '.....#####..', '.....#####..', '.....####...', '....#####...', '....####....', '...#####....', '...#####....']
  };
  const ROWS = 19, GAP = 2, WORD = ['ל', 'פ', 'ר', 'ע']; // משמאל לימין, כמו שרואים אותן
  const standing = [], lamed = []; // לבנים: עמודה, ושורה מהקרקע
  let wordCols = 0;
  WORD.forEach(function (ch) {
    const g = GLYPHS[ch], w = Math.max.apply(null, g.map(function (r) { return r.length; }));
    g.forEach(function (row, r) { for (let c = 0; c < row.length; c++) if (row[c] === '#') (ch === 'ל' ? lamed : standing).push({ c: wordCols + c, r: ROWS - 1 - r }); });
    wordCols += w + GAP;
  });
  wordCols -= GAP;
  lamed.sort(function (a, b) { return a.r - b.r || a.c - b.c; });

  const ridges = $('.ridges'), fogBack = $('.fog'), fogFront = $('.front'), flagsCv = $('.flags'), works = $('.works'), clawdBtn = document.getElementById('clawd');
  let gFog, gFront, gFlags, gWorks, U = 4, wordArt = null;

  function buildAra() {
    A.w = innerWidth <= 1000 ? ara.clientWidth : innerWidth * .47; A.h = ara.clientHeight;
    A.bar = A.w < 540;
    ara.classList.toggle('bar', A.bar);
    const left = A.bar ? 32 : 58, total = left + wordCols * 2 + 5; // ביחידות: אזור העבודה, המילה, שוליים
    A.u = Math.min(A.w / total, A.h * .42 / 38);
    U = A.u * dpr;
    A.ground = A.bar ? sign.offsetHeight + 14 + A.u * 6 : Math.max(26, A.u * 8);
    ara.style.setProperty('--u', A.u + 'px'); ara.style.setProperty('--ground', A.ground + 'px');
    if (A.bar) { A.ground = sign.offsetHeight + 14 + A.u * 6; ara.style.setProperty('--ground', A.ground + 'px'); }
    A.wordX = Math.max(left, Math.floor((A.w / A.u - 5 - wordCols * 2) * (A.bar ? .5 + .5 * left / total : 1)));
    A.wordX = Math.min(A.wordX, Math.floor(A.w / A.u - 4 - wordCols * 2));

    // רכסים וקרקע
    const w = ara.clientWidth, g = fit(ridges, w, A.h, dpr); g.scale(dpr, dpr);
    [[.40, .20, 260, '#173a56', 5], [.27, .16, 170, '#102b42', 40]].forEach(function (L) {
      const base = A.h - A.ground; g.beginPath(); g.moveTo(0, A.h);
      for (let x = 0; x <= w + 4; x += 4) g.lineTo(x, base - A.h * (L[0] - .5 * L[1]) * .8 - (noise(x / L[2] + L[4], 3) * .75 + noise(x / L[2] * 3 + L[4], 8) * .25 - .5) * A.h * L[1] * 1.6);
      g.lineTo(w, A.h); g.closePath(); g.fillStyle = L[3]; g.fill();
    });
    g.fillStyle = '#060d15'; g.fillRect(0, A.h - A.ground, w, A.ground);
    g.fillStyle = '#2f6c93'; g.fillRect(0, A.h - A.ground, w, Math.max(1, A.u * .5));

    gFog = fit(fogBack, w, A.h, 1 / 6); gFront = fit(fogFront, w, A.h, 1 / 6);
    gFlags = fit(flagsCv, w, A.h, Math.min(dpr, 1.5));
    const sceneH = A.ground + A.u * 62;
    gWorks = fit(works, w, sceneH, dpr);
    works.style.height = sceneH + 'px';
    wordArt = document.createElement('canvas');
    const ga = fit(wordArt, wordCols * 2 * U + 2, ROWS * 2 * U + 2, 1);
    standing.forEach(function (b) { brick(ga, b.c * 2 * U, wordArt.height - (b.r + 1) * 2 * U, b); });
    buildFlags();
    if (!crew.job) startWork();
  }
  function brick(g, x, y, b) { // x,y = הפינה העליונה בפיקסלים של המסך. מעגלים קצוות, כדי שהלבנים יהיו חדות בכל גודל
    const v = (b.c * 7 + b.r * 13) % 5, l = Math.round(x), t = Math.round(y), w = Math.round(x + U * 2) - l, h = Math.round(y + U * 2) - t, e = Math.max(1, Math.round(U / 4));
    g.fillStyle = ['#5cc8ff', '#6fd0ff', '#54bdf2', '#66ccff', '#4fb6ea'][v]; g.fillRect(l, t, w, h);
    g.fillStyle = '#b5e8ff'; g.fillRect(l, t, w, e);
    g.fillStyle = '#2b7fae'; g.fillRect(l, t + h - e, w, e); g.fillRect(l + w - e, t, e, h);
  }

  // ---------- ערפל שזז ----------
  const puff = document.createElement('canvas');
  (function () {
    const S = 256, g = fit(puff, S, S, 1), im = g.createImageData(S, S);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      let v = 0; [[8, .5], [16, .27], [32, .15], [64, .08]].forEach(function (o) { v += noise64(x / S * o[0], y / S * o[0], o[0]) * o[1]; });
      const k = (y * S + x) * 4; im.data[k] = 128; im.data[k + 1] = 196; im.data[k + 2] = 238; im.data[k + 3] = clamp((v - .36) * 3, 0, 1) * 255;
    }
    g.putImageData(im, 0, 0);
    function noise64(x, y, n) { // כמו noise, אבל חוזר על עצמו כל n כדי שהמרקם יתחבר לעצמו
      const i = Math.floor(x), j = Math.floor(y), a = smooth(x - i), b = smooth(y - j);
      const at = function (p, q) { return lattice[(q % n) * N + (p % n)]; };
      const t = at(i, j) + (at(i + 1, j) - at(i, j)) * a, l = at(i, j + 1) + (at(i + 1, j + 1) - at(i, j + 1)) * a;
      return t + (l - t) * b;
    }
  })();
  const clear = { x: 0, y: 0, a: 0 };
  function drawFog(t, dt) {
    const w = fogBack.width, h = fogBack.height, p = inside(ara), k = 1 - Math.exp(-dt / 140);
    if (p) { if (clear.a < .02) { clear.x = p.x; clear.y = p.y; } clear.x += (p.x - clear.x) * k; clear.y += (p.y - clear.y) * k; }
    clear.a += ((p ? 1 : 0) - clear.a) * (1 - Math.exp(-dt / 500));
    gFog.globalCompositeOperation = 'source-over'; gFog.clearRect(0, 0, w, h);
    [[1.5, .0052, .5], [.9, -.0034, .45], [.6, .0085, .3]].forEach(function (L, n) {
      const s = 256 * L[0], off = ((t * L[1]) % s + s) % s;
      gFog.globalAlpha = L[2];
      for (let y = -n * 37; y < h; y += s * .6) for (let x = off - s; x < w; x += s) gFog.drawImage(puff, x, y, s, s * .6);
    });
    gFog.globalAlpha = 1; gFog.globalCompositeOperation = 'destination-out';
    let g = gFog.createLinearGradient(0, 0, 0, h); // דליל למעלה, סמיך למטה
    g.addColorStop(0, 'rgba(0,0,0,.93)'); g.addColorStop(.45, 'rgba(0,0,0,.6)'); g.addColorStop(1, 'rgba(0,0,0,.12)');
    gFog.fillStyle = g; gFog.fillRect(0, 0, w, h);
    if (clear.a > .02) {
      const r = Math.min(w, h) * .42; g = gFog.createRadialGradient(clear.x / 6, clear.y / 6, 0, clear.x / 6, clear.y / 6, r);
      g.addColorStop(0, 'rgba(0,0,0,' + .95 * clear.a + ')'); g.addColorStop(1, 'rgba(0,0,0,0)'); gFog.fillStyle = g; gFog.fillRect(0, 0, w, h);
    }
    gFront.clearRect(0, 0, w, h); gFront.globalAlpha = .55; gFront.drawImage(fogBack, 0, 0);
  }

  // ---------- הדגלים ----------
  const FLAGS = [ // משמאל לימין; ratio = רוחב חלקי גובה
    { src: 'flags/marca.svg', ratio: 1.5, glow: '252,209,22', phase: 0 },
    { src: 'flags/concordia.svg', ratio: 1.375, glow: '255,120,96', phase: 2.1 }
  ];
  FLAGS.forEach(function (f) { f.wind = 0; f.img = new Image(); f.img.onload = function () { if (gFlags) { buildFlags(); if (calm.matches) still(); } }; f.img.src = f.src; });
  function buildFlags() {
    const s = flagsCv.width / ara.clientWidth, stacked = innerWidth <= 1000;
    let top = stacked ? innerWidth * .08 + 16 : clamp(A.h * .05, 16, 60);
    const room = A.h - A.ground - A.u * 34 - top, W = stacked ? A.w : innerWidth * .495; // למעלה התפר רחוק יותר, אז יש יותר מקום
    const fh = Math.min(room * .92, (W - 40) / 3.0);
    if (!stacked) top += Math.max(0, room - fh * 1.13) * .3;
    const used = fh * 2.875 * .97 + fh * .12, x0 = Math.max(16, (W - used) / 2);
    let x = x0;
    FLAGS.forEach(function (f, i) {
      f.h = fh * s; f.w = fh * f.ratio * s; f.x = x * s; f.y = (top + (stacked ? (i ? 0 : fh * .10) : (i ? fh * .02 : fh * .13))) * s; f.s = s;
      x += fh * f.ratio * .97 + fh * .12;
      if (!f.img.naturalWidth) return;
      f.art = document.createElement('canvas');
      fit(f.art, f.w, f.h + 4, 1).drawImage(f.img, 0, 2, f.art.width, f.h); // שוליים שקופים: קצה חלק כשהעמודה זזה בחצי פיקסל
    });
  }
  function drawFlags(t, dt) {
    const g = gFlags, floor = (A.h - A.ground); g.clearRect(0, 0, flagsCv.width, flagsCv.height);
    const p = inside(ara);
    FLAGS.forEach(function (f) {
      const s = f.s, cx = f.x + f.w / 2, cy = f.y + f.h / 2;
      const near = p ? clamp(1.25 - Math.hypot(p.x * s - cx, p.y * s - cy) / f.w, 0, 1) : 0;
      f.wind += (near - f.wind) * (1 - Math.exp(-dt / 260));
      f.phase += dt * (.0021 + .0026 * f.wind); // הרוח מתחזקת ליד העכבר
      const halo = g.createRadialGradient(cx, cy, f.h * .2, cx, cy, f.w * .85);
      halo.addColorStop(0, 'rgba(' + f.glow + ',' + (.20 + .34 * f.wind) + ')'); halo.addColorStop(1, 'rgba(' + f.glow + ',0)');
      g.fillStyle = halo; g.fillRect(cx - f.w, cy - f.w, f.w * 2, f.w * 2);
      // התורן
      const pw = Math.max(3 * s, f.h * .026), topY = f.y - f.h * .05;
      const metal = g.createLinearGradient(f.x - pw, 0, f.x, 0); metal.addColorStop(0, '#5d7488'); metal.addColorStop(.4, '#e2eef7'); metal.addColorStop(1, '#3d5163');
      g.fillStyle = metal; g.fillRect(f.x - pw, topY, pw, floor * s - topY);
      g.fillStyle = '#e8c25a'; g.beginPath(); g.arc(f.x - pw / 2, topY, pw * .95, 0, 7); g.fill();
      if (!f.art) return;
      // הבד: עמודות צרות, כל אחת זזה לפי הגל ומוצללת לפי השיפוע שלו
      const amp = f.h * (.045 + .035 * f.wind), n = f.art.width;
      for (let x = Math.round(f.x), i = 0; i < n; x++) {
        const q = i / n, hold = Math.min(1, q * 2.4), a = q * 7.2 - f.phase, b = q * 12.5 - f.phase * 1.7;
        const y = f.y + hold * amp * (Math.sin(a) + .32 * Math.sin(b)) + q * f.h * .025;
        const slope = hold * (Math.cos(a) + .55 * Math.cos(b));
        g.drawImage(f.art, Math.floor(i), 0, 1, f.art.height, x, y - 2, 1, f.art.height);
        g.fillStyle = slope > 0 ? 'rgba(0,8,20,' + (slope * .30).toFixed(3) + ')' : 'rgba(255,255,255,' + (-slope * .15).toFixed(3) + ')';
        g.fillRect(x, y, 1, f.h);
        i += 1 / (.985 - .045 * Math.abs(slope) * (1 + f.wind)); // קפל = הבד קצר יותר לעין
      }
    });
  }

  // ---------- CLAWD ----------
  // x,y ביחידות: x מהקצה השמאלי, y מהקרקע כלפי מעלה
  const crew = { x: 6, y: 0, hop: 0, vy: 0, step: 0, load: [], pose: 'idle', swing: 0, mustache: false, blink: 0, job: null, shock: 0 };
  const flying = [], dust = [];
  let placed = 0, pop = 0, now = 0;
  const START = Math.round(lamed.length * .58), HAUL = 8;
  const PILE = 1, slotX = function (b) { return A.wordX + b.c * 2; };
  const ladderX = function () { return A.wordX - 15; };

  const base = function () { return works.height - Math.round(A.ground * dpr); }; // קו הקרקע
  function px(x, y, w, h, c) { // מלבן ביחידות. y = הקצה התחתון מעל הקרקע
    const l = Math.round(x * U), t = base() - Math.round((y + h) * U);
    gWorks.fillStyle = c; gWorks.fillRect(l, t, Math.max(1, Math.round((x + w) * U) - l), Math.max(1, base() - Math.round(y * U) - t));
  }
  function flat(b, x, y) { brick(gWorks, x * U, base() - (y + 2) * U, b); }
  function spray(x, y, n, color, up) { for (let i = 0; i < n; i++) dust.push({ x: x, y: y, vx: (Math.random() - .5) * 26, vy: Math.random() * (up || 18), life: 1, c: color }); }

  function* wait(ms) { while (ms > 0) ms -= yield; }
  function* walk(to) {
    crew.pose = crew.load.length ? 'carry' : 'walk';
    while (Math.abs(to - crew.x) > .2) { const dt = yield, d = clamp(to - crew.x, -dt * .021, dt * .021); crew.x += d; crew.step += Math.abs(d); }
    crew.x = to; crew.step = 0; crew.pose = crew.load.length ? 'carry' : 'idle';
  }
  function* climb(to) {
    crew.pose = crew.load.length ? 'carry' : 'walk';
    while (Math.abs(to - crew.y) > .1) { const dt = yield, d = clamp(to - crew.y, -dt * .03, dt * .02); crew.y += d; crew.step += Math.abs(d); }
    crew.y = to; crew.step = 0;
  }
  function* shift() {
    while (true) {
      while (placed < lamed.length) {
        yield* walk(PILE + 5); crew.pose = 'bend'; yield* wait(260);
        crew.load = lamed.slice(placed, placed + HAUL); yield* wait(140);
        yield* walk(ladderX());
        yield* climb(clamp(crew.load[0].r * 2 - 5, 0, 25));
        yield* wait(120);
        const load = crew.load; crew.load = []; crew.pose = 'up';
        for (let i = 0; i < load.length; i++) {
          flying.push({ b: load[i], x0: crew.x + 5 + (i % 4) * 2, y0: crew.y + 14, t: 0 }); yield* wait(75);
        }
        while (flying.length) yield;
        placed += load.length;
        crew.pose = 'hammer';
        for (let i = 0; i < 3; i++) {
          let s = 0; while (s < 1) { s += (yield) / 250; crew.swing = s < .6 ? s / .6 : 1 - (s - .6) / .4; }
          spray(crew.x + 20, crew.y + 6, 5, i % 2 ? '#fff3b0' : '#fcd116');
        }
        crew.swing = 0; crew.pose = 'idle'; yield* climb(0);
      }
      // האות גמורה: הצדעה. ואז טפיחה קטנה, והכל נופל
      yield* walk(ladderX() - 4); crew.pose = 'salute'; pop = 1; spray(A.wordX + 12, 36, 26, '#fcd116', 34); yield* wait(2600);
      yield* walk(ladderX() - 1); crew.pose = 'pat'; yield* wait(450);
      crew.pose = 'idle'; yield* wait(350);
      lamed.slice(START).forEach(function (b) { dust.push({ x: slotX(b), y: b.r * 2, vx: (Math.random() - .6) * 22, vy: Math.random() * 14, life: 2.2, b: b }); });
      placed = START; crew.shock = 1; crew.vy = 30; yield* wait(1500); crew.shock = 0; yield* wait(500);
    }
  }
  function startWork() { placed = START; crew.x = PILE + 5; crew.job = shift(); crew.job.next(); }

  function drawClawd() {
    const O = '#d97757', D = '#b95b3e', K = '#1a0f0b', Y = '#fcd116', Z = '#c99a00';
    const X = crew.x, moving = crew.step > 0, f = Math.floor(crew.step / 2) % 2, bend = crew.pose === 'bend' ? 1 : 0;
    const Yb = crew.y + crew.hop + (moving && f ? .5 : 0) - bend;
    const p = crew.pose;
    // רגליים: ארבע, בזוגות
    [4, 6, 10, 12].forEach(function (l, i) { const lift = moving && (i % 2) === f ? 1 : 0; px(X + l - (i > 1 ? 0 : 1), Yb + bend + lift, 1, 3 - bend - lift, D); });
    // גוף
    px(X + 2, Yb + 2, 12, 8, O); px(X + 2, Yb + 2, 12, 1, D); px(X + 13, Yb + 2, 1, 8, D);
    // ידיים
    const R = function (dy) { px(X + 14, Yb + dy, 2, 2, O); }, Lf = function (dy) { px(X, Yb + dy, 2, 2, O); };
    if (p === 'carry' || p === 'up') { px(X, Yb + 7, 2, 5, O); px(X + 14, Yb + 7, 2, 5, O); }
    else if (p === 'salute') { Lf(4); px(X + 14, Yb + 6, 3, 2, O); px(X + 16, Yb + 8, 2, 3, O); px(X + 11, Yb + 10, 6, 1.5, O); }
    else if (p === 'pat') { Lf(5); px(X + 14, Yb + 6, 4, 2, O); }
    else if (p === 'hammer') {
      Lf(5); const s = crew.swing;
      px(X + 14, Yb + 5, 2, 2, O);
      if (s < .5) { px(X + 15, Yb + 7, 1, 6, '#a9794a'); px(X + 13, Yb + 12, 5, 3, '#c9d6e0'); }
      else { px(X + 16, Yb + 6, 5, 1, '#a9794a'); px(X + 20, Yb + 4, 3, 5, '#c9d6e0'); }
    } else if (crew.shock) { px(X, Yb + 8, 2, 4, O); px(X + 14, Yb + 8, 2, 4, O); }
    else { Lf(5); R(5); }
    // עיניים: מסתכלות על העכבר
    let ex = 0, ey = 0;
    if (mouse && !crew.shock) {
      const b = clawdBtn.getBoundingClientRect(), dx = mouse.x - b.left - b.width / 2, dy = mouse.y - b.top - b.height / 2, d = Math.hypot(dx, dy) || 1;
      ex = clamp(dx / d, -1, 1) * .8; ey = -clamp(dy / d, -1, 1) * .6;
    } else if (p === 'hammer' || p === 'pat') ex = 1;
    const shut = crew.blink > 0 && !crew.shock;
    [4, 11].forEach(function (e) {
      if (crew.shock) px(X + e - .5, Yb + 5, 2, 3, K);
      else if (p === 'salute') px(X + e - .5, Yb + 6.5, 2, .8, K); // עיניים מרוצות
      else px(X + e + ex, Yb + (shut ? 6 : 5.5) + ey, 1, shut ? .6 : 2, K);
    });
    if (crew.mustache) { px(X + 5, Yb + 4, 6, 1, K); px(X + 4, Yb + 3, 3, 1, K); px(X + 9, Yb + 3, 3, 1, K); px(X + 3, Yb + 4, 1, 1, K); px(X + 12, Yb + 4, 1, 1, K); }
    // קסדה
    const hy = Yb + 9 + (crew.shock ? 2 : 0);
    if (p !== 'salute') px(X + 1, hy, 14, 1, Z); else px(X + 1, hy + 1, 14, 1, Z);
    const hh = p === 'salute' ? hy + 2 : hy + 1;
    px(X + 3, hh, 10, 2, Y); px(X + 5, hh + 2, 6, 1, Y); px(X + 7, hh, 2, 3.6, '#ffe98a');
    crew.load.forEach(function (b, i) { flat(b, X + 4 + (i % 4) * 2 + (i > 3 ? 1 : 0), Yb + 13 + (i > 3 ? 2 : 0)); });
    const u = A.u; clawdBtn.style.width = 16 * u + 'px'; clawdBtn.style.height = Math.max(40, 14 * u) + 'px';
    clawdBtn.style.transform = 'translate(' + X * u + 'px,' + (A.h - A.ground - (Yb + 14) * u) + 'px)';
  }

  function drawWorks(dt) {
    const g = gWorks; g.clearRect(0, 0, works.width, works.height);
    const s = dt / 1000;
    // לבנים שעוד לא הונחו: מתאר חלש, כמו שרטוט
    g.globalAlpha = .16; lamed.forEach(function (b, i) { if (i >= placed) px(slotX(b) + .25, b.r * 2 + .25, 1.5, 1.5, '#b5e8ff'); }); g.globalAlpha = 1;
    g.drawImage(wordArt, Math.round(A.wordX * U), base() - wordArt.height);
    for (let i = 0; i < placed; i++) flat(lamed[i], slotX(lamed[i]), lamed[i].r * 2);
    if (pop > 0) { pop = Math.max(0, pop - s / 1.4); g.globalAlpha = pop * .8; lamed.forEach(function (b) { px(slotX(b), b.r * 2, 2, 2, '#fff'); }); g.globalAlpha = 1; }
    // סולם
    const lx = ladderX() + 3; px(lx, 0, 1, 40, '#8a6238'); px(lx + 9, 0, 1, 40, '#6f4d2a');
    for (let y = 3; y < 40; y += 4) px(lx + 1, y, 8, 1, '#a9794a');
    // ערימת הלבנים
    [[0, 0], [2, 0], [4, 0], [6, 0], [1, 2], [3, 2], [5, 2], [2, 4]].forEach(function (q, i) { flat({ c: i, r: q[1] }, PILE + q[0], q[1]); });
    // לבנים באוויר
    for (let i = flying.length - 1; i >= 0; i--) {
      const q = flying[i], x1 = slotX(q.b), y1 = q.b.r * 2; q.t = Math.min(1, q.t + dt / 420);
      flat(q.b, q.x0 + (x1 - q.x0) * q.t, q.y0 + (y1 - q.y0) * q.t + Math.sin(q.t * Math.PI) * 9);
      if (q.t === 1) { flying.splice(i, 1); spray(x1 + 1, y1, 3, '#b5e8ff', 10); landed.push(q.b); }
    }
    landed.forEach(function (b) { flat(b, slotX(b), b.r * 2); }); if (!flying.length && crew.pose !== 'up') landed.length = 0;
    drawClawd();
    for (let i = dust.length - 1; i >= 0; i--) {
      const q = dust[i]; q.x += q.vx * s; q.y += q.vy * s; q.vy -= 62 * s; q.life -= s * (q.b ? 1 : 1.5);
      if (q.y < 0) { q.y = 0; q.vy *= -.35; q.vx *= .6; }
      if (q.life <= 0) { dust.splice(i, 1); continue; }
      g.globalAlpha = Math.min(1, q.life * (q.b ? 2 : 1)); if (q.b) flat(q.b, q.x, q.y); else px(q.x, q.y, 1, 1, q.c); g.globalAlpha = 1;
    }
  }
  const landed = [];
  let nextBlink = 1800;
  function live(dt) {
    crew.job.next(dt);
    if (crew.vy || crew.hop) { crew.hop += crew.vy * dt / 1000; crew.vy -= 110 * dt / 1000; if (crew.hop <= 0) { crew.hop = 0; crew.vy = 0; } }
    nextBlink -= dt; if (nextBlink < 0) { crew.blink = 130; nextBlink = 1600 + Math.random() * 3200; } crew.blink = Math.max(0, crew.blink - dt);
  }
  clawdBtn.addEventListener('click', function () {
    crew.mustache = !crew.mustache;
    if (calm.matches) return still();
    if (!crew.hop) crew.vy = 34;
    spray(crew.x + 8, crew.y + 2, 6, '#d9ecf7', 12);
  });

  // ---------- לולאה ----------
  let last = 0;
  function frame(t) {
    requestAnimationFrame(frame);
    if (calm.matches) return;
    const dt = Math.min(50, t - last || 16); last = t; now = t;
    moveScope(t, dt); drawFog(t, dt); drawFlags(t, dt); live(dt); drawWorks(dt);
  }
  function still() { // "הפחתת תנועה" במערכת: תמונה אחת, בלי תזוזה
    crew.pose = 'salute'; crew.x = ladderX() - 4; crew.y = 0; crew.load = []; placed = START;
    drawFog(9000, 0); drawFlags(0, 0); drawWorks(0);
  }
  let size = '';
  function build() {
    const key = innerWidth + 'x' + kod.clientHeight + 'x' + ara.clientHeight; // בטלפון שורת הכתובת משנה רק את גובה החלון
    if (key === size) return; size = key;
    dpr = Math.min(2, devicePixelRatio || 1);
    const at = A.wordX; buildKod(); buildAra();
    if (at && at !== A.wordX) { crew.y = 0; crew.load = []; flying.length = dust.length = landed.length = 0; startWork(); }
    if (calm.matches) still();
  }
  addEventListener('resize', build);
  calm.addEventListener('change', function () { size = ''; build(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { size = ''; build(); });
  build();
  requestAnimationFrame(frame);
})();
