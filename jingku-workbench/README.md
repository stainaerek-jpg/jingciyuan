# 余光里·经营工作台

面向眼镜电商、批发和海外铺货的 Windows 本地经营软件。商品资料库、SKU 方案生成器和利润计算器共用一个 SQLite 数据库；方案保存商品历史快照，利润测算可一键继承方案的 SKU、数量和成本。

## 开发环境运行

需要 Windows 10/11、Node.js 22 或更高版本。

```powershell
cd C:\Users\Stain\Documents\镜次元\jingku-workbench
npm.cmd install
npm.cmd run dev
```

也可以双击 `scripts\start-dev.bat`。

首次启动会在 Electron 的兼容 `userData` 目录创建 `jingku.sqlite`，并加入明确标记为测试数据的 10 款眼镜、20 个 SKU。可在“数据导入导出”中一键删除示例商品。旧目录和数据库名仅为保证已安装版本无损升级而保留，不是当前品牌名称。

## 验证与 Windows 打包

```powershell
npm.cmd run typecheck
npm.cmd test
npm.cmd run build
npm.cmd run pack:win
npm.cmd run pack:portable
```

或双击 `scripts\build-windows.bat` 同时构建 NSIS 安装程序和便携版。产物位于 `release\`。

当前未配置 Windows 代码签名证书，因此首次运行安装包时 SmartScreen 可能显示“未知发布者”。正式分发前应配置 Authenticode 代码签名。

`better-sqlite3` 是原生模块：`npm test` 会自动切换为本机 Node ABI，`npm run dev` 和打包命令会自动切换到 Electron 40.10.2 的官方 Windows x64 预编译 ABI。不要跳过脚本直接复制其 `.node` 文件。

## 数据与安全

- 金额以整数“分”存储，比例以基点存储，利润公式集中在 `src/shared/profit.ts`。
- Renderer 不接触 SQLite，也不能执行任意 SQL；所有写入通过受控 IPC 和 Zod 校验。
- API Key 使用 Electron `safeStorage` 加密，界面与日志仅显示掩码。
- 恢复数据库前自动创建恢复前备份；卸载默认保留用户数据。
- CSV 导入逐行返回成功数、失败数、CSV 行号和原因；失败行不会破坏原数据。

## 第一阶段边界

本版本只提供本地单机商品/SKU、经营方案、利润场景、文件导入导出和可选 AI 文本建议。不包含账号、多用户权限、云同步、订单同步、采购/仓库全流程、会计、移动端或复杂 BI。
