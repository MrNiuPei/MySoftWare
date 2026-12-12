/* =====================================================================
   电池组容量口径：计算容量（报告 05 D18 折算所需容量）→ 设计容量
   （向上圆整到 5/10 的倍数，用于下单），并核对实配容量是否覆盖设计值。
   运行： node test/test-batt-capacity.cjs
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
const base = {
  loads: [{ name: '交流负载', watt: 60, qty: 8, hours: 10, sim: 1 }, { name: '摄像机', watt: 15, qty: 4, hours: 24, sim: 1 },
    { name: '传感器', watt: 5, qty: 2, hours: 24, sim: 1 }],
  ghi: [4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4], tilf: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  vSys: 48, vAc: 220, kSim: 0.8, etaInv: 0.92, etaWire: 0.97, kMargin: 1.2, kSurge: 2, cosPhi: 0.95,
  tMax: 40, tMin: -10, dTemp: 25,
  module: { p: 550, voc: 49.8, vmp: 41.9, isc: 14, imp: 13.1, betaVoc: -0.0028, betaVmp: -0.0035, betaIsc: 0.0005 },
  fDust: 0.95, fWeak: 0.9, fMppt: 0.98, fDcLine: 0.98, fCharge: 0.95,
  nDay: 3, dod: 0.8, fBatt: 0.95, fTemp: 0.9, vMod: 51.2, cMod: 100, cRateChg: 0.5, cRateDis: 1,
  vMpptMax: 150, vMpptMin: 60, iCtrl: 60, kCtrl: 1.25, pInv: 3000, kInvSurge: 2, kInvP: 1.2,
  lDc: 20, uDrop: 0.03, kCond: 56, kGenMin: 1
};
const cl = o => JSON.parse(JSON.stringify(o));
/* E_ac = (4800+1440+240)/1000 = 6.48 kWh */
const R = PV.compute(cl(base));
const E_batt = 6.48 * 3 / (0.92 * 0.97 * 0.8 * 0.95 * 0.9);
const C_calc = E_batt * 1000 / 48;
eq('E_ac 6.48 kWh', R.load.E_ac, 6.48);
eq('报告 F-13 电池标称容量不变', R.batt.E_batt, E_batt);
eq('计算容量 = E_batt×1000÷V_sys（报告 D18）', R.batt.C_calc, C_calc);
eq('计算容量与 C_req 同值', R.batt.C_calc, R.batt.C_req);
/* 设计容量：向上圆整到步长倍数 */
eq('默认步长 10 → 圆整到 10 的倍数', R.batt.C_design, Math.ceil(C_calc / 10) * 10);
eq('设计容量不低于计算容量', R.batt.C_design >= C_calc, true);
eq('设计容量是步长整数倍', R.batt.C_design % 10, 0);
eq('步长改 5', PV.compute(Object.assign(cl(base), { capStep: 5 })).batt.C_design, Math.ceil(C_calc / 5) * 5);
eq('步长改 50', PV.compute(Object.assign(cl(base), { capStep: 50 })).batt.C_design, Math.ceil(C_calc / 50) * 50);
eq('步长改 100（整百下单）', PV.compute(Object.assign(cl(base), { capStep: 100 })).batt.C_design, Math.ceil(C_calc / 100) * 100);
eq('非法步长退回 10', PV.compute(Object.assign(cl(base), { capStep: 0 })).batt.C_design, Math.ceil(C_calc / 10) * 10);
eq('正好整倍时不再进位（消除末位误差）', PV.compute(Object.assign(cl(base), { nDay: 3 })).batt.C_design % 10, 0);
/* 下单模组数与实配对照 */
eq('按设计容量所需模组数', R.batt.N_p_design, Math.ceil(R.batt.C_design / R.batt.C_mod));
eq('实配 900 Ah 与模组并数一致', R.batt.C_real, R.batt.N_p * 100);
const tight = PV.compute(Object.assign(cl(base), { capStep: 100, cMod: 10 }));
eq('实配低于设计容量时给出增配提示', [tight.batt.C_real < tight.batt.C_design, /低于设计.*增配 \d+ 组/.test(tight.batt.design_note)], [true, true]);
eq('设计容量决定的模组并数', tight.batt.N_p_design, Math.ceil(tight.batt.C_design / 10));
eq('实配覆盖设计时提示达标', /满足|已覆盖/.test(PV.compute(Object.assign(cl(base), { nDay: 0.5 })).batt.design_note), true);
eq('空负载设计容量为 0（不造假数）', PV.compute(Object.assign(cl(base), { loads: [] })).batt.C_design, 0);
/* 界面 */
const fs = require('fs');
const DEF = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'assets', 'data.json'), 'utf8')).data.defaults.params;
const app = fs.readFileSync(path.join(__dirname, '..', 'assets', 'app.js'), 'utf8');
eq('储能段有圆整步长参数', DEF.some(x => x.key === 'capStep' && x.section === 'batt'), true);
eq('cMod 改名后仍说明是模组档位', /模组/.test(DEF.filter(x => x.key === 'cMod')[0].label + DEF.filter(x => x.key === 'cMod')[0].hint), true);
eq('界面显示计算容量与设计容量', app.indexOf('电池组计算容量') >= 0 && app.indexOf('设计容量') >= 0, true);
console.log('\n电池容量口径测试： ' + pass + ' 通过, ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
