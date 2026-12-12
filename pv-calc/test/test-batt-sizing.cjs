/* =====================================================================
   电池容量与电压平台选型测试（Node 侧，不需要浏览器）
   锁住新增能力的契约：
     · 按常规成品电池的出厂电压折算容量（铁锂 12.8/25.6/38.4/51.2/76.8/102.4 V 等），
       不再用 48 ÷ 3.2 = 15 串这种出厂不存在的配置
     · 四体系 × 六档各给需求 Ah/kWh、成品模组与台数、峰值电流与判定
     · 报告口径的 E_batt（kWh）经 sizing 适配器换算成 Wh 后驱动本卡
   运行： node test/test-batt-sizing.cjs
   ===================================================================== */
'use strict';
const fs = require('fs'), path = require('path');
const root = process.env.PV_ROOT ? path.resolve(process.env.PV_ROOT) : path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
let pass = 0, fail = 0;
function eq(name, got, want) {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (ok) pass++; else { fail++; console.log('FAIL  ' + name + '  got=' + JSON.stringify(got) + '  want=' + JSON.stringify(want)); }
}
const P = require(path.join(root, 'core', 'calc.js'));
const D = JSON.parse(read('assets/data.json'));
const DEF = D.data.defaults, BAT = D.data.batteries.items;
/* 1. 出厂电压平台数据 */
const CL = [12, 24, 36, 48, 72, 96].join(',');
const by = c => (DEF.battPlatforms || []).filter(p => p.chem === c);
eq('四体系各六档平台（与系统电压选择器同数据段）', ['LiFePO4', 'Lead-acid', 'Na-ion', 'Li-ion'].map(c => by(c).map(p => p.vClass).join(',')).join(' / '),
  [CL, CL, CL, CL].join(' / '));
eq('铁锂出厂电压即成品档位', by('LiFePO4').map(p => p.vNom).join(','), '12.8,25.6,38.4,51.2,76.8,102.4');
eq('铁锂出厂电压 = 3.2 V × 串数', by('LiFePO4').every(p => Math.abs(p.vNom - 3.2 * p.cells) < 1e-6), true);
eq('铅酸按 12 V 成品单体成组', by('Lead-acid').every(p => p.vNom === 12 * p.cells), true);
eq('三元 48 V 档为 13 S/48.1 V', (by('Li-ion').filter(p => p.vClass === 48)[0] || {}).vNom, 48.1);
eq('钠电 48 V 档为 16 S/48.0 V', (by('Na-ion').filter(p => p.vClass === 48)[0] || {}).cells, 16);
const pvs = DEF.params.filter(x => x.key === 'vSys')[0];
eq('系统电压保留 12/24/36/48/72/96 六档、不含出厂电压', pvs.options, [12, 24, 36, 48, 72, 96]);
eq('选项里没有出厂电压档（51.2/25.6 等一律不出现）', pvs.options.filter(v => v % 12 !== 0), []);
eq('出厂电压改由电池模块电压参数承载', [DEF.params.some(x => x.key === 'vMod' && x.value === 51.2), DEF.params.some(x => x.key === 'cMod')], [true, true]);
eq('36 V 档在选择器与平台表两侧同时存在', [pvs.options.indexOf(36) >= 0, by('LiFePO4').some(x => x.vClass === 36), by('Lead-acid').some(x => x.vClass === 36)], [true, true, true]);
eq('电池体系参数为下拉', (DEF.params.filter(x => x.key === 'battChem')[0] || {}).kind, 'select');
eq('储能段含模块电压与容量', ['vMod', 'cMod'].every(k => DEF.params.some(x => x.key === k && x.section === 'batt')), true);
/* 2. 报告口径的电池需求 → 平台选型 */
const base = { loads: [{ name: '摄像机', watt: 15, qty: 4, hours: 24, sim: 1 }], kSim: 0.9, nDay: 2, dod: 0.8,
  etaInv: 0.95, etaWire: 0.97, fBatt: 0.95, fTemp: 0.9, vSys: 48, vMod: 51.2, cMod: 100, cosPhi: 0.95, vAc: 220 };
const R = P.compute(base);
eq('E_ac 交流日耗电量 kWh', Math.round(R.load.E_ac * 1000) / 1000, 1.44);
eq('F-13 反推电池标称容量 kWh', Math.round(R.batt.E_batt * 1000) / 1000, Math.round(1.44 * 2 / (0.95 * 0.97 * 0.8 * 0.95 * 0.9) * 1000) / 1000);
eq('sizing 适配器为 Wh 口径', Math.round(R.sizing.E_batt), Math.round(R.batt.E_batt * 1000));
const REQ = Math.round(R.sizing.E_batt);
const OPT = chem => ({ platforms: DEF.battPlatforms, batteries: BAT, chem: chem, etaInv: .95, cCell: 100 });
eq('batterySizing 已导出', typeof P.batterySizing, 'function');
const S = P.batterySizing(R.sizing, OPT('LiFePO4'));
eq('返回六个电压档', S.rows.map(r => r.vClass).join(','), CL);
const p48 = S.rows.filter(r => r.vClass === 48)[0];
eq('48V 档按出厂 51.2V 折算', p48.vNom, 51.2);
eq('需求 Ah = 向上取整(E_batt ÷ 出厂电压)', p48.ahNeed, Math.ceil(REQ / 51.2));
eq('标称 48V 口径对照值', p48.ahNominal, Math.ceil(REQ / 48));
eq('该档串数取 16S 而非 15S', p48.cells, 16);
eq('铁锂沿用表内 DoD 0.8（更保守者）', p48.dodEff, 0.8);
eq('配置能量覆盖需求', p48.whReal >= REQ, true);
eq('匹配到 51.2V 成品模组', [p48.packs, p48.unitV, p48.packAh], [1, 51.2, 100]);
eq('峰值电流按该档出厂电压计', p48.iPeak, Math.round(R.sizing.P_peak / (51.2 * 0.95) * 10) / 10);
eq('同能量按标称电压的对照容量', p48.ahAtNominal, Math.ceil(REQ / 48));
eq('出厂电压折算比标称更省容量', p48.ahNeed <= p48.ahAtNominal, true);
const SL = P.batterySizing(R.sizing, OPT('Lead-acid'));
const l48 = SL.rows.filter(r => r.vClass === 48)[0];
eq('铅酸 48V = 4 只 12V 成品单体', [l48.series, l48.unitV], [4, 12]);
eq('铅酸 DoD 收到体系建议 0.5', l48.dodEff, 0.5);
eq('铅酸容量按 0.5 放大', l48.ahNeed, Math.ceil(Math.round(REQ * 0.8 / 0.5) / 48));
eq('铅酸出厂电压即标称，两值相同', [l48.ahNeed, l48.ahAtNominal, l48.vNom === l48.vClass], [Math.ceil(Math.round(REQ * 0.8 / 0.5) / 48), Math.ceil(Math.round(REQ * 0.8 / 0.5) / 48), true]);
eq('小功率推荐不超过 48V', S.recommend.vClass <= 48, true);
eq('推荐带可解释理由', /建议/.test(S.recommend.reason), true);
const big = P.compute(Object.assign({}, base, { loads: [{ name: '加热器', watt: 1000, qty: 6, hours: 5, sim: 1 }] }));
const SB = P.batterySizing(big.sizing, OPT('LiFePO4'));
eq('峰值 4.8 kW 时低档判为超流', SB.rows.filter(r => r.vClass <= 48).every(r => r.verdict === 'over'), true);
eq('峰值 4.8 kW 改推 96V', SB.recommend.vClass, 96);
eq('钠电 48V 匹配到 51.2V 成品模组', P.batterySizing(R.sizing, OPT('Na-ion')).rows.filter(r => r.vClass === 48)[0].packAh, 100);
eq('库内无成品的档退化为单体并说明', P.batterySizing(R.sizing, OPT('Li-ion')).rows.filter(r => r.vClass === 48)[0].how, '单体成组');
eq('无负载能量时给出空态而非 NaN', P.batterySizing({ E_batt: 0, E_day: 0, P_peak: 0, inputs: { dod: .8 } }, OPT('LiFePO4')).rows.every(r => r.ahNeed === 0 && isFinite(r.iPeak)), true);
eq('缺平台数据时不抛异常', P.batterySizing(R.sizing, {}).rows.length, 0);
/* 3. 界面接线 */
const app = read('assets/app.js'), html = read('index.html');
eq('结果侧有电池选型挂载点', html.indexOf('id="battSizing"') >= 0, true);
eq('app 调用 batterySizing 并渲染', /batterySizing\(R\.sizing/.test(app) && /\$\('#battSizing'\)/.test(app), true);
eq('可按平台一键回填参数', /data-plat/.test(app) && /applyPlatform/.test(app), true);
eq('标称档写进 vSys、出厂档写进 vMod、容量写进 cMod', /state\.params\.vSys = r\.vClass/.test(app) && /state\.params\.vMod = r\.vNom/.test(app) && /state\.params\.cMod = r\.ahNeed/.test(app), true);
eq('逆变器标称按电压档说，不报 26 V', /function invVLabel/.test(app) && /bt: invVLabel\(\)/.test(app), true);
eq('电池卡显示按出厂电压复核', /出厂 /.test(app), true);
eq('选型卡每档列出计算容量与标称对照', /同能量按标称|计算容量/.test(app) && /ahAtNominal/.test(app), true);
eq('电池体系参数落在储能分区', DEF.params.filter(x => x.key === 'battChem')[0].section, 'batt');
eq('空态会清掉上一次选型结果', /lastSizing = null;[\s\S]{0,90}等待负载清单/.test(app), true);
console.log((fail ? 'FAILED ' : 'OK ') + pass + ' passed, ' + fail + ' failed  [' + root + ']');
process.exit(fail ? 1 : 0);
