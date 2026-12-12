/* =====================================================================
   倾角建议测试：按项目纬度给出固定倾角安装角的经验建议值，并与
   《离网光伏电池设备计算报告.xlsx》01 表 C19（上海 31.2°N → 30°）对齐。
   规则（经验拟合，全年最优取向）：
     φ ≤ 25°            β = φ
     25° < φ ≤ 50°      β = 0.866φ + 3.3°
     φ > 50°            β = 0.766φ + 10.3°
   运行： node test/test-tilt.cjs
   ===================================================================== */
'use strict';
const path = require('path');
const fs = require('fs');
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
eq('导出 suggestTilt', typeof PV.suggestTilt, 'function');
/* 分段取值 */
eq('热带 φ=15° → β=15°', PV.suggestTilt(15), 15);
eq('φ=25° 分段连续', [PV.suggestTilt(25), PV.suggestTilt(25.0001)], [25, 25]);
eq('上海 φ=31.2° → β=30°（报告 01 C19）', PV.suggestTilt(31.2), 30);
eq('杭州 φ=30.3° → β=30°', PV.suggestTilt(30.3), 30);
eq('北京 φ=39.9° → β=38°', PV.suggestTilt(39.9), 38);
eq('哈尔滨 φ=45.8° → β=43°', PV.suggestTilt(45.8), 43);
eq('φ=50° 上界', PV.suggestTilt(50), 47);
eq('高纬 φ=55° 走第三段', PV.suggestTilt(55), 52);
/* 稳健性 */
eq('字符串入参可用', PV.suggestTilt('31.2'), 30);
eq('南半球取绝对值', PV.suggestTilt(-23.5), 24);
eq('非法入参返回 NaN', isFinite(PV.suggestTilt('abc')), false);
eq('空入参返回 NaN', isFinite(PV.suggestTilt(undefined)), false);
eq('倾角不落负', PV.suggestTilt(0), 0);
let prev = -1, mono = true;
for (var d = 0; d <= 60; d += 0.5) { var b = PV.suggestTilt(d); if (b < prev) mono = false; prev = b; }
eq('纬度越大倾角不减（单调不降）', mono, true);
/* 与城市库联动：库内每城的建议倾角都在 0~90 且随 lat 变化 */
const D = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'assets', 'data.json'), 'utf8'));
const bad = D.data.cities.cities.filter(function (c) { var b = PV.suggestTilt(c.lat); return !(b >= 0 && b <= 90); });
eq('50 城建议倾角均合法', bad.length, 0);
eq('城市库给出 lat 字段', D.data.cities.cities.every(c => typeof c.lat === 'number'), true);
eq('城市纬度跨度给出多档倾角', (function () { var v = D.data.cities.cities.map(c => PV.suggestTilt(c.lat)); return new Set(v).size >= 15 && Math.max.apply(null, v) - Math.min.apply(null, v) >= 20; })(), true);
eq('上海库内纬度即 31.2 量级', Math.abs(D.data.cities.cities.filter(c => c.name === '上海')[0].lat - 31.2) < 0.3, true);
/* 界面接线 */
const app = fs.readFileSync(path.join(__dirname, '..', 'assets', 'app.js'), 'utf8');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const DEF = D.data.defaults.params;
eq('参数区有纬度输入', DEF.some(x => x.key === 'lat' && x.section === 'res'), true);
eq('切城市自动带出纬度与建议倾角', /suggestTilt/.test(app) && /params\.lat = /.test(app), true);
eq('手填纬度即时改倾角', /dataset\.p === 'lat'/.test(app) && /dataset\.p === 'lat'[\s\S]{0,220}suggestTilt\(/.test(app), true);
eq('手改倾角后不再被覆盖', /_tiltAuto = false/.test(app) && /_tiltAuto !== false/.test(app), true);
eq('界面显示建议倾角读数', html.indexOf('id="tiltSug"') >= 0 && /tiltSug/.test(app), true);
eq('倾角与辐照修正系数不一致时给提示', /修正系数/.test(app) && /tilt/.test(app), true);
eq('建议读数独立函数并在键入路径刷新', /function renderTiltSug\(\)/.test(app) && /dataset\.p === 'tilt'[\s\S]{0,80}renderTiltSug\(\)/.test(app), true);
eq('renderParams 调用建议读数', /renderParams[\s\S]{0,2600}renderTiltSug\(\)/.test(app), true);
eq('老存档补齐新增参数（lat 不再读成 0）', /paramKeys\(\)\.forEach[\s\S]{0,160}state\.params\[k\.key\] === undefined/.test(app), true);
eq('模板城市决定纬度', /st\.params\.lat = pc\.lat/.test(app), true);
eq('手填纬度标记为自动跟随倾角', /_tiltAuto = true/.test(app), true);
eq('换地点不覆盖手改倾角（force=false）', /syncTiltFromCity\(false\)/.test(app), true);



/* 冬季口径一键切换 */
eq('缺省仍是全年最优', PV.suggestTilt(31.2), 30);
eq('显式 annual 同值', PV.suggestTilt(31.2, 'annual'), 30);
eq('冬季口径默认 +15°', PV.suggestTilt(31.2, 'winter'), 46);
eq('广州冬季 23.1° → 38°', PV.suggestTilt(23.1, 'winter'), 38);
eq('北京冬季 39.9° → 55°', PV.suggestTilt(39.9, 'winter'), 55);
eq('哈尔滨冬季封顶 60°', PV.suggestTilt(45.8, 'winter'), 60);
eq('偏移量可改', PV.suggestTilt(31.2, 'winter', 10), 41);
eq('偏移 0 即 β=φ（不低于全年）', PV.suggestTilt(31.2, 'winter', 0), 31);
eq('低纬三亚 18.3° 冬季 → 33°', PV.suggestTilt(18.3, 'winter'), 33);
eq('高纬 55° 冬季封顶 60°', PV.suggestTilt(55, 'winter'), 60);
eq('冬季不低于全年', [3, 15, 31.2, 45.8, 55].every(function (f) { return PV.suggestTilt(f, 'winter') >= PV.suggestTilt(f); }), true);
eq('非法模式退回全年', PV.suggestTilt(31.2, 'xxx'), 30);
eq('模式与偏移进入参数表', ['tiltMode', 'tiltShift'].every(function (k) { return DEF.some(x => x.key === k); }), true);
eq('界面有分段开关', /id="tiltMode"/.test(html) && /data-tmode="winter"/.test(html) && /data-tmode="annual"/.test(html), true);
eq('切换即改写倾角并重算', /tiltMode[\s\S]{0,220}suggestTilt\(/.test(app) && /renderTiltSug\(\)/.test(app), true);
eq('读数同时显示两口径', /全年 .*30°.*冬季|winter|两口径/.test(app) || /全年 <b>/.test(app), true);


console.log('\n倾角建议测试： ' + pass + ' 通过, ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
