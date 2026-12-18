/* =====================================================================
   与 Excel 报告对账：读取 tools/dump-excel.py 导出的缓存值，用报告自己的
   01/02/03 表搭出输入，喂给 core/calc.js，再逐格比对 04/05/06/07 与汇总看板
   的计算结果。这是「页面数字 == Excel 数字」的可复跑证明。
   用法（两步，PowerShell）：
     python tools/dump-excel.py "E:/AI WORK/WorkBuddy/离网光伏电池设备计算报告.xlsx" tools/excel-cached.json
     node tools/verify-excel.cjs
   可选环境变量 XLSX_JSON 指定别的导出文件。
   ===================================================================== */
'use strict';
const fs = require('fs'), path = require('path');
const PV = require(path.join(__dirname, '..', 'core', 'calc.js'));
const file = process.env.XLSX_JSON || path.join(__dirname, 'excel-cached.json');
if (!fs.existsSync(file)) {
  console.log('缺少 ' + file + '\n先跑： python tools/dump-excel.py "<报告.xlsx>" tools/excel-cached.json');
  process.exit(2);
}
const XLS = JSON.parse(fs.readFileSync(file, 'utf8'));
const A = XLS['01_输入参数'], B = XLS['02_负荷分析'], C = XLS['03_辐照资源'], D = XLS['04_光伏阵列'], E = XLS['05_储能电池'], F = XLS['06_设备选型'], G = XLS['07_成本与BOM'], K = XLS['汇总看板'];
const num = (o, k) => (typeof o[k] === 'number' ? o[k] : parseFloat(o[k]));
/* 输入完全取报告自己的表，不写死任何数字 */
const loads = [];
for (let r = 4; r <= 13; r++) {
  if (!B['D' + r]) continue;
  loads.push({ name: B['B' + r] || '', cat: B['C' + r] || '', watt: num(B, 'D' + r), qty: num(B, 'E' + r), hours: num(B, 'F' + r), sim: num(B, 'G' + r) });
}
const ghi = [], tilf = [];
for (let m = 4; m <= 15; m++) { ghi.push(num(C, 'B' + m)); tilf.push(num(C, 'D' + m)); }
const bom = [];
for (let r = 4; r <= 17; r++) {
  if (!G['H' + r]) continue;
  bom.push({ key: 'row' + r, name: G['C' + r], qty: num(G, 'F' + r), price: num(G, 'G' + r) });
}
const input = {
  loads: loads, ghi: ghi, tilf: tilf, pshMode: 'worst',
  vSys: num(A, 'C8'), vAc: num(A, 'C9'), kSim: num(A, 'C12'), etaInv: num(A, 'C13'), etaWire: num(A, 'C14'),
  kMargin: num(A, 'C15'), kSurge: num(A, 'C16'), cosPhi: num(A, 'C17'),
  tilt: num(A, 'C19'), azimuth: num(A, 'C20'), tMax: num(A, 'C21'), tMin: num(A, 'C22'), dTemp: num(A, 'C23'),
  module: { p: num(A, 'C25'), voc: num(A, 'C26'), vmp: num(A, 'C27'), isc: num(A, 'C28'), imp: num(A, 'C29'),
    betaVoc: num(A, 'C30'), betaVmp: num(A, 'C31'), betaIsc: num(A, 'C32') },
  fDust: num(A, 'C34'), fWeak: num(A, 'C35'), fMppt: num(A, 'C36'), fDcLine: num(A, 'C37'), fCharge: num(A, 'C38'),
  nDay: num(A, 'C40'), dod: num(A, 'C41'), fBatt: num(A, 'C42'), fTemp: num(A, 'C43'),
  vMod: num(A, 'C44'), cMod: num(A, 'C45'), cRateChg: num(A, 'C46'), cRateDis: num(A, 'C47'),
  vMpptMax: num(A, 'C49'), vMpptMin: num(A, 'C50'), iCtrl: num(A, 'C51'), kCtrl: num(A, 'C52'),
  pInv: num(A, 'C54'), kInvSurge: num(A, 'C55'), kInvP: num(A, 'C56'),
  lDc: num(A, 'C58'), uDrop: num(A, 'C59'), kCond: num(A, 'C60'), kGenMin: num(A, 'C62'), nSeries: 0, bom: bom
};
const R = PV.compute(input);
/* 待比对：Excel 单元格 → 内核字段 */
const CASES = [
  ['02 H14 设备日耗电合计', num(B, 'H14'), R.sumWh],
  ['02 I14 装机功率合计', num(B, 'I14'), R.sumWp],
  ['02 C18 交流日耗电量 E_ac', num(B, 'C18'), R.load.E_ac],
  ['02 C22 峰值负载功率 P_peak', num(B, 'C22'), R.load.P_peak],
  ['02 C23 启动浪涌功率 P_surge', num(B, 'C23'), R.load.P_surge],
  ['02 C25 直流侧日需电量 E_dc', num(B, 'C25'), R.load.E_dc],
  ['02 C26 日均负载功率 P_avg', num(B, 'C26'), R.load.P_avg],
  ['03 C20 年日均水平面辐照', num(C, 'C20'), R.res.GHI_avg],
  ['03 C21 最差月修正后 PSH', num(C, 'C21'), R.res.PSH_min],
  ['03 C22 最好月修正后 PSH', num(C, 'C22'), R.res.PSH_max],
  ['03 C23 年均修正后 PSH', num(C, 'C23'), R.res.PSH_avg],
  ['03 C24 年水平面总辐照', num(C, 'C24'), R.res.GHI_year],
  ['03 C25 设计采用 PSH_d', num(C, 'C25'), R.res.PSH_d],
  ['04 D10 组件最高工作温度', num(D, 'D10'), R.pv.T_cell],
  ['04 D11 低温修正开路电压', num(D, 'D11'), R.pv.Voc_max],
  ['04 D12 高温修正工作电压', num(D, 'D12'), R.pv.Vmp_min],
  ['04 D13 高温修正短路电流', num(D, 'D13'), R.pv.Isc_max],
  ['04 D16 最大串联数 Ns_max', num(D, 'D16'), R.pv.Ns_max],
  ['04 D17 最小串联数 Ns_min', num(D, 'D17'), R.pv.Ns_min],
  ['04 D19 选定串联数 Ns', num(D, 'D19'), R.pv.Ns],
  ['04 D20 单串 STC 功率', num(D, 'D20'), R.pv.P_str],
  ['04 D21 发电系统综合系数', num(D, 'D21'), R.pv.eta_sys],
  ['04 D24 理论所需阵列功率', num(D, 'D24'), R.pv.P_req],
  ['04 D25 所需并联串数 Np', num(D, 'D25'), R.pv.Np],
  ['04 D26 组件总块数 N_mod', num(D, 'D26'), R.pv.N_mod],
  ['04 D27 实际装机容量 Wp', num(D, 'D27'), R.pv.P_inst],
  ['04 D29 阵列低温开路电压', num(D, 'D29'), R.pv.V_oc_arr],
  ['04 D30 阵列高温工作电压', num(D, 'D30'), R.pv.V_mp_arr],
  ['04 D31 阵列短路电流', num(D, 'D31'), R.pv.I_sc_arr],
  ['04 D32 阵列最大功率电流', num(D, 'D32'), R.pv.I_mp_arr],
  ['04 D33 最差月日发电量', num(D, 'D33'), R.pv.E_gen],
  ['04 D34 最差月发电裕度', num(D, 'D34'), R.pv.k_gen],
  ['05 D17 所需电池标称容量', num(E, 'D17'), R.batt.E_batt],
  ['05 D18 折算所需容量 Ah', num(E, 'D18'), R.batt.C_req],
  ['05 D19 单模块标称能量', num(E, 'D19'), R.batt.E_mod],
  ['05 D20 模块串联数', num(E, 'D20'), R.batt.N_s],
  ['05 D21 模块并联数', num(E, 'D21'), R.batt.N_p],
  ['05 D22 电池模块总数', num(E, 'D22'), R.batt.N_total],
  ['05 D23 实际标称容量', num(E, 'D23'), R.batt.E_real],
  ['05 D24 实际系统容量 Ah', num(E, 'D24'), R.batt.C_real],
  ['05 D25 实际交流可用容量', num(E, 'D25'), R.batt.E_use],
  ['05 D26 实际自给天数', num(E, 'D26'), R.batt.N_real],
  ['05 D28 持续放电电流', num(E, 'D28'), R.batt.I_dis],
  ['05 D29 峰值放电电流', num(E, 'D29'), R.batt.I_pk],
  ['05 D30 最大充电电流', num(E, 'D30'), R.batt.I_chg],
  ['05 D31 最大充电倍率', num(E, 'D31'), R.batt.rate_chg],
  ['05 D32 峰值放电倍率', num(E, 'D32'), R.batt.rate_dis],
  ['06 D9 所需控制器电流', num(F, 'D9'), R.dev.I_req],
  ['06 D10 控制器台数', num(F, 'D10'), R.dev.N_ctrl],
  ['06 D17 逆变器所需持续输出', num(F, 'D17'), R.dev.P_cont],
  ['06 D18 逆变器浪涌能力', num(F, 'D18'), R.dev.P_sur_cap],
  ['06 D21 交流侧计算电流', num(F, 'D21'), R.dev.I_ac],
  ['06 D24 直流侧允许压降', num(F, 'D24'), R.dev.dU],
  ['06 D25 直流电缆计算截面', num(F, 'D25'), R.dev.S_dc],
  ['06 D27 直流保护器件额定', num(F, 'D27'), R.dev.I_fuse],
  ['06 D28 汇流箱进线回路', num(F, 'D28'), R.dev.N_in],
  ['07 H18 系统总投资', num(G, 'H18'), R.cost.CAPEX],
  ['07 C23 单位装机造价', num(G, 'C23'), R.cost.c_pv],
  ['07 C24 单位储能造价', num(G, 'C24'), R.cost.c_bat],
  ['07 C25 全年理论发电量', num(G, 'C25'), R.cost.E_year],
  ['07 C26 全年负荷需电量', num(G, 'C26'), R.cost.E_load],
  ['07 C27 全年发电自给率', num(G, 'C27'), R.cost.k_year],
  ['看板 C5 直流侧日需电量', num(K, 'C6'), R.kpi.E_dc],
  ['看板 E6 光伏装机容量 kWp', num(K, 'E6'), R.kpi.P_inst_kW],
  ['看板 G6 组件总块数', num(K, 'G6'), R.kpi.N_mod],
  ['看板 A8 电池标称容量 kWh', num(K, 'A8'), R.kpi.E_real],
  ['看板 C8 实际自给天数', num(K, 'C8'), R.kpi.N_real],
  ['看板 E8 最差月发电裕度', num(K, 'E8'), R.kpi.k_gen],
  ['看板 G8 系统总投资', num(K, 'G8'), R.kpi.CAPEX]
];
/* 月度校核区：04 D42:G53 与 04 D54:G54 */
const MO = ['31', '28', '31', '30', '31', '30', '31', '31', '30', '31', '30', '31'];
const rows = [];
for (let i = 0; i < 12; i++) rows.push(['04 D' + (42 + i) + ' ' + (i + 1) + ' 月发电量', num(D, 'D' + (42 + i)), R.monthly.rows[i].gen],
  ['04 E' + (42 + i) + ' ' + (i + 1) + ' 月负荷', num(D, 'E' + (42 + i)), R.monthly.rows[i].load],
  ['04 G' + (42 + i) + ' ' + (i + 1) + ' 月自给率', num(D, 'G' + (42 + i)), R.monthly.rows[i].ratio]);
const all = CASES.concat(rows);
let bad = 0;
console.log('内核 v' + PV.version + ' vs ' + path.basename(file));
console.log('-'.repeat(78));
all.forEach(function (c) {
  const d = Math.abs(c[1] - c[2]);
  const rel = c[1] ? d / Math.abs(c[1]) : d;
  const ok = d <= 1e-6 || rel <= 1e-9;
  if (!ok) { bad++; console.log('× ' + c[0] + '  excel=' + c[1] + '  页面=' + c[2] + '  Δ=' + d.toExponential(2)); }
});
console.log('比对标数 ' + all.length + '，不一致 ' + bad);
if (!bad) {
  console.log('✓ 页面计算过程与 Excel 报告逐格一致（含 12 个月发电量/负荷/自给率）');
  console.log('  校核项（报告九项 + 阴雨回充）：' + Object.keys(R.checks).map(k => R.checks[k].name + '=' + R.checks[k].text).join('，'));
}
process.exit(bad ? 1 : 0);
