/* ==========================================================================
   PV 离网光伏选型计算内核
   口径来源：《离网光伏电池设备计算报告.xlsx》七张工作表逐公式对齐——
   01_输入参数 / 02_负荷分析 / 03_辐照资源 / 04_光伏阵列 / 05_储能电池 /
   06_设备选型 / 07_成本与BOM；附录 F-01~F-19 是公式编号，注释给出对应
   表与单元格。取整沿用 Excel 语义（INT 向下、ROUNDUP 远离零）。
   纯函数、零依赖；UMD 包装，浏览器 <script> 与 Node require 共用同一份。
   ========================================================================== */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) { module.exports = factory(); }
  else { root.PVCalc = factory(); }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var VERSION = '2.0.0';
  var DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

  /* ---- Excel 数值语义 ---- */
  function num(v, d) {
    var n = (typeof v === 'number') ? v : parseFloat(v);
    return isFinite(n) ? n : (isFinite(d) ? d : NaN);
  }
  /* ROUND(x, d)：四舍五入，逢半远离零（与 Excel 一致） */
  function round(x, d) {
    if (!isFinite(x)) return x;
    var p = Math.pow(10, d || 0);
    var s = x < 0 ? -1 : 1;
    return s * Math.round(Math.abs(x) * p + 1e-9) / p;
  }
  /* ROUNDUP(x, d)：远离零方向取整，先消掉二进制末位误差，
     使 48/51.2 这类边界值与 Excel 一样取整，不因末位多算一档 */
  function roundup(x, d) {
    if (!isFinite(x)) return x;
    if (x === 0) return 0;
    var p = Math.pow(10, d || 0);
    var scaled = Math.round(Math.abs(x) * p * 1e9) / 1e9;
    var s = x < 0 ? -1 : 1;
    return s * Math.ceil(scaled - 1e-9) / p;
  }
  /* INT(x)：向下取整（报告 D16 最大串联数用 INT，不得四舍五入） */
  function int(x) {
    if (!isFinite(x)) return x;
    return Math.floor(Math.round(x * 1e9) / 1e9);
  }
  /* 除法保护：分母为 0 或空 → NaN，界面显示「待输入」 */
  function div(a, b) { return (isFinite(a) && isFinite(b) && b !== 0) ? a / b : NaN; }
  function avg(a) { var s = 0, k = 0; for (var i = 0; i < a.length; i++) { if (isFinite(a[i])) { s += a[i]; k++; } } return k ? s / k : NaN; }
  function sum(a) { var s = 0; for (var i = 0; i < a.length; i++) { if (isFinite(a[i])) s += a[i]; } return s; }

  /* ---- 输入校验（对应 01_输入参数 C 列的取值边界） ---- */
  function validate(i) {
    var e = [], w = [];
    function pos(v, name) {
      var x = num(v, NaN);
      if (!isFinite(x)) { e.push(name + ' 不是有效数字'); return false; }
      if (x <= 0) { e.push(name + ' 必须大于 0'); return false; }
      return true;
    }
    var hasAcIn = (i.loads || []).some(function (L0) {
      var L = L0 || {};
      return (L.ac === undefined || L.ac === null || L.ac === '') ? true : !!L.ac;
    });
    if (hasAcIn) pos(i.etaInv, '逆变器效率 η_inv');
    pos(i.etaWire, '线损及配电效率 η_wire');
    pos(i.dod, '允许放电深度 DOD');
    pos(i.fBatt, '电池放电效率 η_batt');
    pos(i.fTemp, '低温容量修正 f_temp');
    pos(i.vSys, '系统直流电压 V_sys');
    if (hasAcIn) { pos(i.vAc, '交流输出电压'); pos(i.cosPhi, '功率因数 cosφ'); pos(i.pInv, '逆变器额定功率');
      if (!(num(i.kInvSurge, 0) > 0)) e.push('逆变器浪涌倍数必须大于 0');
      if (!(num(i.kInvP, 0) > 0)) e.push('逆变器功率安全系数必须大于 0'); }
    pos(i.vMod, '电池模块电压');
    pos(i.cMod, '电池模块容量');
    pos(i.iCtrl, '控制器额定电流');
    pos(i.lDc, '直流电缆单程长度');
    pos(i.uDrop, '允许直流压降');
    pos(i.kCond, '铜导体电导系数');
    var m = i.module || {};
    pos(m.p, '组件标称功率');
    pos(m.voc, '组件开路电压 V_oc');
    pos(m.vmp, '组件工作电压 V_mp');
    pos(m.imp, '组件工作电流 I_mp');
    pos(m.isc, '组件短路电流 I_sc');
    if (!(num(i.kSim, 0) > 0)) e.push('系统同时系数必须大于 0');
    if (!(num(i.kMargin, 0) > 0)) e.push('设计裕量系数必须大于 0');
    if (!(num(i.kSurge, 0) > 0)) e.push('启动浪涌倍数必须大于 0');
    if (!(num(i.kCtrl, 0) > 0)) e.push('控制器电流安全系数必须大于 0');
    if (num(i.nDay, 0) < 0) e.push('设计自给天数不能为负');
    if (num(i.nGap, 0) < 0) e.push('阴雨天间隔天数不能为负');
    if (num(i.dod, 1) > 1) w.push('允许放电深度 DOD 大于 1，实际电池不可用');
    var fProd = num(i.fDust, 1) * num(i.fWeak, 1) * num(i.fMppt, 1) * num(i.fDcLine, 1) * num(i.fCharge, 1);
    if (!(fProd > 0)) e.push('发电系统综合折减必须大于 0');
    else if (fProd > 1) w.push('五项折减连乘大于 1，请核对折减段参数');
    if (num(i.tMax, NaN) < num(i.tMin, NaN)) e.push('极端最高环境温度不能低于极端最低环境温度');
    if (num(i.vMpptMax, 0) <= num(i.vMpptMin, 0)) e.push('MPPT 最高输入电压须大于最低工作电压');
    var loads = i.loads || [];
    var vSysN = num(i.vSys, 48), vAcN = num(i.vAc, 220);
    for (var k = 0; k < loads.length; k++) {
      var L0 = loads[k] || {};
      if (num(L0.qty, 0) < 0 || num(L0.watt, 0) < 0 || num(L0.hours, 0) < 0) e.push('第 ' + (k + 1) + ' 行负载存在负值');
      if (L0.sim !== undefined && L0.sim !== null && L0.sim !== '' && (num(L0.sim, 1) < 0 || num(L0.sim, 1) > 1)) w.push('第 ' + (k + 1) + ' 行同时系数应在 0~1');
      if (num(L0.hours, 0) > 24) w.push('第 ' + (k + 1) + ' 行日工作时长超过 24 小时');
      if (num(L0.qty, 0) > 0 && num(L0.watt, 0) <= 0) w.push('第 ' + (k + 1) + ' 行「' + (L0.name || '未命名') + '」数量为正但功率为 0');
      var acRow = (L0.ac === undefined || L0.ac === null || L0.ac === '') ? true : !!L0.ac;
      var vRow = num(L0.volt, 0);
      if (vRow > 0 && num(L0.qty, 0) > 0 && num(L0.watt, 0) > 0) {
        if (!acRow && Math.abs(vRow - vSysN) > 0.05) w.push('第 ' + (k + 1) + ' 行「' + (L0.name || '未命名') + '」直流 ' + vRow + ' V 与系统电压 ' + vSysN + ' V 不一致，需 DC-DC 变换或改接母线');
        if (acRow && vAcN > 0 && Math.abs(vRow - vAcN) > 0.05) w.push('第 ' + (k + 1) + ' 行「' + (L0.name || '未命名') + '」交流电压 ' + vRow + ' V 与输出交流电压 ' + vAcN + ' V 不一致');
      }
    }
    return { errors: e, warnings: w };
  }

  /* ---- 主计算：01 参数 → 02 负荷 → 03 辐照 → 04 阵列 → 05 储能 → 06 选型 → 07 成本 ---- */
  function compute(raw) {
    var i = raw || {};
    var v = validate(i);

    /* 01 · 输入参数（缺省值即报告 C 列） */
    var kSim = num(i.kSim, 0.8), etaInv = num(i.etaInv, 0.92), etaWire = num(i.etaWire, 0.97);
    var kMargin = num(i.kMargin, 1.2), kSurge = num(i.kSurge, 2), cosPhi = num(i.cosPhi, 0.95);
    var tMax = num(i.tMax, 40), tMin = num(i.tMin, -10), dTemp = num(i.dTemp, 25);
    var m0 = i.module || {};
    var pMod = num(m0.p, 550), voc = num(m0.voc, 49.8), vmp = num(m0.vmp, 41.9);
    var isc = num(m0.isc, 14), imp = num(m0.imp, 13.1);
    var betaVoc = num(m0.betaVoc, -0.0028), betaVmp = num(m0.betaVmp, -0.0035), betaIsc = num(m0.betaIsc, 0.0005);
    var fDust = num(i.fDust, 0.95), fWeak = num(i.fWeak, 0.9), fMppt = num(i.fMppt, 0.98);
    var fDcLine = num(i.fDcLine, 0.98), fCharge = num(i.fCharge, 0.95);
    var nDay = num(i.nDay, 3), dod = num(i.dod, 0.8), fBatt = num(i.fBatt, 0.95), fTemp = num(i.fTemp, 0.9);
    var nGap = num(i.nGap, 7);            // 阴雨天间隔天数（两段阴雨之间的晴期），0 = 不做回充校核
    var vMod = num(i.vMod, 51.2), cMod = num(i.cMod, 100);
    var capStep = num(i.capStep, 10); if (!isFinite(capStep) || capStep <= 0) capStep = 10;
    var cRateChg = num(i.cRateChg, 0.5), cRateDis = num(i.cRateDis, 1);
    var vMpptMax = num(i.vMpptMax, 150), vMpptMin = num(i.vMpptMin, 60);
    var iCtrl = num(i.iCtrl, 60), kCtrl = num(i.kCtrl, 1.25);
    var pInv = num(i.pInv, 3000), kInvSurge = num(i.kInvSurge, 2), kInvP = num(i.kInvP, 1.2);
    var lDc = num(i.lDc, 20), uDrop = num(i.uDrop, 0.03), kCond = num(i.kCond, 56);
    var kGenMin = num(i.kGenMin, 1), vSys = num(i.vSys, 48), vAc = num(i.vAc, 220);

    /* 02 · 负荷分析：F-01 H = D×E×F×G（Wh），装机 I = D×E（W） */
    var loads = (i.loads || []).map(function (L0, idx) {
      var L = L0 || {};
      var watt = Math.max(0, num(L.watt, 0)), qty = Math.max(0, num(L.qty, 0));
      var hours = Math.max(0, num(L.hours, 0));
      var sim = (L.sim === undefined || L.sim === null || L.sim === '') ? 1 : num(L.sim, 1);
      /* 报告 02 表是「交流负载清单」，未标制式的行按交流处理（保持 Excel 口径） */
      var ac = (L.ac === undefined || L.ac === null || L.ac === '') ? true : !!L.ac;
      var volt = num(L.volt, ac ? vAc : vSys);
      return { idx: idx, name: L.name || '', cat: L.cat || '', note: L.note || '',
        watt: watt, qty: qty, hours: hours, sim: sim, ac: ac, volt: volt,
        wh: watt * qty * hours * sim, wp: watt * qty };
    });
    var sumWh = sum(loads.map(function (l) { return l.wh; }));
    var sumWp = sum(loads.map(function (l) { return l.wp; }));
    var acWh = sum(loads.map(function (l) { return l.ac ? l.wh : 0; }));
    var dcWh = sum(loads.map(function (l) { return l.ac ? 0 : l.wh; }));
    var acWp = sum(loads.map(function (l) { return l.ac ? l.wp : 0; }));
    var dcWp = sum(loads.map(function (l) { return l.ac ? 0 : l.wp; }));
    var E_ac = acWh / 1000;                          // 02 C18 交流侧日耗电量 kWh/日
    var E_dcLoad = dcWh / 1000;                      // 直流直供负荷日耗电量 kWh/日
    var E_total = sumWh / 1000;                      // 负荷清单总日耗电量 kWh/日
    var kind = (E_ac > 0 && E_dcLoad > 0) ? 'mixed' : (E_ac > 0 ? 'ac' : (E_dcLoad > 0 ? 'dc' : 'none'));
    var P_peak = sumWp * kSim / 1000;                // F-02 C22 峰值负载功率 kW（交直合计）
    var P_peak_ac = acWp * kSim / 1000;              // 交流侧峰值，逆变器选型依据
    var P_peak_dc = dcWp * kSim / 1000;              // 直流侧峰值，走母线不经逆变
    var P_surge = P_peak * kSurge;                   // C23 启动浪涌功率 kW（总）
    var P_surge_ac = P_peak_ac * kSurge;             // 逆变器浪涌校核只看交流侧
    /* F-03 的推广：交流支路 ÷(η_inv×η_wire)，直流支路只 ÷η_wire；全交流时与报告完全一致 */
    function side(e, eta) { return e > 0 ? div(e, eta) : (e === 0 ? 0 : NaN); }
    var E_needDay = side(E_ac, etaInv * etaWire) + side(E_dcLoad, etaWire);
    var E_termDay = side(E_ac, etaInv) + side(E_dcLoad, 1);
    var E_dc = E_needDay * kMargin;                  // F-03 C25 直流侧日需电量 kWh/日
    var etaFeed = E_total > 0 ? div(E_total, E_needDay) : (etaInv * etaWire);
    var P_avg = div(E_total, 24);                    // C26 日均负载功率 kW
    var load = { E_ac: E_ac, E_dcLoad: E_dcLoad, E_total: E_total, kind: kind,
      kSim: kSim, etaInv: etaInv, etaWire: etaWire, kMargin: kMargin,
      P_peak: P_peak, P_peak_ac: P_peak_ac, P_peak_dc: P_peak_dc,
      P_surge: P_surge, P_surge_ac: P_surge_ac,
      E_needDay: E_needDay, E_termDay: E_termDay, etaFeed: etaFeed,
      E_dc: E_dc, cosPhi: cosPhi, vAc: vAc, P_avg: P_avg };

    /* 03 · 辐照资源：F-04 PSH = 水平面日均辐照；F-05 PSH' = PSH × 倾角修正系数 */
    var ghi = i.ghi || [], tilf = i.tilf || [];
    var months = [];
    for (var q = 0; q < 12; q++) {
      var g = num(ghi[q], NaN), tf = num(tilf[q], NaN);
      if (!isFinite(g)) continue;
      var c = isFinite(tf) ? tf : 1;
      months.push({ m: q + 1, ghi: g, psh: g, tilf: c, pshC: g * c, days: DAYS[q], rad: g * DAYS[q] });
    }
    var pshCAll = months.map(function (x) { return x.pshC; });
    var PSH_min = pshCAll.length ? Math.min.apply(null, pshCAll) : NaN;
    var PSH_max = pshCAll.length ? Math.max.apply(null, pshCAll) : NaN;
    var PSH_avg = avg(pshCAll);
    var worstAt = 0;
    months.forEach(function (x, k) { if (x.pshC === PSH_min) worstAt = k; });
    var mode = i.pshMode === 'annual' ? 'annual' : 'worst';
    /* 离网按最差月保守设计；「取全年均值」口径仅用于年均发电量估算 */
    var PSH_d = mode === 'annual' ? PSH_avg : PSH_min;
    var res = { months: months, GHI_avg: avg(months.map(function (x) { return x.ghi; })),
      PSH_min: PSH_min, PSH_max: PSH_max, PSH_avg: PSH_avg,
      GHI_year: sum(months.map(function (x) { return x.rad; })),
      worstMonth: months.length ? months[worstAt].m : NaN,
      bestMonth: months.length ? months[pshCAll.indexOf(PSH_max)].m : NaN,
      PSH_d: PSH_d, mode: mode };

    /* 04 · 光伏阵列 */
    var T_cell = tMax + dTemp;                                    // D10 组件最高工作温度
    var Voc_max = voc * (1 + betaVoc * (tMin - 25));              // F-06 D11 低温开路电压
    var Vmp_min = vmp * (1 + betaVmp * (T_cell - 25));            // F-07 D12 高温工作电压
    var Isc_max = isc * (1 + betaIsc * (T_cell - 25));            // D13 高温短路电流
    var Ns_max = int(div(vMpptMax, Voc_max));                     // F-08 D16 最大串联数
    var Ns_min = roundup(div(vMpptMin, Vmp_min), 0);              // F-08 D17 最小串联数
    var window = (Ns_max > 0 && Ns_max >= Ns_min) ? '可行' : '需调整电压等级';   // D18
    /* 报告 D19 取 Ns_max（接近耐压上限以降低线损）；界面填了 nSeries 时按手填值 */
    var Ns = num(i.nSeries, 0) > 0 ? int(num(i.nSeries, 0)) : Math.max(0, Ns_max);
    var P_str = Ns * pMod;                                        // D20 单串 STC 功率
    var eta_sys = fDust * fWeak * fMppt * fDcLine * fCharge;      // F-09 D21 五项折减连乘
    var P_req = div(E_dc * 1000, PSH_d * eta_sys);                // F-10 D24 理论所需阵列功率
    var Np = roundup(div(P_req, P_str), 0);                       // F-11 D25 所需并联串数
    var N_mod = Ns * Np;                                          // D26 组件总块数
    var P_inst = N_mod * pMod;                                    // D27 实际装机容量 Wp
    var V_oc_arr = Ns * Voc_max;                                  // D29 阵列低温开路电压
    var V_mp_arr = Ns * Vmp_min;                                  // D30 阵列高温工作电压
    var I_sc_arr = Np * Isc_max;                                  // D31 阵列短路电流
    var I_mp_arr = Np * imp;                                      // D32 阵列最大功率电流
    var E_gen = P_inst * PSH_d * eta_sys / 1000;                  // D33 最差月日发电量
    var k_gen = div(E_gen, E_dc);                                 // F-12 D34 最差月发电裕度
    var pv = { pMod: pMod, voc: voc, vmp: vmp, isc: isc, imp: imp,
      betaVoc: betaVoc, betaVmp: betaVmp, betaIsc: betaIsc,
      tMax: tMax, tMin: tMin, dTemp: dTemp, T_cell: T_cell,
      tilt: num(i.tilt, 30), azimuth: num(i.azimuth, 0),
      Voc_max: Voc_max, Vmp_min: Vmp_min, Isc_max: Isc_max,
      vMpptMax: vMpptMax, vMpptMin: vMpptMin,
      Ns_max: Ns_max, Ns_min: Ns_min, window: window, Ns: Ns, P_str: P_str,
      eta_sys: eta_sys, PSH_d: PSH_d, E_dc: E_dc, P_req: P_req, Np: Np,
      N_mod: N_mod, P_inst: P_inst, P_inst_kW: P_inst / 1000,
      V_oc_arr: V_oc_arr, V_mp_arr: V_mp_arr, I_sc_arr: I_sc_arr, I_mp_arr: I_mp_arr,
      E_gen: E_gen, k_gen: k_gen,
      k_gen_text: !isFinite(k_gen) ? '待输入' : (k_gen >= kGenMin ? '满足' : '需扩容'),
      margin: div(P_inst, P_req) };

    /* 04 · 月度发电量与负荷需求校核：月发电 = P_inst × PSH' × η_sys × 天数 ÷ 1000 */
    var mrows = months.map(function (x) {
      var gen = P_inst * x.pshC * eta_sys * x.days / 1000;
      var use = E_dc * x.days;
      return { m: x.m, name: x.m + ' 月', ghi: x.ghi, tilf: x.tilf, pshC: x.pshC, days: x.days,
        gen: gen, load: use, surplus: gen - use, ratio: div(gen, use), deficit: (gen - use) < 0 };
    });
    var yGen = sum(mrows.map(function (x) { return x.gen; }));
    var yLoad = sum(mrows.map(function (x) { return x.load; }));
    var monthly = { rows: mrows, year: {
      pshAvg: avg(mrows.map(function (x) { return x.pshC; })),
      days: sum(mrows.map(function (x) { return x.days; })),
      gen: yGen, load: yLoad, surplus: yGen - yLoad, ratio: div(yGen, yLoad) } };

    /* 05 · 储能电池 */
    /* F-13 E_batt = E_ac × N_day ÷ (η_inv × η_wire × DOD × η_batt × f_temp) */
    /* F-13 的推广：E_batt = (交流支路 + 直流支路) × N_day ÷ (DOD × η_batt × f_temp) */
    var E_batt = div(E_needDay * nDay, dod * fBatt * fTemp);
    var C_req = div(E_batt * 1000, vSys);                         // D18 折算所需容量 Ah
    var E_mod = vMod * cMod / 1000;                               // D19 单模块标称能量 kWh
    /* F-14 N_s = ROUNDUP(V_sys ÷ V_mod)；N_p = ROUNDUP(E_batt ÷ E_mod) */
    var bNs = roundup(div(vSys, vMod), 0), bNp = roundup(div(E_batt, E_mod), 0);
    var bTotal = bNs * bNp;                                       // D22 电池模块总数
    var E_real = bTotal * E_mod;                                  // D23 实际标称容量 kWh
    var C_real = bNp * cMod;                                      // D24 实际系统容量 Ah
    var E_use = E_real * dod * fBatt * fTemp * etaFeed;           // D25 实际可交付容量
    var N_real = div(E_use, E_total);                             // F-15 D26 实际自给天数
    var I_dis = div(E_termDay * 1000, 24 * vSys);                 // D28 持续放电电流
    var I_pk = side(P_peak_ac * 1000, vSys * etaInv) + side(P_peak_dc * 1000, vSys); // D29 峰值放电电流
    var I_chg = I_mp_arr;                                         // D30 最大充电电流 = 阵列 Imp
    var rate_chg = div(I_chg, C_real), rate_dis = div(I_pk, C_real);
    /* 电池组容量口径：计算容量（报告 D18）→ 设计容量（向上圆整到步长倍数，用于下单） */
    var C_calc = C_req;
    var C_design = isFinite(C_calc) ? roundup(C_calc / capStep, 0) * capStep : NaN;
    var N_p_design = isFinite(C_design) ? roundup(div(C_design, cMod), 0) : NaN;
    var design_note = !isFinite(C_design) ? '待输入'
      : (C_real >= C_design ? '实配 ' + round(C_real, 0) + ' Ah 已覆盖设计 ' + round(C_design, 0) + ' Ah'
        : '实配 ' + round(C_real, 0) + ' Ah 低于设计 ' + round(C_design, 0)
          + ' Ah：模组能量口径已达标（实配 ' + round(E_real, 2) + ' ≥ 需求 ' + round(E_batt, 2) + ' kWh），'
          + '差值来自 V_mod ' + round(vMod, 1) + ' V ≠ V_sys ' + round(vSys, 0) + ' V；按母线 Ah 下单需增配 '
          + (N_p_design - bNp) + ' 组');
    var batt = { E_ac: E_ac, E_dcLoad: E_dcLoad, E_total: E_total, eta_feed: etaFeed, N_day: nDay, DOD: dod, eta_inv: etaInv, eta_wire: etaWire,
      eta_batt: fBatt, f_temp: fTemp, V_sys: vSys, V_mod: vMod, C_mod: cMod,
      C_chg: cRateChg, C_dis: cRateDis,
      E_batt: E_batt, C_req: C_req, E_mod: E_mod, N_s: bNs, N_p: bNp, N_total: bTotal,
      C_calc: C_calc, C_design: C_design, capStep: capStep, C_mod: cMod, N_p_design: N_p_design,
      E_design: div(C_design * vMod, 1000), design_note: design_note,
      E_real: E_real, C_real: C_real, E_use: E_use, N_real: N_real,
      N_real_text: !isFinite(N_real) ? '待输入' : (N_real >= nDay ? '满足' : '需扩容'),
      I_dis: I_dis, I_pk: I_pk, I_chg: I_chg, rate_chg: rate_chg, rate_dis: rate_dis,
      rate_chg_text: !isFinite(rate_chg) ? '待输入' : (rate_chg <= cRateChg ? '满足' : '需限流'),
      rate_dis_text: !isFinite(rate_dis) ? '待输入' : (rate_dis <= cRateDis ? '满足' : '需扩容') };

    /* 05 · 阴雨间隔内的回充校核（非报告口径，依据《离网太阳能电站设计计算公式手册》§3.9
       两段阴雨天间隔法）：不仅要撑过 N_day 天连阴雨，还要在两段阴雨之间的 D_gap 天晴期
       里把电池充满。逐量口径：
       E_draw = E_needDay × N_day          阴雨期电池端子需交付的能量（与 F-13 同基，不含 k_margin）
       E_re   = E_draw ÷ (η_batt × f_temp) 折回标称 SOC 需灌入电池的能量（充电效率 fCharge 已含在 η_sys）
       ΔE     = E_gen − E_dc               晴日阵列扣掉当日负荷后的净余可充能量（E_gen 已含 η_sys，即真正入电池的电）
       t_full = E_re ÷ ΔE                  蓄电池充满天数；ΔE ≤ 0 记为无法回充（NaN），界面出「—」并判需扩容。
       本项只出读数与判定，不参与 E_batt / N_p / N_mod / CAPEX 反推，报告金标准不受影响。 */
    var E_draw = E_needDay * nDay;
    var E_re = div(E_draw, fBatt * fTemp);
    var E_gen_avg = P_inst * PSH_avg * eta_sys / 1000;           // 年均口径日发电量（回充参考）
    var dE_worst = E_gen - E_dc, dE_avg = E_gen_avg - E_dc;      // 晴日净余可充能量 kWh/日
    var gapOn = nGap > 0;
    var tFull = !isFinite(E_re) ? NaN : (E_re <= 0 ? 0 : (dE_worst > 0 ? E_re / dE_worst : NaN));
    var tFullAvg = !isFinite(E_re) ? NaN : (E_re <= 0 ? 0 : (dE_avg > 0 ? E_re / dE_avg : NaN));
    var tFullText = !gapOn ? '不适用' : (!isFinite(E_re) ? '待输入' : (E_re <= 0 ? '满足'
      : (!isFinite(tFull) ? '需扩容' : (tFull <= nGap ? '满足' : '需扩容'))));
    var rcNote = !gapOn ? '阴雨天间隔天数填 0，不做回充校核'
      : (!isFinite(E_re) ? '待输入'
        : (E_re <= 0 ? '无阴雨自给需求（N_day = 0），不涉及回充'
          : (!isFinite(tFull) ? '晴日无回充余量（E_gen ' + round(E_gen, 2) + ' ≤ E_dc ' + round(E_dc, 2) + ' kWh/日），间隔 ' + round(nGap, 0) + ' 天内充不满，需增大阵列或缩短设计自给天数'
            : '阴雨 ' + round(nDay, 1) + ' 天放出 ' + round(E_draw, 2) + ' kWh → 需回灌 ' + round(E_re, 2) + ' kWh；晴日净余 ' + round(dE_worst, 2) + ' kWh/日，最差月 ' + round(tFull, 2) + ' 天充满（年均口径 ' + round(tFullAvg, 2) + ' 天）· 给定间隔 ' + round(nGap, 0) + ' 天'
               + (isFinite(tFull) && tFull > nGap ? '；间隔内充不满，建议增大阵列功率或缩短设计自给天数' : ''))));
    batt.N_gap = nGap; batt.E_draw = E_draw; batt.E_re = E_re;
    batt.E_gen_avg = E_gen_avg; batt.dE_worst = dE_worst; batt.dE_avg = dE_avg;
    batt.t_full = tFull; batt.t_full_avg = tFullAvg; batt.t_full_text = tFullText;
    batt.recover_pct_day = div(100, tFull); batt.recharge_note = rcNote;

    /* 06 · 设备选型：控制器 / 逆变器 / 线缆与保护器件 */
    var I_req = I_sc_arr * kCtrl;                                 // F-16 D9 所需控制器总电流
    var N_ctrl = roundup(div(I_req, iCtrl), 0);                    // F-16 D10 控制器台数
    /* F-17 P_cont = P_peak × 1000 × k_p；浪涌能力 = P_inv × 浪涌倍数 */
    var hasAc = E_ac > 0 || P_peak_ac > 0;
    var P_cont = P_peak_ac * 1000 * kInvP, P_sur_cap = pInv * kInvSurge;   // F-17
    var I_ac = hasAc ? div(P_peak_ac * 1000, vAc * cosPhi) : NaN;         // D21 交流侧计算电流
    var dU = vSys * uDrop;                                         // D24 直流侧允许压降值
    var S_dc = div(2 * lDc * I_mp_arr, kCond * dU);                // F-18 D25 电缆计算截面
    var dev = { I_sc_arr: I_sc_arr, I_mp_arr: I_mp_arr, V_oc_arr: V_oc_arr, k_i: kCtrl, iCtrl: iCtrl,
      I_req: I_req, N_ctrl: N_ctrl, ctrl_cap: N_ctrl * iCtrl,
      ctrl_v_text: V_oc_arr > vMpptMax ? '超限' : '满足',
      ctrl_i_text: (N_ctrl * iCtrl) >= I_req ? '满足' : '需增配',
      hasAc: hasAc, P_peak: P_peak, P_peak_ac: P_peak_ac, P_peak_dc: P_peak_dc,
      P_surge: P_surge, P_surge_ac: P_surge_ac, k_p: kInvP, pInv: pInv, kInvSurge: kInvSurge,
      P_cont: P_cont, P_sur_cap: P_sur_cap,
      inv_p_text: !hasAc ? '不适用' : (pInv >= P_cont ? '满足' : '需增容'),
      inv_s_text: !hasAc ? '不适用' : (P_sur_cap >= P_surge_ac * 1000 ? '满足' : '需增容'),
      I_ac: I_ac, L_dc: lDc, delta: uDrop, dU: dU, kCond: kCond, S_dc: S_dc,
      I_fuse: I_sc_arr * kCtrl, N_in: Np, cableDc: 2 * lDc };

    /* 07 · 成本与 BOM：发电/储能/控制数量由计算链回填，单价为输入 */
    var qtyMap = { N_mod: N_mod, N_total: bTotal, N_ctrl: N_ctrl, inv: 1, cableDc: dev.cableDc, N_in: Np };
    /* 全直流方案：逆变器、交流电缆与交流配电侧器件不参与 */
    var AC_ITEMS = ['inv', 'cableAc', 'acspd'];
    var bomIn = (i.bom || []).map(function (b0) {
      var b = b0 || {};
      var q = (b.auto && qtyMap[b.auto] !== undefined) ? qtyMap[b.auto] : num(b.qty, 0);
      var off = !hasAc && AC_ITEMS.indexOf(b.key) >= 0;
      return { key: b.key || '', cat: b.cat || '', name: b.name || '', spec: b.spec || '',
        unit: b.unit || '', qty: off ? 0 : q, auto: b.auto || '', price: num(b.price, 0),
        note: off ? '全直流方案不配' : (b.note || '') };
    });
    var CAPEX = sum(bomIn.map(function (x) { return isFinite(x.price) ? x.qty * x.price : 0; }));
    var bom = bomIn.map(function (x) {
      x.amt = isFinite(x.price) ? x.qty * x.price : 0;
      x.ratio = div(x.amt, CAPEX);
      return x;
    });
    /* F-19 c_pv = CAPEX ÷ P_inst(Wp)；c_bat = CAPEX ÷ E_real(kWh) */
    var cost = { items: bom, CAPEX: CAPEX, c_pv: div(CAPEX, P_inst), c_bat: div(CAPEX, E_real),
      E_year: yGen, E_load: yLoad, k_year: div(yGen, yLoad) };

    /* 汇总看板 · 设计校核结论（报告九项 + 回充一项，判据文案与报告一致） */
    var checks = {
      gen: { name: '最差月发电裕度', value: k_gen, limit: kGenMin, op: '≥',
        rule: '≥ ' + round(kGenMin, 2), pass: isFinite(k_gen) && k_gen >= kGenMin,
        text: !isFinite(k_gen) ? '待输入' : (k_gen >= kGenMin ? '满足' : '需扩容'),
        why: '最差月日发电量 ÷ 直流侧日需电量' },
      autonomy: { name: '储能自给天数 (天)', value: N_real, limit: nDay, op: '≥',
        rule: '≥ ' + round(nDay, 0) + ' 天', pass: isFinite(N_real) && N_real >= nDay,
        text: !isFinite(N_real) ? '待输入' : (N_real >= nDay ? '满足' : '需扩容'),
        why: '实际交流可用容量 ÷ 日耗电量' },
      recharge: { name: '阴雨天间隔内回充 (天)', value: tFull, limit: nGap, op: '≤',
        rule: gapOn ? '≤ ' + round(nGap, 0) + ' 天' : '间隔 0 天，不校核',
        pass: !gapOn || (isFinite(tFull) && tFull <= nGap),
        text: tFullText,
        why: 'E_re ÷ (E_gen − E_dc)，手册 §3.9 要求短晴期内充满'
          + (gapOn && dE_worst <= 0 ? '；当前晴日无回充余量（E_gen ≤ E_dc），需增大阵列' : '') },
      voc: { name: '阵列开路电压 (V)', value: V_oc_arr, limit: vMpptMax, op: '≤',
        rule: '≤ ' + round(vMpptMax, 0) + ' V', pass: V_oc_arr <= vMpptMax,
        text: V_oc_arr > vMpptMax ? '超限' : '满足', why: '极端低温下开路电压不得超限' },
      mppt: { name: 'MPPT 工作电压 (V)', value: V_mp_arr, limit: vMpptMin, op: '≥',
        rule: '≥ ' + round(vMpptMin, 0) + ' V', pass: V_mp_arr >= vMpptMin,
        text: V_mp_arr >= vMpptMin ? '满足' : '需增加串联', why: '极端高温下仍需落在跟踪窗口' },
      ctrl: { name: '控制器电流 (A)', value: N_ctrl * iCtrl, limit: I_req, op: '≥',
        rule: '≥ ' + round(I_req, 0) + ' A', pass: N_ctrl * iCtrl >= I_req,
        text: N_ctrl * iCtrl >= I_req ? '满足' : '需增配', why: '按 Isc × ' + kCtrl + ' 校核' },
      invP: { name: '逆变器持续功率 (W)', value: pInv, limit: P_cont, op: '≥',
        rule: hasAc ? '≥ ' + round(P_cont, 0) + ' W' : '无交流负荷，不校核',
        pass: !hasAc || pInv >= P_cont,
        text: !hasAc ? '不适用' : (pInv >= P_cont ? '满足' : '需增容'),
        why: hasAc ? '交流侧峰值 × ' + kInvP + ' 安全系数' : '负荷清单无交流设备，可不配离网逆变器' },
      invSurge: { name: '逆变器浪涌能力 (W)', value: P_sur_cap, limit: P_surge_ac * 1000, op: '≥',
        rule: hasAc ? '≥ ' + round(P_surge_ac * 1000, 0) + ' W' : '无交流负荷，不校核',
        pass: !hasAc || P_sur_cap >= P_surge_ac * 1000,
        text: !hasAc ? '不适用' : (P_sur_cap >= P_surge_ac * 1000 ? '满足' : '需增容'),
        why: hasAc ? '覆盖交流感性负载启动冲击' : '直流直供负载不经逆变器' },
      charge: { name: '电池充电倍率 (C)', value: rate_chg, limit: cRateChg, op: '≤',
        rule: '≤ ' + round(cRateChg, 2) + ' C', pass: isFinite(rate_chg) && rate_chg <= cRateChg,
        text: !isFinite(rate_chg) ? '待输入' : (rate_chg <= cRateChg ? '满足' : '需限流'),
        why: '阵列 Imp ÷ 电池系统 Ah' },
      self: { name: '全年发电自给率', value: cost.k_year, limit: 1, op: '≥',
        rule: '≥ 1.00', pass: isFinite(cost.k_year) && cost.k_year >= 1,
        text: !isFinite(cost.k_year) ? '待输入' : (cost.k_year >= 1 ? '满足' : '需扩容'),
        why: '全年理论发电量 ÷ 全年需电量' }
    };
    /* 电压窗口无解时补一条硬性校核（报告 D18 的结论行） */
    if (window !== '可行') checks.window = { name: '组件串数电压窗口', value: Ns_max, limit: Ns_min, op: '≥',
      rule: '≥ ' + Ns_min + ' 块/串', pass: false, text: '需调整电压等级',
      why: '最大串联数须 ≥ 最小串联数' };
    var failed = Object.keys(checks).filter(function (k) { return !checks[k].pass; });
    /* 硬性 = 电压窗口与设备额定越限；建议 = 容量/裕度需放大 */
    var HARD = ['voc', 'mppt', 'ctrl', 'invP', 'invSurge'];
    var hard = failed.filter(function (k) { return k === 'window' || HARD.indexOf(k) >= 0; });
    var advisory = failed.filter(function (k) { return hard.indexOf(k) < 0; });

    var kpi = { E_ac: E_ac, E_dc: E_dc, P_inst_kW: pv.P_inst_kW, N_mod: N_mod,
      E_real: E_real, N_real: N_real, k_gen: k_gen, CAPEX: CAPEX };
    var summary = {
      kind: kind, E_ac: round(E_ac, 3), E_dcLoad: round(E_dcLoad, 3), E_total: round(E_total, 3),
      E_dc: round(E_dc, 3), P_peak: round(P_peak, 3), P_surge: round(P_surge, 3),
      P_inst_kW: round(pv.P_inst_kW, 2), pvConfig: Ns + ' 串 × ' + Np + ' 并', pvCount: N_mod,
      E_real: round(E_real, 2), battConfig: bNs + ' 串 × ' + bNp + ' 并', battCount: bTotal,
      N_real: round(N_real, 2), k_gen: round(k_gen, 3), CAPEX: round(CAPEX, 0),
      nGap: nGap, t_full: isFinite(tFull) ? round(tFull, 2) : NaN,
      pInvText: round(P_cont, 0) + ' W 持续 / ' + round(P_sur_cap, 0) + ' W 浪涌',
      failed: failed, hard: hard, advisory: advisory
    };
    /* 电池电压平台选型卡的适配器：Wh / W 口径，供 batterySizing 直接消费 */
    var sizing = { E_batt: isFinite(E_batt) ? E_batt * 1000 : NaN, P_peak: P_peak * 1000,
      inputs: { dod: dod, psh: PSH_d, etaSys: eta_sys, vSys: vSys, kSim: kSim, nDay: nDay } };

    return {
      version: VERSION, errors: v.errors, warnings: v.warnings,
      loads: loads, sumWh: sumWh, sumWp: sumWp,
      load: load, res: res, pv: pv, batt: batt, dev: dev, cost: cost, monthly: monthly,
      checks: checks, kpi: kpi, summary: summary, sizing: sizing,
      inputs: { kind: kind, psh: PSH_d, PSH_d: PSH_d, etaSys: eta_sys, dod: dod, nDay: nDay, vSys: vSys,
        nGap: nGap,
        kSim: kSim, kMargin: kMargin, worstMonth: res.worstMonth, mode: res.mode }
    };
  }

  /* ---- 建议安装倾角（按项目纬度 φ 的经验拟合，全年最优取向） ----
     φ ≤ 25° → β = φ；25° < φ ≤ 50° → β = 0.866φ + 3.3°；φ > 50° → β = 0.766φ + 10.3°。
     mode='winter' 时按「φ + shift（默认 15°）」加权，取两者较大者并封顶 60°，
     用于连续阴雨集中在冬季、或需靠倾角自洁积雪的离网站点。*/
  function suggestTilt(lat, mode, shift) {
    var f = Math.abs(num(lat, NaN));
    if (!isFinite(f)) return NaN;
    var b = f <= 25 ? f : (f <= 50 ? 0.866 * f + 3.3 : 0.766 * f + 10.3);
    if (mode === 'winter') {
      /* 冬季加权：取「全年建议」与「φ + 偏移量」的较大者，封顶 60°（结构/积雪自洁经验上限） */
      var s = num(shift, 15);
      if (!isFinite(s) || s < 0) s = 15;
      b = Math.min(60, Math.max(b, f + s));
    }
    return Math.round(Math.min(90, Math.max(0, b)));
  }

  /* ---- 阴雨天间隔天数建议值（按城市库 region 气候区取经验档位） ----
     档位表来自数据层 defaults.gapSuggest（改数据不改代码）：byRegion 每区一个晴期天数，
     fallback 为库外/未知区的回落值。两条修正规则：
     ① 低辐照收紧：年均水平面辐照 < lowIrradiance（默认 3.6 kWh/m²·日，如成都 3.1 / 重庆 3.0 /
        贵阳 3.0 一类连阴雨高发区）时取 min(本区档位, lowIrradianceGap)，只收紧不放宽；
     ② 冬季加权口径（tiltMode='winter'，对应冬季雨雪集中或需积雪自洁的站点）加 winterShift 天，
        并封顶 cap（默认 15 天）。
     这些是工程经验档位，不是实测阴雨统计——界面已注明，且允许直接手改覆盖。 */
  function suggestGap(region, annual, mode, table, shift, cap) {
    var g = table || {};
    var by = g.byRegion || {};
    var base = num(by[region], NaN);
    if (!isFinite(base)) base = num(g.fallback, 7);
    var a = num(annual, NaN);
    var lo = num(g.lowIrradiance, 3.6);
    if (isFinite(a) && isFinite(lo) && a < lo) base = Math.min(base, num(g.lowIrradianceGap, base));
    if (mode === 'winter') {
      var s = num(shift, num(g.winterShift, 3));
      if (!isFinite(s) || s < 0) s = 3;
      base = base + s;
    }
    var cp = num(cap, num(g.cap, 15));
    if (!isFinite(cp) || cp <= 0) cp = 15;
    return Math.round(Math.min(cp, Math.max(0, base)));
  }

  /* ---- 串联数可行域（F-08 的窗口反解，供「自动取可行串数」） ---- */
  function seriesWindow(i) {
    var r = compute(i || {});
    var lo = r.pv.Ns_min, hi = r.pv.Ns_max, all = [];
    for (var n = 1; n <= 40; n++) {
      all.push({ n: n, ok: n >= lo && n <= hi, V_mp: n * r.pv.Vmp_min, V_oc: n * r.pv.Voc_max,
        np: roundup(div(r.pv.P_req, n * r.pv.pMod), 0) });
    }
    var feas = all.filter(function (o) { return o.ok; }).map(function (o) { return o.n; });
    return { lo: lo, hi: hi, best: feas.length ? feas[feas.length - 1] : null, feasible: feas, all: all };
  }
  function suggestSeries(i) { var w = seriesWindow(i); return { all: w.all, best: w.best, feasible: w.feasible }; }

  /* ---- 月度能量平衡（报告 04 表下半区，PSH 取倾角修正后口径） ---- */
  function monthly(i) { return compute(i || {}).monthly; }

  /* ---- 从规格库挑选逆变器/组件 ---- */
  function pickInverter(list, needW, vSys) {
    return (list || []).filter(function (x) { return x.w >= needW && (!vSys || !x.v || x.v >= vSys); })
      .sort(function (a, b) { return a.w - b.w; })[0] || null;
  }
  function pickModule(list, needW, maxVoc, vmpLo, vmpHi, nSeries) {
    var hit = (list || []).filter(function (x) {
      if (x.p <= 0) return false;
      if (nSeries) { var vs = nSeries * x.vmp; if (vs < vmpLo || vs > vmpHi) return false;
                     if (nSeries * x.voc * 1.1 > maxVoc) return false; }
      return true;
    });
    hit.sort(function (a, b) { return b.p - a.p; });
    return hit[0] || null;
  }

  /* ---- 电池容量与电压平台选型 ----
     按常规成品电池的出厂电压分档（铁锂 3.2 V×串数、三元 3.7 V、钠电 3.0 V、铅酸 12 V 成品单体），
     解决「48 ÷ 3.2 = 15 串」这种出厂并不存在的配置：48 V 系统实际按 16 S／51.2 V 出货。
     入参取 compute().sizing（E_batt 用 Wh、P_peak 用 W），只读不回写。
     DoD 取 min(表内值, 体系建议值)——只比你填的更保守，不会放宽。 */
/* 选规格：先让并联/台数最少（48V/127Ah 用 4 只 12V/200Ah，而不是 16 只 12V/38Ah——
     少 12 个连接点与均衡支路），台数相同时取较小 Ah（不为用不上的容量付钱）。 */
  function pickPack(cands, ahNeed) {
    if (!cands.length) return null;
    if (!(ahNeed > 0)) return cands.reduce(function (a, b) { return b.ah < a.ah ? b : a; });
    var scored = cands.map(function (b) { return { b: b, n: roundup(ahNeed / Math.max(num(b.ah, 0), 1), 0) }; });
    scored.sort(function (x, y) { return (x.n - y.n) || (x.b.ah - y.b.ah); });
    return scored[0].b;
  }
  function batterySizing(R, opts) {
    opts = opts || {};
    var plats = (opts.platforms || []).filter(function (p) { return !opts.chem || p.chem === opts.chem; });
    var E_batt = num(R.E_batt, 0), dodUser = num(R.inputs && R.inputs.dod, 0.8), P_peak = num(R.P_peak, 0);
    var etaInv = num(opts.etaInv, 0.95), cCell = num(opts.cCell, 100);
    var cat = (opts.batteries || []).filter(function (b) { return num(b.vNom, 0) > 0 && num(b.ah, 0) > 0; });
    if (!plats.length) return { rows: [], recommend: null, note: '缺少电压平台数据（data/defaults.json 的 battPlatforms）' };
    var rows = plats.map(function (p) {
      var dodEff = Math.min(dodUser, num(p.dodRecommend, dodUser));
      var E_req = E_batt > 0 ? round(E_batt * dodUser / dodEff, 0) : 0;
      var ahNeed = E_req > 0 ? roundup(E_req / p.vNom, 0) : 0;
      var same = cat.filter(function (b) { return b.chem === p.chem; });
      var series = 1, unit = null, how = '模组';
      var at = same.filter(function (b) { return Math.abs(b.vNom - p.vNom) / p.vNom <= 0.1; });
      if (at.length) unit = pickPack(at, ahNeed);
      else {
        var div = same.filter(function (b) {
          var k = p.vNom / b.vNom;
          return k >= 2 && Math.abs(k - Math.round(k)) < 0.02;
        });
        var uv = div.length ? div.reduce(function (a, b) { return b.vNom > a.vNom ? b : a; }).vNom : 0;
        var grp = div.filter(function (b) { return Math.abs(b.vNom - uv) < 0.05; });
        if (grp.length) { unit = pickPack(grp, ahNeed); series = Math.round(p.vNom / uv); how = '模组串联'; }
      }
      if (!unit) {
        var cell = same.filter(function (b) { return Math.abs(b.vNom - p.vCell) / p.vCell <= 0.05; });
        unit = pickPack(cell, ahNeed); series = p.cells; how = '单体成组';
      }
      var unitAh = unit ? num(unit.ah, 0) : cCell;
      var unitName = unit ? unit.name : p.vCell + ' V 单体（库内无该档成品）';
      var parallel = ahNeed > 0 ? roundup(ahNeed / unitAh, 0) : 0;
      var ahReal = parallel * unitAh, whReal = round(ahReal * p.vNom, 0);
      var iMax = num(p.iMax, 60), maxP = round(p.vNom * iMax, 0);
      var iPeak = P_peak > 0 ? round(P_peak / (p.vNom * etaInv), 1) : 0;
      var verdict = 'ok', reason = '';
      if (iPeak > iMax) { verdict = 'over'; reason = '峰值电流 ' + iPeak + ' A 超该档建议 ' + iMax + ' A'; }
      else if (parallel > 4) { verdict = 'warn'; reason = '并联 ' + parallel + ' 路 >4 路，需强化均衡或改大规格'; }
      else if (how === '单体成组') { verdict = 'warn'; reason = '库内无 ' + p.vNom + ' V 成品模组，按 ' + series + ' S 单体估算'; }
      return {
        chem: p.chem, vClass: p.vClass, vNom: p.vNom, cells: p.cells, vCell: p.vCell, series: series, how: how,
        dodEff: round(dodEff, 2), E_req: E_req, ahNeed: ahNeed, kwhNeed: round(E_req / 1000, 2),
        ahNominal: E_batt > 0 ? roundup(E_batt / p.vClass, 0) : 0,
        ahAtNominal: E_req > 0 ? roundup(E_req / p.vClass, 0) : 0,
        packName: unitName, packAh: unitAh, unitV: unit ? num(unit.vNom, p.vCell) : p.vCell,
        packs: parallel, units: series * parallel,
        ahReal: ahReal, whReal: whReal, kwhReal: round(whReal / 1000, 2),
        iPeak: iPeak, iMax: iMax, maxP: maxP, verdict: verdict, reason: reason, note: p.note || ''
      };
    });
    var fit2 = rows.filter(function (r) { return r.verdict !== 'over'; });
    var lean = fit2.filter(function (r) { return r.packs <= 4; });
    var pool = lean.length ? lean : (fit2.length ? fit2 : rows.slice().sort(function (a, b) { return b.vNom - a.vNom; }).slice(0, 1));
    var rec = pool.length ? pool.reduce(function (a, b) { return b.vNom < a.vNom ? b : a; }) : null;
    if (rec) {
      rec.recommend = true;
      var warn = rec.reason ? '（' + rec.reason + '）' : '';
      rec.reason = '峰值 ' + round(P_peak, 0) + ' W → 该档 ' + rec.iPeak + ' A（建议 ≤' + rec.iMax + ' A），' +
                   rec.units + ' 台/组 ' + rec.packName + ' 覆盖 ' + rec.kwhReal + ' kWh ≥ 需求 ' + rec.kwhNeed + ' kWh' + warn;
      if (!fit2.length) rec.reason = '六档建议电流均不足（峰值 ' + rec.iPeak + ' A）' + warn + '，需分系统供电或改用更高压平台';
    }
    return { rows: rows, recommend: rec, dodUser: round(dodUser, 2), P_peak: round(P_peak, 0), E_batt: E_batt };
  }

  return { version: VERSION, compute: compute, seriesWindow: seriesWindow, suggestSeries: suggestSeries, suggestTilt: suggestTilt, suggestGap: suggestGap,
           monthly: monthly, pickInverter: pickInverter, pickModule: pickModule,
           batterySizing: batterySizing, _round: round, _roundup: roundup, _int: int };
});
