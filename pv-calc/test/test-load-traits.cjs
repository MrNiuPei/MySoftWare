/* =====================================================================
   负荷制式测试：每行带「电压等级 + 直流/交流」，AC 走报告原链，
   DC 直供支路不经逆变器（不乘 η_inv），全直流时交流侧参数与逆变器校核不适用。
   运行： node test/test-load-traits.cjs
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
const shell = {
  ghi: [4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4], tilf: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  vSys: 48, vAc: 220, kSim: 0.8, etaInv: 0.92, etaWire: 0.97, kMargin: 1.2, kSurge: 2, cosPhi: 0.95,
  tMax: 40, tMin: -10, dTemp: 25,
  module: { p: 550, voc: 49.8, vmp: 41.9, isc: 14, imp: 13.1, betaVoc: -0.0028, betaVmp: -0.0035, betaIsc: 0.0005 },
  fDust: 0.95, fWeak: 0.9, fMppt: 0.98, fDcLine: 0.98, fCharge: 0.95,
  nDay: 3, dod: 0.8, fBatt: 0.95, fTemp: 0.9, vMod: 51.2, cMod: 100, cRateChg: 0.5, cRateDis: 1,
  vMpptMax: 150, vMpptMin: 60, iCtrl: 60, kCtrl: 1.25, pInv: 3000, kInvSurge: 2, kInvP: 1.2,
  lDc: 20, uDrop: 0.03, kCond: 56, kGenMin: 1, bom: []
};
const cl = o => JSON.parse(JSON.stringify(o));

/* 1. 全交流 = 报告原口径（一字不改） */
const allAc = PV.compute(Object.assign(cl(shell), { loads: [{ name: '灯', watt: 60, qty: 8, hours: 10, sim: 1, ac: true, volt: 220 }] }));
eq('全交流判为 ac 制式', allAc.load.kind, 'ac');
eq('交流侧日耗电量 = ΣH ÷ 1000', allAc.load.E_ac, 4.8);
eq('直流侧负荷为 0', allAc.load.E_dcLoad, 0);
eq('F-03 光伏侧日电量仍含 η_inv', allAc.load.E_dc, 4.8 / (0.92 * 0.97) * 1.2);
eq('F-13 电池容量仍含 η_inv', allAc.batt.E_batt, 4.8 * 3 / (0.92 * 0.97 * 0.8 * 0.95 * 0.9));
eq('逆变器持续功率按交流峰值', allAc.dev.P_cont, 480 * 0.8 * 1.2);
eq('交流计算电流按 cosφ', allAc.dev.I_ac, 384 / (220 * 0.95));
eq('逆变器两项校核参与判定', [allAc.checks.invP.pass, allAc.checks.invSurge.pass], [true, true]);

/* 2. 全直流：不经逆变器，交流侧不适用 */
const allDc = PV.compute(Object.assign(cl(shell), { loads: [{ name: '枪机', watt: 15, qty: 4, hours: 24, sim: 1, ac: false, volt: 48 }] }));
eq('全直流判为 dc 制式', allDc.load.kind, 'dc');
eq('直流侧日耗电量 = ΣH ÷ 1000', allDc.load.E_dcLoad, 1.44);
eq('交流侧日耗电量为 0', allDc.load.E_ac, 0);
eq('光伏侧日电量不乘 η_inv，只除线损', allDc.load.E_dc, 1.44 / 0.97 * 1.2);
eq('电池容量不乘 η_inv', allDc.batt.E_batt, 1.44 * 3 / (0.97 * 0.8 * 0.95 * 0.9));
eq('实际自给天数同基准反算', allDc.batt.N_real, allDc.batt.E_use / allDc.load.E_total);
eq('持续放电电流按直流支路', allDc.batt.I_dis, 1.44 * 1000 / 24 / 48);
eq('峰值放电电流 = 交流侧÷(V_sys×η_inv) + 直流侧÷V_sys', allDc.batt.I_pk, 60 * 0.8 / 48);
eq('E_use 不再乘 η_inv', allDc.batt.E_use, allDc.batt.E_real * 0.8 * 0.95 * 0.9 * 0.97);
eq('交流侧参数无定义', isFinite(allDc.dev.I_ac), false);
eq('逆变器校核转不适用', [allDc.checks.invP.text, allDc.checks.invSurge.text], ['不适用', '不适用']);
eq('不适用项不计入硬性', allDc.summary.hard.length, 0);
eq('发电裕度仍按光伏侧日电量', allDc.pv.k_gen, allDc.pv.E_gen / allDc.load.E_dc);
eq('全直流时不报交流参数缺失错误', allDc.errors.filter(e => /交流|功率因数|逆变器效率/.test(e)).length, 0);
const BOM = [{ key: 'mod', auto: 'N_mod', price: 620 }, { key: 'inv', qty: 1, price: 3200 },
  { key: 'cableAc', qty: 30, price: 12 }, { key: 'acspd', qty: 1, price: 650 }, { key: 'box', qty: 1, price: 500 }];
const dcBom = PV.compute(Object.assign(cl(shell), { loads: [{ name: '枪机', watt: 15, qty: 4, hours: 24, ac: false, volt: 48 }], bom: BOM }));
eq('全直流方案不配逆变器/交流电缆/交流配电', dcBom.cost.items.filter(function (x) { return ['inv', 'cableAc', 'acspd'].indexOf(x.key) >= 0; }).map(x => x.qty), [0, 0, 0]);
eq('交流支路标注不适用', dcBom.cost.items.filter(function (x) { return x.key === 'inv'; })[0].note, '全直流方案不配');
eq('其余行照计（组件数按阵列计算、配电箱保留）', dcBom.cost.CAPEX, dcBom.pv.N_mod * 620 + 500);
const mixBom = PV.compute(Object.assign(cl(shell), { loads: [
  { name: '显示屏', watt: 80, qty: 1, hours: 8, ac: true, volt: 220 }, { name: '枪机', watt: 15, qty: 4, hours: 24, ac: false, volt: 48 }], bom: BOM }));
eq('含交流负荷时交流侧照常计价', mixBom.cost.items.filter(function (x) { return x.key === 'inv'; })[0].qty, 1);

/* 3. 交直混合：两侧各自折算后相加 */
const mix = PV.compute(Object.assign(cl(shell), { loads: [
  { name: '显示屏', watt: 80, qty: 1, hours: 8, sim: 1, ac: true, volt: 220 },
  { name: '枪机', watt: 15, qty: 4, hours: 24, sim: 1, ac: false, volt: 48 }] }));
eq('混合判为 mixed', mix.load.kind, 'mixed');
eq('交流侧 0.64 kWh', mix.load.E_ac, 0.64);
eq('直流侧 1.44 kWh', mix.load.E_dcLoad, 1.44);
eq('总日耗电 2.08 kWh', mix.load.E_total, 2.08);
eq('光伏侧日电量 = 两侧各自折算 × k_margin', mix.load.E_dc, (0.64 / (0.92 * 0.97) + 1.44 / 0.97) * 1.2);
eq('电池容量 = 两侧各自折算 × N_day ÷ (DOD×η_batt×f_temp)', mix.batt.E_batt, (0.64 / (0.92 * 0.97) + 1.44 / 0.97) * 3 / (0.8 * 0.95 * 0.9));
eq('峰值功率仍取总装机 × k_sim', mix.load.P_peak, (80 + 60) * 0.8 / 1000);
eq('逆变器只看交流侧峰值', mix.dev.P_cont, 80 * 0.8 * 1.2);
eq('电池峰值电流分侧相加', mix.batt.I_pk, 80 * 0.8 / (48 * 0.92) + 60 * 0.8 / 48);
eq('混合制式仍参与逆变器校核', mix.checks.invP.text, '满足');

/* 4. 电压等级：直流负载电压与母线不一致要提示 */
const voltBad = PV.compute(Object.assign(cl(shell), { loads: [{ name: '摄像机', watt: 15, qty: 4, hours: 24, sim: 1, ac: false, volt: 12 }] }));
eq('直流设备电压 ≠ V_sys 给出提示', voltBad.warnings.some(w => /DC-DC|电压/.test(w)), true);
const voltOk = PV.compute(Object.assign(cl(shell), { loads: [{ name: '摄像机', watt: 15, qty: 4, hours: 24, sim: 1, ac: false, volt: 48 }] }));
eq('电压一致时不提示', voltOk.warnings.some(w => /DC-DC/.test(w)), false);
const acVolt = PV.compute(Object.assign(cl(shell), { loads: [{ name: '显示器', watt: 45, qty: 1, hours: 8, sim: 1, ac: true, volt: 110 }] }));
eq('交流设备电压 ≠ V_ac 给出提示', acVolt.warnings.some(w => /交流电压|110/.test(w)), true);
eq('负载行保留制式与电压字段', [voltBad.loads[0].ac, voltBad.loads[0].volt], [false, 12]);
eq('无交流设备时交流参数不参与校验', PV.compute(Object.assign(cl(shell), { loads: [{ watt: 15, qty: 4, hours: 24, ac: false, volt: 48 }], vAc: 0, pInv: 0 })).errors.some(e => /交流输出电压|逆变器额定/.test(e)), false);
console.log('\n负荷制式测试： ' + pass + ' 通过, ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
