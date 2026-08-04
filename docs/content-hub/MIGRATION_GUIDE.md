# 迁移说明

## 旧数据库

启动时先保留全部角色/故事表，再增量创建中枢表并为现有角色分配 CHR 编号。“导入与迁移”先显示现有、已入中枢、待迁移和待补全数量；正式运行前自动备份。

每个角色独立处理。单条失败只进入失败明细，不撤销其他成功角色。相同角色快照按 SHA-256 内容哈希去重，不创建重复版本。

## 角色 JSON

接受两种输入：

- 新信封：`schemaVersion`、`brandId`、`sourceTool`、`character`、`assetReferences`。
- 旧 JSON：顶层直接是现有 `CharacterRecord`。

缺少 `id`、`name`、`stages` 或八个阶段之一时，该条标记失败；不编造缺失内容。新导出的信封固定 `schemaVersion: "1.0"` 和 `brandId: "yuguangli"`。
