# 第二阶段扩展接口

正式入口为：

```text
window.yuguangli.hub.dashboard
window.yuguangli.hub.inbox
window.yuguangli.hub.assets
window.yuguangli.hub.search
window.yuguangli.hub.characters
window.yuguangli.hub.migrations
window.yuguangli.hub.backups
window.yuguangli.hub.settings
```

所有写入参数在 Main IPC 边界使用 Zod 校验。`assets` 提供列表、详情、编辑、软删除、预览数据、添加版本和最佳版本；`inbox` 提供目录、扫描和三种导入模式；`characters` 提供列表、哈希版本、新/旧 JSON；`backups` 提供列表、在线备份和安全恢复。

完整 TypeScript 契约见 `src/shared/hub-types.ts`，校验见 `src/shared/hub-schemas.ts`。兼容 `window.jingciyuan` 仍指向同一受控 API，但不作为新代码入口。

预留边界：完整 SKU 业务、品牌规范、活动、AI 生图、双向 Obsidian 同步均不在本 MVP 中实现。`asset_entity_links` 可承接后续 SKU/活动引用，不应在中枢复制经营工作台业务表。
