# PV-Calc

离网光伏选型计算器。纯前端零依赖，不联网也能完整使用。

## 快速开始

- 本地：双击 `pv-calc/index.html`
- 在线：<https://mrniupei.github.io/PV-Calc/pv-calc/>

## 计算范围

负荷、辐照、阵列、储能、选型、成本七表计算链路，附 MPPT 电压窗口、低温 V_oc、串并联与逆变器校核。计算公式与报告口径的逐格对照见 [pv-calc/README.md](pv-calc/README.md)。

## 目录结构

```
pv-calc/
  index.html      入口，无 CDN、无外链字体、无构建步骤
  core/calc.js    计算内核，零依赖纯函数（UMD），浏览器与 Node 共用同一份
  data/*.json     唯一数据真源
  tools/          构建脚本，把 data/ 编译为 assets/data.js
  assets/         编译产物
  test/           9 个测试文件，node 直接执行，不依赖测试框架
  docs/           设计交付文档与界面截图
```

## 在线访问

Pages 源目录是仓库根，计算器挂在 `/pv-calc/` 子路径：

```
https://mrniupei.github.io/PV-Calc/pv-calc/
```

仓库根 `index.html` 只做自动跳转，访问站点根即进入计算器。
