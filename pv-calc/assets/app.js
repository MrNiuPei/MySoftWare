/* =====================================================================
   应用主逻辑：状态 → 计算内核 → 渲染。零依赖，file:// 双击即可运行。
   数据来源 assets/data.js（编译自 data/*.json）；算法来源 core/calc.js；
   展示分区与公式文本对齐《离网光伏电池设备计算报告.xlsx》02~07 表。
   ===================================================================== */
(function () {
'use strict';
var D = window.PV_DATA || { data: {} };
var DD = D.data || {};
var $ = function (r) { return document.querySelector(r); };
var $$ = function (r, t) { return Array.prototype.slice.call((t || document).querySelectorAll(r)); };
var MAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
function esc(v) { return String(v == null ? '' : v).replace(/[&<>"]/g, function (c) { return MAP[c]; }); }
function n(v, d) { var x = (typeof v === 'number') ? v : parseFloat(v); return isFinite(x) ? x : (isFinite(d) ? d : 0); }
function group(int) { var out = '', c = 0; for (var i = int.length - 1; i >= 0; i--) { out = int.charAt(i) + out; c++; if (c % 3 === 0 && i > 0 && int.charAt(i - 1) !== '-') out = ',' + out; } return out; }
function fmt(v, dec) {
  if (v === null || v === undefined || !isFinite(v)) return '—';
  var d = dec === undefined ? 0 : dec;
  var f = v.toFixed(d);
  var dot = f.indexOf('.');
  return dot < 0 ? group(f) : group(f.slice(0, dot)) + f.slice(dot);
}
function kw(w) { return w >= 1000 ? fmt(w / 1000, 2) : fmt(w, 0); }
function kwh(w) { return w >= 1000 ? fmt(w / 1000, 2) : fmt(w, 0); }
var LS = 'pvsizer.state.v2';
var state = null;
function paramKeys() { return (DD.defaults && DD.defaults.params) || []; }
function defaultParams() { var o = {}; paramKeys().forEach(function (k) { o[k.key] = k.value; }); o.nSeries = 0; return o; }
function tiltItems() { return (DD.defaults && DD.defaults.tilt && DD.defaults.tilt.items) || []; }
function bomItems() { return (DD.defaults && DD.defaults.bom && DD.defaults.bom.items) || []; }
/* 字典里温度系数按 %/℃ 存；|x| > 0.01 视为百分数，否则按比值直接采用 */
function coef(v, d) { var x = n(v, d); return Math.abs(x) > 0.01 ? x / 100 : x; }
function moduleFromCatalog(id) {
  var it = (DD.panels && DD.panels.items) || [];
  var m = it.filter(function (x) { return x.id === id; })[0] || it[6] || { p: 550, voc: 49.8, vmp: 41.9, imp: 13.1, isc: 14, vocTempCoefPct: -0.28 };
  return { id: m.id, name: m.name, p: m.p, voc: m.voc, vmp: m.vmp, imp: m.imp, isc: n(m.isc, 14),
    betaVoc: coef(m.vocTempCoefPct, -0.28), betaVmp: coef(m.vmpTempCoefPct, -0.35), betaIsc: coef(m.iscTempCoefPct, 0.05) };
}
/* 编制日期默认取系统当天（本地时区，避免 UTC 跨日） */
function todayStr() {
  var d = new Date(), m = d.getMonth() + 1, dd = d.getDate();
  return d.getFullYear() + '-' + (m < 10 ? '0' : '') + m + '-' + (dd < 10 ? '0' : '') + dd;
}
function projDefault(pv) {
  var p = (DD.defaults && DD.defaults.project) || {};
  var q = (pv && pv.project) || {};
  return { name: q.name || p.name || '', place: q.place || p.place || '', date: q.date || p.date || todayStr() };
}
/* 地点串里出现城市库名称就切到该城辐照（如「上海（北纬 31.2°）」→ 上海） */
function matchCity(txt) {
  var t = String(txt || '');
  var hit = ((DD.cities && DD.cities.cities) || []).filter(function (c) { return c.name && t.indexOf(c.name) >= 0; });
  if (!hit.length) return null;
  /* 命中多个（如「北京亦庄…广州」）时取串里最靠前的城市，结果可预期 */
  hit.sort(function (a, b) { return t.indexOf(a.name) - t.indexOf(b.name) || b.name.length - a.name.length; });
  return hit[0];
}
function cityByName(nm) { return ((DD.cities && DD.cities.cities) || []).filter(function (c) { return c.name === nm; })[0] || null; }
/* 选城市 → 带出纬度；倾角未被手工锁定则取该纬度的经验建议值 */
function syncTiltFromCity(force) {
  var c = cityByName(state.city);
  if (c && isFinite(n(c.lat, NaN))) { state.params.lat = c.lat; if (force) state.params._tiltAuto = true; }
  state.tiltMode = state.tiltMode || state.params.tiltMode || 'annual';
  if (state.params._tiltAuto !== false) state.params.tilt = window.PVCalc.suggestTilt(state.params.lat, state.tiltMode, state.params.tiltShift);
  if (state.params._gapAuto !== false) state.params.nGap = gapSuggest();
  else renderTiltSug();
}
/* 阴雨间隔建议值：按城市库 region 气候区取经验档位（表在 defaults.gapSuggest，可改数据不改代码）。
   换城市自动跟随；手改过 nGap 就固定手值并给「取建议」按钮 —— 与倾角同一套联动规则。 */
function gapTable() { return (DD.defaults && DD.defaults.gapSuggest) || {}; }
var GAP_CN = { SCP: '四川盆地', YGP: '云贵高原', YRD: '长江中下游', SCB: '华南沿海', NC: '华北东北', NW: '西北', QT: '青藏' };
function gapSuggest(mode) {
  var c = cityByName(state.city), g = gapTable(), m = mode || state.tiltMode || 'annual';
  return window.PVCalc.suggestGap(c && c.region ? c.region : '', c ? c.annual : NaN, m, g);
}
function syncGapFromCity(force) {
  if (force) state.params._gapAuto = true;
  if (state.params._gapAuto !== false) state.params.nGap = gapSuggest();
}
function renderGapSug() {
  var gs = $('#gapSug'); if (!gs) return;
  var g = gapTable(), c = cityByName(state.city);
  var sug = gapSuggest(), cur = n(state.params.nGap, NaN);
  var where = c ? (esc(c.name) + ' · ' + (GAP_CN[c.region] || c.region || '未分区') + '（年均辐照 ' + fmt(n(c.annual, 0), 2) + ' kWh/m²·日）') : '库外地点 · 按回落档位';
  gs.innerHTML = where + ' · 建议晴期 <b>' + sug + ' 天</b>，当前 <b>' + (isFinite(cur) ? fmt(cur, 0) : '—') + ' 天</b>'
    + (isFinite(cur) && Math.abs(cur - sug) < 0.01 ? '' : ' · <button class="jump" type="button" data-act="gapSug">取建议 ' + sug + ' 天 →</button>')
    + '<br>该档位为<b>经验值</b>（非实测阴雨统计）：低辐照站点自动收紧到 ' + fmt(n(g.lowIrradianceGap, 4), 0) + ' 天，冬季加权口径 +' + fmt(n(g.winterShift, 3), 0) + ' 天并封顶 ' + fmt(n(g.cap, 15), 0) + ' 天。有当地连阴雨日数资料时请直接手改。';
}

function seedRes(city, pv) {
  var tf = tiltItems().map(function (t) { return n(t.value, 1); });
  while (tf.length < 12) tf.push(1);
  var c = city && city.pshMonthly ? city.pshMonthly.slice(0, 12) : [];
  while (c.length < 12) c.push(0);
  return { ghi: (pv && pv.ghi) ? pv.ghi.slice(0, 12) : c, tilf: (pv && pv.tilf) ? pv.tilf.slice(0, 12) : tf, auto: !(pv && pv.ghi) };
}
function blankState() {
  var pv = DD.presets && DD.presets.items && DD.presets.items[0];
  var st = { city: '上海', pshMode: 'worst', preset: pv ? pv.id : null, params: defaultParams(),
    res: seedRes(cityByName('上海'), pv), module: moduleFromCatalog(pv && pv.module ? pv.module : 'pv550rp'),
    loads: [], pin: null, bom: {}, bomQty: {}, proj: projDefault(pv) };
  bomItems().forEach(function (b) { st.bom[b.key] = b.price; st.bomQty[b.key] = b.qty; });
  var cc = cityByName(st.city);
  if (cc) { st.params.lat = cc.lat; st.params.tilt = window.PVCalc.suggestTilt(cc.lat); }
  if (pv) applyPreset(st, pv);
  return st;
}
function applyPreset(st, pv) {
  st.preset = pv.id; st.city = pv.city || st.city;
  if (pv.project) st.proj = Object.assign({}, st.proj || projDefault(), pv.project);
  if (!st.proj || !st.proj.date) st.proj = projDefault(pv);
  Object.keys(pv.params || {}).forEach(function (k) { st.params[k] = pv.params[k]; });
  /* 纬度跟模板城市走；倾角未被模板指定时取该纬度的建议值 */
  var pc = cityByName(st.city);
  if (pc && (!pv.params || pv.params.lat === undefined)) st.params.lat = pc.lat;
  /* 模板指定了倾角就按模板走，没指定就按纬度取建议并保持自动 */
  st.params._tiltAuto = !(pv.params && pv.params.tilt !== undefined);
  /* 阴雨间隔同理：模板给了就用模板值，没给就按模板城市的气候区取建议 */
  st.params._gapAuto = !(pv.params && pv.params.nGap !== undefined);
  if (st.params._gapAuto) st.params.nGap = window.PVCalc.suggestGap((cityByName(st.city) || {}).region || '', (cityByName(st.city) || {}).annual, st.tiltMode || 'annual', (DD.defaults && DD.defaults.gapSuggest) || {});
  if (st.params._tiltAuto) st.params.tilt = window.PVCalc.suggestTilt(st.params.lat);
  if (pv.module) st.module = moduleFromCatalog(pv.module);
  st.res = seedRes(cityByName(st.city), pv);
  st.loads = (pv._resolved || []).map(function (l) {
    var isAc = l.ac !== false;
    return { name: l.name, cat: l.cat || '', qty: l.qty, watt: l.watt, hours: l.hours, sim: n(l.sim, 1),
      ac: isAc, volt: n(l.volt, isAc ? n(st.params.vAc, 220) : n(st.params.vSys, 48)), note: l.note || '' };
  });
  return st;
}
function resSeries() { return state.res.ghi; }
function syncResFromCity(force) {
  var c = cityByName(state.city); if (!c) return;
  if (force || state.res.auto !== false) { state.res.ghi = c.pshMonthly.slice(0, 12); state.res.auto = true; }
}
function input() {
  var q = state.params, m = state.module;
  return {
    loads: state.loads.map(function (l) { return { name: l.name, cat: l.cat, qty: n(l.qty, 0), watt: n(l.watt, 0), hours: n(l.hours, 0), sim: n(l.sim, 1), ac: l.ac !== false, volt: n(l.volt, 0) }; }),
    ghi: state.res.ghi, tilf: state.res.tilf, pshMode: state.pshMode,
    vSys: n(q.vSys, 48), vAc: n(q.vAc, 220), kSim: n(q.kSim, .8), etaInv: n(q.etaInv, .92), etaWire: n(q.etaWire, .97),
    kMargin: n(q.kMargin, 1.2), kSurge: n(q.kSurge, 2), cosPhi: n(q.cosPhi, .95),
    tilt: n(q.tilt, 30), azimuth: n(q.azimuth, 0), tMax: n(q.tMax, 40), tMin: n(q.tMin, -10), dTemp: n(q.dTemp, 25),
    module: { p: n(m.p, 550), voc: n(m.voc, 49.8), vmp: n(m.vmp, 41.9), imp: n(m.imp, 13.1), isc: n(m.isc, 14),
      betaVoc: n(m.betaVoc, -.0028), betaVmp: n(m.betaVmp, -.0035), betaIsc: n(m.betaIsc, .0005) },
    fDust: n(q.fDust, .95), fWeak: n(q.fWeak, .9), fMppt: n(q.fMppt, .98), fDcLine: n(q.fDcLine, .98), fCharge: n(q.fCharge, .95),
    battChem: String(q.battChem || 'LiFePO4'), nDay: n(q.nDay, 3), nGap: n(q.nGap, 7), dod: n(q.dod, .8), fBatt: n(q.fBatt, .95), fTemp: n(q.fTemp, .9),
    vMod: n(q.vMod, 51.2), cMod: n(q.cMod, 100), capStep: n(q.capStep, 10), cRateChg: n(q.cRateChg, .5), cRateDis: n(q.cRateDis, 1),
    vMpptMax: n(q.vMpptMax, 150), vMpptMin: n(q.vMpptMin, 60), iCtrl: n(q.iCtrl, 60), kCtrl: n(q.kCtrl, 1.25),
    pInv: n(q.pInv, 3000), kInvSurge: n(q.kInvSurge, 2), kInvP: n(q.kInvP, 1.2),
    lDc: n(q.lDc, 20), uDrop: n(q.uDrop, .03), kCond: n(q.kCond, 56), kGenMin: n(q.kGenMin, 1),
    nSeries: n(q.nSeries, 0),
    bom: bomItems().map(function (b) {
      return { key: b.key, cat: b.cat, name: b.name, spec: b.spec, unit: b.unit, auto: b.auto,
        qty: b.auto ? 0 : n(state.bomQty[b.key], b.qty), price: n(state.bom[b.key], b.price), note: b.note };
    })
  };
}
/* ---- 表格重绘节流 ----
   实测缺陷：每敲一个字符就重建 innerHTML，光标所在的 input 被换掉、焦点掉回 body，
   剩下的字全敲空。故只有「行集合」变化（增行 / 删行 / 插设备 / 换模板 / 改字典）才重建，
   普通键入走 in-place 分支，只刷派生格。 */
var REV = { load: 0, res: 0, bom: 0 };
var DRAWN = { load: -1, res: -1, bom: -1 };
function bump(k) { REV[k]++; }
function invalidateTables() { bump('load'); bump('res'); bump('bom'); }
function needDraw(k, sel, count) {
  var el = $(sel);
  if (!el || REV[k] !== DRAWN[k]) return true;
  return el.querySelectorAll('tr').length !== count;
}
function markDrawn(k) { DRAWN[k] = REV[k]; }

function ic(name, cls) { return '<svg class="ico ' + (cls || '') + '" aria-hidden="true"><use href="#i-' + name + '"></use></svg>'; }/* ---- 02 · 负载表 ---- */
function renderLoads(R) {
  var rows = state.loads.map(function (l, i) {
    var d = (R && R.loads[i]) ? R.loads[i] : null;
    return '<tr data-i="' + i + '">'
      + '<td class="col-i">' + (i + 1) + '</td>'
      + '<td class="col-nm"><input data-k="name" value="' + esc(l.name) + '" placeholder="负载名称" aria-label="第' + (i + 1) + '行 名称"></td>'
      + '<td class="col-q"><input class="num" data-k="qty" inputmode="decimal" value="' + esc(l.qty) + '" aria-label="数量"></td>'
      + '<td class="col-w"><input class="num" data-k="watt" inputmode="decimal" value="' + esc(l.watt) + '" aria-label="单台功率 W"></td>'
      + '<td class="col-h"><input class="num" data-k="hours" inputmode="decimal" value="' + esc(l.hours) + '" aria-label="日使用时长 h"></td>'
      + '<td class="col-v"><input class="num" data-k="volt" inputmode="decimal" value="' + esc(l.volt) + '" aria-label="电压 V"></td>'
      + '<td class="col-a c"><select data-k="ac" aria-label="供电制式"><option value="ac"' + (l.ac !== false ? ' selected' : '') + '>AC</option><option value="dc"' + (l.ac === false ? ' selected' : '') + '>DC</option></select></td>'
      + '<td class="col-s"><input class="num" data-k="sim" inputmode="decimal" value="' + esc(l.sim) + '" aria-label="同时系数" min="0" max="1"></td>'
      + '<td class="col-e derived num">' + (d ? fmt(d.wh, 0) : '—') + '</td>'
      + '<td class="col-p derived num">' + (d ? fmt(d.wp, 0) : '—') + '</td>'
      + '<td class="col-x"><button class="del" data-del="' + i + '" aria-label="删除第' + (i + 1) + '行" title="删除本行">' + ic('trash', 's') + '</button></td>'
      + '</tr>';
  }).join('');
  if (!rows) rows = '<tr><td colspan="11"><div class="empty">尚无负载。用上方「从设备库插入」添加，或点「添加一行」。</div></td></tr>';
  if (needDraw('load', '#loadBody', state.loads.length)) {
    $('#loadBody').innerHTML = rows;
    markDrawn('load');
  } else {
    var trs = $$('#loadBody tr');
    for (var t = 0; t < trs.length; t++) {
      var dd = R && R.loads[t]; if (!dd) continue;
      var ce = trs[t].querySelector('.col-e'), cp = trs[t].querySelector('.col-p');
      if (ce) ce.textContent = fmt(dd.wh, 0);
      if (cp) cp.textContent = fmt(dd.wp, 0);
    }
  }
  $('#loadTot').innerHTML = '<td class="col-i"></td><td>合计</td><td class="r num">' + state.loads.length + ' 项</td><td class="r num">—</td><td class="r num">—</td><td class="r num">—</td><td class="r num">' + (R ? (R.load.kind === 'mixed' ? '交+直' : R.load.kind === 'dc' ? 'DC' : 'AC') : '—') + '</td><td class="r num">—</td>'
    + '<td class="r num">' + (R ? fmt(R.sumWh, 0) : '—') + '</td><td class="r num">' + (R ? fmt(R.sumWp, 0) : '—') + '</td><td></td>';
  $('#loadMeta').textContent = state.loads.length + ' 行 · 装机 ' + (R ? fmt(R.sumWp, 0) : 0) + ' W · 日耗电 ' + (R ? fmt(R.sumWh, 0) : 0) + ' Wh';
  var ld = $('#loadDerived');
  if (ld && R) {
    var br = R.load.kind === 'dc' ? '全直流直供，不经逆变器：' : (R.load.kind === 'mixed' ? '交直混合，两侧各自折算后相加：' : '')
    ld.innerHTML = br + 'E_ac（交流侧）= <b>' + fmt(R.load.E_ac, 3) + '</b> · E_dcL（直流侧）= <b>' + fmt(R.load.E_dcLoad, 3) + '</b> kWh/日，合计 <b>' + fmt(R.load.E_total, 3) + '</b>；'
      + 'P_peak = Σ装机 × k_sim = <b>' + fmt(R.load.P_peak, 3) + ' kW</b>（其中交流 ' + fmt(R.load.P_peak_ac, 3) + ' kW）；'
      + 'P_surge = P_peak × ' + fmt(n(state.params.kSurge, 0), 2) + ' = <b>' + fmt(R.load.P_surge, 3) + ' kW</b>；'
      + 'E_dc = E_ac ÷ (η_inv × η_wire) × k_margin = <b>' + fmt(R.load.E_dc, 3) + ' kWh/日</b>（光伏侧需提供的日电量）。';
  }
}
/* ---- 03 · 月度辐照表：修正后 PSH = 水平面日均辐照 × 倾角修正系数 ---- */
function avgTilf() { var a = state.res.tilf.filter(function (x) { return isFinite(x); }); return a.length ? a.reduce(function (s, x) { return s + x; }, 0) / a.length : 1; }
function renderRes(R) {
  var body = [];
  for (var i = 0; i < 12; i++) {
    var m = (R && R.res.months[i]) ? R.res.months[i] : null;
    var isWorst = !!(m && R && m.m === R.res.worstMonth);
    body.push('<tr>' + '<td class="col-i">' + (i + 1) + '</td>'
      + '<td>' + (i + 1) + ' 月' + (isWorst ? ' <span class="hint">最差月</span>' : '') + '</td>'
      + '<td class="r"><input class="num" data-r="' + i + '" data-f="ghi" inputmode="decimal" value="' + esc(state.res.ghi[i]) + '" aria-label="' + (i + 1) + ' 月水平面日均辐照"></td>'
      + '<td class="r"><input class="num" data-r="' + i + '" data-f="tilf" inputmode="decimal" value="' + esc(state.res.tilf[i]) + '" aria-label="' + (i + 1) + ' 月倾角修正系数"></td>'
      + '<td class="r derived num">' + (m ? fmt(m.pshC, 3) : '—') + '</td>'
      + '<td class="r num">' + (m ? m.days : '—') + '</td>'
      + '<td class="r derived num">' + (m ? fmt(m.rad, 1) : '—') + '</td></tr>');
  }
  if (needDraw('res', '#resBody', 12)) {
    $('#resBody').innerHTML = body.join('');
    markDrawn('res');
  } else {
    var trs = $$('#resBody tr');
    for (var i = 0; i < trs.length; i++) {
      var mm = (R && R.res.months[i]) ? R.res.months[i] : null;
      var isW = !!(mm && R && mm.m === R.res.worstMonth), cs = trs[i].children;
      if (cs[1]) cs[1].innerHTML = (i + 1) + ' 月' + (isW ? ' <span class="hint">最差月</span>' : '');
      if (cs[4]) cs[4].textContent = mm ? fmt(mm.pshC, 3) : '—';
      if (cs[6]) cs[6].textContent = mm ? fmt(mm.rad, 1) : '—';
    }
  }
  var rr = R ? R.res : null;
  $('#resTot').innerHTML = '<td class="col-i"></td><td>年均 / 合计</td>'
    + '<td class="r num">' + (rr ? fmt(rr.GHI_avg, 3) : '—') + '</td>'
    + '<td class="r num">' + (rr ? fmt(avgTilf(), 3) : '—') + '</td>'
    + '<td class="r num">' + (rr ? fmt(rr.PSH_avg, 3) : '—') + '</td>'
    + '<td class="r num">' + (rr ? fmt(rr.months.reduce(function (s, x) { return s + x.days; }, 0), 0) : '—') + '</td>'
    + '<td class="r num">' + (rr ? fmt(rr.GHI_year, 1) : '—') + '</td>';
  var ps = $('#pshSum');
  if (ps && rr) ps.textContent = '设计 PSH ' + fmt(rr.PSH_d, 3) + ' h（' + (rr.mode === 'annual' ? '全年均值' : rr.worstMonth + ' 月最不利') + '）· 最好月 ' + fmt(rr.PSH_max, 2) + ' h';
  var ds = $('#derateSum');
  if (ds && R) ds.textContent = 'η_sys = ' + fmt(R.pv.eta_sys, 4);
  var cn = $('#cityNote');
  var c = cityByName(state.city);
  if (cn) cn.innerHTML = (c ? esc(c.name) + ' 水平面年均 ' + fmt(c.annual, 2) + ' kWh/m²·日 · 辐照为典型值' : '未匹配城市辐照，可直接编辑下表')
    + ' · 当前' + (state.res.auto === false ? '已手工覆盖' : '跟随城市库') + '，倾角修正系数对应 ' + fmt(n(state.params.tilt, 0), 0) + '° 固定倾角。';
  var sp = $('#citySpark');
  if (sp) sp.innerHTML = (R && R.res.months.length) ? PVChart.spark(R.res.months.map(function (x) { return x.pshC; }), n(R.res.PSH_d, 0), R.res.mode) : '';
}
/* ---- 参数分区：defaults.params 的 section 决定落在哪张卡 ---- */
var SEC_EL = { load: '#pfLoad', res: '#pfRes', derate: '#pfDerate', pv: '#pfPv', batt: '#pfBatt', dev: '#pfDev' };
var CN = { LiFePO4: '磷酸铁锂', 'Lead-acid': '铅酸/胶体', 'Na-ion': '钠离子', 'Li-ion': '三元锂' };
function fieldHTML(def, id) {
  var v = state.params[def.key];
  if (v === undefined || v === null) v = def.value;
  var ctl;
  if (def.kind === 'select') {
    ctl = '<select data-p="' + def.key + '" id="' + id + '">' + (def.options || []).map(function (o) {
      return '<option value="' + o + '"' + (String(o) === String(v) ? ' selected' : '') + '>' + (def.key === 'battChem' ? (CN[o] || o) : o + ' V') + '</option>'; }).join('') + '</select>';
  } else {
    ctl = '<input class="num" data-p="' + def.key + '" id="' + id + '" inputmode="decimal" value="' + esc(v) + '"'
      + (def.min !== undefined ? ' min="' + def.min + '"' : '') + (def.max !== undefined ? ' max="' + def.max + '"' : '') + '>';
  }
  var rg = (def.min !== undefined && def.max !== undefined) ? '<span class="rg">常用 ' + def.min + '~' + def.max + '</span>' : '';
  return '<div class="f"><label for="' + id + '">' + esc(def.label) + '<span class="u">' + esc(def.unit || '') + '</span></label>' + ctl + rg
    + (def.hint ? '<span class="hint">' + esc(def.hint) + '</span>' : '') + '</div>';
}
/* 纬度 → 建议倾角读数：renderParams 与倾角/纬度键入都要刷新，否则显示滞后 */
function renderTiltSug() {
  var ts = $('#tiltSug'); if (!ts) return;
  var mode = state.tiltMode === 'winter' ? 'winter' : 'annual';
  var sug = tiltSuggest(mode), ca = tiltSuggest('annual'), cw = tiltSuggest('winter');
  var cur = n(state.params.tilt, NaN), csel = cityByName(state.city);
  var same = isFinite(sug) && Math.abs(sug - cur) < 0.5;
  var where = csel ? (Math.abs(n(state.params.lat, NaN) - n(csel.lat, NaN)) > 0.05 ? '手填，' + esc(csel.name) + '为 ' + fmt(csel.lat, 2) + '°' : esc(csel.name)) : '自定义地点';
  ts.innerHTML = '纬度 φ = ' + fmt(n(state.params.lat, 0), 2) + '°（' + where + '）'
    + ' · 全年 <b>' + (isFinite(ca) ? ca : '—') + '°</b> / 冬季 <b>' + (isFinite(cw) ? cw : '—') + '°</b>（φ+' + fmt(n(state.params.tiltShift, 0), 0) + '°）'
    + ' · 当前口径取 <b>' + (isFinite(sug) ? sug : '—') + '°</b>，实际 ' + (isFinite(cur) ? fmt(cur, 0) : '—') + '°'
    + (same ? '' : ' · <button class="jump" type="button" data-act="tiltSug">取' + (mode === 'winter' ? '冬季' : '全年') + '建议 ' + (isFinite(sug) ? sug : '—') + '° →</button>')
    + (isFinite(cur) && Math.abs(cur - 30) > 0.5 ? '<br>月度<b>倾角修正系数</b>表默认按 30°/上海整理，倾角改动后请复核 03 表该列（换纬度、换口径同样需复核）。' : '');
}
/* 一键切换倾角口径：全年最优 / 冬季加权；倾角未被手改时直接跟着新口径走 */
function applyTiltMode(mode) {
  state.tiltMode = mode;
  state.params.tiltMode = mode;
  if (state.params._tiltAuto !== false) {
    state.params.tilt = window.PVCalc.suggestTilt(state.params.lat, mode, state.params.tiltShift);
  }
  if (state.params._gapAuto !== false) state.params.nGap = gapSuggest(mode);
  renderParams(); recompute();
}
function tiltSuggest(mode) {
  return window.PVCalc.suggestTilt(state.params.lat, mode, state.params.tiltShift);
}
function byKey(k) { return paramKeys().filter(function (x) { return x.key === k; })[0] || { key: k, label: k, value: state.params[k] }; }
function mfield(key, label, unit, hint, step) {
  return '<div class="f"><label for="m_' + key + '">' + esc(label) + '<span class="u">' + unit + '</span></label>'
    + '<input class="num" id="m_' + key + '" data-m="' + key + '" inputmode="decimal" step="' + (step || '0.0001') + '" value="' + esc(state.module[key]) + '">'
    + (hint ? '<span class="hint">' + esc(hint) + '</span>' : '') + '</div>';
}
function renderParams() {
  var noAc = !!(window.__R && window.__R.load.kind === 'dc');
  var hidden = [];
  Object.keys(SEC_EL).forEach(function (sec) {
    var el = $(SEC_EL[sec]); if (!el) return;
    el.innerHTML = paramKeys().filter(function (x) {
      if (x.acOnly && noAc) { hidden.push(x.label); return false; }
      if (x.kind === 'segment') return false;   // 倾角口径用分段按钮，不渲染数字框
      return x.section === sec;
    }).map(function (x) { return fieldHTML(x, 'p_' + x.key); }).join('');
  });
  renderTiltSug();
  renderGapSug();
  var note = $('#acNote');
  if (note) note.innerHTML = noAc ? '负荷清单<b>全为直流设备</b>，已隐藏交流侧参数（' + hidden.join('、')
    + '）；逆变器两项校核标注「不适用」。加回任一 AC 行即恢复。' : '';
  var pv = $('#pfPv');
  if (pv) {
    pv.innerHTML += mfield('betaVoc', 'V_oc 温度系数 β_Voc', '/℃', '填负值，如 −0.0028；低温抬升开路电压')
      + mfield('betaVmp', 'V_mp 温度系数 β_Vmp', '/℃', '填负值，如 −0.0035；高温压低工作电压')
      + mfield('betaIsc', 'I_sc 温度系数 β_Isc', '/℃', '填正值，如 0.0005；高温抬升短路电流');
  }
  var bm = $('#battMeta');
  if (bm) bm.textContent = '自给 ' + fmt(n(state.params.nDay, 0), 1) + ' 天 · 阴雨间隔 ' + fmt(n(state.params.nGap, 0), 0) + ' 天 · DOD ' + fmt(n(state.params.dod, 0), 2) + ' · ' + (CN[String(state.params.battChem)] || '磷酸铁锂');
  var dm = $('#devMeta');
  if (dm) dm.textContent = '控制器 ' + fmt(n(state.params.iCtrl, 0), 0) + ' A / ' + fmt(n(state.params.vMpptMax, 0), 0) + ' V · 逆变器 ' + fmt(n(state.params.pInv, 0), 0) + ' W';
  $$('[data-mode]').forEach(function (b) { var on = b.dataset.mode === state.pshMode; b.setAttribute('aria-pressed', on); b.setAttribute('aria-checked', on); b.tabIndex = on ? 0 : -1; });
  $$('[data-tmode]').forEach(function (b) { var on = b.dataset.tmode === (state.tiltMode === 'winter' ? 'winter' : 'annual'); b.setAttribute('aria-pressed', on); b.setAttribute('aria-checked', on); b.tabIndex = on ? 0 : -1; });
  var sel = $('#citySel');
  if (sel && (sel.options.length <= 1 || sel.dataset.mode !== state.pshMode)) {
    sel.dataset.mode = state.pshMode;
    var annual = state.pshMode === 'annual';
    sel.innerHTML = ((DD.cities && DD.cities.cities) || []).map(function (x) {
      return '<option value="' + esc(x.name) + '">' + esc(x.name) + (annual ? '（年均 ' + fmt(x.weightedAnnual, 2) + ' h）' : '（最不利 ' + fmt(x.worst, 2) + ' h）') + '</option>';
    }).join('');
  }
  if (sel) sel.value = state.city;
}
function renderModule() {
  var sel = $('#modSel');
  if (sel && sel.options.length <= 1) sel.innerHTML = ((DD.panels && DD.panels.items) || []).map(function (x) { return '<option value="' + x.id + '">' + esc(x.name) + '</option>'; }).join('');
  if (sel) sel.value = state.module.id || '';
  ['p', 'voc', 'vmp', 'imp', 'isc', 'betaVoc', 'betaVmp', 'betaIsc'].forEach(function (k) {
    var e = document.getElementById('m_' + k); if (e) e.value = state.module[k];
  });
  var nsEl = document.getElementById('p_nSeries'); if (nsEl) nsEl.value = state.params.nSeries;
  $('#modName').textContent = state.module.name || '自定义组件';
}
/* ---- 结果：关键指标 / 设备卡 / 各表派生量 ---- */
var lastSig = '', lastSizing = null, lastNoAc = null;
function renderResults(R) {
  var sig = [R.kpi.E_ac, R.kpi.P_inst_kW, R.kpi.E_real, R.kpi.CAPEX].join('|');
  var pulse = lastSig && lastSig !== sig; lastSig = sig;
  var k = [['日交流耗电量 E_ac', fmt(R.kpi.E_ac, 3), 'kWh/日'], ['直流侧日需电量 E_dc', fmt(R.kpi.E_dc, 3), 'kWh/日'],
    ['光伏装机容量', fmt(R.kpi.P_inst_kW, 2), 'kWp'], ['组件总块数', fmt(R.kpi.N_mod, 0), '块'],
    ['电池标称容量', fmt(R.kpi.E_real, 2), 'kWh'], ['实际自给天数', fmt(R.kpi.N_real, 2), '天'],
    ['最差月发电裕度', fmt(R.kpi.k_gen, 3), '倍'],
    ['蓄电池充满天数', isFinite(R.batt.t_full) ? fmt(R.batt.t_full, 2) : '不能回充', '天'],
    ['系统总投资', fmt(R.kpi.CAPEX, 0), '¥']];
  $('#kpis').innerHTML = '<div class="hint">汇总看板 · 关键指标</div>' + k.map(function (x) {
    return '<div class="kpi"><span class="lab">' + x[0] + '</span><span class="val num">' + x[1] + '<span class="u"> ' + x[2] + '</span></span></div>';
  }).join('');
  var cards = [];
  cards.push({ ic: 'pv', hd: '光伏阵列', big: fmt(R.pv.P_inst_kW, 2), u: 'kWp',
    cfg: fmt(R.pv.pMod, 0) + ' W × ' + R.pv.Ns + ' 串 × ' + R.pv.Np + ' 并 · 共 ' + R.pv.N_mod + ' 块',
    cls: R.checks.gen.pass ? 'ok' : 'warn', bt: '最差月裕度 ' + fmt(R.pv.k_gen, 2) + ' 倍' });
  cards.push({ ic: 'batt', hd: '储能电池', big: fmt(R.batt.E_real, 2), u: 'kWh',
    cfg: R.batt.N_s + ' 串 × ' + R.batt.N_p + ' 并 · ' + fmt(R.batt.V_mod, 1) + ' V ' + fmt(R.batt.C_real, 0) + ' Ah（设计 ' + fmt(R.batt.C_design, 0) + ' Ah）',
    cls: (R.checks.autonomy.pass && R.checks.recharge.pass) ? 'ok' : 'warn',
    bt: '可用 ' + fmt(R.batt.E_use, 2) + ' kWh · 自给 ' + fmt(R.batt.N_real, 2) + ' 天 · 充满 ' + (isFinite(R.batt.t_full) ? fmt(R.batt.t_full, 1) + ' 天' : '不能回充') });
  cards.push({ ic: 'inv', hd: '逆变器 + 控制器', big: fmt(R.dev.pInv, 0), u: ' W',
    cfg: '持续需求 ' + fmt(R.dev.P_cont, 0) + ' W · 浪涌 ' + fmt(R.dev.P_sur_cap, 0) + ' W · 控制器 ' + R.dev.N_ctrl + ' 台 × ' + fmt(R.dev.iCtrl, 0) + ' A',
    cls: (R.checks.invP.pass && R.checks.invSurge.pass && R.checks.ctrl.pass) ? 'ok' : 'warn', bt: invVLabel() + ' V DC 输入' });
  $('#resCards').innerHTML = cards.map(function (c) {
    return '<div class="res' + (pulse ? ' pulse' : '') + '"><div class="hd">' + ic(c.ic, 's') + '<span>' + c.hd + '</span></div>'
      + '<div class="big num">' + c.big + '<span class="u"> ' + c.u + '</span></div>'
      + '<div class="cfg">' + esc(c.cfg) + '</div>'
      + '<span class="badge ' + c.cls + '">' + esc(c.bt) + '</span></div>';
  }).join('');
  var pd = $('#pvDerived');
  if (pd) pd.innerHTML = '低温 V_oc 单块 ' + fmt(R.pv.Voc_max, 2) + ' V → 最多 ' + R.pv.Ns_max + ' 串；高温 V_mp 单块 '
    + fmt(R.pv.Vmp_min, 2) + ' V → 最少 ' + R.pv.Ns_min + ' 串（窗口' + R.pv.window + '）· 理论需求 ' + fmt(R.pv.P_req, 0)
    + ' Wp → ' + R.pv.Ns + ' 串 × ' + R.pv.Np + ' 并 = ' + fmt(R.pv.P_inst, 0) + ' Wp · 阵列 V_oc ' + fmt(R.pv.V_oc_arr, 1)
    + ' V / V_mp ' + fmt(R.pv.V_mp_arr, 1) + ' V · I_sc ' + fmt(R.pv.I_sc_arr, 1) + ' A / I_mp ' + fmt(R.pv.I_mp_arr, 1) + ' A';
  var bd = $('#battDerived');
  if (bd) bd.innerHTML = '所需标称容量 = E_ac × N_day ÷ (η_inv × η_wire × DOD × η_batt × f_temp) = ' + fmt(R.batt.E_batt, 2)
    + ' kWh（折算 ' + fmt(R.batt.C_req, 0) + ' Ah @ ' + fmt(R.batt.V_sys, 0) + ' V）→ 单模块 ' + fmt(R.batt.E_mod, 2)
    + ' kWh × ' + R.batt.N_total + ' 组 = 实配 ' + fmt(R.batt.E_real, 2) + ' kWh / ' + fmt(R.batt.C_real, 0)
    + ' Ah → 设计容量取整为 ' + fmt(R.batt.C_design, 0) + ' Ah（' + fmt(R.batt.capStep, 0) + ' 的倍数，需 ' + fmt(R.batt.N_p_design, 0) + ' 并）· 交流可用 '
    + fmt(R.batt.E_use, 2) + ' kWh · 充电 ' + fmt(R.batt.rate_chg, 3) + ' C、峰值放电 '
    + fmt(R.batt.rate_dis, 3) + ' C · 阴雨间隔内充满需 ' + (isFinite(R.batt.t_full) ? fmt(R.batt.t_full, 2) + ' 天' : '∞（晴日无回充余量）')
    + '（年均口径 ' + (isFinite(R.batt.t_full_avg) ? fmt(R.batt.t_full_avg, 2) + ' 天' : '不能回充') + '）';
  var dd = $('#devDerived');
  if (dd) dd.innerHTML = '控制器需求 ' + fmt(R.dev.I_req, 1) + ' A（I_sc × ' + fmt(R.dev.k_i, 2) + '）→ ' + R.dev.N_ctrl
    + ' 台 × ' + fmt(R.dev.iCtrl, 0) + ' A · 逆变器持续需求 ' + fmt(R.dev.P_cont, 0) + ' W、浪涌需求 ' + fmt(R.dev.P_surge * 1000, 0)
    + ' W · 交流计算电流 ' + fmt(R.dev.I_ac, 2) + ' A · 直流电缆计算截面 ' + fmt(R.dev.S_dc, 1)
    + ' mm²（ΔU = ' + fmt(R.dev.dU, 2) + ' V）· 汇流 ' + R.dev.N_in + ' 进 1 出 · 直流保护 ' + fmt(R.dev.I_fuse, 0) + ' A';
  renderCapRows(R); renderChecks(R); renderSummary(R); renderBom(R); renderFlow(R);
  if (state.pin) renderCompare(); else if ($('#cmpWrap')) $('#cmpWrap').hidden = true;
}
/* V_sys 可能是出厂电压（25.6/51.2），逆变器要按标称档位说：买的是 24 V 机，不是 26 V 机 */
function invVLabel() {
  var v = n(state.params.vSys, 48);
  var r = (lastSizing && lastSizing.rows.filter(function (x) { return Math.abs(x.vNom - v) < 0.05; })[0]) || null;
  return r ? String(r.vClass) : fmt(v, 1);
}
/* ---- 汇总看板 · 十项设计校核（报告九项 + 阴雨间隔回充） ---- */
var CK_JUMP = { gen: 'p_kMargin', autonomy: 'p_nDay', voc: 'p_vMpptMax', mppt: 'p_vMpptMin',
  recharge: 'p_nGap', ctrl: 'p_iCtrl', invP: 'p_pInv', invSurge: 'p_kInvSurge', charge: 'p_cMod', self: 'p_kGenMin', window: 'p_vMpptMax' };
var CK_DEC = { gen: 3, autonomy: 2, recharge: 2, voc: 1, mppt: 1, ctrl: 1, invP: 0, invSurge: 0, charge: 3, self: 3, window: 0 };
function renderChecks(R) {
  var fails = [], warns = [], pass = 0;
  Object.keys(R.checks).forEach(function (key) {
    var c = R.checks[key], dec = CK_DEC[key] === undefined ? 2 : CK_DEC[key];
    var val = fmt(c.value, dec) + ' ／ 判据 ' + esc(c.rule);
    var o = { title: c.name, val: val, why: c.why, jump: CK_JUMP[key], text: c.text };
    if (!c.pass) { if (R.summary.hard.indexOf(key) >= 0) fails.push(o); else warns.push(o); } else pass++;
  });
  var html = fails.map(function (o) { return checkRow('fail', '×', o); }).join('')
    + warns.map(function (o) { return checkRow('warn', '!', o); }).join('')
    + (pass ? '<div class="passfold">✓ ' + pass + ' 项校核满足</div>' : '');
  (R.errors || []).forEach(function (e) { html += checkRow('fail', '×', { title: '输入无效', val: esc(e), why: '修正后自动重算', jump: null }); });
  (R.warnings || []).forEach(function (e) { html += checkRow('warn', '!', { title: '取值提示', val: esc(e), why: '', jump: null }); });
  $('#checks').innerHTML = html || '<div class="hint">暂无校核结果。</div>';
  var cc = $('#checkCount');
  cc.textContent = fails.length ? fails.length + ' 项不通过' : (warns.length ? warns.length + ' 项需留意' : '全部满足');
  cc.className = 'sp ' + (fails.length ? 'err-line' : 'hint');
  $('#verdict').innerHTML = verdict(R, fails.length, warns.length);
}
function checkRow(cls, mk, o) {
  return '<div class="check ' + cls + '"><span class="mk">' + mk + '</span><span class="tx"><b>' + esc(o.title) + '</b>'
    + '<span class="v">' + o.val + ' → ' + esc(o.text) + '</span>'
    + (o.why ? '<div class="why">依据：' + esc(o.why) + '</div>' : '')
    + (o.jump ? '<button class="jump" data-jump="' + o.jump + '">定位到该参数 →</button>' : '') + '</span></div>';
}
function verdict(R, nf, nw) {
  if (nf) return ic('x', 's') + ' <b style="color:var(--danger)">方案需调整</b> · ' + nf + ' 项电气校核越限，改串数或设备规格';
  if (nw) return ic('warn', 's') + ' <b style="color:var(--warning)">可行但需扩容</b> · ' + nw + ' 项未达判据，其余通过';
  if (!(R.load.E_ac > 0)) return ic('info', 's') + ' 等待输入负载清单';
  var keys = Object.keys(R.checks).filter(function (k) { return k !== 'window'; });
  var na = keys.filter(function (k) { return R.checks[k].text === '不适用'; }).length;
  return ic('check', 's') + ' <b style="color:var(--success)">' + (keys.length - na) + ' 项校核全部满足'
    + (na ? '</b> · 另 ' + na + ' 项不适用（阴雨天间隔天数填 0）' : '</b>') + ' · 可出设备清单';
}

/* ---- 汇总对照：把 02~07 表的计算过程逐行摊开（表 / 项目 / 符号 / 数值 / 单位 / 公式依据） ---- */
function traceRows(R) {
  var o = [], Ld = R.load, Rs = R.res, P = R.pv, B = R.batt, V = R.dev, C = R.cost;
  function row(g, name, sym, val, unit, f) { o.push({ g: g, name: name, sym: sym, val: val, unit: unit, f: f }); }
  row('02_负荷分析', '设备日耗电量合计', 'ΣH', fmt(R.sumWh, 0), 'Wh/日', 'F-01 Σ(功率×数量×时长×同时系数)');
  row('02_负荷分析', '装机功率合计', 'ΣI', fmt(R.sumWp, 0), 'W', 'Σ(单台功率 × 数量)');
  row('01_输入参数', '项目名称', '—', (state.proj && state.proj.name) || '—', '—', '手填，计算书抬头（报告 01 表 B5）');
  row('01_输入参数', '项目地点', '—', (state.proj && state.proj.place) || '—', '—', '手填，含城市名时联动辐照（报告 01 表 B6）');
  row('01_输入参数', '编制日期', '—', (state.proj && state.proj.date) || todayStr(), '—', '默认系统当天，可改（报告 01 表 B7）');
  row('01_输入参数', '系统直流电压', 'V_sys', fmt(n(state.params.vSys, 0), 0) + ' / 交流 ' + fmt(n(state.params.vAc, 0), 0) + ' V ' + fmt(n(state.params.freq, 50), 0) + ' Hz', 'V', '引用 01 表 C8/C9/C10');
  row('02_负荷分析', '供电制式', 'kind', ({ ac: '全交流（同报告）', dc: '全直流直供', mixed: '交直混合', none: '无负荷' })[Ld.kind], '—', '逐行「电压 + AC/DC」汇总');
  row('02_负荷分析', '交流侧日耗电量', 'E_ac', fmt(Ld.E_ac, 3), 'kWh/日', 'ΣH(AC 行) ÷ 1000');
  row('02_负荷分析', '直流侧日耗电量', 'E_dcL', fmt(Ld.E_dcLoad, 3), 'kWh/日', 'ΣH(DC 行) ÷ 1000');
  row('02_负荷分析', '负荷总日耗电量', 'E_total', fmt(Ld.E_total, 3), 'kWh/日', 'ΣH ÷ 1000');
  row('02_负荷分析', '系统同时系数', 'k_sim', fmt(Ld.kSim, 2), '—', '引用 01 输入参数');
  row('02_负荷分析', '逆变器效率', 'η_inv', fmt(Ld.etaInv, 2), '—', '引用 01 输入参数');
  row('02_负荷分析', '线损及配电效率', 'η_wire', fmt(Ld.etaWire, 2), '—', '引用 01 输入参数');
  row('02_负荷分析', '峰值负载功率', 'P_peak', fmt(Ld.P_peak, 3), 'kW', 'F-02 Σ装机 × k_sim ÷ 1000');
  row('02_负荷分析', '启动浪涌功率', 'P_surge', fmt(Ld.P_surge, 3), 'kW', 'P_peak × 启动浪涌倍数');
  row('02_负荷分析', '设计裕量系数', 'k_margin', fmt(Ld.kMargin, 2), '—', '引用 01 输入参数');
  row('02_负荷分析', '电池端口需日电量', 'E_need', fmt(Ld.E_needDay, 3), 'kWh/日', 'E_ac ÷ (η_inv × η_wire) + E_dcL ÷ η_wire');
  row('02_负荷分析', '直流侧日需电量', 'E_dc', fmt(Ld.E_dc, 3), 'kWh/日', 'F-03 E_need × k_margin（全交流时即 E_ac ÷ (η_inv × η_wire) × k_margin）');
  row('02_负荷分析', '日均负载功率', 'P_avg', fmt(Ld.P_avg, 3), 'kW', 'E_ac ÷ 24 h');
  row('03_辐照资源', '年日均水平面辐照', 'GHI_avg', fmt(Rs.GHI_avg, 3), 'kWh/m²/日', 'AVERAGE(12 个月日均辐照)');
  row('03_辐照资源', '最差月修正后 PSH', 'PSH_min', fmt(Rs.PSH_min, 3), 'h', 'F-05 MIN(PSH × 倾角修正系数)');
  row('03_辐照资源', '最好月修正后 PSH', 'PSH_max', fmt(Rs.PSH_max, 3), 'h', '用于弃电 / 控制器限流校核');
  row('03_辐照资源', '年均修正后 PSH', 'PSH_avg', fmt(Rs.PSH_avg, 3), 'h', '用于年均发电量估算');
  row('03_辐照资源', '年水平面总辐照', 'GHI_year', fmt(Rs.GHI_year, 1), 'kWh/m²', 'Σ(月日均辐照 × 月天数)');
  row('03_辐照资源', '设计采用 PSH', 'PSH_d', fmt(Rs.PSH_d, 3), 'h', Rs.mode === 'annual' ? '口径切换：取年均修正后 PSH' : '保守取最差月修正后 PSH');
  row('04_光伏阵列', '组件标称功率', 'Pmax', fmt(P.pMod, 0), 'W', '组件 datasheet');
  row('04_光伏阵列', '极端最低环境温度', 'T_min', fmt(P.tMin, 1), '℃', '最低温决定最高开路电压');
  row('04_光伏阵列', '组件最高工作温度', 'T_cell', fmt(P.T_cell, 1), '℃', '极端最高温 + NOCT 温升');
  row('04_光伏阵列', '低温修正开路电压', 'Voc_max', fmt(P.Voc_max, 3), 'V', 'F-06 Voc × [1 + βVoc × (T_min − 25)]');
  row('04_光伏阵列', '高温修正工作电压', 'Vmp_min', fmt(P.Vmp_min, 3), 'V', 'F-07 Vmp × [1 + βVmp × (T_cell − 25)]');
  row('04_光伏阵列', '高温修正短路电流', 'Isc_max', fmt(P.Isc_max, 3), 'A', 'Isc × [1 + βIsc × (T_cell − 25)]');
  row('04_光伏阵列', 'MPPT 电压窗口', 'V_up / V_low', fmt(P.vMpptMax, 0) + ' / ' + fmt(P.vMpptMin, 0), 'V', '控制器最高输入 / 满功率跟踪下限');
  row('04_光伏阵列', '最大串联数', 'Ns_max', String(P.Ns_max), '块/串', 'F-08 INT(V_up ÷ Voc_max)');
  row('04_光伏阵列', '最小串联数', 'Ns_min', String(P.Ns_min), '块/串', 'F-08 ROUNDUP(V_low ÷ Vmp_min)');
  row('04_光伏阵列', '电压窗口可行性', '—', P.window, '—', '最大串联数须 ≥ 最小串联数');
  row('04_光伏阵列', '选定串联数', 'Ns', String(P.Ns), '块/串', n(state.params.nSeries, 0) > 0 ? '人工指定' : '取 Ns_max 以降低线损');
  row('04_光伏阵列', '单串 STC 功率', 'P_str', fmt(P.P_str, 0), 'W', 'Ns × Pmax');
  row('04_光伏阵列', '发电系统综合系数', 'η_sys', fmt(P.eta_sys, 4), '—', 'F-09 灰尘失配 × 温度弱光 × MPPT × 直流线损 × 充电效率');
  row('04_光伏阵列', '理论所需阵列功率', 'P_req', fmt(P.P_req, 0), 'Wp', 'F-10 E_dc × 1000 ÷ (PSH_d × η_sys)');
  row('04_光伏阵列', '所需并联串数', 'Np', String(P.Np), '串', 'F-11 ROUNDUP(P_req ÷ P_str)');
  row('04_光伏阵列', '组件总块数', 'N_mod', String(P.N_mod), '块', 'Ns × Np');
  row('04_光伏阵列', '实际装机容量', 'P_inst', fmt(P.P_inst, 0) + ' / ' + fmt(P.P_inst_kW, 2), 'Wp / kWp', 'N_mod × Pmax');
  row('04_光伏阵列', '阵列低温开路电压', 'V_oc_arr', fmt(P.V_oc_arr, 2), 'V', 'Ns × Voc_max，须 ≤ 控制器耐压');
  row('04_光伏阵列', '阵列高温工作电压', 'V_mp_arr', fmt(P.V_mp_arr, 2), 'V', 'Ns × Vmp_min，须 ≥ MPPT 下限');
  row('04_光伏阵列', '阵列短路电流', 'I_sc_arr', fmt(P.I_sc_arr, 2), 'A', 'Np × Isc_max，控制器选型依据');
  row('04_光伏阵列', '阵列最大功率电流', 'I_mp_arr', fmt(P.I_mp_arr, 2), 'A', 'Np × Imp');
  row('04_光伏阵列', '最差月日发电量', 'E_gen', fmt(P.E_gen, 3), 'kWh/日', 'P_inst × PSH_d × η_sys ÷ 1000');
  row('04_光伏阵列', '最差月发电裕度', 'k_gen', fmt(P.k_gen, 3), '—', 'F-12 E_gen ÷ E_dc，应 ≥ ' + fmt(n(state.params.kGenMin, 1), 2) + ' → ' + P.k_gen_text);
  row('05_储能电池', '设计自给天数', 'N_day', fmt(B.N_day, 1), '天', '引用 01 输入参数');
  row('05_储能电池', '允许放电深度', 'DOD', fmt(B.DOD, 2), '—', '引用 01 输入参数');
  row('05_储能电池', '电池放电效率 / 低温修正', 'η_batt / f_temp', fmt(B.eta_batt, 2) + ' / ' + fmt(B.f_temp, 2), '—', '引用 01 输入参数');
  row('05_储能电池', '所需电池标称容量', 'E_batt', fmt(B.E_batt, 2), 'kWh', 'F-13 E_ac × N_day ÷ (η_inv × η_wire × DOD × η_batt × f_temp)');
  row('05_储能电池', '折算所需容量', 'C_req', fmt(B.C_req, 0), 'Ah', 'E_batt × 1000 ÷ V_sys');
  row('05_储能电池', '单模块标称能量', 'E_mod', fmt(B.E_mod, 2), 'kWh', 'V_mod × C_mod ÷ 1000');
  row('05_储能电池', '模块串 / 并联数', 'N_s / N_p', B.N_s + ' / ' + B.N_p, '组', 'F-14 ROUNDUP(V_sys ÷ V_mod) / ROUNDUP(E_batt ÷ E_mod)');
  row('05_储能电池', '电池模块总数', 'N_total', String(B.N_total), '组', 'N_s × N_p');
  row('05_储能电池', '实际标称容量', 'E_real', fmt(B.E_real, 2), 'kWh', 'N_total × E_mod');
  row('05_储能电池', '实际系统容量', 'C_real', fmt(B.C_real, 0), 'Ah', 'N_p × C_mod');
  row('05_储能电池', '电池组计算容量', 'C_calc', fmt(B.C_calc, 1), 'Ah', '= D18 折算所需容量 = E_batt × 1000 ÷ V_sys');
  row('05_储能电池', '电池组设计容量', 'C_design', fmt(B.C_design, 0), 'Ah', 'C_calc 向上取整到 ' + fmt(B.capStep, 0) + ' 的倍数（下单建议）');
  row('05_储能电池', '按设计容量模组并数', 'N_p\'', fmt(B.N_p_design, 0), '组', 'ROUNDUP(C_design ÷ 单模组 ' + fmt(B.C_mod, 0) + ' Ah) → ' + B.design_note);
  row('05_储能电池', '实际交流可用容量', 'E_use', fmt(B.E_use, 2), 'kWh', 'E_real × DOD × η_batt × f_temp × η_inv × η_wire');
  row('05_储能电池', '实际自给天数', 'N_real', fmt(B.N_real, 2), '天', 'F-15 E_use ÷ E_ac → ' + B.N_real_text);
  row('05_储能电池', '阴雨天间隔天数', 'D_gap', fmt(B.N_gap, 1), '天', '引用 01 输入参数；两段阴雨之间的晴期（手册 §3.9，非报告口径）');
  row('05_储能电池', '阴雨期电池放出 / 需回灌', 'E_draw / E_re', fmt(B.E_draw, 2) + ' / ' + fmt(B.E_re, 2), 'kWh', 'E_draw = E_needDay × N_day；E_re = E_draw ÷ (η_batt × f_temp)');
  row('05_储能电池', '晴日净余可充能量', 'ΔE', fmt(B.dE_worst, 3) + ' / ' + fmt(B.dE_avg, 3), 'kWh/日', 'E_gen − E_dc（最差月 / 年均口径）');
  row('05_储能电池', '蓄电池充满天数', 't_full', fmt(B.t_full, 2) + ' / ' + fmt(B.t_full_avg, 2), '天', 'E_re ÷ ΔE（最差月 / 年均）→ 与间隔 ' + fmt(B.N_gap, 0) + ' 天比：' + B.t_full_text + '。' + B.recharge_note);
  row('05_储能电池', '持续 / 峰值放电电流', 'I_dis / I_pk', fmt(B.I_dis, 1) + ' / ' + fmt(B.I_pk, 1), 'A', 'E_ac×1000÷24÷V_sys÷η_inv / P_peak×1000÷V_sys÷η_inv');
  row('05_储能电池', '最大充电电流', 'I_chg', fmt(B.I_chg, 1), 'A', '引用 04 阵列 I_mp_arr');
  row('05_储能电池', '充电 / 放电倍率', 'rate', fmt(B.rate_chg, 3) + ' / ' + fmt(B.rate_dis, 3), 'C', 'I ÷ C_real → ' + B.rate_chg_text + ' / ' + B.rate_dis_text);
  row('06_设备选型', '控制器需求电流', 'I_req', fmt(V.I_req, 1), 'A', 'F-16 I_sc_arr × ' + fmt(V.k_i, 2));
  row('06_设备选型', '控制器台数', 'N_ctrl', String(V.N_ctrl), '台', 'F-16 ROUNDUP(I_req ÷ ' + fmt(V.iCtrl, 0) + ') → 可承载 ' + fmt(V.ctrl_cap, 0) + ' A');
  row('06_设备选型', '控制器电压 / 电流校核', '—', V.ctrl_v_text + ' / ' + V.ctrl_i_text, '—', 'V_oc_arr ≤ ' + fmt(P.vMpptMax, 0) + ' V；N_ctrl × I_ctrl ≥ I_req');
  row('06_设备选型', '逆变器所需持续输出', 'P_cont', fmt(V.P_cont, 0), 'W', 'F-17 交流侧峰值 × 1000 × ' + fmt(V.k_p, 2) + (V.hasAc ? '' : '（无交流负荷，不适用）'));
  row('06_设备选型', '逆变器浪涌能力', 'P_sur_cap', fmt(V.P_sur_cap, 0), 'W', 'F-17 P_inv × ' + fmt(V.kInvSurge, 2) + ' → 校核 ' + V.inv_p_text + ' / ' + V.inv_s_text);
  row('06_设备选型', '交流侧计算电流', 'I_ac', fmt(V.I_ac, 2), 'A', '交流侧峰值 × 1000 ÷ (V_ac × cosφ)' + (V.hasAc ? '' : '（全直流不适用）'));
  row('06_设备选型', '直流侧允许压降', 'ΔU', fmt(V.dU, 2), 'V', 'V_sys × δ(' + fmt(V.delta, 3) + ')');
  row('06_设备选型', '直流电缆计算截面', 'S_dc', fmt(V.S_dc, 1), 'mm²', 'F-18 2·L·I_mp ÷ (κ·ΔU)，向上取标准规格');
  row('06_设备选型', '直流保护额定 / 汇流回路', 'I_fuse / N_in', fmt(V.I_fuse, 0) + ' A / ' + V.N_in + ' 路', '—', '≥ I_sc × k_i；按并联串数选 N 进 1 出');
  row('07_成本与BOM', '系统总投资', 'CAPEX', fmt(C.CAPEX, 0), '¥', 'Σ(数量 × 单价)');
  row('07_成本与BOM', '单位装机造价', 'c_pv', fmt(C.c_pv, 2), '¥/Wp', 'CAPEX ÷ P_inst');
  row('07_成本与BOM', '单位储能造价', 'c_bat', fmt(C.c_bat, 0), '¥/kWh', 'CAPEX ÷ E_real');
  row('07_成本与BOM', '全年理论发电量', 'E_year', fmt(C.E_year, 1), 'kWh', 'Σ 月度校核表');
  row('07_成本与BOM', '全年负荷需电量', 'E_load', fmt(C.E_load, 1), 'kWh', 'E_dc × 365');
  row('07_成本与BOM', '全年发电自给率', 'k_year', fmt(C.k_year, 3), '—', 'F-19 E_year ÷ E_load ≥ 1.00 → ' + R.checks.self.text);
  return o;
}
function renderSummary(R) {
  var rows = traceRows(R), last = '', html = '';
  rows.forEach(function (r) {
    if (r.g !== last) { last = r.g; html += '<tr class="grp"><td colspan="6">' + r.g + '</td></tr>'; }
    html += '<tr><td class="n">' + r.g.slice(0, 2) + '</td><td>' + esc(r.name) + '</td><td class="n">' + esc(r.sym)
      + '</td><td class="v">' + esc(r.val) + '</td><td class="u">' + esc(r.unit) + '</td><td class="n">' + esc(r.f) + '</td></tr>';
  });
  $('#sumTable').innerHTML = '<thead><tr><th>表</th><th>计算项</th><th>符号</th><th class="v">数值</th><th>单位</th><th>公式逻辑 / 依据</th></tr></thead><tbody>' + html + '</tbody>';
}
/* ---- 07 · BOM 与造价 ---- */
/* BOM 出图选择：勾选决定打印是否输出该行；打印合计只统计勾选行 */
function bomPickSum(items) { var t = 0; items.forEach(function (x) { if (state.bomPick[x.key]) t += (x.amt || 0); }); return t; }
function bomPickCount(items) { return items.filter(function (x) { return state.bomPick[x.key]; }).length; }
function syncBomPick(items) {
  var trs = $$('#bomBody tr');
  for (var i = 0; i < trs.length; i++) {
    var on = !!(items[i] && state.bomPick[items[i].key]);
    if (trs[i].classList) trs[i].classList.toggle('picked', on);
    var cb = trs[i].querySelector('[data-bpick]'); if (cb) cb.checked = on;
  }
  var ps = document.getElementById('bomPrintSum'); if (ps) ps.textContent = fmt(bomPickSum(items), 0);
  var pc = document.getElementById('bomPickCount');
  var n = bomPickCount(items);
  if (pc) pc.textContent = '已选 ' + n + ' / ' + items.length + (n ? '' : '（未勾选 → 打印不含材料行）');
}
function renderBom(R) {
  var items = R.cost.items;
  if (!state.bomPick) { state.bomPick = {}; items.forEach(function (x) { state.bomPick[x.key] = true; }); }
  items.forEach(function (x) { if (state.bomPick[x.key] === undefined) state.bomPick[x.key] = true; });   // 新行默认勾选
  var body = items.map(function (x, i) {
    var qtyCell = x.auto
      ? '<td class="r derived num">' + fmt(x.qty, 0) + '</td>'
      : '<td class="r"><input class="num" data-q="' + x.key + '" inputmode="decimal" value="' + esc(x.qty) + '" aria-label="' + esc(x.name) + ' 数量"></td>';
    return '<tr><td class="col-i"><label class="bpick"><input type="checkbox" data-bpick="' + x.key + '" aria-label="勾选 ' + esc(x.name) + ' 用于打印"></label>' + (i + 1) + '</td><td>' + esc(x.cat) + '</td><td>' + esc(x.name) + '</td>'
      + '<td>' + esc(x.spec) + '</td>' + qtyCell + '<td>' + esc(x.unit) + '</td>'
      + '<td class="r"><input class="num" data-c="' + x.key + '" inputmode="decimal" value="' + esc(x.price) + '" aria-label="' + esc(x.name) + ' 单价"></td>'
      + '<td class="r derived num">' + fmt(x.amt, 0) + '</td><td class="r derived num">' + (isFinite(x.ratio) ? fmt(x.ratio * 100, 1) + '%' : '—') + '</td></tr>';
  }).join('');
  if (needDraw('bom', '#bomBody', items.length)) {
    $('#bomBody').innerHTML = body;
    markDrawn('bom');
  } else {
    var trs = $$('#bomBody tr');
    for (var i = 0; i < trs.length; i++) {
      var it = items[i]; if (!it) continue; var cs = trs[i].children;
      if (it.auto && cs[4]) cs[4].textContent = fmt(it.qty, 0);
      if (cs[7]) cs[7].textContent = fmt(it.amt, 0);
      if (cs[8]) cs[8].textContent = isFinite(it.ratio) ? fmt(it.ratio * 100, 1) + '%' : '—';
    }
  }
  $('#bomTot').innerHTML = '<td class="col-i"></td><td colspan="5">合计<span class="only-print">（仅勾选行）</span></td><td class="r num">—</td>'
    + '<td class="r num"><span class="print-off">' + fmt(R.cost.CAPEX, 0) + '</span><span class="only-print" id="bomPrintSum">' + fmt(bomPickSum(items), 0) + '</span></td>'
    + '<td class="r num">100%</td>';
  var bar = $('#bomPickBar');
  if (bar) bar.innerHTML = '<span class="hint">勾选决定是否进打印稿；打印合计只累加勾选行</span>'
    + '<button class="btn sm" type="button" data-bpall="1">全选</button>'
    + '<button class="btn sm" type="button" data-bpnone="1">清空</button>'
    + '<span class="hint" id="bomPickCount"></span>';
  syncBomPick(items);
  var cm = $('#costMeta');
  if (cm) cm.textContent = items.length + ' 行 · 总投资 ' + fmt(R.cost.CAPEX, 0) + ' ¥';
  var rows = [['单位装机造价', fmt(R.cost.c_pv, 2), '¥/Wp'], ['单位储能造价', fmt(R.cost.c_bat, 0), '¥/kWh'],
    ['全年理论发电量', fmt(R.cost.E_year, 1), 'kWh'], ['全年负荷需电量', fmt(R.cost.E_load, 1), 'kWh'],
    ['全年发电自给率', fmt(R.cost.k_year, 3), '—']];
  $('#costBox').innerHTML = '<div class="hint">数量列带「=」的行由组件块数 / 电池模块数 / 控制器台数 / 电缆长度回填；单价可直接改。</div>'
    + rows.map(function (x) { return '<div class="kpi"><span class="lab">' + x[0] + '</span><span class="val num">' + x[1]
      + '<span class="u"> ' + x[2] + '</span></span></div>'; }).join('');
}

/* ---- 电池电压平台选型卡（读 R.sizing 的 Wh / W 口径） ---- */
function renderBattSizing(R) {
  var box = $('#battSizing'); if (!box) return;
  if (!(R.batt.E_batt > 0)) {
    lastSizing = null;
    var b0 = $('#battSum'); if (b0) b0.textContent = '等待负载清单';
    box.innerHTML = '<div class="empty">填好负载与设计自给天数后，这里按各电压平台给出电池容量与可下单的成品配置。</div>';
    return;
  }
  var chem = String(state.params.battChem || 'LiFePO4');
  var out = window.PVCalc.batterySizing(R.sizing, {
    platforms: (DD.defaults && DD.defaults.battPlatforms) || [], batteries: (DD.batteries && DD.batteries.items) || [],
    chem: chem, etaInv: n(state.params.etaInv, .92), cCell: n(state.params.cMod, 100) });
  lastSizing = out;
  var bs = $('#battSum');
  if (bs) bs.textContent = (CN[chem] || chem) + ' · 需 ' + fmt(out.rows[0].E_req, 0) + ' Wh' + (out.recommend ? ' · 建议 ' + out.recommend.vClass + ' V' : '');
  if (!out.rows.length) { box.innerHTML = '<div class="hint">' + esc(out.note || '无电压平台数据') + '</div>'; return; }
  var rec = out.recommend, mk = { ok: '✓', warn: '!', over: '×' }, cl = { ok: 'pass', warn: 'warn', over: 'fail' };
  if (!state.battPick) {
    state.battPick = {};
    /* 默认勾「与当前方案一致」的那一档：优先匹配 V_sys / vMod，其次才是电流建议档 */
    var vs = n(state.params.vSys, 0), vm = n(state.params.vMod, 0);
    var same = out.rows.filter(function (r) { return r.vClass === vs || Math.abs(r.vNom - vs) < 0.05 || (vm && Math.abs(r.vNom - vm) < 0.05); })[0]
      || (rec ? rec : null);
    if (same) state.battPick[same.vClass] = true;
  }
  var pickedN = out.rows.filter(function (r) { return state.battPick[r.vClass]; }).length;
  box.className = 'vstack';
  var bar = '<div class="top-tools no-print"><span class="hint">勾选要出图的方案，打印 / 报价单只输出打勾的档位</span>'
    + '<button class="btn sm" type="button" data-pickall="1">全选</button>'
    + '<button class="btn sm" type="button" data-picksel="1">' + (rec ? '只留 ' + rec.vClass + ' V' : '清空') + '</button>'
    + '<span class="hint">已选 ' + pickedN + ' / ' + out.rows.length + (pickedN ? '' : '（未勾选 → 打印不含本表）') + '</span></div>';
  box.innerHTML = bar + out.rows.map(function (r) {
    var isRec = rec && r.vClass === rec.vClass;
    var on = !!state.battPick[r.vClass];
    var head = r.vClass + ' V 平台 · 出厂 ' + fmt(r.vNom, 1) + ' V · ' + r.cells + ' S'
      + (r.how === '模组串联' ? '（' + r.series + ' × ' + fmt(r.unitV, 1) + ' V 模组）' : '') + (isRec ? ' · 建议' : '');
    var cfg = (r.series > 1 ? r.series + ' 串×' + r.packs + ' 并（' + r.units + ' 台） ' : r.packs + ' 台 ') + r.packName + ' ＝ '
      + fmt(r.ahReal, 0) + ' Ah / ' + fmt(r.kwhReal, 2) + ' kWh';
    var diff = r.ahAtNominal > r.ahNeed ? Math.round((r.ahAtNominal - r.ahNeed) / r.ahAtNominal * 100) : 0;
    var cap = '计算容量 ' + fmt(r.ahNeed, 0) + ' Ah / ' + fmt(r.kwhNeed, 2) + ' kWh'
      + (diff > 0 ? '（同能量按标称 ' + r.vClass + ' V 要 ' + fmt(r.ahAtNominal, 0) + ' Ah，虚高 ' + diff + '%）' : '（出厂电压即标称 ' + r.vClass + ' V）');
    return '<div class="check ' + cl[r.verdict] + (on ? ' picked' : '') + '">'
      + '<label class="pick"><input type="checkbox" data-pick="' + r.vClass + '"' + (on ? ' checked' : '') + ' aria-label="勾选 ' + r.vClass + ' V 平台用于打印"></label>'
      + '<span class="mk">' + mk[r.verdict] + '</span><span class="tx"><b>' + esc(head) + '</b>'
      + '<div class="v">' + esc(cap) + '</div>'
      + '<div class="v">→ ' + esc(cfg) + ' · 峰值 ' + fmt(r.iPeak, 1) + ' A（建议 ≤' + fmt(r.iMax, 0) + ' A）</div>'
      + (r.reason ? '<div class="why">' + esc(r.reason) + '</div>' : '')
      + '<button class="jump" type="button" data-plat="' + r.vClass + '">按此平台改参数 →</button></span></div>';
  }).join('')
    + (pickedN ? '' : '<p class="hint only-print">未勾选任何平台方案，本表在打印稿中不输出内容。</p>')
    + '<p class="hint">报告按「电池模块电压 × 模块容量」配置整组模组（05 表 D13/D14）；本卡把同一需求能量拆到各电压平台的出厂档位上，'
    + '用于核对能否买到成品、并联是否超过 4 路。点「按此平台」把标称档写进 V_sys、出厂档写进 vMod、容量写进 cMod 后主结果同步。'
    + '<button class="jump" type="button" data-jump="p_battChem">改电池体系 →</button></p>';
}
/* 电池组容量三档：计算容量 → 设计容量（圆整）→ 实配容量（模组并数决定） */
function renderCapRows(R) {
  var el = $('#capRows'); if (!el) return;
  var B = R.batt, gap = isFinite(B.C_real) && isFinite(B.C_design) && B.C_real < B.C_design;
  var cell = function (lab, val, unit, sub2, cls) {
    return '<div' + (cls ? ' class="' + cls + '"' : '') + '><span class="lab">' + lab + '</span>'
      + '<span class="val">' + val + '<span class="u"> ' + unit + '</span></span>'
      + (sub2 ? '<span class="sub">' + sub2 + '</span>' : '') + '</div>';
  };
  el.innerHTML = cell('电池组计算容量', fmt(B.C_calc, 1), 'Ah', 'E_batt×1000 ÷ V_sys（报告 05 D18）')
    + cell('电池组设计容量', fmt(B.C_design, 0), 'Ah', '向上取整到 ' + fmt(B.capStep, 0) + ' 的倍数 · ≈ ' + fmt(B.E_design, 2) + ' kWh@' + fmt(B.V_mod, 1) + ' V')
    + cell('实配容量', fmt(B.C_real, 0), 'Ah', B.N_s + ' 串 × ' + B.N_p + ' 并 × ' + fmt(B.C_mod, 0) + ' Ah = ' + fmt(B.E_real, 2) + ' kWh', gap ? 'warn' : '')
    + cell('按设计容量需模组并数', isFinite(B.N_p_design) ? fmt(B.N_p_design, 0) : '—', '并', B.design_note);
}
function renderProjLine() {
  var el = $('#projLine'); if (!el) return;
  var p = state.proj || {};
  el.innerHTML = '计算书抬头：<b>' + esc(p.name || '未命名项目') + '</b> · 地点：' + esc(p.place || '—') + ' · 编制日期：' + esc(p.date || todayStr());
  var ae = document.activeElement;
  ['projName', 'projPlace', 'projDate'].forEach(function (id) {
    var e = document.getElementById(id);
    if (!e || e === ae) return;   // 正在编辑的格不回填，避免打断输入
    e.value = id === 'projName' ? (p.name || '') : id === 'projPlace' ? (p.place || '') : (p.date || todayStr());
  });
}
function renderFlow(R) { $('#flow').innerHTML = PVChart.flow(R, state); }
function renderCompare() {
  var A = state.pin, B = window.PVCalc.compute(input());
  function txtOf(S) { return S.summary.hard.length ? S.summary.hard.length + ' 项越限' : (S.summary.advisory.length ? S.summary.advisory.length + ' 项需留意' : '全部满足'); }
  var rows = [['光伏装机', fmt(A.pv.P_inst_kW, 2) + ' kWp · ' + A.summary.pvConfig, fmt(B.pv.P_inst_kW, 2) + ' kWp · ' + B.summary.pvConfig],
    ['储能容量', fmt(A.batt.E_real, 2) + ' kWh · ' + A.summary.battConfig, fmt(B.batt.E_real, 2) + ' kWh · ' + B.summary.battConfig],
    ['最差月发电裕度', fmt(A.pv.k_gen, 3), fmt(B.pv.k_gen, 3)],
    ['实际自给天数', fmt(A.batt.N_real, 2) + ' 天', fmt(B.batt.N_real, 2) + ' 天'],
    ['设备配置', '控制器 ' + A.dev.N_ctrl + ' 台 · 逆变器 ' + fmt(A.dev.pInv, 0) + ' W', '控制器 ' + B.dev.N_ctrl + ' 台 · 逆变器 ' + fmt(B.dev.pInv, 0) + ' W'],
    ['系统总投资', fmt(A.cost.CAPEX, 0) + ' ¥', fmt(B.cost.CAPEX, 0) + ' ¥'],
    ['校核', txtOf(A), txtOf(B)]];
  $('#cmp').innerHTML = '<table class="sum"><thead><tr><th>项目</th><th class="v">方案 A（已钉）</th><th class="v">当前方案 B</th></tr></thead><tbody>'
    + rows.map(function (r) { return '<tr><td>' + esc(r[0]) + '</td><td class="v">' + esc(r[1]) + '</td><td class="v">' + esc(r[2]) + '</td></tr>'; }).join('') + '</tbody></table>';
  $('#cmpWrap').hidden = false;
}
function recompute() {
  var R = window.PVCalc.compute(input());
  window.__R = R;
  /* 交/直流制式集合变了才重排参数区：隐藏或恢复交流侧参数 */
  var noAc = R.load.kind === 'dc';
  if (noAc !== lastNoAc) { lastNoAc = noAc; renderParams(); }
  renderBattSizing(R); renderRes(R); renderLoads(R); renderResults(R);
  $('#chart').innerHTML = PVChart.monthly(R);
  $('#ruler').innerHTML = PVChart.ruler(R, state);
  var ms = $('#monthSum');
  if (ms) ms.textContent = '全年发电 ' + fmt(R.monthly.year.gen, 0) + ' kWh · 自给率 ' + fmt(R.monthly.year.ratio, 2);
  PVChart.bindTips();
  save();
}
function renderAll() { invalidateTables(); lastNoAc = null; renderParams(); renderModule(); renderProjLine(); recompute(); }
function save() { if (!window.__canStore) return; try { localStorage.setItem(LS, JSON.stringify(state)); } catch (e) {} }
function p_probe() {
  var ok = false;
  try { localStorage.setItem('__pv_probe', '1'); ok = localStorage.getItem('__pv_probe') === '1'; localStorage.removeItem('__pv_probe'); } catch (e) { ok = false; }
  window.__canStore = ok;
  var note = document.getElementById('storeNote');
  if (!ok && note) {
    note.hidden = false;
    note.textContent = '提示：当前打开方式禁止浏览器本地存储（多见于以管理员/受限配置打开的 file:// 页面）——刷新会回到默认参数。请用「分享」（参数在链接里）或「导出 JSON」留存方案。';
  }
}
function load() {
  try {
    var h = decodeURIComponent(location.hash.replace(/^#/, ''));
    if (h.indexOf('s=') === 0) { var j = JSON.parse(decodeURIComponent(escape(atob(h.slice(2))))); if (j && j.params && j.loads) return j; }
    var t = localStorage.getItem(LS); return t ? JSON.parse(t) : null;
  } catch (e) { return null; }
}
/* 反馈改走 Lucian 交互层（#435 叠放反馈条，带分级）；该层缺席时退回原来的单条气泡 */
function flash(t, tone) {
  if (window.LucianUI && LucianUI.toast) { LucianUI.toast(t, tone || 'info'); return; }
  var e = $('#toast'); e.textContent = t; e.className = 'tip on'; e.style.left = '50%'; e.style.top = '78px'; e.style.transform = 'translateX(-50%)'; setTimeout(function () { e.className = 'tip'; }, 1700);
}
function copyText(t) {
  if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(t);
  return new Promise(function (res, rej) {
    var a = document.createElement('textarea');
    a.value = t; a.setAttribute('readonly', ''); a.style.position = 'fixed'; a.style.left = '-9999px';
    document.body.appendChild(a); a.select();
    var okc = false; try { okc = document.execCommand('copy'); } catch (e) { okc = false; }
    a.remove(); okc ? res(true) : rej(new Error('copy-unsupported'));
  });
}
function shareLink() {
  var payload = { city: state.city, pshMode: state.pshMode, preset: state.preset, params: state.params, module: state.module, loads: state.loads, res: state.res, bom: state.bom, bomQty: state.bomQty, proj: state.proj, battPick: state.battPick, bomPick: state.bomPick };
  var h = '#' + encodeURIComponent('s=' + btoa(unescape(encodeURIComponent(JSON.stringify(payload)))));
  var url = location.href.split('#')[0] + h;
  location.hash = h;
  copyText(url).then(function () { flash('分享链接已复制到剪贴板'); }, function () { flash('复制失败：链接已写入地址栏，请从地址栏复制', 'error'); });
}
function bad(t) {
  var v = t.value;
  if (t.type === 'checkbox' || t.tagName === 'SELECT') { t.setAttribute('aria-invalid', 'false'); return; }
  var lo = t.getAttribute ? t.getAttribute('min') : null, hi = t.getAttribute ? t.getAttribute('max') : null;
  /* 只校验数值格（.num）与带上下限的控件：负载名等自由文本、下拉不参与 */
  if (!t.classList.contains('num') && lo === null && hi === null) { t.setAttribute('aria-invalid', 'false'); return; }
  var ok = (v === '') || isFinite(parseFloat(v));
  if (ok && lo !== null) ok = parseFloat(v) >= parseFloat(lo);
  if (ok && hi !== null) ok = parseFloat(v) <= parseFloat(hi);
  t.setAttribute('aria-invalid', ok ? 'false' : 'true');
}
function addDevice(id) {
  var d = ((DD.devices && DD.devices.items) || []).filter(function (x) { return x.id === id; })[0]; if (!d) return;
  var isAc = !!d.ac;
  state.loads.push({ name: d.name, cat: d.cat || '', qty: 1, watt: d.watt, hours: d.hours, sim: n(d.sim, 1),
    ac: isAc, volt: n(d.volt, isAc ? n(state.params.vAc, 220) : n(state.params.vSys, 48)), note: d.note || '' });
  bump('load'); recompute();
}
function navGrid(e) {
  if (['ArrowUp', 'ArrowDown'].indexOf(e.key) < 0) return;
  var t = e.target; if (t.tagName !== 'INPUT') return;
  var tr = t.closest('tr'); if (!tr) return;
  var i = +tr.dataset.i, col = Array.prototype.indexOf.call(tr.children, t);
  var rows = $$('#loadBody tr'), ni = i + (e.key === 'ArrowDown' ? 1 : -1);
  if (!rows[ni]) return;
  var cell = rows[ni].children[col]; var nt = cell && cell.querySelector('input');
  if (nt) { e.preventDefault(); nt.focus(); if (nt.select) nt.select(); }
}
function exportJson() {
  var R = window.__R || {};
  var out = { generated: new Date().toISOString(), engine: window.PVCalc.version, dataBuilt: D.built, baseline: '离网光伏电池设备计算报告.xlsx',
    city: state.city, pshMode: state.pshMode, params: state.params, module: state.module, loads: state.loads, project: state.proj,
    res: state.res, bom: state.bom, bomQty: state.bomQty, battPick: state.battPick, bomPick: state.bomPick, result: R, sources: D.sources };
  var b = new Blob([JSON.stringify(out, null, 2)], { type: 'application/json' });
  var a = document.createElement('a');
  a.href = URL.createObjectURL(b); a.download = '光伏计算书_' + (state.preset || '自定义') + '_' + state.city + '.json';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000);
  flash('已导出计算书 JSON');
}
/* 「按此平台改参数」：报告按 V_mod × C_mod 配模组，这里把选中的出厂档位写回 01 段参数， */
/* 于是 48 V 系统落为 1 组 51.2 V/100 Ah 模组，而不是拼 15 只 3.2 V 单体。 */
function applyPlatform(vClass) {
  var chem = String(state.params.battChem || 'LiFePO4');
  var out = window.PVCalc.batterySizing((window.__R || {}).sizing || {}, {
    platforms: (DD.defaults && DD.defaults.battPlatforms) || [], batteries: (DD.batteries && DD.batteries.items) || [],
    chem: chem, etaInv: n(state.params.etaInv, .92), cCell: n(state.params.cMod, 100) });
  var r = out.rows.filter(function (x) { return x.vClass === vClass; })[0];
  if (!r) { flash('该平台暂无数据', 'warn'); return; }
  state.params.vSys = r.vClass;   // 下拉只给 12/24/48/72/96 标称档
  state.params.vMod = r.vNom;      // 出厂电压落在电池模块电压
  state.params.cMod = r.ahNeed;
  if (r.dodEff < n(state.params.dod, 0.8)) state.params.dod = r.dodEff;
  renderAll();
  flash('已按 ' + r.vClass + ' V 平台回填：V_sys ' + r.vClass + ' V · 模块 ' + fmt(r.vNom, 1) + ' V / ' + fmt(r.ahNeed, 0) + ' Ah · ' + r.cells + ' S');
}

function bind() {
  document.addEventListener('input', function (ev) {
    var t = ev.target;
    if (t.dataset && t.dataset.j) {
      var key = t.dataset.j;
      if (key === 'date') {                                                  // 日期不参与计算，不触发重算
        if (/^\d{4}-\d{2}-\d{2}$/.test(t.value)) state.proj.date = t.value; // 没填完就不覆盖旧值
        renderProjLine(); save(); return;
      }
      state.proj[key] = t.value;
      if (key === 'name') { renderProjLine(); recompute(); return; }
      if (key === 'place') {
        var c = matchCity(t.value);
        if (c && c.name !== state.city) { state.city = c.name; syncResFromCity(true); syncTiltFromCity(true); syncGapFromCity(true); renderAll(); flash('项目地点匹配到 ' + c.name + '，已切换辐照与阴雨间隔'); return; }
        renderProjLine(); save(); return;
      }
    }
    if (t.dataset && t.dataset.p) {
      state.params[t.dataset.p] = t.value;
      if (t.dataset.p === 'tilt') { state.params._tiltAuto = false; renderTiltSug(); }
    if (t.dataset.p === 'nGap') { state.params._gapAuto = false; renderGapSug(); }
      if ((t.dataset.p === 'lat' || t.dataset.p === 'tiltShift') && state.params._tiltAuto !== false) {
        state.params.tilt = window.PVCalc.suggestTilt(t.dataset.p === 'lat' ? t.value : state.params.lat, state.tiltMode, state.params.tiltShift);
        var te = document.getElementById('p_tilt'); if (te) te.value = state.params.tilt;   // 联动值同步到输入格，避免显示滞后
        renderTiltSug(); recompute(); return;
      }
      bad(t); recompute(); return;
    }
    if (t.dataset && t.dataset.m) {
      state.module[t.dataset.m] = n(t.value, state.module[t.dataset.m]);
      state.module.id = ''; state.module.name = '自定义组件';
      bad(t); renderModule(); recompute(); return;
    }
    if (t.dataset && t.dataset.r !== undefined && $('#resBody') && $('#resBody').contains(t)) {
      state.res[t.dataset.f][+t.dataset.r] = n(t.value, 0);
      state.res.auto = false;
      bad(t); recompute(); return;
    }
    if (t.dataset && t.dataset.c) { state.bom[t.dataset.c] = n(t.value, 0); bad(t); recompute(); return; }
    if (t.dataset && t.dataset.q) { state.bomQty[t.dataset.q] = n(t.value, 0); bad(t); recompute(); return; }
    if (t.dataset && t.dataset.k !== undefined) {
      var tr = t.closest('tr'); if (!tr || tr.dataset.i === undefined) return;
      var i = +tr.dataset.i;
      state.loads[i][t.dataset.k] = (t.dataset.k === 'ac') ? (t.value === 'ac') : (t.type === 'checkbox') ? t.checked : t.value;
      bad(t); recompute();
    }
  });
  document.addEventListener('change', function (ev) {
    var t = ev.target;
    if (t.id === 'modSel' && t.value) { state.module = moduleFromCatalog(t.value); renderModule(); recompute(); return; }
    /* 换地点：纬度跟随；倾角只在未被手工锁定时跟随建议值 */
    if (t.id === 'citySel') { state.city = t.value; syncResFromCity(true); syncTiltFromCity(false); syncGapFromCity(false); renderAll(); return; }
    if (t.id === 'devPick' && t.value) { addDevice(t.value); t.value = ''; return; }
  });
  document.addEventListener('click', function (ev) {
    var d = ev.target.closest('[data-del]'); if (d) { state.loads.splice(+d.dataset.del, 1); bump('load'); recompute(); return; }
    var j = ev.target.closest('[data-jump]'); if (j) { var el = document.getElementById(j.dataset.jump); if (el) { el.focus(); el.select && el.select(); el.scrollIntoView({ block: 'center', behavior: 'smooth' }); } return; }
    var pv = ev.target.closest('[data-preset]');
    if (pv) { var o = ((DD.presets && DD.presets.items) || []).filter(function (x) { return x.id === pv.dataset.preset; })[0];
      if (o) { applyPreset(state, o); renderAll(); $$('[data-preset]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.preset === o.id); }); flash('已载入模板：' + o.name); } return; }
    var sug = ev.target.closest('[data-act="tiltSug"]'); if (sug) { state.params.tilt = window.PVCalc.suggestTilt(state.params.lat); state.params._tiltAuto = true; renderAll(); flash('已按纬度取建议倾角 ' + state.params.tilt + '°'); return; }
    var gs = ev.target.closest('[data-act="gapSug"]'); if (gs) { state.params.nGap = gapSuggest(); state.params._gapAuto = true; renderAll(); flash('已按气候区取建议阴雨间隔 ' + state.params.nGap + ' 天'); return; }
    var bk = ev.target.closest('[data-bpick]');
    if (bk) { var k = bk.dataset.bpick; if (bk.checked) state.bomPick[k] = true; else delete state.bomPick[k]; syncBomPick((window.__R || { cost: { items: [] } }).cost.items); save(); return; }
    var ball = ev.target.closest('[data-bpall]');
    if (ball) { state.bomPick = {}; ((window.__R || { cost: { items: [] } }).cost.items || []).forEach(function (x) { state.bomPick[x.key] = true; }); syncBomPick((window.__R || { cost: { items: [] } }).cost.items); save(); return; }
    var bnone = ev.target.closest('[data-bpnone]');
    if (bnone) { state.bomPick = {}; syncBomPick((window.__R || { cost: { items: [] } }).cost.items); save(); return; }
    var pk = ev.target.closest('[data-pick]');
    if (pk) { var k = pk.dataset.pick; if (pk.checked) state.battPick[k] = true; else delete state.battPick[k]; renderBattSizing(window.__R || {}); save(); return; }
    var pa = ev.target.closest('[data-pickall]');
    if (pa) { state.battPick = {}; ((DD.defaults && DD.defaults.battPlatforms) || []).forEach(function (p) { if (p.chem === String(state.params.battChem || 'LiFePO4')) state.battPick[p.vClass] = true; }); renderBattSizing(window.__R || {}); save(); return; }
    var ps = ev.target.closest('[data-picksel]');
    if (ps) { state.battPick = {}; var rc = lastSizing && lastSizing.recommend; if (rc) state.battPick[rc.vClass] = true; renderBattSizing(window.__R || {}); save(); return; }
    var pl = ev.target.closest('[data-plat]'); if (pl) { applyPlatform(+pl.dataset.plat); return; }
    var md = ev.target.closest('[data-mode]'); if (md && !md.closest('[role=tablist]')) { state.pshMode = md.dataset.mode; renderAll(); return; }
    var tm = ev.target.closest('[data-tmode]'); if (tm) { applyTiltMode(tm.dataset.tmode); flash('倾角口径：' + (tm.dataset.tmode === 'winter' ? '冬季加权（φ+' + n(state.params.tiltShift, 15) + '°）' : '全年最优')); return; }
  });
  $('#btnAdd').addEventListener('click', function () { state.loads.push({ name: '', qty: 1, watt: 0, hours: 0, sim: 1, note: '' }); bump('load'); recompute(); var f = $('#loadBody tr:last-child input'); if (f) f.focus(); });
  $('#btnSeries').addEventListener('click', function () {
    var w = window.PVCalc.seriesWindow(input());
    if (w.best) { state.params.nSeries = 0; renderAll(); flash('可行串数 ' + w.feasible.join(' / ') + '，已取上限 ' + w.best + ' 串（与报告 Ns = Ns_max 一致）'); }
    else flash('当前 MPPT 窗口与控制器耐压下无可行串数，请改 vMpptMin / vMpptMax', 'warn');
  });
  $('#btnPin').addEventListener('click', function () { state.pin = JSON.parse(JSON.stringify(window.__R)); renderCompare(); flash('已把当前方案钉为 A，改参数后即为 B'); });
  $('#btnCmpClose').addEventListener('click', function () { state.pin = null; $('#cmpWrap').hidden = true; });
  $('#btnShare').addEventListener('click', shareLink);
  $('#btnPrint').addEventListener('click', function () { window.print(); });
  $('#btnExport').addEventListener('click', exportJson);
  $('#btnReset').addEventListener('click', function () { state = blankState(); renderAll(); $$('[data-preset]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.preset === state.preset); }); flash('已恢复报告示例工程'); });
  $('#btnTheme').addEventListener('click', function () {
    var t = document.documentElement.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', t); this.setAttribute('aria-pressed', t === 'light');
    try { localStorage.setItem('pvsizer.theme', t); } catch (e) {}
    renderAll();
  });
  /* 数据格聚焦即全选：Tab 到下一格直接敲新值就是覆盖，不用先手动删干净 */
  ['#loadBody', '#resBody', '#bomBody'].forEach(function (sel) {
    var box = $(sel);
    if (box) box.addEventListener('focusin', function (ev) {
      var t = ev.target;
      if (t && t.tagName === 'INPUT' && t.classList.contains('num') && t.select) t.select();
    });
  });
  $('#loadBody').addEventListener('keydown', navGrid);
  document.addEventListener('keydown', function (ev) {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].indexOf(ev.key) < 0) return;
    var g = ev.target.closest && ev.target.closest('[role=radiogroup]');
    if (!g) return;
    var opts = Array.prototype.slice.call(g.querySelectorAll('[data-mode]')).concat(Array.prototype.slice.call(g.querySelectorAll('[data-tmode]')));
    var i = opts.indexOf(ev.target);
    if (i < 0) return;
    ev.preventDefault();
    var d = (ev.key === 'ArrowRight' || ev.key === 'ArrowDown') ? 1 : -1;
    var t = opts[(i + d + opts.length) % opts.length];
    if (t.dataset.tmode) { applyTiltMode(t.dataset.tmode); t.focus(); return; }
    state.pshMode = t.dataset.mode;
    renderAll();
    t.focus();
  });
}
function statics() {
  $('#presetChips').innerHTML = ((DD.presets && DD.presets.items) || []).map(function (x) {
    return '<button class="chip" type="button" data-preset="' + x.id + '" aria-pressed="' + (x.id === state.preset) + '" title="' + esc(x.desc) + '">' + esc(x.name) + '</button>';
  }).join('');
  var groups = {};
  ((DD.devices && DD.devices.items) || []).forEach(function (d) { (groups[d.cat] = groups[d.cat] || []).push(d); });
  $('#devPick').innerHTML = '<option value="">从设备库插入…</option>' + Object.keys(groups).map(function (g) {
    return '<optgroup label="' + esc(g) + '">' + groups[g].map(function (d) { return '<option value="' + d.id + '">' + esc(d.name) + ' · ' + d.watt + ' W · ' + d.hours + ' h</option>'; }).join('') + '</optgroup>';
  }).join('');
  var dl = $('#cityList');
  if (dl) dl.innerHTML = ((DD.cities && DD.cities.cities) || []).map(function (c) { return '<option value="' + esc(c.name) + '">'; }).join('');
  $('#dataStamp').textContent = '数据版本 ' + (D.built || '—') + ' · 引擎 v' + (window.PVCalc.version || '—');
}
window.addEventListener('DOMContentLoaded', function () {
  state = load() || blankState();
  if (!state || !state.params || !state.loads || !state.res || !state.module) state = blankState();
  if (!state.bom) state.bom = {};
  /* 老存档没有制式与电压字段：按当时的语义补齐（未标注即视为交流侧） */
  state.loads.forEach(function (l) {
    if (l.ac === undefined || l.ac === null) l.ac = true;
    if (l.volt === undefined || l.volt === null || l.volt === '') l.volt = l.ac ? n(state.params.vAc, 220) : n(state.params.vSys, 48);
  });
  if (!state.bomQty) state.bomQty = {};
  if (!state.proj) state.proj = projDefault();
  if (state.battPick && typeof state.battPick === 'object') { /* 沿用已存选择 */ } else state.battPick = null;
  if (state.bomPick && typeof state.bomPick === 'object') { /* 沿用已存选择 */ } else state.bomPick = null;
  /* 老存档缺新增参数（如 lat）时按出厂默认补齐，避免读数为 0 */
  paramKeys().forEach(function (k) { if (state.params[k.key] === undefined || state.params[k.key] === '') state.params[k.key] = k.value; });
  var lc = cityByName(state.city);
  if (lc && !isFinite(n(state.params.lat, NaN))) state.params.lat = lc.lat;
  state.tiltMode = state.tiltMode || state.params.tiltMode || 'annual';
  if (state.params._tiltAuto !== false) state.params.tilt = window.PVCalc.suggestTilt(state.params.lat, state.tiltMode, state.params.tiltShift);
  try { var th = localStorage.getItem('pvsizer.theme'); if (th) document.documentElement.setAttribute('data-theme', th); } catch (e) {}
  p_probe();
  bind(); statics(); renderAll();
  window.PVChart.onResize = function () { recompute(); };
  window.__pvHooks = { edit: function (tabKey, id) {
    if (tabKey === 'panels' && state.module && state.module.id === id) { state.module = moduleFromCatalog(id); renderModule(); }
    recompute();
  } };
  window.__pvDebug = { state: function () { return state; }, blank: blankState, inp: input, preset0: function () { return (DD.presets.items || [])[0]; } };
  if (window.PVDict) window.PVDict.init(DD, state, function () { renderAll(); });
});
})();
