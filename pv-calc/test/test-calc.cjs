/* =====================================================================
   内核契约测试：Excel 数值语义（ROUND / ROUNDUP / INT）、输出结构、
   单位一致性、校验与防御。逐格数值对齐报告由 test-report-parity.cjs 负责。
   运行： node test/test-calc.cjs
   ===================================================================== */
'use strict';
const path = require('path');
const PV = require(path.join(__dirname, '..', 'core', 'calc.js'));
let pass = 0, fail = 0;
function eq(name, got, want, tol) {
  const t = tol === undefined ? 1e-9 : tol;
  let ok;
  if (Array.isArray(want)) ok = JSON.stringify(got) === JSON.stringify(want);
  else if (typeof want === 'number') ok = typeof got === 'number' && isFinite(got) && Math.abs(got - want) <= t;
  else ok = got === want;
  if (ok) pass++; else { fail++; console.log('FAIL  ' + name + '  got=' + JSON.stringify(got) + '  want=' + JSON.stringify(want)); }
}
/* 1. Excel 取整语义 */
eq('ROUND 逢半远离零（正）', PV._round(2.5), 3);
eq('ROUND 逢半远离零（负）', PV._round(-2.5), -3);
eq('ROUND 两位小数', PV._round(1.005, 2), 1.01);
eq('ROUNDUP 末位误差不进位', PV._roundup(48 / 3.2, 0), 15);
eq('ROUNDUP 真正超出才进位', PV._roundup(8.0000001, 0), 9);
eq('ROUNDUP 零保持零（不产出 -0）', Object.is(PV._roundup(0, 0), 0), true);
eq('INT 向下取整', PV._int(150 / 54.6804), 2);
eq('INT 与 ROUND 在 2.5 上分道', [PV._int(2.5), PV._round(2.5)], [2, 3]);
/* 2. 输出结构与单位（报告用 kWh / kW / Ah / V / A / mm²） */
const base = {
  loads: [{ name: 'a', watt: 60, qty: 8, hours: 10, sim: 1 }, { name: 'b', watt: 15, qty: 4, hours: 24, sim: 1 }],
  ghi: [2.2, 2.8, 3.4, 4.2, 4.7, 4.5, 5, 4.8, 4, 3.3, 2.5, 2.1],
  tilf: [1.3, 1.22, 1.1, 1, 0.92, 0.88, 0.9, 0.95, 1.03, 1.15, 1.26, 1.32],
  vSys: 48, vAc: 220, kSim: 0.8, etaInv: 0.92, etaWire: 0.97, kMargin: 1.2, kSurge: 2, cosPhi: 0.95,
  tMax: 40, tMin: -10, dTemp: 25,
  module: { p: 550, voc: 49.8, vmp: 41.9, isc: 14, imp: 13.1, betaVoc: -0.0028, betaVmp: -0.0035, betaIsc: 0.0005 },
  fDust: 0.95, fWeak: 0.9, fMppt: 0.98, fDcLine: 0.98, fCharge: 0.95,
  nDay: 3, dod: 0.8, fBatt: 0.95, fTemp: 0.9, vMod: 51.2, cMod: 100, cRateChg: 0.5, cRateDis: 1,
  vMpptMax: 150, vMpptMin: 60, iCtrl: 60, kCtrl: 1.25, pInv: 3000, kInvSurge: 2, kInvP: 1.2,
  lDc: 20, uDrop: 0.03, kCond: 56, kGenMin: 1,
  bom: [{ key: 'mod', auto: 'N_mod', qty: 0, price: 620 }, { key: 'inv', qty: 1, price: 3200 }]
};
const R = PV.compute(JSON.parse(JSON.stringify(base)));
eq('七大块输出齐备', ['load','res','pv','batt','dev','cost','monthly'].every(k => R[k] && typeof R[k] === 'object'), true);
eq('负载行给 Wh 与 Wp 两列', [R.loads[0].wh, R.loads[0].wp], [4800, 480]);
eq('E_ac = ΣWh ÷ 1000', R.load.E_ac, R.sumWh / 1000);
eq('kWp 与 Wp 自洽', R.pv.P_inst_kW * 1000, R.pv.P_inst);
eq('C_real = N_p × C_mod（05 表 D24 口径）', R.batt.C_real, R.batt.N_p * R.batt.C_mod);
eq('交流可用容量小于标称容量', R.batt.E_use < R.batt.E_real, true);
eq('月度表 12 行 + 全年合计', [R.monthly.rows.length, R.monthly.year.days], [12, 365]);
eq('报告九项校核齐备', ['gen','autonomy','voc','mppt','ctrl','invP','invSurge','charge','self'].filter(k => Object.keys(R.checks).indexOf(k) < 0).length, 0);
eq('新增阴雨间隔回充校核（共十项）', Object.keys(R.checks).filter(k => k !== 'window').length, 10);
eq('sizing 适配器换算 Wh', R.sizing.E_batt, R.batt.E_batt * 1000, 1e-6);
eq('sizing 适配器换算 W', R.sizing.P_peak, R.load.P_peak * 1000, 1e-6);
eq('BOM 自动数量取组件块数', R.cost.items[0].qty, R.pv.N_mod);
eq('BOM 固定数量保持输入', R.cost.items[1].qty, 1);
eq('汇总串并文案', R.summary.pvConfig, R.pv.Ns + ' 串 × ' + R.pv.Np + ' 并');
/* 3. 校验与防御 */
function bad(over) { return PV.compute(Object.assign(JSON.parse(JSON.stringify(base)), over)); }
eq('逆变器效率 0 报错', bad({ etaInv: 0 }).errors.some(e => /η_inv/.test(e)), true);
eq('DOD 0 报错', bad({ dod: 0 }).errors.some(e => /DOD/.test(e)), true);
eq('极端最高温低于最低温报错', bad({ tMax: -30 }).errors.some(e => /极端最高/.test(e)), true);
eq('MPPT 上下限倒挂报错', bad({ vMpptMax: 50 }).errors.some(e => /MPPT/.test(e)), true);
eq('五项折减连乘 >1 给警告', bad({ fDust: 2, fWeak: 2, fMppt: 2, fDcLine: 2, fCharge: 2 }).warnings.some(w => /折减/.test(w)), true);
eq('日时长 >24 给警告', PV.compute(Object.assign(JSON.parse(JSON.stringify(base)), { loads: [{ watt: 1, qty: 1, hours: 30, sim: 1 }] })).warnings.some(w => /24 小时/.test(w)), true);
eq('同时系数越界给警告', bad({ loads: [{ watt: 1, qty: 1, hours: 1, sim: 1.5 }] }).warnings.some(w => /同时系数/.test(w)), true);
eq('负负载报错', bad({ loads: [{ watt: -5, qty: 1, hours: 1, sim: 1 }] }).errors.length > 0, true);
eq('零分母不产出 Infinity', isFinite(bad({ etaWire: 0 }).load.E_dc), false);
eq('空辐照不崩', PV.compute(Object.assign(JSON.parse(JSON.stringify(base)), { ghi: [] })).res.months.length, 0);
eq('无 BOM 行时投资为 0', PV.compute(Object.assign(JSON.parse(JSON.stringify(base)), { bom: [] })).cost.CAPEX, 0);
eq('导出接口齐备', ['compute','seriesWindow','monthly','pickInverter','pickModule','batterySizing','_round','_roundup','_int'].every(k => typeof PV[k] === 'function'), true);
console.log('\n内核契约测试： ' + pass + ' 通过, ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
