# 阴雨天间隔天数与蓄电池充满天数 · 需求与验收记录

记录时间：2026-12-18 · 由 MrNiu 与助手对齐后落档（六维口径）。口径出处：
`solar-offgrid-research/离网太阳能电站设计计算公式手册.md` §3.9「两段阴雨天间隔法」。
《离网光伏电池设备计算报告.xlsx》七表**没有**这一项，因此它是报告之外的附加校核层。

## 目标

在储能区新增「阴雨天间隔天数」输入，并给出「蓄电池充满天数」计算结果与「间隔内能否充满」判定：
按最不利月为主、年均并列，输出该阵列需要多少天才能把连阴雨放掉的电重新充满，以及这个天数
是否短于两段阴雨之间的晴期。修掉的是「电池能撑三天连阴雨，但雨季过后根本充不回来」这类只看自给天数的漏判。

## 范围

**改**：`core/calc.js` 的 `validate()` 增 `nGap` 下界校验、`compute()` 内新增 `E_draw / E_re / E_gen_avg / dE_worst / dE_avg / tFull / tFullAvg / tFullText / rcNote` 并把它们挂到 `batt`，
新增第 10 项校核 `recharge`（插在 `autonomy` 之后），`summary` 与 `inputs` 回显 `nGap / t_full`；
`data/defaults.json` 储能段新增 `nGap` 参数（默认 7 天，0~60），重跑 `tools/build-data.cjs`；
`assets/app.js` 九处接线（输入拼装、KPI、储能卡副标题与派生行、储能结果卡徽标、`CK_JUMP`/`CK_DEC`、结论行、汇总对照 4 行）；
`index.html` 十项口径文案与侧栏注；`tools/verify-excel.cjs` 输出标签；三套既有测试的计数断言。

**不改**：`compute()` 既有报告口径的公式与判据文案（报告九项的值、顺序、词表原样），
电池容量与阵列块数的反推链（`E_batt → N_p → E_real → C_real → N_real`、`P_req → Np → N_mod → CAPEX`）。

## 公式（能量口径，与内核同基）

```
E_draw = E_needDay × N_day                 阴雨期电池端子需交付的能量 kWh（与 F-13 同基，不含 k_margin）
E_re   = E_draw ÷ (η_batt × f_temp)        折回标称 SOC 需灌入电池的能量 kWh（fCharge 已在 η_sys 内，不重复计）
ΔE     = E_gen − E_dc                      晴日净余可充能量 kWh/日（E_gen 已含 η_sys，即真正入电池的电）
t_full = E_re ÷ ΔE                          蓄电池充满天数（最差月口径，设计 PSH_d）
t_full_avg = E_re ÷ (P_inst × PSH_avg × η_sys ÷ 1000 − E_dc)   年均口径参考
判据：t_full ≤ D_gap（阴雨天间隔天数）→ 满足；否则需扩容
```

报告示例实测：`E_needDay` 9.980、`N_day` 3 → `E_draw` 29.94 kWh → `E_re` 35.02 kWh；
`E_gen` 14.272 − `E_dc` 11.976 → `ΔE` 2.296 kWh/日 → **t_full 15.25 天 > 间隔 7 天 → 需留意**；年均口径 4.67 天可通过。

## 验收标准

1. `node test/test-rainy-recharge.cjs` 全绿（47 项）：公式逐量、双口径、`recover_pct_day`、输入回显、
   第 10 项校核的名称/判据/建议项归属、`nGap` 30 满足、`nGap` 0 不适用且不进不通过清单、负值报错、
   主结果零漂移（`nGap` 改动前后 E_ac/E_dc/E_batt/C_req/N_p/E_real/C_real/N_real/N_mod/P_inst 全等）、
   弱光场景判不通过并给出扩容建议、`nDay` 0 → 充满 0 天、空负荷不抛异常、数据层参数、九处界面契约。
2. 既有十套回归 exit 0；`tools/verify-excel.cjs` 对账 **105 标不一致 0**；报告示例主结果逐位不变。
3. 浏览器实测：储能区出现「阴雨天间隔天数 D_gap」输入格；汇总对照 05 表组多出 4 行；KPI 出现「蓄电池充满天数」；
   校核卡出现「阴雨天间隔内回充」并可定位到该参数；改 `nGap` 到 16 后该项转满足、顶部计数变化、其余数字不变。
4. 状态可留存：`nGap` 进 localStorage、分享链接与导出 JSON；刷新后保持。
5. 真离线不破：新增代码无 http(s) 外链，`file://` 双击仍完整可用。

## 失败模式与既定行为

| 情形 | 行为 |
|---|---|
| 晴日无回充余量（ΔE ≤ 0，外部固定阵列时才可达） | `t_full` 记 NaN，界面「—」，判「需扩容」，注内说明 E_gen ≤ E_dc 与扩容方向；不显示 Infinity/NaN |
| `nGap` 填 0 | 不启用该校核：判「不适用」，`pass=true`，不计入不通过项，计数文案不含该项 |
| `nGap` 负数或非数字 | `errors` 给出「阴雨天间隔天数不能为负」，其余量照常出数 |
| `nDay` = 0 | `E_re` 0 → `t_full` 0 天，判满足，注内说明无阴雨自给需求 |
| 负荷清单为空 | 各量为 0/待输入，不抛异常，沿用既有空态 |
| 旧 localStorage / 旧分享链接缺 `nGap` | `input()` 回落默认 7 天，`fieldHTML` 用参数表默认值，不报错 |
| 辐照口径切到「取全年均值」 | `t_full` 随设计 PSH 走（与 E_gen 同源），`t_full_avg` 作为独立参考值不变 |

## 优先级

- **必须**：报告九项与 Excel 金标准零漂移；判定可解释；NaN/Infinity 不漏到界面。
- **重要**：最差月与年均两套并列，避免「年均能充满」被当成设计结论；默认如实报警。
- **可选**（本轮不做）：逐月充满天数曲线、Peukert 与充电接受电流上限、按阴雨概率做蒙特卡洛续航。

## 非目标

- 不让 `nGap` 参与电池并数或阵列块数反推（不做「按间隔法放大选型」）。
- 不改报告口径的九项判据与文案，不改 `test-report-parity.cjs` 的 Excel 期望值。
- 不建模 BMS 低温禁充、吸收/浮充分段、均衡充电细节。
- 不引入依赖、构建步骤或网络请求，不改既有区块视觉 token。

## 增补（同日第二轮）：出厂值按气候区给建议

`nGap` 不再是一刀切的 7 天。`PVCalc.suggestGap(region, 年均辐照, 口径, 档位表)` 按城市库 `region` 取经验档位：
SCP 3 / YRD 5 / SCB 5 / YGP 8 / NC 10 / NW 12 / QT 12，库外回落 7；年均辐照 < 3.6 kWh/m²·日的站点取
`min(本区档位, 4)`（只收紧不放宽，命中成都·重庆·贵阳）；`tiltMode='winter'` 时 +3 天并封顶 15 天。

联动沿用倾角那套：换城市（下拉或「项目地点」匹配库内城市）在 `_gapAuto` 为真时跟随；手改 `nGap` 即锁定手值，
储能卡 `#gapSug` 读数行给「城市 · 气候区（年均辐照）· 建议 N 天，当前 M 天」与「取建议 N 天 →」按钮。

边界：低辐照覆盖取 `min` 而非固定值，所以四川盆地不会被抬到 4 天；`region` 或 `annual` 缺失 → 走 `fallback`；
整表可在 `data/defaults.json` 的 `gapSuggest` 里改（含 `winterShift` / `cap` / `lowIrradiance` / `lowIrradianceGap`），不必改代码；
报告模板（presets）未写 `nGap`，故载入模板后按模板城市取建议，而模板写了 `tilt` → 倾角仍锁模板值，两者互不干扰。

**这些天数是工程经验档位，不是实测阴雨统计**——界面上已注明，有当地气象资料时以手改覆盖为准。

## 可改数据

`nGap` 的输入区间与回落值写在储能段参数里，气候档位表写在同文件 `gapSuggest` 段（含低辐照阈值与冬季偏移、封顶），改数即改行为；
改完跑 `node start.cjs build` 重编译 `assets/data.js`。
