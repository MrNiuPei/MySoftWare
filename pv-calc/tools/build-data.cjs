/* 后台数据编译器：data/*.json → assets/data.js + assets/data.json
   产物 data.js 以全局赋值方式提供数据，使 index.html 双击即可离线运行
   （file:// 下 fetch 本地 JSON 会被浏览器 CORS 拦截，故必须内联为 JS）。
   用法： node tools/build-data.cjs   改完 data/ 里的表必须重跑一次。 */
'use strict';
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const src = ['cities', 'devices', 'panels', 'batteries', 'inverters', 'presets', 'defaults'];
const out = { built: new Date().toISOString().slice(0, 10), sources: {}, data: {} };
src.forEach(function (k) {
  const f = path.join(root, 'data', k + '.json');
  if (!fs.existsSync(f)) { console.log('缺失 ' + k + '.json，跳过'); return; }
  const j = JSON.parse(fs.readFileSync(f, 'utf8'));
  out.data[k] = j;
  const n = j.cities ? j.cities.length : (j.items ? j.items.length : (j.params ? j.params.length : 0));
  out.sources[k] = { file: 'data/' + k + '.json', rows: n, source: j.meta && j.meta.source, caveat: j.meta && j.meta.cause || (j.meta && j.meta.caveat) };
});
// 交叉校验：preset 引用的 device id 必须存在
const ids = new Set(out.data.devices.items.map(d => d.id));
let ghost = 0;
out.data.presets.items.forEach(function (p) {
  p.loads.forEach(function (l) { if (l.ref && !ids.has(l.ref)) { ghost++; console.log('⚠ 模板 ' + p.id + ' 引用了不存在的设备 ' + l.ref); } });
  // 负载行两种写法：ref 指向设备库（继承铭牌功率/时长/同时系数），或整行 inline（计算报告示例用这种）
  p._resolved = p.loads.map(function (l) {
    const d = l.ref ? out.data.devices.items.find(x => x.id === l.ref) : null;
    return { name: l.name || (d && d.name) || '', cat: l.cat || (d && d.cat) || '',
      qty: l.qty !== undefined ? l.qty : ((d && d.qty) || 1),
      watt: l.watt !== undefined ? l.watt : ((d && d.watt) || 0),
      hours: l.hours !== undefined ? l.hours : ((d && d.hours) || 0),
      sim: l.sim !== undefined ? l.sim : ((d && d.sim) || 1),
      note: l.note || (d && d.note) || '',
      ac: l.ac !== undefined ? l.ac : !!(d && d.ac), inductive: !!(l.inductive || (d && d.inductive)) };
  });
});
const js = '/* 自动生成，勿手改：源在 data/*.json，重跑 node tools/build-data.cjs */\n' +
           'window.PV_DATA = ' + JSON.stringify(out, null, 1) + ';\n';
fs.mkdirSync(path.join(root, 'assets'), { recursive: true });
fs.writeFileSync(path.join(root, 'assets', 'data.js'), js, 'utf8');
fs.writeFileSync(path.join(root, 'assets', 'data.json'), JSON.stringify(out, null, 1), 'utf8');
console.log('OK 表数', src.length, '行数', src.map(k => out.sources[k] && out.sources[k].rows).join('/'), '悬空引用', ghost);
console.log('data.js 字节', fs.statSync(path.join(root, 'assets', 'data.js')).size);
