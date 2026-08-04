# 余光里品牌内容中枢数据库说明

内容中枢继续使用 `%APPDATA%\jingciyuan-character-creator\jingciyuan.sqlite`。该目录和文件名是升级兼容层，不是当前品牌展示。Main 进程使用 `node:sqlite`、WAL、外键和显式事务；Renderer 无数据库句柄。

## 新增实体

| 表 | 责任 |
|---|---|
| `brands` | 当前品牌主记录 |
| `assets` | 逻辑资产、AST 编号、状态和元数据 |
| `asset_versions` | 独立版本、父版本、内容哈希和最佳版本 |
| `asset_files` | 原图、缩略图、预览及路径/哈希/尺寸 |
| `asset_relations` | 视觉相似等资产关系 |
| `tags` / `asset_tags` | 标签字典与关联 |
| `character_assets` | 角色与视觉资产关系 |
| `character_versions` | 角色快照和内容哈希版本 |
| `asset_entity_links` | SKU 等外部编号，不复制经营表 |
| `import_jobs` / `import_items` | 导入任务及逐条结果 |
| `operation_logs` | 导入、移动、更新、备份和恢复日志 |
| `hub_settings` | 中枢设置 |
| `id_sequences` | AST/CHR 顺序编号 |

`characters.public_id` 是唯一的可空增量列。旧 UUID 仍是内部主键。迁移在 `BEGIN IMMEDIATE` 中执行，可重复运行；异常时 DDL 和数据回滚。

删除资产只写 `deleted_at` 并改为归档状态。中枢不提供默认永久删除。
