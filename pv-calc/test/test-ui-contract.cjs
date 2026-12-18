/* =====================================================================
   UI 契约测试（Node 侧，不需要浏览器）
   锁住开发过程中实测发现的真实缺陷，防止改界面时回退：
     · 串联数输入项曾缺失、跳转指向不存在的元素
     · 城市下拉与设备库插入曾漏绑 change 事件
     · 分享曾用 prompt() 阻塞页面
   同时校验后台数据层自洽与内核输出契约。
   运行： node test/test-ui-contract.cjs
   ===================================================================== */
'use strict';
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
let pass = 0, fail = 0;
function eq(name, got, want, tol) {
  let ok;
  if (Array.isArray(want)) ok = JSON.stringify(got) === JSON.stringify(want);
  else if (typeof want === 'number') ok = typeof got === 'number' && isFinite(got) && Math.abs(got - want) <= (tol === undefined ? 1e-9 : tol);
  else ok = got === want;
  if (ok) pass++; else { fail++; console.log('FAIL  ' + name + '  got=' + JSON.stringify(got) + '  want=' + JSON.stringify(want)); }
}
const html = read('index.html'), app = read('assets/app.js'), dict = read('assets/dict.js'), css = read('assets/styles.css');
const DATA = JSON.parse(read('assets/data.json'));
const DD = DATA.data;
/* 1. 挂载点：报告 02~07 表 + 结果侧全部落位 */
const mounts = ['presetChips', 'loadTable', 'loadBody', 'loadTot', 'loadMeta', 'loadDerived', 'devPick', 'btnAdd', 'pfLoad',
  'pshSum', 'citySel', 'citySpark', 'cityNote', 'resTable', 'resBody', 'resTot', 'pfRes', 'pfDerate', 'derateSum',
  'modSel', 'modName', 'btnSeries', 'm_p', 'm_voc', 'm_vmp', 'm_imp', 'm_isc', 'p_nSeries', 'pfPv', 'pvDerived',
  'pfBatt', 'battMeta', 'battDerived', 'pfDev', 'devMeta', 'devDerived', 'sumTable', 'kpis', 'resCards', 'battSizing',
  'battSum', 'checks', 'checkCount', 'verdict', 'chart', 'monthSum', 'ruler', 'flow', 'bomTable', 'bomBody', 'bomTot',
  'costMeta', 'costBox', 'cmp', 'cmpWrap', 'btnPin', 'btnCmpClose', 'dictTabs', 'dictBody', 'dictCount', 'dictDirty',
  'dictSrc', 'dictPage', 'btnDictAdd', 'btnDictEdit', 'btnDictCsv', 'btnDictExport', 'btnDictDefault', 'csvFile',
  'dataStamp', 'toast', 'storeNote', 'capRows', 'bomTable', 'bomPickBar', 'projName', 'projPlace', 'projDate', 'projLine'];
eq('所有挂载点都在 HTML 中', mounts.filter(id => html.indexOf('id="' + id + '"') < 0), []);
eq('串联数输入项已渲染（曾缺失）', html.indexOf('id="p_nSeries"') >= 0 && html.indexOf('data-p="nSeries"') >= 0, true);
eq('组件短路电流有输入位', html.indexOf('id="m_isc"') >= 0, true);
eq('储能卡有容量读数条', html.indexOf('id="capRows"') >= 0 && /renderCapRows\(R\)/.test(app), true);
eq('汇总对照含设计容量与模组并数行', app.indexOf("'电池组设计容量'") >= 0 && app.indexOf("'按设计容量模组并数'") >= 0, true);
eq('圆整步长可选 5/10/20/50/100', (function () { var p = DD.defaults.params.filter(x => x.key === 'capStep')[0]; return !!p && p.kind === 'select' && p.options.join(',') === '5,10,20,50,100' && p.value === 10; })(), true);
/* 9b. 主区顺序：储能电池在组件与阵列之前（MrNiu 指定的工作顺序） */
const cardOrder = (function () { var a = [], m2, re3 = /<h2>(\d+) · ([^<]+)<\/h2>/g; while ((m2 = re3.exec(html))) a.push(m2[1] + '·' + m2[2]); return a.join(' | '); })();
eq('储能电池排在组件与阵列之前', cardOrder.indexOf('储能电池') >= 0 && cardOrder.indexOf('储能电池') < cardOrder.indexOf('组件与阵列'), true);
eq('卡片编号连续（9 张 h2 卡 + 1 张字典折叠卡）', (function () {
  var ns = [], mm; var re = /<h2>(\d+) · /g; while ((mm = re.exec(html))) ns.push(+mm[1]);
  var d = []; var re2 = /<summary>(\d+) · /g; while ((mm = re2.exec(html))) d.push(+mm[1]);
  return ns.join(',') === '1,2,3,4,5,6,7,8,9' && d.join(',') === '10';
})(), true);
eq('汇总对照在前、方案对比在后（7/8 保持报告顺序）', cardOrder.indexOf('·汇总对照') >= 0 && cardOrder.indexOf('·汇总对照') < cardOrder.indexOf('·方案对比'), true);

eq('两卡仍各标自己的报告表名', /id="pfBatt"[\s\S]{0,400}?05_储能电池|05_储能电池[\s\S]{0,400}?id="pfBatt"/.test(html) && /04_光伏阵列/.test(html), true);

/* 11. 场景起点：项目信息手填（对应报告 01 表 B5/B6/B7） */
eq('项目三项为手填输入', ['id="projName"', 'id="projPlace"', 'id="projDate"'].filter(x => html.indexOf(x) < 0), []);
eq('编制日期默认取系统当天', /function todayStr\(\)[\s\S]{0,200}getFullYear\(\)/.test(app) && /date: q\.date \|\| p\.date \|\| todayStr\(\)/.test(app), true);
const dateBlk = (function () { var k = app.indexOf("if (key === 'date') {"); return k < 0 ? '' : app.slice(k, app.indexOf('return;', k) + 7); })();
eq('日期可改且不触发重算（走 save 不走 recompute）', dateBlk.length > 10 && dateBlk.indexOf('recompute') < 0 && dateBlk.indexOf('save()') >= 0, true);
eq('项目信息随方案持久化与导出', /proj: state\.proj/.test(app) && /state\.proj = /.test(app), true);
eq('项目地点匹配城市库联动辐照', /function matchCity\(/.test(app) && /state\.city = c\.name/.test(app), true);
eq('汇总对照含 01 表项目信息行', app.indexOf("'01_输入参数'") >= 0 && app.indexOf("'编制日期'") >= 0 && app.indexOf("'项目名称'") >= 0, true);
eq('打印抬头有项目信息行', html.indexOf('id="projLine"') >= 0 && /renderProjLine/.test(app), true);
eq('出厂默认项目信息在数据层', !!(DD.defaults.project && DD.defaults.project.name && DD.defaults.project.place), true);
eq('默认项目日期留空由系统时间填', DD.defaults.project.date === '', true);
eq('日期未填完不覆盖旧值', /if \(\/\^\\d\{4\}-\\d\{2\}-\\d\{2\}\$\/.test\(t\.value\)\) state\.proj\.date/.test(app), true);
eq('正在编辑的项目格不被回填打断', /if \(!e \|\| e === ae\) return;/.test(app), true);
eq('多城市命中取最靠前', /t\.indexOf\(a\.name\) - t\.indexOf\(b\.name\)/.test(app), true);

eq('每张表标注对应报告工作表', (html.match(/class="tag"/g) || []).length >= 6, true);
/* 2. 校核跳转目标不得悬空：目标必须是界面真实控件 id */
const jm = app.match(/var CK_JUMP = \{([\s\S]*?)\};/);
const targets = jm ? (jm[1].match(/'(p_[A-Za-z0-9_]+)'/g) || []).map(s => s.replace(/'/g, '')) : [];
eq('十项校核各有跳转目标', targets.length, 11);
const dynIds = DD.defaults.params.map(x => 'p_' + x.key).concat(['p_nSeries', 'm_p', 'm_voc', 'm_vmp', 'm_imp', 'm_isc']);
eq('跳转目标在页面中真实存在（静态或表单动态生成）', targets.filter(id => html.indexOf('id="' + id + '"') < 0 && dynIds.indexOf(id) < 0), []);
/* 3. 事件绑定与禁用阻塞式弹窗 */
eq('城市切换已绑 change', /t\.id === 'citySel'/.test(app), true);
eq('设备库插入已绑 change', /t\.id === 'devPick'/.test(app), true);
eq('组件型号已绑 change', /t\.id === 'modSel'/.test(app), true);
eq('辐照表编辑走 data-r/data-f', /t\.dataset\.r !== undefined/.test(app) && /data-f="ghi"/.test(app), true);
eq('BOM 单价与数量分别可编', /data-c="/.test(app) && /data-q="/.test(app), true);
eq('负载表含同时系数列', /data-k="sim"/.test(app) && html.indexOf('同时系数') >= 0, true);
eq('不使用阻塞页面的 prompt()', /[^a-zA-Z]prompt\s*\(/.test(app + dict), false);
eq('存储不可用时有可见提示', /storeNote/.test(app) && /__canStore/.test(app), true);
eq('字典编辑回流到在用组件', /__pvHooks/.test(app) && /__pvHooks/.test(dict), true);
eq('单位随量级切换 kWp/Wp', /'kWp'/.test(app), true);
/* 4. 真离线：无任何外部资源引用 */
['app.js', 'chart.js', 'dict.js'].forEach(f => eq('assets/' + f + ' 无外链', /https?:\/\/(?!www\.w3\.org)/.test(read('assets/' + f)), false));
eq('index.html 无 CDN', /cdn|unpkg|jsdelivr|googleapis/i.test(html), false);
eq('CSS 无外链字体与 @import', /@import|googleapis|gstatic/i.test(css), false);
/* 5. 后台数据层自洽 */
const DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const bad = DD.cities.cities.filter(c => {
  const w = DAYS.reduce((a, d, i) => a + d * (c.pshMonthly[i] || 0), 0) / 365;
  return Math.abs(w - c.annual) > 0.02 || c.pshMonthly.length !== 12 || Math.min.apply(null, c.pshMonthly) !== c.worst || !(c.annual > 0);
});
eq('50 城逐月与年值自洽', [DD.cities.cities.length, bad.length], [50, 0]);
const devIds = new Set(DD.devices.items.map(d => d.id));
const ghost = [];
DD.presets.items.forEach(pt => pt.loads.forEach(l => { if (l.ref && !devIds.has(l.ref)) ghost.push(pt.id + '/' + l.ref); }));
eq('模板引用的设备均存在', ghost, []);
eq('首个模板名不再带「计算报告示例」字样', DD.presets.items[0].name.indexOf('计算报告示例') < 0 && DD.presets.items[0].name === '智慧驿站 / 道路监测站', true);
eq('模板区上方有「项目计算示例」小标题', (function () { var h = html.indexOf('项目计算示例'), c = html.indexOf('id="presetChips"'); return h >= 0 && c >= 0 && h < c; })(), true);

eq('模板带展开负载', DD.presets.items.every(pt => Array.isArray(pt._resolved) && pt._resolved.length > 0), true);
eq('展开负载带同时系数', DD.presets.items.every(pt => pt._resolved.every(l => l.sim > 0 && l.sim <= 1)), true);
eq('首条模板即计算报告示例（10 行负载 + 辐照覆盖）', [DD.presets.items[0].id, DD.presets.items[0]._resolved.length, (DD.presets.items[0].ghi || []).length], ['report_offgrid', 10, 12]);
eq('id 无重复', [DD.devices.items.length - new Set(DD.devices.items.map(d => d.id)).size, DD.panels.items.length - new Set(DD.panels.items.map(d => d.id)).size, DD.batteries.items.length - new Set(DD.batteries.items.map(d => d.id)).size, DD.inverters.items.length - new Set(DD.inverters.items.map(d => d.id)).size], [0, 0, 0, 0]);
eq('组件库含报告 550W 档', DD.panels.items.some(x => x.p === 550 && x.voc === 49.8 && x.isc === 14), true);
eq('550 W 单晶名称不再带「计算报告示例」', (function () { var x = DD.panels.items.filter(function (i) { return i.id === 'pv550rp'; })[0]; return !!x && x.name === '550 W 单晶' && x.name.indexOf('计算报告示例') < 0; })(), true);
eq('全部组件名不含该字样', DD.panels.items.every(function (i) { return i.name.indexOf('计算报告示例') < 0; }), true);

eq('组件库三温度系数齐备', DD.panels.items.every(x => x.vocTempCoefPct && x.vmpTempCoefPct && x.iscTempCoefPct), true);
eq('参数表覆盖报告 01 全部输入', ['kSim','etaInv','etaWire','kMargin','kSurge','cosPhi','tilt','tMax','tMin','dTemp','fDust','fWeak','fMppt','fDcLine','fCharge','nDay','dod','fBatt','fTemp','vMod','cMod','cRateChg','cRateDis','vMpptMax','vMpptMin','iCtrl','kCtrl','pInv','kInvSurge','kInvP','lDc','uDrop','kCond','kGenMin'].filter(k => !DD.defaults.params.some(x => x.key === k)), []);
const SECS = ['load', 'res', 'derate', 'pv', 'batt', 'dev'];
eq('每个参数都声明了界面分区', DD.defaults.params.filter(x => SECS.indexOf(x.section) < 0).map(x => x.key), []);
eq('分段型参数有对应按钮组', DD.defaults.params.filter(x => x.kind === 'segment').every(x => html.indexOf('id="' + x.key + '"') >= 0 || html.indexOf('id="tiltMode"') >= 0), true);
const badParam = DD.defaults.params.filter(x => x.kind !== 'select' && x.kind !== 'segment' && typeof x.value === 'number' && !(x.min <= x.value && x.value <= x.max));
eq('默认值落在标注区间', badParam.map(x => x.key), []);
eq('倾角修正表 12 行', (DD.defaults.tilt || {}).items.length, 12);
eq('倾角系数冬高夏低', DD.defaults.tilt.items[0].value > DD.defaults.tilt.items[6].value, true);
eq('BOM 行数与报告一致且含自动数量行', [DD.defaults.bom.items.length, DD.defaults.bom.items.filter(x => x.auto).length], [14, 4]);
eq('每条数据表都标注来源与免责', Object.keys(DATA.sources).every(k => !!(DATA.sources[k].source && DATA.sources[k].caveat)), true);
/* 6. 内核输出契约 */
const PV = require(path.join(root, 'core', 'calc.js'));
const R = PV.compute({ loads: [{ watt: 15, qty: 4, hours: 24, sim: 1 }], ghi: [4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4],
  tilf: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1], kSim: .8, etaInv: .92, etaWire: .97, kMargin: 1.2, kSurge: 2, cosPhi: .95,
  tMax: 40, tMin: -10, dTemp: 25, module: { p: 550, voc: 49.8, vmp: 41.9, isc: 14, imp: 13.1, betaVoc: -.0028, betaVmp: -.0035, betaIsc: .0005 },
  fDust: .95, fWeak: .9, fMppt: .98, fDcLine: .98, fCharge: .95, nDay: 3, dod: .8, fBatt: .95, fTemp: .9,
  vMod: 51.2, cMod: 100, cRateChg: .5, cRateDis: 1, vMpptMax: 150, vMpptMin: 60, iCtrl: 60, kCtrl: 1.25,
  pInv: 3000, kInvSurge: 2, kInvP: 1.2, lDc: 20, uDrop: .03, kCond: 56, kGenMin: 1, vSys: 48, vAc: 220 });
eq('校核项齐备（报告九项 + 阴雨回充）', Object.keys(R.checks).sort().join(','), 'autonomy,charge,ctrl,gen,invP,invSurge,mppt,recharge,self,voc'.split(',').sort().join(','));
eq('校核文案用报告原词', Object.keys(R.checks).every(k => ['满足', '超限', '需扩容', '需增配', '需限流', '需增加串联', '待输入'].indexOf(R.checks[k].text) >= 0), true);
eq('failed = hard + advisory', R.summary.failed.length, R.summary.hard.length + R.summary.advisory.length);
eq('界面消费字段均为有限数', ['E_ac','P_peak','E_dc'].map(k => R.load[k]).every(x => typeof x === 'number' && isFinite(x)) && ['P_inst','k_gen','V_oc_arr','V_mp_arr','I_sc_arr','I_mp_arr'].every(k => isFinite(R.pv[k])) && ['E_batt','E_real','E_use','N_real','rate_chg','C_real'].every(k => isFinite(R.batt[k])), true);
eq('汇总串并文案格式正确', R.summary.pvConfig + '|' + R.summary.battConfig, '2 串 × 1 并|1 串 × 2 并');
/* 7. 历史验收整改断言仍然成立 */
const chartSrc = read('assets/chart.js');
eq('图表不再使用 9px 的 viewBox 字号', /font-size=\"9\"/.test(chartSrc), false);
eq('图表按容器宽度绘制（1:1 像素）', /clientWidth/.test(chartSrc), true);
eq('图表在窗口变化时重绘', /addEventListener\('resize'/.test(chartSrc), true);
eq('月度图改用报告 kWh 口径', /function monthly\(R\)/.test(chartSrc) && /R\.monthly/.test(chartSrc), true);
eq('电压窗口尺用阵列 V_oc / V_mp', /P\.V_oc_arr/.test(chartSrc) && /P\.V_mp_arr/.test(chartSrc), true);
eq('tooltip 字号提到 13px', /font-size:13px/.test(css), true);
eq('表格行高提到 ≥36px', /--row-h:3[6-9]px|--row-h:4[0-9]px/.test(css), true);
eq('表体间距改用 token', /--sp-cell:10px/.test(css) && /padding:0 var\(--sp-cell\)/.test(css), true);
eq('禁用态不再用整体 opacity', /\.btn:disabled \{[^}]*opacity/.test(css), false);
eq('输入控件有 outline 焦点环', /outline:2px solid var\(--primary\); outline-offset:2px/.test(css), true);
eq('亮色数据色已加深到 AA', /--s-gen:#9A5B00|--s-gen:#8[0-9A-Fa-f]{5}|--s-gen:#9[0-9A-Fa-f]{5}/.test(css), true);
eq('无 60~120V 这类紧贴单位的范围写法', /[0-9]~[0-9]+V/.test(app + chartSrc), false);
eq('结论卡数字与单位之间留空格', /class=\"u\"> /.test(app), true);
eq('数据字典默认只读', /if \(!editing\)/.test(dict), true);
eq('数据字典分页', /PAGE/.test(dict) && html.indexOf('dictPage') >= 0, true);
eq('字典含辐照修正与造价清单页签', /'tilt'/.test(dict) && /'bom'/.test(dict), true);
eq('组件名称含单位空格', DD.panels.items.every(x => !/[0-9]W/.test(x.name)), true);
eq('段控为 radiogroup 语义', /role="radiogroup"/.test(html) && /role="radio"/.test(html) && /aria-checked/.test(app), true);
eq('全局可见焦点环', /select:focus-visible/.test(css) && /outline:2px solid var\(--primary\)/.test(css), true);
eq('方向键切换段控已实现', /ArrowRight/.test(app), true);
eq('范围写法无带空格波浪号', app.indexOf("' ~ '") < 0, true);
eq('不使用全角竖线｜', app.indexOf('｜') < 0 && html.indexOf('｜') < 0 && dict.indexOf('｜') < 0, true);
eq('组件功率与 W 之间留空格', /fmt\(R\.pv\.pMod, 0\) \+ ' W × '/.test(app), true);
eq('倾角单位前留空格', /° 固定倾角/.test(app) && /'° /.test(app) || /° 固定倾角/.test(app), true);
eq('删除按钮命中区扩展已实现', /\.del \{[^}]*position:relative/.test(css) && /\.del::before/.test(css), true);
eq('主题切换会重绘全部图表与 sparkline', /#btnTheme[\s\S]{0,400}?renderAll\(\)/.test(app), true);
eq('结论卡 cfg 与 badge 也留单位空格', /\+ ' W × '/.test(app) && /\+ ' V '/.test(app) && /' V DC 输入'/.test(app) && /\+ ' 倍'/.test(app), true);
/* 12. 结果卡徽标不用胶囊圆角（视觉反馈：太丑） */
eq('结果卡徽标圆角改小（不再是 999px 胶囊）', (function () { var m = css.match(/\.res \.badge \{[^}]*border-radius:([^;]+);/); return !!m && m[1].trim() === 'var(--r1)'; })(), true);
eq('徽标仍保留 ok / warn 状态色', /\.res \.badge\.ok/.test(css) && /\.res \.badge\.warn/.test(css), true);

eq('卡片单位无粘连写法', /\+ 'W × '|\+ 'V '|\+ 'Ah'|\+ 'V DC/.test(app), false);
/* 8. 表内连续键入不得被重绘打断（实测缺陷：敲一个字符后焦点掉到 body） */
const loadFn = app.slice(app.indexOf('function renderLoads'), app.indexOf('function renderLoads') + 2600);
const resFn = app.slice(app.indexOf('function renderRes'), app.indexOf('function renderRes') + 2600);
const bomFn = app.slice(app.indexOf('function renderBom'), app.indexOf('function renderBom') + 2600);
eq('负载表按键入只刷派生格（重建受版本号控制）', /needDraw\('load'/.test(loadFn) && /markDrawn\('load'/.test(loadFn) && /\$\$\('#loadBody tr'\)/.test(loadFn), true);
eq('辐照表按键入只刷派生格', /needDraw\('res'/.test(resFn) && /markDrawn\('res'/.test(resFn), true);
eq('BOM 表按键入只刷派生格', /needDraw\('bom'/.test(bomFn) && /markDrawn\('bom'/.test(bomFn), true);
eq('结构变化才重建（增行/删行/插设备/模板/字典）', (app.match(/bump\('(load|res|bom)'\)/g) || []).length >= 4, true);
eq('renderAll 触发重建、recompute 不触发', /function invalidateTables[\s\S]{0,160}bump\('load'\)/.test(app) && /function recompute\(\) \{[\s\S]{0,320}invalidateTables/.test(app) === false, true);
eq('负载格存原始文本（不做数值化）', /state\.loads\[i\]\[t\.dataset\.k\] = \(t\.dataset\.k === 'ac'\) \? \(t\.value === 'ac'\) : \(t\.type === 'checkbox'\) \? t\.checked : t\.value/.test(app), true);
eq('辐照格编辑不再重绘参数区', app.indexOf('bad(t); recompute(); renderParams();') < 0 && /data-f="ghi"/.test(app), true);
eq('文本格不参与数字校验（不再误标红）', /classList\.contains\('num'\)/.test(app.match(/function bad[\s\S]*?\n}/)[0]), true);
eq('数据格聚焦即全选（Tab 后直接覆盖输入）', /focusin[\s\S]{0,200}t\.select\(\)/.test(app) && /'#loadBody', '#resBody', '#bomBody'/.test(app), true);

/* 9. 三张表都在 HTML 里有可编辑输入位 */
eq('负载表含数量/功率/时长/同时系数四类输入', ['data-k="qty"', 'data-k="watt"', 'data-k="hours"', 'data-k="sim"'].every(k => app.indexOf(k) >= 0), true);

/* 10. 负荷制式：电压等级 + 交/直，全直流隐藏交流侧参数 */
eq('负载表头含电压与制式列', html.indexOf('电压 V') >= 0 && html.indexOf('>制式<') >= 0, true);
eq('负载行渲染电压输入与 AC/DC 下拉', /data-k="volt"/.test(app) && /data-k="ac"[^]*>AC</.test(app) && /option value="dc"/.test(app), true);
eq('空态跨 11 列', /colspan="11"/.test(app), true);
eq('装配把 ac/volt 传给内核', /ac: l\.ac !== false, volt: n\(l\.volt/.test(app), true);
eq('设备库按 ac 决定默认电压', /isAc \? n\(state\.params\.vAc, 220\) : n\(state\.params\.vSys, 48\)/.test(app), true);
eq('select 值转布尔存回状态', /t\.dataset\.k === 'ac'\) \? \(t\.value === 'ac'\)/.test(app), true);
const ACk = ['vAc','freq','cosPhi','etaInv','pInv','kInvSurge','kInvP'];
eq('交流侧参数已标 acOnly', DD.defaults.params.filter(x => x.acOnly).map(x => x.key).sort().join(','), ACk.slice().sort().join(','));
eq('acOnly 参数都在界面分区内', DD.defaults.params.filter(x => x.acOnly && !x.section).map(x => x.key), []);
eq('全直流时按 acOnly 过滤并给提示', /x\.acOnly && noAc/.test(app) && /id="acNote"/.test(html) && /noAc/.test(app), true);
eq('汇总对照含供电制式与两侧分行', app.indexOf("'供电制式'") >= 0 && app.indexOf("'交流侧日耗电量'") >= 0 && app.indexOf("'直流侧日耗电量'") >= 0, true);
eq('报告示例 10 行全标交流（保持 Excel 口径）', DD.presets.items[0]._resolved.every(l => l.ac === true), true);
eq('逆变器校核文案含不适用态', /'不适用'/.test(fs.readFileSync(path.join(root, 'core', 'calc.js'), 'utf8')), true);
eq('老存档缺字段时迁移补 ac/volt', /state\.loads\.forEach[\s\S]{0,220}l\.ac === undefined/.test(app), true);
eq('制式变化即重排参数区', /noAc !== lastNoAc[\s\S]{0,60}renderParams\(\)/.test(app), true);
eq('下拉不参与数值校验（不再误标红）', /t\.tagName === 'SELECT'/.test(app) && /getAttribute\('min'\)/.test(app), true);




/* 13. 电池平台选型：打勾选择 + 打印只输出勾选项 */
eq('每档前有勾选框', /data-pick="/.test(app) && /type="checkbox"/.test(app), true);
eq('勾选状态存于 state.battPick', /state\.battPick/.test(app), true);
eq('勾选变化只改选择态不触发重算', /data-pick[\s\S]{0,320}renderBattSizing\(window\.__R/.test(app) && !/data-pick[\s\S]{0,320}recompute\(\)/.test(app), true);
eq('首次默认勾与方案一致档（否则建议档）', /state\.battPick = \{\};[\s\S]{0,420}state\.params\.vMod[\s\S]{0,200}(rec \? rec|null)/.test(app), true);
eq('打印时隐藏未勾选档位', /#battSizing[^{]*\.check:not\(\.picked\) \{ display:none/.test(css.replace(/\s+/g, ' ')), true);
eq('一个都不勾时打印不输出该表并给出提示', !/#battSizing:not\(\.none-picked\)/.test(css) && /#battSizing \.check:not\(\.picked\) \{ display:none/.test(css.replace(/\s+/g, ' ')) && /only-print/.test(app), true);
eq('勾选态随导出与分享带走', /battPick: state\.battPick/.test(app), true);
eq('勾选框有可读标签与触控尺寸', /aria-label="勾选 /.test(app) && /\.pick input/.test(css), true);
eq('有全选与只留建议两个快捷动作', /data-pickall/.test(app) && /data-picksel/.test(app), true);

/* 14. BOM 行勾选与打印合计 */
eq('BOM 每行有勾选框', /data-bpick="/.test(app) && /class="bpick"/.test(app), true);
eq('BOM 默认全勾且新增行默认勾', /state\.bomPick = \{\};[\s\S]{0,160}bomPick\[x\.key\] = true/.test(app), true);
eq('打印隐藏未勾选 BOM 行', /#bomBody tr:not\(\.picked\) \{ display:none/.test(css.replace(/\s+/g, ' ')), true);
eq('打印合计只算勾选行', /id="bomPrintSum"/.test(app) && /bomPickSum\(items\)/.test(app) && /print-off/.test(app), true);
eq('BOM 勾选态持久化与导出', /bomPick: state\.bomPick/.test(app), true);
eq('两卡都有全选/清空快捷与计数', /data-bpall/.test(app) && /data-bpnone/.test(app) && /已选 /.test(app), true);
eq('打印工具类已在 CSS 定义', /\.only-print \{ display:none; \}/.test(css) && /@media print[\s\S]*\.only-print \{ display:block; \}/.test(css), true);


console.log('\nUI 契约测试： ' + pass + ' 通过, ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
