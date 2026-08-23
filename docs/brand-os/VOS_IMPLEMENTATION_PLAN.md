# 余光里 VOS V1 实施计划

## 审计结论

- 现有应用是 Electron 43 + React + TypeScript + `node:sqlite` 的单体桌面应用，Brand OS 已是其中的一级业务工作区。
- Campaign 与 Product 的正式事实位于 Brand OS Markdown 主数据中；SQLite 保存索引、运行记录和关系。VOS 只能引用现有 `campaign_id` / `product_id`，不创建平行对象。
- 内容中枢已经具备图片选择、复制或索引、SHA-256 去重、视觉相似检测、缩略图、预览、版本和软归档能力。VOS 复用这些文件能力，新增结构化视觉业务元数据。
- 当前导航、状态管理和页面切换是轻量的本地状态路由；VOS 作为 `brand` 工作区内的一级页面接入，不引入新路由框架。
- Brand OS 当前工作区包含 V0.2.x 的未提交成果。本阶段只做增量修改，不回滚、不批量改写既有事实文件。

## 复用边界

| 能力 | 事实源 / 实现 | VOS 用法 |
| --- | --- | --- |
| Campaign | Brand OS Markdown | 只读引用和存在性校验 |
| Product | Brand OS Markdown | 只读引用和存在性校验 |
| 图片文件 | 内容中枢受管存储 | 复用导入、哈希、缩略图和预览 |
| 视觉业务元数据 | 新增 VOS SQLite 表 | 类型、来源、状态、企划/产品/模板关系 |
| Brand Standard | 新增版本表 | 追加版本，旧版本不可消失 |
| 模板 | 新增模板及快照表 | Global 可被 Derive 为 Campaign，不原位篡改继承源 |

## 新增数据对象

1. `VisualAsset`：以既有 Hub Asset UUID 为 `asset_id`，保存 VOS 分类和关系元数据。
2. `VisualRule`：每个 Campaign 一份结构化视觉规则。
3. `VisualTemplate`：Global / Campaign 两种 scope，保留父模板与版本快照。
4. `PhotographyTemplate`：结构化拍摄标准。
5. `BrandVisualStandardVersion`：按 Logo、Color、Typography、Layout/UI、Image Style 分区追加版本。
6. `ProductionRecord`：记录生成方法、模型、Prompt、参数和输入资产，不执行 AI。

## 页面与路由

- 一级导航：`Visual OS`
- VOS 首页：企划视觉、通用视觉资源、最近资产
- Campaign Workspace：Overview、Visual Rules、Assets、Posters、Product Visuals、Records
- Global Visual Resources：Brand Visual Standard、Poster Templates、Photography Standards
- Asset Detail：预览、结构化信息、生命周期、生产记录与相关资产入口

## 修改范围

- `src/shared/`：VOS 类型与 Zod 输入校验
- `src/main/`：VOS SQLite 数据层、领域服务、IPC 注册与生命周期
- `src/preload/`：受控 VOS API
- `src/renderer/`：导航、VOS 页面和样式
- `docs/brand-os/`：本计划与 VOS V1 README
- 测试：VOS 数据层、事实源引用、模板继承、版本历史和资产生命周期

## 风险与控制

- **事实源分裂**：所有写入前校验真实 Campaign / Product；VOS 不提供创建它们的入口。
- **文件与元数据部分失败**：文件导入成功但 VOS 元数据失败时，将新 Hub Asset 软归档并返回明确错误。
- **重复图片**：沿用 Hub SHA-256 去重；已经存在的文件可复用同一 Hub Asset，但同一资产只保存一份 VOS 主元数据。
- **Global 模板被企划改写**：企划定制只能走 Derive，记录 `parent_template_id`。
- **历史丢失**：Brand Standard 只能追加版本；模板更新前写入快照。
- **回归风险**：先记录 32/32 基线测试通过，再运行 VOS 测试、全量 typecheck/test/build。
- **首次迁移风险**：检测 `vos_assets` 是否存在；缺失时先做 SQLite + Brand OS 知识目录联合备份，再创建加法表。

## 实施顺序

1. 增量数据表和类型契约。
2. 领域服务与 IPC，先完成真实导入闭环。
3. 一级导航、首页和 Campaign Workspace。
4. Global 规范、模板继承、摄影标准。
5. “课间 + 玳瑁圆方眼镜”结构化案例测试与全量回归。
