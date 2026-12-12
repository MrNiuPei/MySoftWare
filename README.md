# MySoftWare

个人软件工具仓库。每个工具一个顶层目录，自包含，可单独拷走使用。

## 工具索引

| 工具 | 目录 | 用途 | 运行方式 |
| --- | --- | --- | --- |
| 离网光伏选型计算器 | [pv-calc/](pv-calc/) | 离网光伏系统的负荷、辐照、阵列、储能、选型、成本七表计算链路，附 MPPT 电压窗口、低温 V_oc、串并联与逆变器校核 | 纯前端零依赖，双击 `pv-calc/index.html`；或[在线使用](https://mrniupei.github.io/MySoftWare/pv-calc/) |

## 目录约定

- 一个工具一个顶层目录，工具之间不共享代码
- 数据真源与编译产物分开：真源在 `data/`，编译产物在 `assets/`，改完数据跑构建脚本
- 测试放 `test/`，用 `node` 直接执行，不依赖测试框架
- 设计交付文档与界面截图放 `docs/`

## pv-calc

- 入口 `index.html`，无 CDN、无外链字体、无构建步骤，不联网也能完整使用
- 计算内核 `core/calc.js` 是零依赖纯函数（UMD），浏览器与 Node 共用同一份
- `data/*.json` 是唯一数据真源，经 `tools/build-data.cjs` 编译为 `assets/data.js`
- `test/` 下 9 个测试文件，覆盖内核契约、报告金标准、UI 契约、电池选型、倾角、主题、负荷制式
- 计算公式与报告口径的逐格对照见 [pv-calc/README.md](pv-calc/README.md)

## 在线访问

Pages 源目录是仓库根，工具按子路径访问：

```
https://mrniupei.github.io/MySoftWare/pv-calc/
```

新增工具时放进新的顶层目录即可，同一个站点自动出现在 `/工具名/` 下。
