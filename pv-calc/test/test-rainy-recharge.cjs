/* =====================================================================
   阴雨天间隔与蓄电池充满天数：输入项 nGap（两段阴雨之间的晴期天数）、
   派生量 t_full（充满天数，最不利月为主 / 年均并列）与第 10 项校核。
   口径依据《离网太阳能电站设计计算公式手册》§3.9 两段阴雨天间隔法；
   主结果（E_batt / C_real / E_real / N_real / CAPEX）不得因本项漂移。
   运行： node test/test-rainy-recharge.cjs
   ===================================================================== */
'use strict';
const path = require('path');
const fs = require('fs');
const PV = require(path.join(__dirname, '..', 'core', 'calc.js'));
const root = path.join(__dirname, '..');
let pass = 0, fail = 0;
function eq(name, got, want, tol) {
  const t = tol === undefined ? 1e-9 : tol;
  let ok;
  if (Array.isArray(want)) ok = JSON.stringify(got) === JSON.stringify(want);
  else if (typeof want === 'number') ok = typeof got === 'number' && isFinite(got) && Math.abs(got - want) <= t;
  else if (want === null) ok = got === null || (typeof got === 'number' && !isFinite(got));
  else ok = got === want;
  if (ok) pass++; else { fail++; console.log('FAIL  ' + name + '  got=' + JSON.stringify(got) + '  want=' + JSON.stringify(want)); }
}
const cl = o => JSON.parse(JSON.stringify(o));
/* 报告示例输入（与 test-report-parity.cjs 同一组） */
const base = {
  loads: [
    { name: 'LED 照明灯具', watt: 60, qty: 8, hours: 10, sim: 1 },
    { name: '网络摄像机', watt: 15, qty: 4, hours: 24, sim: 1 },
    { name: '工业交换机', watt: 12, qty: 1, hours: 24, sim: 1 },
    { name: '5G CPE', watt: 25, qty: 1, hours: 24, sim: 1 },
    { name: '环境传感器', watt: 5, qty: 2, hours: 24, sim: 1 },
    { name: '信息发布屏', watt: 80, qty: 1, hours: 8, sim: 0.8 },
    { name: '边缘网关', watt: 35, qty: 1, hours: 24, sim: 1 },
    { name: '散热风扇', watt: 30, qty: 1, hours: 6, sim: 0.5 },
    { name: '备用泵', watt: 120, qty: 1, hours: 1, sim: 0.3 },
    { name: '检修插座', watt: 100, qty: 1, hours: 2, sim: 0.3 }
  ],
  ghi: [2.2, 2.8, 3.4, 4.2, 4.7, 4.5, 5, 4.8, 4, 3.3, 2.5, 2.1],
  tilf: [1.3, 1.22, 1.1, 1, 0.92, 0.88, 0.9, 0.95, 1.03, 1.15, 1.26, 1.32],
  pshMode: 'worst', vSys: 48, vAc: 220, kSim: 0.8, etaInv: 0.92, etaWire: 0.97, kMargin: 1.2, kSurge: 2, cosPhi: 0.95,
  tilt: 30, azimuth: 0, tMax: 40, tMin: -10, dTemp: 25,
  module: { p: 550, voc: 49.8, vmp: 41.9, isc: 14, imp: 13.1, betaVoc: -0.0028, betaVmp: -0.0035, betaIsc: 0.0005 },
  fDust: 0.95, fWeak: 0.9, fMppt: 0.98, fDcLine: 0.98, fCharge: 0.95,
  nDay: 3, dod: 0.8, fBatt: 0.95, fTemp: 0.9, vMod: 51.2, cMod: 100, cRateChg: 0.5, cRateDis: 1,
  vMpptMax: 150, vMpptMin: 60, iCtrl: 60, kCtrl: 1.25, pInv: 3000, kInvSurge: 2, kInvP: 1.2,
  lDc: 20, uDrop: 0.03, kCond: 56, kGenMin: 1
};
const R = PV.compute(cl(base));
const B = R.batt, P = R.pv;
/* ---- 1. 派生量与公式 ---- */
eq('阴雨期电池端子放出能量 E_draw = E_need × N_day', B.E_draw, R.load.E_needDay * 3, 1e-9);
eq('需回灌能量 E_re = E_draw ÷ (η_batt × f_temp)', B.E_re, R.load.E_needDay * 3 / (0.95 * 0.9), 1e-9);
eq('晴日可回充余量（最差月）= E_gen − E_dc', B.dE_worst, P.E_gen - R.load.E_dc, 1e-9);
eq('晴日可回充余量（年均）= E_gen年均 − E_dc', B.dE_avg, P.P_inst * R.res.PSH_avg * P.eta_sys / 1000 - R.load.E_dc, 1e-9);
eq('充满天数（最差月）= E_re ÷ 余量', B.t_full, B.E_re / B.dE_worst, 1e-9);
eq('充满天数（年均）= E_re ÷ 余量', B.t_full_avg, B.E_re / B.dE_avg, 1e-9);
eq('报告示例最差月充满 15.251192 天', B.t_full, 15.251192492736534, 1e-6);
eq('报告示例年均充满 4.667907 天', B.t_full_avg, 4.667907186227573, 1e-6);
eq('年均口径快于最差月口径', B.t_full_avg < B.t_full, true);
eq('每日回充百分比 = 100 ÷ 充满天数', B.recover_pct_day, 100 / B.t_full, 1e-9);
eq('输入回显 nGap', R.inputs.nGap, 7);
eq('阴雨期放出 / 需回灌 kWh 读数', [Math.round(B.E_draw * 1000) / 1000, Math.round(B.E_re * 1000) / 1000], [29.939, 35.017]);
/* ---- 2. 第 10 项校核 ---- */
eq('新增 recharge 校核', typeof R.checks.recharge, 'object');
eq('校核名称', R.checks.recharge.name, '阴雨天间隔内回充 (天)');
eq('判据为充满天数 ≤ 间隔天数', [R.checks.recharge.value, R.checks.recharge.limit, R.checks.recharge.op], [B.t_full, 7, '≤']);
eq('报告示例默认 7 天判不通过', [R.checks.recharge.pass, R.checks.recharge.text], [false, '需扩容']);
eq('回充校核属建议项非硬性', R.summary.hard.indexOf('recharge'), -1);
eq('回充校核计入需留意', R.summary.advisory.indexOf('recharge') >= 0, true);
const ok30 = PV.compute(Object.assign(cl(base), { nGap: 30 }));
eq('间隔 30 天判满足', [ok30.checks.recharge.pass, ok30.checks.recharge.text], [true, '满足']);
const off = PV.compute(Object.assign(cl(base), { nGap: 0 }));
eq('间隔 0 天 = 不启用，判不适用', [off.checks.recharge.pass, off.checks.recharge.text], [true, '不适用']);
eq('不启用时不进不通过清单', off.summary.failed.indexOf('recharge'), -1);
const neg = PV.compute(Object.assign(cl(base), { nGap: -2 }));
eq('负间隔报错', neg.errors.some(s => /阴雨天间隔天数不能为负/.test(s)), true);
/* ---- 3. 主结果零漂移（口径红线） ---- */
function head(r) { return [r.load.E_ac, r.load.E_dc, r.batt.E_batt, r.batt.C_req, r.batt.N_p, r.batt.E_real, r.batt.C_real, r.batt.N_real, r.pv.N_mod, r.pv.P_inst, r.cost.CAPEX].join('|'); }
eq('nGap 不参与电池与阵列反推', head(PV.compute(Object.assign(cl(base), { nGap: 30 }))), head(R));
eq('nGap=0 也不改主结果', head(PV.compute(Object.assign(cl(base), { nGap: 0 }))), head(R));
eq('报告金标准主结果未漂移', [R.load.E_ac, R.load.E_dc, R.batt.E_batt, R.batt.C_req, R.batt.N_p, R.batt.E_real, R.batt.C_real, R.batt.N_real, R.pv.N_mod, R.pv.P_inst].map(x => Math.round(x * 1e6) / 1e6), [8.906, 11.975796, 43.771183, 911.899641, 9, 46.08, 900, 3.158242, 12, 6600]);
eq('九项报告校核仍全部通过', R.summary.failed.filter(k => k !== 'recharge').length, 0);
/* ---- 4. 边界与防御 ---- */
const starve = PV.compute(Object.assign(cl(base), { ghi: [2.2, 2.2, 2.2, 2.2, 2.2, 2.2, 2.2, 2.2, 2.2, 2.2, 2.2, 2.2], tilf: [1,1,1,1,1,1,1,1,1,1,1,1], nGap: 7 }));
/* 阵列由 P_req 向上取整反推，晴日净余恒 ≥ 0：弱光站点表现为余量极小、
   充满天数远超间隔；dE ≤ 0 属防御分支（外部固定阵列时才会出现），两态都判不通过。 */
eq('弱光场景间隔内充不满（判不通过）', starve.checks.recharge.pass, false);
eq('弱光场景充满天数大于间隔', (isFinite(starve.batt.t_full) ? starve.batt.t_full > starve.inputs.nGap : true), true);
eq('充不满文案用报告原词需扩容', starve.batt.t_full_text, '需扩容');
eq('无盈余判不通过', starve.checks.recharge.pass, false);
eq('充不满给出扩容建议', /充不满|无回充余量/.test(starve.checks.recharge.why + starve.batt.recharge_note), true);
eq('建议指向阵列或自给天数', /增大阵列|缩短设计自给/.test(starve.batt.recharge_note), true);
const nd0 = PV.compute(Object.assign(cl(base), { nDay: 0 }));
eq('自给 0 天则无需回充，充满 0 天', nd0.batt.t_full, 0);
const empty = PV.compute({ loads: [], ghi: [0,0,0,0,0,0,0,0,0,0,0,0], nDay: 3, nGap: 7 });
eq('空负荷不抛异常', typeof empty.batt.t_full, 'number');
/* ---- 5. 数据层参数 ---- */
const DEFJSON = JSON.parse(fs.readFileSync(path.join(root, 'data', 'defaults.json'), 'utf8'));
const DEF = DEFJSON.params;
const gp = DEF.filter(x => x.key === 'nGap')[0];
eq('参数表含 nGap', !!gp, true);
eq('nGap 落在储能分区', gp.section, 'batt');
eq('nGap 默认 7 天', gp.value, 7);
eq('nGap 标签写明阴雨间隔', /阴雨/.test(gp.label) && /间隔/.test(gp.label), true);
eq('nGap 提示注明只读不反推', /不参与|不改|只出读数|不影响/.test(gp.hint), true);
/* ---- 6. 界面契约 ---- */
const app = fs.readFileSync(path.join(root, 'assets', 'app.js'), 'utf8');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
eq('输入拼装带上 nGap', /nGap:\s*n\(q\.nGap,\s*7\)/.test(app), true);
eq('关键指标含蓄电池充满天数', app.indexOf('蓄电池充满天数') >= 0, true);
eq('校核跳转到 nGap 参数格', /recharge:\s*'p_nGap'/.test(app), true);
eq('汇总对照含充满天数行', /蓄电池充满天数/.test(app) && /阴雨天间隔天数/.test(app), true);
eq('储能派生行给出回充读数', /充满需/.test(app) && /间隔/.test(app), true);
eq('结论行按实际校核项数说话', /项校核全部满足/.test(app) && !/九项校核全部满足/.test(app), true);
eq('页头与描述同步为十项', (html.match(/十项设计校核|十项校核/g) || []).length >= 1, true);
eq('新增文案无外链', /https?:\/\/(?!www\.w3\.org)/.test(app), false);
/* ---- 7. 按气候区给建议出厂值 ---- */
eq('内核导出 suggestGap', typeof PV.suggestGap, 'function');
const GAP = DEFJSON.gapSuggest;
eq('数据层有 gapSuggest 段', !!GAP && !!GAP.byRegion, true);
eq('档位表标注来源与免责', !!(GAP.source && GAP.caveat), true);
eq('四川盆地取 3 天', PV.suggestGap('SCP', 3.1, 'annual', GAP), 3);
eq('长江中下游取 5 天', PV.suggestGap('YRD', 4.0, 'annual', GAP), 5);
eq('华南沿海取 5 天', PV.suggestGap('SCB', 4.2, 'annual', GAP), 5);
eq('华北取 10 天', PV.suggestGap('NC', 4.5, 'annual', GAP), 10);
eq('西北取 12 天', PV.suggestGap('NW', 5.1, 'annual', GAP), 12);
eq('青藏取 12 天', PV.suggestGap('QT', 6.4, 'annual', GAP), 12);
eq('云贵高原基础 8 天（昆明）', PV.suggestGap('YGP', 4.9, 'annual', GAP), 8);
eq('低辐照覆盖为 4 天（贵阳）', PV.suggestGap('YGP', 3.0, 'annual', GAP), 4);
eq('低辐照覆盖不把四川盆地抬高', PV.suggestGap('SCP', 3.1, 'annual', GAP), 3);
eq('库外气候区回落 7 天', PV.suggestGap('XX', 4.0, 'annual', GAP), 7);
eq('缺辐照值时按气候区取', PV.suggestGap('NC', NaN, 'annual', GAP), 10);
eq('冬季加权 NC 10→13', PV.suggestGap('NC', 4.5, 'winter', GAP), 13);
eq('冬季加权封顶 15（NW）', PV.suggestGap('NW', 5.1, 'winter', GAP), 15);
eq('档位可整表替换（改数据不改代码）', PV.suggestGap('NC', 4.5, 'annual', { byRegion: { NC: 9 }, fallback: 7, winterShift: 0, cap: 15 }), 9);
eq('建议值不越过输入区间', (function (v) { return v >= 0 && v <= 60; })(PV.suggestGap('NC', 4.5, 'winter', GAP)), true);

/* ---- 8. 城市联动与手改保护 ---- */
eq('出厂 nGap 回落值等于 gapSuggest.fallback', DEF.filter(x => x.key === 'nGap')[0].value, GAP.fallback);
eq('切换口径会重算建议间隔', /syncGapFromCity\(/.test(app), true);
eq('城市联动读 region 与 annual', /\.region/.test(app) && /\.annual/.test(app), true);
eq('手改后不被城市覆盖（_gapAuto 门）', /_gapAuto/.test(app), true);
eq('有取建议按钮', /gapSug/.test(app) && html.indexOf('id="gapSug"') >= 0, true);
eq('储能卡提示写明非实测档位', /经验档位|非实测|典型/.test(app + JSON.stringify(GAP.caveat)), true);
console.log('\n阴雨间隔回充测试： ' + pass + ' 通过, ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
