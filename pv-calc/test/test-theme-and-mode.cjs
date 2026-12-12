/* =====================================================================
   主题与辐照口径回归测试（Node 侧，不需要浏览器）
   锁住两项实测缺陷：
     · 暗模式下城市/设备/组件下拉未取主题底色，控件本体与展开列表都是系统白底
     · 切到「取全年均值」后，城市下拉仍标最不利月，迷你图也没有当前取值标记
   PV_ROOT 可指向改动前的副本，用来验证这两条确实会红。
   运行： node test/test-theme-and-mode.cjs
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

const css = read('assets/styles.css'), app = read('assets/app.js');

/* 1. 暗模式下原生控件跟随主题 */
eq('根主题声明 color-scheme:dark', /:root\s*\{[^}]*color-scheme:dark/.test(css), true);
eq('浅色主题声明 color-scheme:light', /\[data-theme=light\]\s*\{[^}]*color-scheme:light/.test(css), true);
eq('裸 select 有主题底色（不再落回系统白底）', /^select \{[^}]*background:var\(--bg2\)/m.test(css), true);
eq('option/optgroup 跟随主题底色', /option, optgroup \{[^}]*background:var\(--bg1\)/.test(css), true);

/* 2. 城市下拉的光照时间读数随口径切换 */
eq('城市下拉按口径重建（比对 pshMode）', /sel\.dataset\.mode !== state\.pshMode/.test(app), true);
eq('年均口径用 weightedAnnual 读数', /annual \? '（年均 ' \+ fmt\(x\.weightedAnnual, 2\)/.test(app), true);
eq('最不利口径仍用 worst 读数', /'（最不利 ' \+ fmt\(x\.worst, 2\)/.test(app), true);

/* 3. spark 行为：真渲染出 SVG 来判定 */
function loadChart() {
  const src = read('assets/chart.js');
  const tokens = { '--bg2': '#1B2429', '--text1': '#E4EBEE', '--text2': '#A9B9C0', '--text3': '#7C8D95',
    '--line1': '#2E3C43', '--line2': '#3D4E56', '--primary': '#35B8D6', '--success': '#3FB950',
    '--danger': '#F85149', '--s-gen': '#F2C14E', '--s-load': '#56B4E9', '--s-batt': '#CC79A7',
    '--s-gap': '#E08A3C', '--s-base': '#3FB950' };
  const win = { addEventListener: function () {}, innerWidth: 1200, PVChart: null };
  const doc = { documentElement: {}, getElementById: function () { return null; },
    createElement: function () { return { setAttribute: function () {}, className: '' }; },
    body: { appendChild: function () {} }, addEventListener: function () {} };
  const gcs = { getPropertyValue: function (k) { return tokens[k] || ''; } };
  const fn = new Function('window', 'document', 'getComputedStyle', 'setTimeout', 'clearTimeout', src);
  fn(win, doc, function () { return gcs; }, function () { return 0; }, function () {});
  return win.PVChart;
}
const PVChart = loadChart();
const MO = [2.8, 3.2, 4.1, 5.0, 5.8, 6.1, 6.4, 6.0, 5.1, 4.3, 3.4, 2.9];
const worst = Math.min.apply(null, MO), annual = 4.66;
const sw = PVChart.spark(MO, worst, 'worst');
eq('最不利口径：命中月高亮，不画多余基准线', [sw.indexOf('stroke-dasharray') >= 0, sw.indexOf('年均') >= 0], [false, false]);
eq('最不利口径：命中柱用主色', sw.indexOf('fill="#F2C14E"') >= 0, true);
const sp = PVChart.spark(MO, annual, 'annual');
eq('年均口径：画出基准虚线', sp.indexOf('stroke-dasharray="3 2"') >= 0, true);
eq('年均口径：标注年均读数（与下拉同为两位小数）', sp.indexOf('年均 4.66 h') >= 0, true);
eq('年均口径：aria 说明改为按年均取值', sp.indexOf('按年均取') >= 0, true);
const sm = PVChart.spark(MO, 4.99, 'worst');
eq('最不利口径但手工改值：画基准线并标当前读数', [sm.indexOf('stroke-dasharray="3 2"') >= 0, sm.indexOf('当前 4.99 h') >= 0], [true, true]);
eq('旧调用方式（不传口径）仍可用', typeof PVChart.spark(MO, worst) === 'string', true);

console.log((fail ? 'FAILED ' : 'OK ') + pass + ' passed, ' + fail + ' failed  [' + root + ']');
process.exit(fail ? 1 : 0);
