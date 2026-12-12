/* 扩展测试：串数窗口、口径切换、月度校核、设备选型与规格库挑选。
   期望值按《离网光伏电池设备计算报告.xlsx》口径推导。运行： node test/test-extra.cjs */
'use strict';
const path = require('path');
const PV = require(path.join(__dirname, '..', 'core', 'calc.js'));
let pass = 0, fail = 0;
function eq(name, got, want, tol) {
  let ok;
  if (Array.isArray(want)) ok = JSON.stringify(got) === JSON.stringify(want);
  else if (typeof want === 'number') ok = typeof got === 'number' && isFinite(got) && Math.abs(got - want) <= (tol === undefined ? 1e-6 : tol);
  else ok = got === want;
  if (ok) pass++; else { fail++; console.log('FAIL  ' + name + '  got=' + JSON.stringify(got) + '  want=' + JSON.stringify(want)); }
}
const base = {
  loads: [{ name: 'LED 照明灯具', watt: 60, qty: 8, hours: 10, sim: 1 }, { name: '网络摄像机', watt: 15, qty: 4, hours: 24, sim: 1 },
    { name: '备用小型水泵', watt: 120, qty: 1, hours: 1, sim: 0.3 }],
  ghi: [2.2, 2.8, 3.4, 4.2, 4.7, 4.5, 5, 4.8, 4, 3.3, 2.5, 2.1],
  tilf: [1.3, 1.22, 1.1, 1, 0.92, 0.88, 0.9, 0.95, 1.03, 1.15, 1.26, 1.32],
  vSys: 48, vAc: 220, kSim: 0.8, etaInv: 0.92, etaWire: 0.97, kMargin: 1.2, kSurge: 2, cosPhi: 0.95,
  tMax: 40, tMin: -10, dTemp: 25,
  module: { p: 550, voc: 49.8, vmp: 41.9, isc: 14, imp: 13.1, betaVoc: -0.0028, betaVmp: -0.0035, betaIsc: 0.0005 },
  fDust: 0.95, fWeak: 0.9, fMppt: 0.98, fDcLine: 0.98, fCharge: 0.95,
  nDay: 3, dod: 0.8, fBatt: 0.95, fTemp: 0.9, vMod: 51.2, cMod: 100, cRateChg: 0.5, cRateDis: 1,
  vMpptMax: 150, vMpptMin: 60, iCtrl: 60, kCtrl: 1.25, pInv: 3000, kInvSurge: 2, kInvP: 1.2,
  lDc: 20, uDrop: 0.03, kCond: 56, kGenMin: 1,
  bom: [{ key: 'mod', auto: 'N_mod', price: 620 }, { key: 'batt', auto: 'N_total', price: 4800 }, { key: 'ctrl', auto: 'N_ctrl', price: 1800 }]
};
const cl = o => JSON.parse(JSON.stringify(o));
/* 1. 串联数窗口（F-08）：低温 Voc 54.68 → INT 上限 2；高温 Vmp 36.03 → ROUNDUP 下限 2 */
const w = PV.seriesWindow(cl(base));
eq('窗口上下限', [w.hi, w.lo], [2, 2]);
eq('可行串数只有 2', w.feasible, [2]);
eq('推荐取窗口上限', w.best, 2);
eq('1 串低于 MPPT 下限', w.all[0].ok, false);
eq('3 串超控制器耐压', w.all[2].ok, false);
/* 2. 辐照口径切换 */
const ann = PV.compute(Object.assign(cl(base), { pshMode: 'annual' }));
eq('年均口径 PSH_d = PSH_avg', ann.res.PSH_d, ann.res.PSH_avg);
eq('年均口径装机变小', ann.pv.Np < PV.compute(cl(base)).pv.Np, true);
eq('最差月口径取 MIN（12 月）', PV.compute(cl(base)).res.worstMonth, 12);
/* 3. 手填串数越限 → 校核给可执行结论 */
const over = PV.compute(Object.assign(cl(base), { nSeries: 3 }));
eq('3 串低温 V_oc 164.0412 V', over.pv.V_oc_arr, 3 * 54.6804);
eq('3 串判超限', over.checks.voc.text, '超限');
eq('超限计入硬性', over.summary.hard.indexOf('voc') >= 0, true);
const tight = PV.compute(Object.assign(cl(base), { vMpptMax: 100 }));
eq('窗口无解给结论', tight.pv.window, '需调整电压等级');
eq('窗口无解计入硬性', tight.summary.hard.indexOf('window') >= 0, true);
/* 4. 月度校核：最差月自给率 = k_gen，全年自给率进校核 */
const R = PV.compute(cl(base));
eq('最差月自给率 = 发电裕度', R.monthly.rows[11].ratio, R.pv.k_gen);
eq('全年自给率进校核项', R.checks.self.value, R.monthly.year.ratio);
eq('月负荷需求 = E_dc × 天数', R.monthly.rows[0].load, R.load.E_dc * 31);
eq('缺电月份数为 0', R.monthly.rows.filter(x => x.deficit).length, 0);
const poor = PV.compute(Object.assign(cl(base), { nDay: 6, kMargin: 0.6, pInv: 500 }));
eq('欠配置时给出需留意项', poor.summary.failed.length > 0, true);
/* 5. 设备选型（F-16 ~ F-18） */
eq('控制器需求 = I_sc_arr × 1.25', R.dev.I_req, R.pv.I_sc_arr * 1.25);
eq('控制器台数向上取整', R.dev.N_ctrl, Math.ceil(R.dev.I_req / R.dev.iCtrl));
eq('交流电流按 cosφ 折算', R.dev.I_ac, R.load.P_peak * 1000 / (220 * 0.95));
eq('电缆截面公式 S=2LI/(56ΔU)', R.dev.S_dc, 2 * 20 * R.pv.I_mp_arr / (56 * 48 * 0.03));
eq('汇流箱进线 = 并联串数', R.dev.N_in, R.pv.Np);
/* 6. 电池反推与倍率 */
eq('E_batt 反推', R.batt.E_batt, R.load.E_ac * 3 / (0.92 * 0.97 * 0.8 * 0.95 * 0.9));
eq('模块数向上取整', R.batt.N_p, Math.ceil(R.batt.E_batt / R.batt.E_mod));
eq('充电倍率 = I_chg ÷ C_real', R.batt.rate_chg, R.batt.I_chg / R.batt.C_real);
const lead = PV.compute(Object.assign(cl(base), { dod: 0.5, fTemp: 1.1 }));
eq('铅酸口径抬升容量', lead.batt.E_batt > R.batt.E_batt, true);
const bigPv = PV.compute(Object.assign(cl(base), { kMargin: 20 }));
eq('阵列过大触发限流结论', bigPv.batt.rate_chg_text, '需限流');
/* 7. BOM 与造价指标（F-19） */
eq('CAPEX = Σ 数量 × 单价', R.cost.CAPEX, R.pv.N_mod * 620 + R.batt.N_total * 4800 + R.dev.N_ctrl * 1800);
eq('c_pv = CAPEX ÷ P_inst', R.cost.c_pv, R.cost.CAPEX / R.pv.P_inst);
eq('c_bat = CAPEX ÷ E_real', R.cost.c_bat, R.cost.CAPEX / R.batt.E_real);
eq('数量自动行回填', R.cost.items.map(x => x.qty), [R.pv.N_mod, R.batt.N_total, R.dev.N_ctrl]);
/* 8. 规格库挑选 */
const inv = PV.pickInverter([{ w: 500, v: 48 }, { w: 1000, v: 48 }, { w: 1500, v: 24 }], 963, 48);
eq('逆变器向上取最小规格', inv && inv.w, 1000);
eq('无匹配返回 null', PV.pickInverter([{ w: 300, v: 12 }], 963, 48), null);
eq('组件挑选取窗内最大功率', PV.pickModule([{ p: 450, voc: 40, vmp: 34 }, { p: 550, voc: 49.9, vmp: 41.9 }, { p: 670, voc: 58, vmp: 49 }], 1304, 150, 60, 120, 2).p, 670);
eq('低温 Voc 超限的大功率被排除', PV.pickModule([{ p: 670, voc: 58, vmp: 49 }, { p: 700, voc: 80, vmp: 60 }], 1304, 150, 60, 120, 2).p, 670);
eq('3 串超上限时无候选', PV.pickModule([{ p: 550, voc: 49.9, vmp: 41.9 }], 1304, 200, 60, 120, 3), null);
console.log('\n扩展测试： ' + pass + ' 通过, ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
