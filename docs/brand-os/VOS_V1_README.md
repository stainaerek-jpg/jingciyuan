# 余光里 Visual OS（VOS）V1

## 定义

Visual OS 是现有 Brand OS 内的一级模块，是围绕企划建立的视觉规则、视觉资产、模板资源、生产记录与复用体系。

VOS 不是独立软件，也不是第二个图片文件夹。它解决的是：一份视觉内容是什么、属于哪个企划和产品、使用什么模板、处于什么生命周期、以后如何检索和复用。

## 两个组织轴

### 纵向：企划视觉空间

每个 Campaign 由 Brand OS 提供事实对象。VOS 读取同一 `campaign_id`，提供：

- Overview
- Visual Rules
- Assets
- Posters
- Product Visuals
- Records

VOS 不创建 Campaign，也不复制 Campaign 的标题、状态和业务定义。

### 横向：通用视觉资源

- Brand Visual Standard
- Poster Templates
- Photography Standards

Global Template 可被所有企划调用。企划需要调整时必须 Duplicate / Derive 为 Campaign Template，并保留 `parent_template_id`。

## 数据对象

| 对象 | 存储 | 用途 |
| --- | --- | --- |
| Campaign / Product / Character | 既有事实源 | VOS 只引用 ID |
| VisualAsset | SQLite `vos_assets` | 企划、产品、类型、来源、状态、模板和拍摄视角 |
| 底层图片文件 | 内容中枢受管存储 | SHA-256、复制、缩略图、预览和版本 |
| VisualRule | SQLite `vos_visual_rules` | 企划级结构化视觉规则 |
| VisualTemplate | SQLite `vos_templates` | Global / Campaign 排版模板与继承关系 |
| PhotographyTemplate | SQLite `vos_photography_templates` | 结构化拍摄标准 |
| BrandVisualStandardVersion | SQLite `vos_brand_standard_versions` | 品牌规则追加版本 |
| ProductionRecord | SQLite `vos_production_records` | 记录生成过程，不执行 AI |

`vos_assets.asset_id` 是 VOS 业务记录 ID；`hub_asset_id` 指向内容中枢底层文件资产。同一底层图片可跨企划复用，而不会复制文件或生成第二份图片事实。

VOS 表首次迁移前，应用会调用既有联合备份机制保存 SQLite 与 Brand OS 知识目录，并把备份 ID 写入 `vos_v1_pre_migration_backup_id`。

## 资产生命周期

1. `draft`：工作素材
2. `approved`：已通过视觉审核，可正式使用
3. `published`：已经实际发布
4. `archived`：停止使用但保留历史

V1 没有硬删除入口。切换为 `published` 时记录首次发布时间；归档不会删除文件和生产记录。

## 模板继承

```text
Brand Standard
      ↓ inherit
Global Template
      ↓ Duplicate / Derive
Campaign Template
      ↓ use
Visual Asset
```

- Global Template 不绑定 `campaign_id`。
- Campaign Template 必须绑定真实 `campaign_id`。
- 其他企划的 Campaign Template 不能用于当前企划。
- 模板更新前写入快照并递增版本。
- Brand Visual Standard 只能追加新版本，旧版本不会被覆盖。

## 资产导入

`Visual OS → 企划 → Assets → 新增视觉资产`：

1. 选择一个或多个图片文件。
2. 选择真实 Campaign 关联的 Product（可选）。
3. 填写类型、来源、状态、模板和备注。
4. 保存后由内容中枢完成复制、SHA-256 去重、缩略图和预览；VOS 写入业务元数据。

批量导入文件名含“正面 / front”“45”“侧面 / side”“细节 / detail / 铰链”时，可在未手选视角的情况下映射到 V1 有限枚举。没有命中的文件保持“未指定”，不会创建自由类型。

## 当前边界

V1 已实现视觉资产、企划视觉规则、模板、摄影规范、品牌规范版本、搜索筛选、状态和轻量生产记录。

V1 不包含：

- 视频生产
- ComfyUI 或自动生图
- Prompt 自动执行
- 自动发布与电商 API
- 云协同、多用户审批或 DAM 级权限
- 复杂关系图

Brand Standard 的业务内容仍需人工建立和确认；系统只保证结构、版本历史与引用边界，不替用户虚构品牌规则。

## AI 商品生产线接口位置

未来生产线应通过受控服务写入：

1. 内容中枢底层文件资产；
2. `vos_assets` 视觉业务元数据；
3. `vos_production_records` 的模型、Prompt、参数和输入资产记录。

生产线不得直接创建 Campaign / Product / Character，不得自主把资产改为 `approved` 或 `published`。V1 只保存生产记录，不执行任何模型。

## 验收案例

自动化测试覆盖：

- 课间企划与既有“玳瑁圆方眼镜”产品引用；
- 正面、45 度、侧面、铰链细节四张图片的结构化导入；
- `Product Main Poster V1` 派生为课间企划模板；
- 主图转为 poster、绑定模板和设为 approved；
- Production Record 创建；
- Global 原模板不被企划派生修改；
- Brand Standard 两个版本同时保留；
- 跨企划 Campaign Template 被拒绝。

人工验收仍需在桌面应用中使用真实图片检查缩略图观感、字段密度和日常操作手感。
