# 镜次元角色创建器

Windows 本地桌面 MVP。固定八阶段流程负责状态、保存与继承；大模型只在当前阶段内提供追问、候选、整理、冲突检查和表达模拟。

## 仓库结构

本仓库包含两个相互独立的 Windows Electron 应用：

- 根目录：镜次元角色创建器，用于固定八阶段的原创角色创建流程。
- `jingku-workbench/`：镜库经营工作台，用于商品、SKU 方案与利润测算。

两个应用分别维护依赖、测试和构建配置；修改任一应用后，都应运行对应目录中的验证命令。

## 直接运行

开发环境需要 Node.js 22 或更高版本。

1. 双击 `scripts\\start-dev.bat`。
2. 首次运行会安装依赖，之后自动打开桌面应用。
3. 不配置 API 也能完成全部八阶段基础流程。

也可以在 PowerShell 中运行：

```powershell
npm.cmd install
npm.cmd run dev
```

## Windows 打包

双击 `scripts\\build-windows.bat`，或运行：

```powershell
npm.cmd run pack:win
```

产物写入 `release`：

- NSIS 安装程序
- x64 便携版可执行文件

当前 MVP 没有代码签名证书，因此 Windows SmartScreen 可能提示“未知发布者”。正式分发前应配置 Windows 代码签名。

## 已实现

- 五种创建入口与固定八阶段状态机
- 角色 CRUD、复制、自动保存、退出续作
- SQLite 文件数据库（Electron 内置 Node `node:sqlite`）
- 前置修改影响标记；后续内容不被自动删除
- 逐题交互、单选、多选、标签、滑块、排序、情境测试
- 仅用已确认内容生成实时摘要
- OpenAI Compatible Chat Completions 适配器
- safeStorage 加密 API Key；Renderer 永不读取完整 Key
- AI 返回 Zod 校验、请求超时、错误脱敏、自动降级基础模式
- AI 候选接受、修改、重生、忽略和灵感碎片
- Markdown / JSON 导出
- CSP、沙箱、上下文隔离、受控 IPC 与权限拒绝

## 数据与隐私

角色内容与模型配置均保存在应用的本地用户数据目录。模型设置页会显示实际 SQLite 路径。

只有用户主动调用 AI 协助时，Main Process 才会把当前角色的已确认上下文和当前草稿发送到所配置的 API。API Key 不写入角色导出文件或普通日志。

## 当前边界

- 视觉入口只保存关键词和本地图片路径，不分析图片。
- 第一版只实现 OpenAI Compatible Chat Completions；不同服务商对字段的兼容程度需要通过“测试 API 连接”确认。
- 需求原文在阶段七“常用表达”处截断。当前阶段七补为表达规则与十种情境测试，阶段八补为角色基础卡汇总；全部定义集中在 `src/shared/stages.ts`，收到后续原文后可直接替换。

## 验证命令

```powershell
npm.cmd run typecheck
npm.cmd test
npm.cmd run build
```
