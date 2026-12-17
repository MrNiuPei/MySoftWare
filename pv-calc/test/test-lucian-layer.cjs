'use strict';
/* =====================================================================
   Lucian 交互层契约测试（Node 侧，无浏览器）
   锁住从 Lucian UX/UI Prompt 移植进 pv-calc 的交互层必须成立的性质：
     · 离线自包含：新增层不得引入 CDN / 外链字体 / @import
     · 素材合规：每个移植元素保留 MIT 许可首行，且只用 get 返回过的真实编号
     · token 自洽：lucian.css 引用的每个 --ux-* 都必须有定义
     · 不夺权：状态与持久化仍归 app.js，本层只做增强，可整体摘除
   运行： node test/test-lucian-layer.cjs
   ===================================================================== */
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const has = f => fs.existsSync(path.join(root, f));
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
let pass = 0, fail = 0;
function eq(name, got, want) {
  const okv = Array.isArray(want) ? JSON.stringify(got) === JSON.stringify(want) : got === want;
  if (okv) pass++; else { fail++; console.log('FAIL  ' + name + '  got=' + JSON.stringify(got) + '  want=' + JSON.stringify(want)); }
}
function ok(name, cond) { eq(name, !!cond, true); }
const IN = (s, sub) => s.indexOf(sub) >= 0;

ok('移植层样式存在', has('assets/lucian.css'));
ok('移植层脚本存在', has('assets/lucian.js'));
if (!has('assets/lucian.css') || !has('assets/lucian.js')) { console.log('\n移植层尚未落地，测试先红。'); process.exit(1); }

const css = read('assets/lucian.css'), js = read('assets/lucian.js'), html = read('index.html'), app = read('assets/app.js');
const bare = css.replace(/\/\*[\s\S]*?\*\//g, '');

/* 1. 离线自包含 */
eq('lucian.css 无 @import 与外链字体', /@import|googleapis|gstatic|https:\/\//i.test(bare), false);
eq('lucian.js 无网络调用', /fetch\(|XMLHttpRequest|importScripts/.test(js), false);
eq('index.html 以本地相对路径引入两层', IN(html, 'href="assets/lucian.css"') && IN(html, 'src="assets/lucian.js"'), true);
eq('index.html 整体仍无 CDN', /cdn|unpkg|jsdelivr|googleapis/i.test(html), false);

/* 2. 素材许可与溯源 */
['447', '039', '031', '044', '435'].forEach(function (id) {
  const tag = 'Lucian UX/UI Prompt #' + id;
  ok('#' + id + ' 许可行与 MIT 标注在层内', IN(css, tag) && /MIT/.test(css.slice(css.indexOf(tag), css.indexOf(tag) + 200)));
});
eq('只引用真实存在的五个元素号', (function () {
  const ids = ((css + js).match(/lx(\d{3})/g) || []).map(s => s.slice(2));
  return Array.from(new Set(ids)).sort().join(',');
})(), '031,039,044,435,447');

/* 3. token 自洽 */
eq('所有 --ux-* 引用都有定义', (function () {
  const defined = new Set((css.match(/--ux-[a-z0-9-]+(?=\s*:)/g) || []));
  const used = new Set((css.match(/var\((--ux-[a-z0-9-]+)/g) || []).map(s => s.slice(4)));
  return Array.from(used).filter(u => !defined.has(u));
})(), []);
ok('token 桥指向项目自身变量', IN(css, '--ux-accent:var(--primary)') && IN(css, '--ux-surface-2:var(--bg2)') && IN(css, '--ux-ink:var(--text1)'));
ok('.ux 基线含减弱动效钳制', IN(css, 'prefers-reduced-motion') && IN(css, 'transition-duration'));
ok('.ux 字体跟随项目 UI 栈', IN(css, '.ux { font-family:var(--ui)'));

/* 4. 明暗开关 */
ok('开关仍是 #btnTheme 且为 role=switch', IN(html, 'id="btnTheme"') && IN(html, 'role="switch"'));
ok('开关有 aria-checked 与中文标签', IN(html, 'aria-checked=') && /aria-label="[^"]*(明|暗|主题)/.test(html));
ok('app.js 主题切换仍重绘全部图表', /#btnTheme[\s\S]{0,400}?renderAll\(\)/.test(app));
ok('移植层以 data-theme 为真源同步开关', IN(js, 'MutationObserver') && IN(js, 'data-theme'));

/* 5. 滑动药丸分段 */
ok('两个 radiogroup 保留原语义', (html.match(/role="radiogroup"/g) || []).length >= 2 && IN(html, 'data-mode="worst"') && IN(html, 'data-tmode="winter"'));
ok('药丸由 aria-pressed 驱动而非新造状态', IN(js, 'aria-pressed') && IN(app, 'aria-pressed'));
ok('药丸沿用素材弹性曲线', IN(css, 'cubic-bezier(.34,1.45,.64,1)'));
ok('重算后药丸会重排（监听属性变化）', IN(js, 'attributes: true') || IN(js, 'attributeName'));

/* 6. 自定义列表框接管原生 select */
['citySel', 'devPick', 'modSel'].forEach(function (id) {
  ok('原生 select #' + id + ' 仍在 HTML 中', IN(html, 'id="' + id + '"'));
  ok('#' + id + ' 在接管清单里', IN(js, "'" + id + "'"));
});
ok('接管后派发原生 change', IN(js, 'change') && IN(app, "addEventListener('change'"));
ok('列表框有键盘导航与 typeahead', IN(js, 'ArrowDown') && IN(js, 'Escape') && IN(js, 'type'));
ok('列表框保留 listbox 语义', IN(js, 'listbox') && IN(js, 'aria-selected'));

/* 7. 折叠动效 */
ok('接管既有 details.adv', IN(js, 'details') && IN(js, '.adv'));
ok('动画结束写回 open 属性', /\.open\s*=/.test(js));
ok('减弱动效下直接落终态', IN(js, 'prefers-reduced-motion'));

/* 8. 反馈条 */
ok('flash 委托移植层并保留降级', IN(app, 'LucianUI') && IN(app, '#toast') && IN(js, 'toast'));
ok('toast 容器 id 仍在 HTML 中', IN(html, 'id="toast"'));
ok('反馈分级（成功/警示/错误）', IN(js, 'tone') && IN(css, '--ux-warn') && IN(css, '--ux-danger'));
ok('校核清单仍在（错误不只靠气泡）', IN(html, 'id="checks"') && IN(html, 'id="verdict"'));
ok('反馈条栈叠曲线来自素材', IN(css, 'cubic-bezier(.3,1.42,.52,1)') || IN(css, 'cubic-bezier(.34,1.7,.5,1)'));


/* ---- 附：首跑启动链（本层验证依赖它，一并锁住） ----
/* applyPreset 收的是入参 st，但 volt 兜底曾读全局 state.params；干净档案（无 localStorage）时
   state 仍为 null，blankState() → applyPreset() 直接抛 "Cannot read properties of null (reading 'params')"，
   整个 DOMContentLoaded 启动链断掉，页面只剩空壳。有存档时不会走到这条路径，故此前没暴露。 */
const applyBlock = app.slice(app.indexOf('function applyPreset('), app.indexOf('function resSeries('));
ok('applyPreset 已取到（未重排函数顺序）', applyBlock.length > 100);
ok('applyPreset 内不再读全局 state（首跑 state 为 null）', applyBlock.indexOf('state.params') < 0 && applyBlock.indexOf('st.params') >= 0);
/* 9. 不越界 */
ok('未给 app.js 引入模块依赖', !/require\(|import\s*\(/.test(app));
ok('九张编号卡与字典折叠卡结构未破', (html.match(/<h2>\d+ · /g) || []).length === 9 && IN(html, '<summary>10 · '));
ok('原 styles.css 未被本层改写（token 断言仍成立）', /--row-h:36px/.test(read('assets/styles.css')));

console.log('\nLucian 交互层契约：' + pass + ' 通过 / ' + fail + ' 失败');
process.exit(fail ? 1 : 0);