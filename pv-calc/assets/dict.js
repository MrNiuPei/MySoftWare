/* =====================================================================
   后台数据字典：城市辐照 / 设备库 / 组件库 / 电池库 / 逆变器库 / 参数默认。
   默认【只读 + 分页】，避免上百个输入框淹没键盘用户的 Tab 序列；
   点「编辑此表」才切换为输入态。编辑即时生效于计算，并写入 localStorage。
   ===================================================================== */
(function () {
'use strict';
var LS = 'pvsizer.dict.v2';
var DD, refresh, tab = 'cities', dirty = {}, editing = false, page = 0, PAGE = 20;
var TABS = [['cities', '城市辐照'], ['tilt', '辐照修正'], ['devices', '设备库'], ['panels', '组件库'], ['batteries', '电池库'], ['inverters', '逆变器库'], ['params', '参数默认'], ['bom', '造价清单']];
var M12 = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
var NL = String.fromCharCode(10), CR = String.fromCharCode(13), TB = String.fromCharCode(9);
var COLS = {};
COLS.cities = [['name', '城市', 'text'], ['lat', '北纬', 'num'], ['lon', '东经', 'num'], ['annual', '年均 h/天', 'num']];
M12.forEach(function (i) { COLS.cities.push(['m' + i, (i + 1) + ' 月', 'num']); });
COLS.devices = [['name', '设备名称', 'text'], ['cat', '类别', 'text'], ['watt', '功率 W', 'num'], ['hours', '时长 h/天', 'num'], ['note', '备注', 'text']];
COLS.panels = [['name', '描述', 'text'], ['p', 'Wp', 'num'], ['voc', 'V_oc V', 'num'], ['vmp', 'V_mp V', 'num'], ['imp', 'I_mp A', 'num'], ['isc', 'I_sc A', 'num'], ['vocTempCoefPct', 'V_oc 系数 %/℃', 'num']];
COLS.batteries = [['name', '规格', 'text'], ['chem', '体系', 'text'], ['vNom', '标称 V', 'num'], ['ah', 'Ah', 'num'], ['dodRecommend', '建议 DoD', 'num'], ['cycleLife', '循环 次', 'num']];
COLS.inverters = [['name', '描述', 'text'], ['w', '额定 W', 'num'], ['vNom', '输入 V', 'num'], ['surgeFactor', '峰值倍数', 'num'], ['wave', '波形', 'text']];
COLS.params = [['label', '参数名', 'text'], ['key', '键', 'text'], ['value', '默认值', 'num'], ['min', '下限', 'num'], ['max', '上限', 'num'], ['unit', '单位', 'text'], ['section', '界面分区', 'text'], ['hint', '说明', 'text']];
COLS.tilt = [['label', '月份', 'text'], ['value', '倾角修正系数', 'num'], ['note', '备注', 'text']];
COLS.bom = [['cat', '类别', 'text'], ['name', '设备 / 材料', 'text'], ['spec', '规格型号', 'text'], ['unit', '单位', 'text'], ['qty', '数量', 'num'], ['price', '单价 ¥', 'num'], ['note', '备注', 'text']];
function M(q) { return String(q == null ? '' : q).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
function rows(k) {
  if (k === 'cities') return DD.cities.cities.map(function (c) { var o = { name: c.name, lat: c.lat, lon: c.lon, annual: c.annual }; M12.forEach(function (i) { o['m' + i] = c.pshMonthly[i]; }); return o; });
  if (k === 'params') return DD.defaults.params;
  if (k === 'tilt') return (DD.defaults.tilt || { items: [] }).items;
  if (k === 'bom') return (DD.defaults.bom || { items: [] }).items;
  return DD[k].items;
}
function worstOf(o) { return Math.min.apply(null, M12.map(function (i) { return parseFloat(o['m' + i]) || 0; })); }
function writeBack(k, list) {
  if (k === 'cities') DD.cities.cities = list.map(function (o) { var pm = M12.map(function (i) { return parseFloat(o['m' + i]) || 0; }); return { name: o.name, lat: +o.lat || 0, lon: +o.lon || 0, region: o.region || '自定义', annual: +o.annual || 0, pshMonthly: pm, worst: Math.min.apply(null, pm), weightedAnnual: +o.annual || 0 }; });
  else if (k === 'params') DD.defaults.params = list;
  else if (k === 'tilt') DD.defaults.tilt.items = list;
  else if (k === 'bom') DD.defaults.bom.items = list;
  else DD[k].items = list;
  persist();
}
function persist() { if (!window.__canStore) return; try { localStorage.setItem(LS, JSON.stringify({ cities: DD.cities, devices: DD.devices, panels: DD.panels, batteries: DD.batteries, inverters: DD.inverters, defaults: DD.defaults })); } catch (e) {} }
function restore() {
  if (!window.__canStore) return;
  try { var t = localStorage.getItem(LS); if (!t) return; var o = JSON.parse(t); Object.keys(o).forEach(function (k) { if (o[k]) DD[k] = o[k]; }); dirty = {}; } catch (e) {}
}
function tabName(k) { var f = TABS.filter(function (t) { return t[0] === k; })[0]; return f ? f[1] : k; }
function pages() { return Math.max(1, Math.ceil(rows(tab).length / PAGE)); }
function render() {
  var cols = COLS[tab], all = rows(tab);
  if (page > pages() - 1) page = pages() - 1;
  if (page < 0) page = 0;
  var view = all.slice(page * PAGE, page * PAGE + PAGE);
  var head = '<tr><th class="col-i">#</th>' + cols.map(function (c) { return '<th' + (c[2] === 'num' ? ' class="r"' : '') + '>' + M(c[1]) + '</th>'; }).join('') + (tab === 'cities' ? '<th class="r">最不利</th>' : '') + (editing ? '<th class="col-x"></th>' : '') + '</tr>';
  var body = view.map(function (r, vi) {
    var i = page * PAGE + vi;
    var tds = cols.map(function (c) {
      if (!editing) return '<td class="' + (c[2] === 'num' ? 'derived num' : '') + '" style="' + (c[2] === 'num' ? 'text-align:right' : 'white-space:normal') + '">' + M(r[c[0]]) + '</td>';
      if (tab === 'bom' && r.auto && c[0] === 'qty') return '<td class="derived num" style="text-align:right">' + M(r.qty) + '（自动）</td>';
      return '<td><input class="' + (c[2] === 'num' ? 'num' : '') + '" data-r="' + i + '" data-f="' + c[0] + '" value="' + M(r[c[0]]) + '" aria-label="' + M(c[1]) + ' 第 ' + (i + 1) + ' 行"></td>';
    }).join('');
    var last = tab === 'cities' ? '<td class="derived num" style="text-align:right">' + worstOf(r) + '</td>' : '';
    var del = editing ? '<td class="col-x"><button class="del" data-drop="' + i + '" aria-label="删除第 ' + (i + 1) + ' 行" title="删除">×</button></td>' : '';
    return '<tr><td class="col-i">' + (i + 1) + '</td>' + tds + last + del + '</tr>';
  }).join('');
  document.getElementById('dictBody').innerHTML = '<table class="grid"><thead>' + head + '</thead><tbody>' + body + '</tbody></table>';
  var src = (DD[tab === 'params' || tab === 'tilt' || tab === 'bom' ? 'defaults' : tab] || {}).meta || {};
  document.getElementById('dictSrc').textContent = '来源：' + (src.source || '—') + ' · 用法：' + (src.usage || src.caveat || '—');
  document.getElementById('dictCount').textContent = all.length + ' 条';
  document.getElementById('dictPage').textContent = '第 ' + (page + 1) + ' / ' + pages() + ' 页';
  document.getElementById('dictDirty').textContent = Object.keys(dirty).length ? '（已改 ' + Object.keys(dirty).length + ' 处，记得导出）' : '';
  var be = document.getElementById('btnDictEdit');
  if (be) { be.textContent = editing ? '只读浏览' : '编辑此表'; be.setAttribute('aria-pressed', editing ? 'true' : 'false'); }
  Array.prototype.forEach.call(document.querySelectorAll('#dictTabs [data-tab]'), function (b) {
    b.setAttribute('aria-selected', b.dataset.tab === tab ? 'true' : 'false');
    b.className = Object.keys(dirty).some(function (k) { return k.indexOf(b.dataset.tab + ':') === 0; }) ? 'dirty' : '';
  });
}
function markDirty() {
  var dd = document.getElementById('dictDirty');
  if (dd) dd.textContent = Object.keys(dirty).length ? '（已改 ' + Object.keys(dirty).length + ' 处，记得导出）' : '';
  var tb = document.querySelector('#dictTabs [data-tab="' + tab + '"]');
  if (tb && Object.keys(dirty).length) tb.className = 'dirty';
}
function onEdit(e) {
  if (!editing) return;
  var t = e.target;
  if (!t.dataset || t.dataset.f === undefined) return;
  var list = rows(tab), r = list[+t.dataset.r];
  if (!r) return;
  r[t.dataset.f] = t.classList.contains('num') ? (parseFloat(t.value) || 0) : t.value;
  dirty[tab + ':' + t.dataset.r] = 1;
  writeBack(tab, list);
  markDirty();
  if (window.__pvHooks) window.__pvHooks.edit(tab, r.id); else refresh();
}
function addRow() {
  var list = rows(tab), o = {}, i;
  if (tab === 'cities') { o = { name: '新站点', lat: 30, lon: 110, annual: 4, region: '自定义' }; for (i = 0; i < 12; i++) o['m' + i] = 4; }
  else if (tab === 'params') o = { key: 'newParam', label: '新参数', value: 0, min: 0, max: 10, unit: '', hint: '', section: 'dev', kind: 'number' };
  else if (tab === 'tilt') { o = { label: (rows('tilt').length + 1) + ' 月', value: 1, note: '' }; }
  else if (tab === 'bom') o = { key: 'item' + Date.now(), cat: '其他', name: '新增材料', spec: '—', unit: '项', qty: 1, price: 0, note: '' };
  else if (tab === 'devices') o = { id: 'dev' + Date.now(), name: '新设备', cat: '其它', watt: 0, hours: 0, note: '' };
  else if (tab === 'panels') o = { id: 'pv' + Date.now(), name: '新组件', p: 0, voc: 0, vmp: 0, imp: 0, isc: 0, vocTempCoefPct: -0.3 };
  else if (tab === 'batteries') o = { id: 'b' + Date.now(), name: '新电池', chem: 'LiFePO4', vNom: 3.2, ah: 100, dodRecommend: 0.9, cycleLife: 3000 };
  else o = { id: 'inv' + Date.now(), name: '新逆变器', w: 0, vNom: 48, surgeFactor: 2, wave: '纯正弦' };
  list.push(o);
  editing = true;
  page = Math.floor((list.length - 1) / PAGE);
  dirty[tab + ':' + (list.length - 1)] = 1;
  writeBack(tab, list); render(); refresh();
}
function dropRow(i) { var list = rows(tab); list.splice(i, 1); dirty = {}; writeBack(tab, list); render(); refresh(); }
function exportData() {
  var out = { built: new Date().toISOString().slice(0, 10), sources: (window.PV_DATA.sources || {}), data: DD };
  var js = '/* 由数据字典导出：用本文件覆盖 assets/data.js 即永久生效 */' + NL + 'window.PV_DATA = ' + JSON.stringify(out, null, 1) + ';' + NL;
  var a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([js], { type: 'application/javascript' }));
  a.download = 'data.js';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000);
}
function importCsv(text) {
  var cols = COLS[tab];
  var s = String(text).split(CR).join('').split(TB).join(',');
  var lines = s.split(NL).filter(function (x) { return x.trim(); });
  if (!lines.length) return 0;
  var firstCell = (lines[0].split(',')[0] || '').trim();
  var start = (firstCell.charCodeAt(0) > 127 || isNaN(parseFloat(firstCell))) ? 1 : 0;
  var list = [];
  for (var i = start; i < lines.length; i++) {
    var cells = lines[i].split(','), o = {};
    cols.forEach(function (c, k2) { var raw = (cells[k2] || '').trim(); o[c[0]] = c[2] === 'num' ? (parseFloat(raw) || 0) : raw; });
    if (tab === 'cities') { o.region = '导入'; for (var j = 0; j < 12; j++) if (o['m' + j] === undefined) o['m' + j] = 0; }
    if (!o.id) o.id = tab + '_' + Date.now() + '_' + i;
    list.push(o);
  }
  writeBack(tab, list); dirty = {}; page = 0; render(); refresh();
  return list.length;
}
function init(dd, st, rf) {
  DD = dd; refresh = rf; restore();
  var tabs = document.getElementById('dictTabs');
  tabs.innerHTML = TABS.map(function (t) { return '<button type="button" data-tab="' + t[0] + '" role="tab">' + t[1] + '</button>'; }).join('');
  tabs.addEventListener('click', function (e) { var b = e.target.closest('[data-tab]'); if (b) { tab = b.dataset.tab; page = 0; render(); } });
  document.getElementById('dictBody').addEventListener('input', onEdit);
  document.getElementById('dictBody').addEventListener('click', function (e) { var d = e.target.closest('[data-drop]'); if (d) dropRow(+d.dataset.drop); });
  document.getElementById('btnDictAdd').addEventListener('click', addRow);
  document.getElementById('btnDictEdit').addEventListener('click', function () { editing = !editing; render(); });
  document.getElementById('dictPrev').addEventListener('click', function () { if (page > 0) { page--; render(); } });
  document.getElementById('dictNext').addEventListener('click', function () { if (page < pages() - 1) { page++; render(); } });
  document.getElementById('btnDictExport').addEventListener('click', exportData);
  document.getElementById('btnDictDefault').addEventListener('click', function () { if (confirm('恢复出厂数据？本地字典修改会丢失（已导出的文件不受影响）。')) { localStorage.removeItem(LS); location.reload(); } });
  document.getElementById('btnDictCsv').addEventListener('click', function () { document.getElementById('csvFile').click(); });
  document.getElementById('csvFile').addEventListener('change', function (e) {
    var fl = e.target.files && e.target.files[0]; if (!fl) return;
    var rd = new FileReader();
    rd.onload = function () { alert('已导入 ' + importCsv(rd.result) + ' 条到「' + tabName(tab) + '」。点「导出 data.js」可永久覆盖数据文件。'); };
    rd.readAsText(fl, 'utf-8');
  });
  render();
}
window.PVDict = { init: init };
})();