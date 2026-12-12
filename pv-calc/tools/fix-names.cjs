/* 名称规范化：数字与单位字母之间补半角空格（panels / devices / inverters / batteries）。
   统一范围写法为 a~b。改完需重跑 build-data.cjs。 */
'use strict';
const fs = require('fs'), path = require('path');
const fix = s => String(s).replace(/(\d)\s?(Wp|Wh|kWh|VA|W|V|A|Ah|℃|%|h)\b/g, '$1 $2').replace(/(\d)\s*~\s*(\d)/g, '$1~$2');
['panels', 'devices', 'inverters', 'batteries'].forEach(function (k) {
  const f = path.join(__dirname, '..', 'data', k + '.json');
  const j = JSON.parse(fs.readFileSync(f, 'utf8'));
  let touched = 0;
  j.items.forEach(function (x) { ['name', 'note', 'chem', 'wave'].forEach(function (fld) {
    if (typeof x[fld] === 'string') { const nn = fix(x[fld]); if (nn !== x[fld]) { x[fld] = nn; touched++; } }
  }); });
  fs.writeFileSync(f, JSON.stringify(j, null, 1) + '\n', 'utf8');
  console.log(k, '修正字段', touched);
});
