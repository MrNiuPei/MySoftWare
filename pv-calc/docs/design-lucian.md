# 交互层改造记录 · Lucian UX/UI → PV-Calc

日期：2026-12-17 ｜ 范围：仅交互与观感层，不动计算口径、状态结构与持久化。
素材：Lucian UX/UI Prompt（https://lucianlabs.dev/uxui-prompt/）· MIT License (c) 2026 Seokwoooo。
新增 `assets/lucian.css` + `assets/lucian.js`，在 `index.html` 各加一行引用；删掉这两行即可整体摘除，页面回到原样。

## 一、移植清单

| 素材 | 用在哪 | 原样保留 | 适配了什么 |
|---|---|---|---|
| #447 Day–night dark mode toggle | 顶栏主题开关（替掉「明暗」文字按钮） | 天空/云/星/环形山月球的几何、色值、.75s spring 与 .6s 淡入时序 | 画廊舞台盒 340×300 换成表头槽位；按钮本体 176×74 等比缩到 .5（88×37）；状态不再自持，由 `<html data-theme>` 经 MutationObserver 单向同步，点击仍走 app.js 原有处理（含 localStorage 与 renderAll 重绘） |
| #039 Sliding pill tabs | 3 区两个分段口径：辐照取值（最不利月 / 全年均值）、倾角口径（全年最优 / 冬季加权） | 药丸 .5s spring 的拉伸位移、圆角、阴影与配色关系 | 只取分段条本体（素材下方那列演示列表由项目自有表格承担）；状态源接项目的 `aria-pressed`；行高 42→28、字号 14→12 落到仪表密度；重算后靠属性观察重排，窗口缩放即时归位 |
| #031 Custom select listbox | 顶栏「项目城市」、2 区「从设备库插入」、5 区「组件型号」 | 弹层生长 .45s spring、高亮条 .35s spring 滑动、打勾 .4s spring、开合的 translateY(-6px) scaleY(.92)、方向键/Home/End/Enter/Space/Esc/Tab 与首字母定位 | 接管既有原生 `<select>`（不新造状态源）：选项与选中值由 app.js 维护，本层镜像渲染，选中后写回 `select.value` 并派发原生 `change`，document 委托的原有处理照旧命中；角标取名称里的数字段（550 / 30），副行显示括号内指标；列表加 max-height 320 滚动并跟随选中项定位（城市库 50 项，素材是 5 项演示）；首字母输入改为即时过滤而非仅跳转 |
| #044 FAQ accordion | 3 区「发电系统综合折减」、10 区「后台数据字典」折叠卡 | 加号一竖躺平成减号的 .5s spring、抬起阴影 .5s、展开 .5s ease + 内容 .45s/.12s 延迟 | 对象从自建 div 换成既有 `<details>`：保留原生语义与 `open` 真源，只在开合过程补高度动画（WAAPI，时长曲线同素材），结束时写回 `open` 并清掉内联高度；焦点与 aria-expanded 同步 |
| #435 Toast notifications | 接管 app.js 的 `flash()` 全部回执（分享、导出、钉方案、口径切换、可行串数、平台无数据等） | 自下弹起的 cubic-bezier(.34,1.7,.5,1)、勾自绘 .4s/.22s 延迟、时间条、叠牌 .055 缩放递减、悬停摊开并暂停计时、横甩 dismiss（含速度判定） | 画廊舞台盒改成右下角固定栈；文案是工程结论，允许两行并按实测高度叠放；按严重度分三档图标与时间条色（info 绿 / warn 橙 / error 红，警示档停留更久）；去掉素材的 Undo——这些回执没有可撤销语义 |

## 二、看过但没采用的

- #021 日夜天空开关（224×94 太大）、#219 圆形揭示换主题（整屏动效，与「工程仪表」定位冲突）
- #018 里程表式数量步进器（负荷表 10+ 行逐格放步进会撑爆行高）
- #076 滑行 tooltip（项目已有图表用的 `.tip`，重复且抢注意力）
- #440 / #088 空态插画、#019 多选 chips（营销味重，与 `docs/design-visual.md` 的「无渐变光斑、无玻璃拟态」口径不符）

## 三、验收实测

- 测试：新增 `test/test-lucian-layer.cjs`（46 项契约，全绿）；既有九套 497 项断言全绿（UI 契约 136 / 报告金标准 120 / 电池选型 48 / 倾角 47 / 负荷制式 41 / 扩展 37 / 内核 33 / 主题口径 14 / 电池容量 21）。
- 双主题：切到浅色后 `aria-checked=false`，分段底 `#EDF1F3`、药丸 `#142026`、选中文字 `#F4F6F7`、列表框底 `#EDF1F3`/字 `#142026`；切回暗色一致。
- 375px 实测（CDP emulate 375×812）：`scrollWidth 375 == clientWidth 375`，无横向溢出；开关 88px、城市按钮 186px、药丸与选中段左右边界像素对齐；反馈条区域 359px、右下各留 8px，单条 323×50 不越界。
- 键盘：列表框 Enter 打开 → ↓ 到高亮条滑到「深圳」→ Enter 选中 → 原生 change 命中，设计 PSH 3.678→3.590、辐照表 3.887→3.796 同步重算，列表收起且按钮文案跟值；分段口径的左右键 roving 仍由 app.js 原逻辑处理，切「全年均值」后城市下拉自动重建为「深圳年均 4.10 h」。
- 减弱动效（emulate prefers-reduced-motion: reduce）：折叠点击后 `getAnimations()==0`，终态正确（open 写回、高度落位）；`.ux` 基线含 transition/animation 钳制。
- 控制台：无未捕获异常。仅剩既有告警一条 —— 「A form field element should have an id or name attribute」×100，来自负荷/辐照/BOM 三张表的裸输入（有 aria-label 无 name），非本次引入。

## 四、顺带修掉的既有缺陷（会阻断首屏）

`assets/app.js` 的 `applyPreset(st, pv)` 里，负荷电压兜底读的是模块级 `state.params`（第 101 行）而不是入参 `st`。
干净浏览器档案没有 `pvsizer.state.v2` → 启动走 `blankState() → applyPreset()`，此时 `state` 仍为 `null`，抛
`TypeError: Cannot read properties of null (reading 'params')`，整个 DOMContentLoaded 链断掉：负荷表空、结果区空、
顶栏仍是副标题占位。有存档时不会走这条路径，所以此前一直没暴露——但 README 写的「双击即用」对新用户是不成立的。
改为 `st.params` 后，清空 localStorage 冷启动实测：10 行负荷、90 行汇总、9 项校核、3 张结果卡、四张图表全部就位。

## 五、遗留

- `tools/excel-cached.json` 本地（47413B）与 GitHub main（45690B）不一致，非本次改动，未处理。
- 分段口径、结果侧 tabs 的「滑块」在窄屏换行时仍按单行测量（当前两组各两项，未触发）；若日后加第三项需注意。
- 反馈条不做持久化：刷新即清，符合「校核结论必须常驻清单」的既有验收口径（`docs/design-acceptance.md`）。
