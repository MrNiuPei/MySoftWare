/* =====================================================================
   金标准测试：断言计算内核复现《离网光伏电池设备计算报告.xlsx》的计算链。
   期望值取自该文件保存的公式结果（openpyxl data_only 读出的缓存值），非推测。
   覆盖 01 输入 → 02 负荷 → 03 辐照 → 04 阵列 → 05 储能 → 06 选型 → 07 成本
   与汇总看板的 9 项报告校核（另含第 10 项阴雨间隔回充，见 test-rainy-recharge.cjs）。运行： node test/test-report-parity.cjs
   ===================================================================== */
'use strict';
const path = require('path');
const PV = require(path.join(__dirname, '..', 'core', 'calc.js'));

let pass = 0, fail = 0;
function eq(name, got, want, tol) {
  const t = tol === undefined ? 1e-6 : tol;
  let ok;
  if (Array.isArray(want)) ok = Array.isArray(got) && got.length === want.length && want.every((w, k) => typeof w === 'number' ? (typeof got[k] === 'number' && Math.abs(got[k] - w) <= t) : got[k] === w);
  else if (typeof want === 'number') ok = typeof got === 'number' && isFinite(got) && Math.abs(got - want) <= t;
  else ok = got === want;
  if (ok) pass++; else { fail++; console.log('FAIL  ' + name + '  got=' + JSON.stringify(got) + '  want=' + JSON.stringify(want)); }
}

/* ---- 01_输入参数（报告 C 列原值） ---- */
const BOM = [
  { key: 'mod', auto: 'N_mod', price: 620 },
  { key: 'batt', auto: 'N_total', price: 4800 },
  { key: 'ctrl', auto: 'N_ctrl', price: 1800 },
  { key: 'inv', qty: 1, price: 3200 },
  { key: 'rack', qty: 1, price: 1800 },
  { key: 'combo', qty: 1, price: 800 },
  { key: 'cableDc', auto: 'cableDc', price: 28 },
  { key: 'cableAc', qty: 30, price: 12 },
  { key: 'breaker', qty: 2, price: 180 },
  { key: 'acspd', qty: 1, price: 650 },
  { key: 'box', qty: 1, price: 500 },
  { key: 'earth', qty: 1, price: 1200 },
  { key: 'work', qty: 1, price: 6000 },
  { key: 'other', qty: 1, price: 1500 }
];
const rpt = {
  loads: [
    { name: 'LED 照明灯具', cat: '照明', watt: 60, qty: 8, hours: 10, sim: 1 },
    { name: '网络摄像机', cat: '安防监控', watt: 15, qty: 4, hours: 24, sim: 1 },
    { name: '工业交换机 / 路由器', cat: '通信', watt: 12, qty: 1, hours: 24, sim: 1 },
    { name: '5G CPE / 无线回传', cat: '通信', watt: 25, qty: 1, hours: 24, sim: 1 },
    { name: '环境 / 气象传感器', cat: '监测', watt: 5, qty: 2, hours: 24, sim: 1 },
    { name: '信息发布显示屏', cat: '展示', watt: 80, qty: 1, hours: 8, sim: 0.8 },
    { name: '边缘计算网关 / 工控机', cat: '控制', watt: 35, qty: 1, hours: 24, sim: 1 },
    { name: '通风散热风扇', cat: '辅助', watt: 30, qty: 1, hours: 6, sim: 0.5 },
    { name: '备用小型水泵', cat: '辅助', watt: 120, qty: 1, hours: 1, sim: 0.3 },
    { name: '检修插座 / 充电', cat: '备用', watt: 100, qty: 1, hours: 2, sim: 0.3 }
  ],
  ghi: [2.2, 2.8, 3.4, 4.2, 4.7, 4.5, 5, 4.8, 4, 3.3, 2.5, 2.1],
  tilf: [1.3, 1.22, 1.1, 1, 0.92, 0.88, 0.9, 0.95, 1.03, 1.15, 1.26, 1.32],
  pshMode: 'worst',
  vSys: 48, vAc: 220, freq: 50,
  kSim: 0.8, etaInv: 0.92, etaWire: 0.97, kMargin: 1.2, kSurge: 2, cosPhi: 0.95,
  tilt: 30, azimuth: 0, tMax: 40, tMin: -10, dTemp: 25,
  module: { p: 550, voc: 49.8, vmp: 41.9, isc: 14, imp: 13.1, betaVoc: -0.0028, betaVmp: -0.0035, betaIsc: 0.0005 },
  fDust: 0.95, fWeak: 0.9, fMppt: 0.98, fDcLine: 0.98, fCharge: 0.95,
  nDay: 3, dod: 0.8, fBatt: 0.95, fTemp: 0.9, vMod: 51.2, cMod: 100, cRateChg: 0.5, cRateDis: 1,
  vMpptMax: 150, vMpptMin: 60, iCtrl: 60, kCtrl: 1.25,
  pInv: 3000, kInvSurge: 2, kInvP: 1.2,
  lDc: 20, uDrop: 0.03, kCond: 56, kGenMin: 1,
  bom: BOM
};
const cl = o => JSON.parse(JSON.stringify(o));
const round4 = x => Math.round(x * 1e4) / 1e4;
const R = PV.compute(cl(rpt));

/* ---- 02_负荷分析 ---- */
eq('F-01 逐设备日耗电量 H 列', R.loads.map(l => l.wh), [4800, 1440, 288, 600, 240, 512, 840, 90, 36, 60]);
eq('逐设备装机功率 I 列', R.loads.map(l => l.wp), [480, 60, 12, 25, 10, 80, 35, 30, 120, 100]);
eq('合计 H14 / I14', [R.sumWh, R.sumWp], [8906, 952]);
eq('E_ac 交流日耗电量 C18', R.load.E_ac, 8.906);
eq('F-02 P_peak 峰值负载功率 C22', R.load.P_peak, 0.7616);
eq('P_surge 启动浪涌功率 C23', R.load.P_surge, 1.5232);
eq('F-03 E_dc 直流侧日需电量 C25', R.load.E_dc, 11.975795607351, 1e-9);
eq('P_avg 日均负载功率 C26', R.load.P_avg, 0.371083333333333, 1e-9);

/* ---- 03_辐照资源 ---- */
eq('F-05 修正后 PSH E 列', R.res.months.map(m => m.pshC), [2.86, 3.416, 3.74, 4.2, 4.324, 3.96, 4.5, 4.56, 4.12, 3.795, 3.15, 2.772]);
eq('月辐照量 G 列合计', R.res.GHI_year, 1324.9);
eq('GHI_avg 年日均水平面辐照', R.res.GHI_avg, 3.625);
eq('PSH_min 最差月修正后 PSH', R.res.PSH_min, 2.772);
eq('PSH_max 最好月修正后 PSH', R.res.PSH_max, 4.56);
eq('PSH_avg 年均修正后 PSH', R.res.PSH_avg, 3.78308333333333, 1e-9);
eq('最差月月份（12 月）', R.res.worstMonth, 12);
eq('设计采用 PSH_d = 最差月', R.res.PSH_d, 2.772);

/* ---- 04_光伏阵列 ---- */
eq('T_cell 组件最高工作温度 D10', R.pv.T_cell, 65);
eq('F-06 Voc_max 低温开路电压 D11', R.pv.Voc_max, 54.6804);
eq('F-07 Vmp_min 高温工作电压 D12', R.pv.Vmp_min, 36.034);
eq('Isc_max 高温短路电流 D13', R.pv.Isc_max, 14.28);
eq('F-08 Ns_max 最大串联数 D16', R.pv.Ns_max, 2);
eq('F-08 Ns_min 最小串联数 D17', R.pv.Ns_min, 2);
eq('电压窗口可行性 D18', R.pv.window, '可行');
eq('选定串联数 Ns D19', R.pv.Ns, 2);
eq('单串 STC 功率 P_str D20', R.pv.P_str, 1100);
eq('F-09 eta_sys 综合系数 D21', R.pv.eta_sys, 0.7800849, 1e-9);
eq('F-10 P_req 理论所需阵列功率 D24', R.pv.P_req, 5538.20819454965, 1e-8);
eq('F-11 Np 所需并联串数 D25', R.pv.Np, 6);
eq('组件总块数 N_mod D26', R.pv.N_mod, 12);
eq('实际装机容量 P_inst D27 / kWp D28', [R.pv.P_inst, R.pv.P_inst_kW], [6600, 6.6]);
eq('阵列低温开路电压 D29', R.pv.V_oc_arr, 109.3608);
eq('阵列高温工作电压 D30', R.pv.V_mp_arr, 72.068);
eq('阵列短路电流 D31', R.pv.I_sc_arr, 85.68);
eq('阵列最大功率电流 D32', R.pv.I_mp_arr, 78.6);
eq('F-12 前项 最差月日发电量 E_gen D33', R.pv.E_gen, 14.27180926248, 1e-9);
eq('F-12 最差月发电裕度 k_gen D34', R.pv.k_gen, 1.19172117915236, 1e-9);
eq('发电裕度结论 D35', R.pv.k_gen_text, '满足');

/* ---- 04 月度发电量与负荷需求校核 ---- */
eq('1 月发电量 D42', R.monthly.rows[0].gen, 456.4713597444, 1e-8);
eq('1 月负荷需求 E42', R.monthly.rows[0].load, 371.24966382788, 1e-8);
eq('1 月盈余 F42', R.monthly.rows[0].surplus, 85.2216959165201, 1e-8);
eq('1 月自给率 G42', R.monthly.rows[0].ratio, 1.22955359753815, 1e-9);
eq('12 月自给率 = 最差月裕度', R.monthly.rows[11].ratio, R.pv.k_gen, 1e-9);
eq('全年发电量 D54', R.monthly.year.gen, 7113.40027399386, 1e-7);
eq('全年负荷需电量 E54', R.monthly.year.load, 4371.1653966831, 1e-7);
eq('全年盈余 F54', R.monthly.year.surplus, 2742.23487731076, 1e-7);
eq('全年自给率 G54', R.monthly.year.ratio, 1.62734640043399, 1e-9);
eq('全年天数合计', R.monthly.year.days, 365);

/* ---- 05_储能电池 ---- */
eq('F-13 E_batt 所需电池标称容量 D17', R.batt.E_batt, 43.7711827754056, 1e-9);
eq('C_req 折算所需容量 D18', R.batt.C_req, 911.899641154283, 1e-8);
eq('E_mod 单模块标称能量 D19', R.batt.E_mod, 5.12);
eq('F-14 N_s 模块串联数 D20', R.batt.N_s, 1);
eq('F-14 N_p 模块并联数 D21', R.batt.N_p, 9);
eq('电池模块总数 D22', R.batt.N_total, 9);
eq('实际标称容量 E_real D23', R.batt.E_real, 46.08);
eq('实际系统容量 C_real D24', R.batt.C_real, 900);
eq('实际交流可用容量 E_use D25', R.batt.E_use, 28.127305728, 1e-9);
eq('F-15 实际自给天数 N_real D26', R.batt.N_real, 3.15824227801482, 1e-9);
eq('自给天数结论 D27', R.batt.N_real_text, '满足');
eq('持续放电电流 I_dis D28', R.batt.I_dis, 8.40315519323672, 1e-9);
eq('峰值放电电流 I_pk D29', R.batt.I_pk, 17.2463768115942, 1e-9);
eq('最大充电电流 I_chg D30', R.batt.I_chg, 78.6);
eq('最大充电倍率 rate_chg D31', R.batt.rate_chg, 0.0873333333333334, 1e-9);
eq('峰值放电倍率 rate_dis D32', R.batt.rate_dis, 0.0191626409017713, 1e-9);
eq('充电倍率校核 D33', R.batt.rate_chg_text, '满足');
eq('放电倍率校核 D34', R.batt.rate_dis_text, '满足');

/* ---- 06_设备选型 ---- */
eq('F-16 I_req 所需控制器总电流 D9', R.dev.I_req, 107.1);
eq('F-16 N_ctrl 控制器台数 D10', R.dev.N_ctrl, 2);
eq('控制器电压校核 D11', R.dev.ctrl_v_text, '满足');
eq('控制器电流校核 D12', R.dev.ctrl_i_text, '满足');
eq('F-17 P_cont 所需持续输出 D17', R.dev.P_cont, 913.92);
eq('F-17 逆变器浪涌能力 D18', R.dev.P_sur_cap, 6000);
eq('逆变器功率校核 D19', R.dev.inv_p_text, '满足');
eq('逆变器浪涌校核 D20', R.dev.inv_s_text, '满足');
eq('交流侧计算电流 D21', R.dev.I_ac, 3.64401913875598, 1e-9);
eq('直流侧允许压降值 D24', R.dev.dU, 1.44);
eq('F-18 直流电缆计算截面 D25', R.dev.S_dc, 38.9880952380953, 1e-8);
eq('直流保护器件额定 D27', R.dev.I_fuse, 107.1);
eq('汇流箱进线回路 D28', R.dev.N_in, 6);

/* ---- 07_成本与 BOM ---- */
eq('组件行金额（12 × 620）', R.cost.items.filter(x => x.key === 'mod')[0].amt, 7440);
eq('电池行金额（9 × 4800）', R.cost.items.filter(x => x.key === 'batt')[0].amt, 43200);
eq('控制器行金额（2 × 1800）', R.cost.items.filter(x => x.key === 'ctrl')[0].amt, 3600);
eq('直流电缆行金额（40 × 28）', R.cost.items.filter(x => x.key === 'cableDc')[0].amt, 1120);
eq('CAPEX 系统总投资 H18', R.cost.CAPEX, 71730);
eq('金额占比合计 I18', R.cost.items.reduce((s, x) => s + x.ratio, 0), 1, 1e-9);
eq('F-19 c_pv 单位装机造价', R.cost.c_pv, 10.8681818181818, 1e-9);
eq('F-19 c_bat 单位储能造价', R.cost.c_bat, 1556.640625);
eq('全年理论发电量 E_year', R.cost.E_year, 7113.40027399386, 1e-7);
eq('全年负荷需电量 E_load', R.cost.E_load, 4371.1653966831, 1e-7);
eq('F-19 k_year 全年发电自给率', R.cost.k_year, 1.62734640043399, 1e-9);

/* ---- 汇总看板 · 关键指标 ---- */
eq('看板 日交流耗电量', R.kpi.E_ac, 8.906);
eq('看板 直流侧日需电量', R.kpi.E_dc, 11.975795607351, 1e-9);
eq('看板 光伏装机容量 kWp', R.kpi.P_inst_kW, 6.6);
eq('看板 组件总块数', R.kpi.N_mod, 12);
eq('看板 电池标称容量 kWh', R.kpi.E_real, 46.08);
eq('看板 实际自给天数', R.kpi.N_real, 3.15824227801482, 1e-9);
eq('看板 最差月发电裕度', R.kpi.k_gen, 1.19172117915236, 1e-9);
eq('看板 系统总投资', R.kpi.CAPEX, 71730);

/* ---- 汇总看板 · 9 项设计校核 ---- */
const ck = R.checks;
eq('报告九项仍同序，回充紧随储能自给', Object.keys(ck), ['gen', 'autonomy', 'recharge', 'voc', 'mppt', 'ctrl', 'invP', 'invSurge', 'charge', 'self']);
eq('最差月发电裕度校核', [ck.gen.value, ck.gen.pass, ck.gen.text], [1.19172117915236, true, '满足']);
eq('储能自给天数校核', [ck.autonomy.value, ck.autonomy.pass, ck.autonomy.text], [3.15824227801482, true, '满足']);
eq('阵列开路电压校核', [ck.voc.value, ck.voc.limit, ck.voc.text], [109.3608, 150, '满足']);
eq('MPPT 工作电压校核', [ck.mppt.value, ck.mppt.limit, ck.mppt.text], [72.068, 60, '满足']);
eq('控制器电流校核', [ck.ctrl.value, ck.ctrl.limit, ck.ctrl.text], [120, 107.1, '满足']);
eq('逆变器持续功率校核', [ck.invP.value, ck.invP.limit, ck.invP.text], [3000, 913.92, '满足']);
eq('逆变器浪涌能力校核', [ck.invSurge.value, ck.invSurge.limit, ck.invSurge.text], [6000, 1523.2, '满足']);
eq('电池充电倍率校核', [ck.charge.value, ck.charge.limit, ck.charge.text], [0.0873333333333334, 0.5, '满足']);
eq('全年发电自给率校核', [ck.self.value, ck.self.pass, ck.self.text], [1.62734640043399, true, '满足']);
eq('报告九项全通过（硬性零越限）', [R.summary.failed.filter(k => k !== 'recharge').length, R.summary.hard.length], [0, 0]);
eq('阴雨间隔回充按默认 7 天判需留意', [R.checks.recharge.pass, R.checks.recharge.text], [false, '需扩容']);
eq('充满天数 15.25 天 / 年均 4.67 天', [round4(R.batt.t_full), round4(R.batt.t_full_avg)], [15.2512, 4.6679]);
eq('回充属建议项不属硬性', R.summary.advisory.indexOf('recharge') >= 0, true);

/* ---- 取值规则：取整语义与边界防御 ---- */
const t1 = cl(rpt); t1.tMin = 25; t1.ghi = [4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4]; t1.tilf = [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1];
const r1 = PV.compute(t1);
eq('INT 向下取整：25 ℃ 时 150/49.8 → 3 串', r1.pv.Ns_max, 3);
eq('ROUNDUP 向上取整：60/41.9 → 2 串', r1.pv.Ns_min, 2);
eq('−10 ℃ 低温抬升后 INT 只到 2 串', PV.compute(Object.assign(cl(rpt), { ghi: t1.ghi, tilf: t1.tilf })).pv.Ns_max, 2);
eq('Np 向上取整不留小数', r1.pv.Np, Math.ceil(r1.pv.P_req / r1.pv.P_str));
const t2 = cl(rpt); t2.vMpptMax = 100;
const r2 = PV.compute(t2);
eq('窗口无解时给出结论', r2.pv.window, '需调整电压等级');
eq('窗口无解计入硬性校核', r2.summary.hard.indexOf('window') >= 0, true);
const t3 = cl(rpt); t3.loads = [];
const r3 = PV.compute(t3);
eq('空负载不崩：E_ac=0', r3.load.E_ac, 0);
eq('空负载 E_dc 归零', r3.load.E_dc, 0);
eq('空负载不产出负零并联数', Object.is(r3.pv.Np, -0), false);
eq('空负载装机容量 0', r3.pv.N_mod, 0);
eq('空负载校核转待输入', r3.checks.gen.text, '待输入');
const t4 = cl(rpt); t4.etaInv = 0;
const r4 = PV.compute(t4);
eq('零效率报输入错误', r4.errors.some(e => /η_inv|逆变器效率/.test(e)), true);

console.log('\n报告金标准： ' + pass + ' 通过, ' + fail + ' 失败');
process.exit(fail ? 1 : 0);