/* =====================================================================
   图表模块：手绘 SVG，零依赖，file:// 可用。
   关键做法：按挂载容器实测宽度以 1 单位 = 1 CSS 像素绘制，
   因此标注的 font-size 就是真实渲染字号（旧版用固定 viewBox，窄屏会被等比缩到 5px 左右）；
   窗口尺寸变化时重绘。窄到放不下时删掉纯装饰性文字，改由图注与色块冗余表达。
   ===================================================================== */
(function () {
'use strict';
function cssv(k) { return getComputedStyle(document.documentElement).getPropertyValue(k).trim(); }
function T() {
  return { gen: cssv('--s-gen'), load: cssv('--s-load'), batt: cssv('--s-batt'), gap: cssv('--s-gap'), base: cssv('--s-base'),
    t1: cssv('--text1'), t2: cssv('--text2'), t3: cssv('--text3'), line: cssv('--line1'), line2: cssv('--line2'),
    bg2: cssv('--bg2'), primary: cssv('--primary'), ok: cssv('--success'), bad: cssv('--danger') };
}
function f(v) { var x = parseFloat(v); return Math.round((isFinite(x) ? x : 0) * 10) / 10; }
function k1(v) { return Math.abs(v) >= 1000 ? f(v / 1000) + 'k' : f(v); }
function k2(v) { return Math.abs(v) >= 1000 ? f(v / 1000) : f(v); }
var MO = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'];
var DIM = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
var FS = 12, FSS = 12;
function tip(s) { var q = String(s).replace(/"/g, '&quot;'); return ' data-tip="' + q + '" tabindex="0" role="img" aria-label="' + q + '"'; }
function J(a) { return a.join(''); }
var lastW = 0;
function widthOf(id, min, max) {
  var el = document.getElementById(id);
  var w = el && el.clientWidth ? el.clientWidth : 0;
  if (!w) w = 640;
  return Math.max(min, Math.min(max, Math.round(w)));
}

/* ---------- 城市 PSH 迷你条形 ---------- */
function spark(monthly, cur, mode) {
  var c = T(), w = 180, h = 38, mx = Math.max.apply(null, monthly) || 1, bw = w / 12;
  var hit = false;
  var bars = monthly.map(function (v, i) {
    var bh = Math.max(1.5, v / mx * (h - 8)), x = i * bw, y = h - 4 - bh;
    var on = Math.abs(v - cur) < 0.005; if (on) hit = true;
    return J(['<rect', tip(MO[i] + ' 月 ' + f(v) + ' h/天'), ' x="', f(x + 1), '" y="', f(y), '" width="', f(bw - 2), '" height="', f(bh), '" rx="1" fill="', (on ? c.gen : c.line2), '"></rect>']);
  }).join('');
  var axis = J(['<line x1="0" y1="', (h - 3), '" x2="', w, '" y2="', (h - 3), '" stroke="', c.line, '" stroke-width="1"></line>']);
  /* 取全年均值时 cur 是年均，12 根柱子里没有一根等于它，原先整张图没有任何「当前取值」标记。
     这里补一条虚线基准 + 右上角读数，标注口径由「最不利月」换成「年均」。 */
  var base = mode === 'annual';
  var dv = (Math.round(cur * 100) / 100).toFixed(2);   // 与下拉、PSH 汇总同为两位小数
  var mark = (base || !hit) && cur > 0
    ? J(['<line x1="0" y1="', f(h - 4 - Math.max(1.5, cur / mx * (h - 8))), '" x2="', w, '" y2="', f(h - 4 - Math.max(1.5, cur / mx * (h - 8))), '" stroke="', c.gen, '" stroke-width="1" stroke-dasharray="3 2"></line>'])
    : '';
  var lab = J(['<text x="0" y="', (h - 1), '" font-size="', FS, '" fill="', c.t3, '">1 月 ~ 12 月</text>']);
  var val = (base || !hit) && cur > 0
    ? J(['<text x="', w, '" y="', (h - 1), '" text-anchor="end" font-size="', FS, '" fill="', c.gen, '">', (base ? '年均 ' : '当前 '), dv, ' h</text>'])
    : '';
  return J(['<svg viewBox="0 0 ', w, ' ', (h + 18), '" width="', w, '" height="', (h + 18), '" role="img" aria-label="12 个月峰值日照小时数，', (base ? '按年均取 ' : '当前取 '), dv, ' 小时/天">', bars, axis, mark, lab, val, '</svg>']);
}

/* ---------- 月度发电量与负荷需求对比（报告 04 表下半区，单位 kWh/月） ---------- */
function monthly(R) {
  var c = T(), w = widthOf('chart', 300, 780), h = 274, pl = 56, pr = 14, pt = 20, pb = 44;
  lastW = document.getElementById('chart') ? document.getElementById('chart').clientWidth : lastW;
  var rows = (R.monthly && R.monthly.rows ? R.monthly.rows : []).map(function (r) {
    return { i: r.m - 1, psh: r.pshC, gen: r.gen, use: r.load, ratio: r.ratio, gap: r.surplus, dayGen: r.days ? r.gen / r.days : 0 };
  });
  if (!rows.length) return '<div class="empty">补充 03 辐照表的月度数据后显示对比。</div>';
  var mx = Math.max.apply(null, rows.map(function (r) { return Math.max(r.gen, r.use); }).concat([1]));
  var cw = (w - pl - pr) / 12, bw = Math.min(15, Math.max(4, cw * 0.3)), base = h - pb;
  var yv = function (v) { return pt + (base - pt) * (1 - v / mx); };
  var defs = J(['<defs><pattern id="hp" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">',
    '<rect width="6" height="6" fill="', c.gap, '" opacity="0.16"></rect>',
    '<line x1="0" y1="0" x2="0" y2="6" stroke="', c.gap, '" stroke-width="2.4"></line></pattern></defs>']);
  var grid = '';
  for (var g = 0; g <= 4; g++) {
    var vv = mx * g / 4, yy = yv(vv);
    grid += J(['<line x1="', pl, '" y1="', f(yy), '" x2="', (w - pr), '" y2="', f(yy), '" stroke="', c.line, '" stroke-width="1"></line>',
      '<text x="', (pl - 8), '" y="', f(yy + 4), '" text-anchor="end" font-size="', FS, '" fill="', c.t3, '">', k1(vv), '</text>']);
  }
  var worst = rows.reduce(function (a, b) { return (b.ratio < a.ratio || !isFinite(a.ratio)) ? b : a; }, rows[0]);
  var roomy = cw >= 46;
  var bars = rows.map(function (r) {
    var x = pl + r.i * cw + cw / 2, ok = r.gap >= 0, s2 = '';
    s2 += J(['<rect', tip(MO[r.i] + ' 月发电 ' + f(r.gen) + ' kWh（修正 PSH ' + f(r.psh) + ' h）'), ' x="', f(x - bw - 1), '" y="', f(yv(r.gen)), '" width="', f(bw), '" height="', f(Math.max(0, base - yv(r.gen))), '" fill="', c.gen, '"', (r.i === worst.i ? ' stroke="' + c.t1 + '" stroke-width="1.2"' : ''), '></rect>']);
    s2 += J(['<rect', tip(MO[r.i] + ' 月负荷需求 ' + f(r.use) + ' kWh（E_dc × 天数）'), ' x="', f(x + 1), '" y="', f(yv(r.use)), '" width="', f(bw), '" height="', f(Math.max(0, base - yv(r.use))), '" fill="', c.load, '" opacity="0.92"></rect>']);
    if (!ok) s2 += J(['<rect x="', f(x + 1), '" y="', f(yv(r.use)), '" width="', f(bw), '" height="', f(Math.max(0, yv(r.gen) - yv(r.use))), '" fill="url(#hp)" stroke="', c.gap, '" stroke-width="1"></rect>']);
    s2 += J(['<text x="', f(x), '" y="', (base + 16), '" text-anchor="middle" font-size="', FS, '" fill="', (r.i === worst.i ? c.t1 : c.t3), '">', (r.i + 1), '</text>']);
    if (r.i === worst.i) s2 += roomy
      ? J(['<text x="', f(x), '" y="', (base + 32), '" text-anchor="middle" font-size="', FS, '" font-weight="600" fill="', c.gap, '">最差月 ', f(r.ratio), '</text>'])
      : J(['<path d="M ', f(x - 4), ' ', (base + 26), ' L ', f(x + 4), ' ', (base + 26), ' L ', f(x), ' ', (base + 33), ' Z" fill="', c.gap, '"></path>']);
    return s2;
  }).join('');
  var axis = J(['<line x1="', pl, '" y1="', base, '" x2="', (w - pr), '" y2="', base, '" stroke="', c.line2, '" stroke-width="1"></line>',
    '<text x="2" y="14" font-size="', FS, '" fill="', c.t3, '">kWh/月</text>']);
  var yr = R.monthly.year;
  var yl = roomy ? J(['<text x="', (w - pr), '" y="14" text-anchor="end" font-size="', FS, '" fill="', c.base, '">全年 ', f(yr.gen), ' / ', f(yr.load), ' kWh</text>']) : '';
  var legend = J(['<div class="legend">',
    '<span><i style="background:', c.gen, '"></i>月发电量</span>',
    '<span><i style="background:', c.load, '"></i>负荷需求（E_dc × 天数）</span>',
    '<span><i class="hatch"></i>供电缺口（斜纹）</span></div>']);
  var nd = rows.filter(function (r) { return r.gap < 0; }).length;
  var cap = nd
    ? J(['<figcaption>⚠ ', nd, ' 个月供不应求，最差为 ', (worst.i + 1), ' 月，自给率 ', f(worst.ratio), '。需加大阵列或提高设计自给天数，不能只看年均。</figcaption>'])
    : J(['<figcaption>✓ 全年 12 个月自给率均 ≥ 1，最差为 ', (worst.i + 1), ' 月 ', f(worst.ratio), ' · 全年发电 ', f(yr.gen), ' kWh、需电 ', f(yr.load), ' kWh</figcaption>']);
  var svg = J(['<svg viewBox="0 0 ', w, ' ', h, '" width="', w, '" height="', h, '" role="img" aria-label="月度发电量与负荷需求对比，', (nd ? nd + ' 个月不足' : '全年覆盖'), '">', defs, grid, bars, axis, yl, '</svg>']);
  return J(['<figure>', svg, legend, cap, '</figure>']);
}

;/* ---------- 直流电压窗口尺（报告 04 D29/D30 与 01 C49/C50） ---------- */
function marker(x, y, col, label, ok, w) {
  var c = T(), sh, tx, anchor;
  if (ok) sh = J(['<circle cx="', f(x), '" cy="', y, '" r="5.5" fill="', col, '" stroke="', c.t1, '" stroke-width="1"></circle>']);
  else sh = J(['<path d="M ', f(x), ' ', (y - 7), ' L ', f(x + 6.5), ' ', (y + 5), ' L ', f(x - 6.5), ' ', (y + 5), ' Z" fill="', col, '" stroke="', c.bad, '" stroke-width="1.5"></path>']);
  if (x > w - 150) { tx = x - 10; anchor = 'end'; } else { tx = x + 10; anchor = 'start'; }
  return sh + J(['<text x="', f(tx), '" y="', (y + 4), '" text-anchor="', anchor, '" font-size="', FSS, '" fill="', c.t2, '">', label, '</text>']);
}
function ruler(R, st) {
  var c = T(), w = widthOf('ruler', 300, 780), h = 126, pl = 14, pr = 14, q = (st && st.params) || {};
  var P = R.pv || {};
  var hi = Math.max(f(P.V_oc_arr) * 1.15, f(P.vMpptMax) * 1.05, 100);
  var xs = function (v) { return pl + (w - pl - pr) * Math.max(0, Math.min(parseFloat(v) || 0, hi)) / hi; };
  var band = J(['<rect x="', f(xs(P.vMpptMin)), '" y="32" width="', f(xs(P.vMpptMax) - xs(P.vMpptMin)), '" height="26" fill="', c.primary, '" opacity="0.22" stroke="', c.primary, '" stroke-width="1"></rect>']);
  var maxl = J(['<line x1="', f(xs(P.vMpptMax)), '" y1="24" x2="', f(xs(P.vMpptMax)), '" y2="84" stroke="', c.bad, '" stroke-width="1.5" stroke-dasharray="3 2"></line>',
    '<text x="', f(xs(P.vMpptMax)), '" y="18" text-anchor="middle" font-size="', FSS, '" fill="', c.bad, '">上限 ', f(P.vMpptMax), ' V</text>']);
  var lbl = J(['<text x="', pl, '" y="27" font-size="', FSS, '" fill="', c.t3, '">MPPT 窗口 ', f(P.vMpptMin), '~', f(P.vMpptMax), ' V</text>']);
  var m1 = marker(xs(P.V_mp_arr), 45, c.gen, '高温 V_mp ' + f(P.V_mp_arr) + ' V', R.checks.mppt.pass, w);
  var m2 = marker(xs(P.V_oc_arr), 70, c.batt, '低温 V_oc ' + f(P.V_oc_arr) + ' V', R.checks.voc.pass, w);
  var span = w - pl - pr, maxT = Math.max(3, Math.floor(span / 66));
  var raw = hi / maxT, pow = Math.pow(10, Math.floor(Math.log(raw) / Math.LN10)), step = Math.ceil(raw / pow) * pow, ticks = '';
  for (var v = 0; v <= hi; v += step) {
    ticks += J(['<line x1="', f(xs(v)), '" y1="84" x2="', f(xs(v)), '" y2="89" stroke="', c.line2, '"></line>',
      '<text x="', f(xs(v)), '" y="104" text-anchor="middle" font-size="', FSS, '" fill="', c.t3, '">', f(v), '</text>']);
  }
  var okAll = R.checks.mppt.pass && R.checks.voc.pass && P.window === '可行';
  var verdict = okAll
    ? J(['<text x="', (w - pr), '" y="122" text-anchor="end" font-size="', FSS, '" fill="', c.ok, '">✓ ', P.Ns, ' 串落在可用区间（', f(P.Ns_min), '~', f(P.Ns_max), '）</text>'])
    : J(['<text x="', (w - pr), '" y="122" text-anchor="end" font-size="', FSS, '" fill="', c.bad, '">× ', P.Ns, ' 串越界，需调整</text>']);
  var base = J(['<line x1="', pl, '" y1="84" x2="', (w - pr), '" y2="84" stroke="', c.line2, '" stroke-width="1.5"></line>']);
  var svg = J(['<svg viewBox="0 0 ', w, ' ', h, '" width="', w, '" height="', h, '" role="img" aria-label="直流电压窗口尺：高温工作电压 ', f(P.V_mp_arr), ' V，低温开路电压 ', f(P.V_oc_arr), ' V，控制器上限 ', f(P.vMpptMax), ' V">', base, band, maxl, lbl, m1, m2, ticks, verdict, '</svg>']);
  return J(['<figure>', svg, '<figcaption>低温 V_oc 不得超控制器耐压，高温 V_mp 须不低于 MPPT 跟踪下限——两条同时满足的串数才可行（报告 F-08）。</figcaption></figure>']);
}

/* ---------- 能量流向（阵列 → 电池 → 负载） ---------- */
function flow(R, st) {
  var c = T(), w = widthOf('flow', 300, 780), h = 164;
  var nw = Math.max(72, Math.min(118, w * 0.24));
  var cx = [w * 0.13, w * 0.5, w * 0.87];
  var P = R.pv || {}, B = R.batt || {}, Ld = R.load || {}, q = (st && st.params) || {};
  var data = [
    { t: '光伏阵列', s: k1(P.P_inst) + ' Wp', ic: 'pv' },
    { t: '储能电池', s: k2(B.E_real) + ' kWh', ic: 'batt' },
    { t: '交流负载', s: k2(Ld.E_ac) + ' kWh/天', ic: 'load' }
  ];
  var w1 = Math.max(2, Math.min(14, (P.P_inst || 0) / 900));
  var w2 = Math.max(2, Math.min(14, (Ld.E_ac || 0) * 1000 / 700));
  var x1r = cx[0] + nw / 2, x2l = cx[1] - nw / 2, x2r = cx[1] + nw / 2, x3l = cx[2] - nw / 2;
  var roomy = (x2l - x1r) > 96;
  var e1 = J(['<path d="M ', f(x1r), ' 78 C ', f(x1r + 26), ' 78 ', f(x2l - 26), ' 78 ', f(x2l), ' 78" stroke="', c.gen, '" stroke-width="', f(w1), '" fill="none"></path>']);
  var e2 = J(['<path d="M ', f(x2r), ' 78 C ', f(x2r + 26), ' 78 ', f(x3l - 26), ' 78 ', f(x3l), ' 78" stroke="', c.load, '" stroke-width="', f(w2), '" fill="none"></path>']);
  var l1 = roomy ? J(['<text x="', f((x1r + x2l) / 2), '" y="66" text-anchor="middle" font-size="', FSS, '" fill="', c.t3, '">', k2(P.E_gen), ' kWh/天</text>']) : '';
  var l2 = roomy ? J(['<text x="', f((x2r + x3l) / 2), '" y="66" text-anchor="middle" font-size="', FSS, '" fill="', c.t3, '">', k2(Ld.E_ac), ' kWh/天</text>']) : '';
  var sun = J(['<use href="#i-sun" x="', f(cx[0] - 11), '" y="16" width="22" height="22" style="color:', c.gen, '"></use>',
    '<text x="', f(cx[0]), '" y="10" text-anchor="middle" font-size="', FSS, '" fill="', c.t3, '">PSH ', f(R.inputs && R.inputs.psh), ' h</text>']);
  var ns = data.map(function (nd, i) {
    return J(['<rect x="', f(cx[i] - nw / 2), '" y="60" width="', f(nw), '" height="36" rx="4" fill="', c.bg2, '" stroke="', c.line2, '" stroke-width="1"></rect>',
      '<use href="#i-', nd.ic, '" x="', f(cx[i] - nw / 2 + 8), '" y="69" width="18" height="18" style="color:', c.t2, '"></use>',
      '<text x="', f(cx[i] + 10), '" y="75" text-anchor="middle" font-size="', FS, '" font-weight="600" fill="', c.t1, '">', nd.t, '</text>',
      '<text x="', f(cx[i] + 10), '" y="90" text-anchor="middle" font-size="', FSS, '" fill="', c.t2, '">', nd.s, '</text>']);
  }).join('');
  var note = J(['<text x="', f(w / 2), '" y="136" text-anchor="middle" font-size="', FSS, '" fill="', c.t3, '">',
    '实际自给 ', f(B.N_real), ' 天 / 设计 ', f(q.nDay), ' 天 · 最差月裕度 ', f(P.k_gen), '</text>']);
  var svg = J(['<svg viewBox="0 0 ', w, ' ', h, '" width="', w, '" height="', h, '" role="img" aria-label="能量流向：光伏阵列经蓄电池向交流负载供电，最差月日发电 ', k2(P.E_gen), ' 千瓦时，日用电 ', k2(Ld.E_ac), ' 千瓦时">', sun, e1, e2, l1, l2, ns, note, '</svg>']);
  return J(['<figure>', svg, '</figure>']);
}

/* ---------- 悬浮提示 ---------- */
var tp = null;
function bindTips() {
  if (tp) return;
  tp = document.createElement('div');
  tp.className = 'tip'; tp.setAttribute('aria-hidden', 'true');
  document.body.appendChild(tp);
  var move = function (e) {
    var t = e.target && e.target.closest ? e.target.closest('[data-tip]') : null;
    if (!t) { tp.className = 'tip'; return; }
    tp.textContent = t.getAttribute('data-tip');
    tp.className = 'tip on';
    tp.style.left = Math.min((e.clientX || 0) + 12, window.innerWidth - 270) + 'px';
    tp.style.top = ((e.clientY || 0) + 14) + 'px';
  };
  document.addEventListener('mousemove', move);
  document.addEventListener('focusout', function () { tp.className = 'tip'; });
}
var tmr = null;
window.addEventListener('resize', function () {
  clearTimeout(tmr);
  tmr = setTimeout(function () {
    var el = document.getElementById('chart');
    var w = el ? el.clientWidth : 0;
    if (w && w !== lastW && window.PVChart.onResize) { lastW = w; window.PVChart.onResize(); }
  }, 180);
});
window.PVChart = { spark: spark, monthly: monthly, ruler: ruler, flow: flow, bindTips: bindTips, onResize: null };
})();
