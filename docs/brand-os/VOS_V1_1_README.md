# Visual OS V1.1 稳定化说明

## 产品边界

Visual OS 仍是“余光里品牌内容中枢”内的一级模块，共用现有应用、`jingciyuan.sqlite`、内容中枢文件库以及 Campaign / Product / Character ID。V1.1 没有建立第二套事实源，也没有加入 AI 自动生成、ComfyUI、视频、发布或电商接口。

## 生命周期

- VOS 运营对象仅使用 `active` 与 `archive`。
- 0.6.0 的 `draft / approved / published` 在迁移时兼容映射为 `active`，`archived` 映射为 `archive`。
- 归档必须填写 `normal / error` 和原因；文件、对象和历史版本均不删除。
- Archive Library 默认只显示尚未恢复的记录，可搜索、分类查看并恢复。

## 版本与视觉记忆

- Poster Template：主对象保持同一 `template_id`，升级时版本号递增，旧快照进入模板历史和正常归档。
- Brand Visual Standard：以规范分区作为稳定 `object_id`，新版本成为 Active，旧版本进入正常归档。
- Photography Standard：保持同一 `photography_template_id`，保存正确/错误案例图片、修改说明和版本快照。
- 视觉资产的文件版本继续以内容中枢 `asset_versions` 为事实源；VOS 详情只读取并展示，不复制版本事实。

## 图片关联

规范参考图、应用案例、摄影正确案例和错误案例均通过内容中枢导入。VOS 保存关联的视觉资产 ID，图片文件继续使用原有复制、哈希去重、缩略图和预览能力。

## 验证边界

自动化测试覆盖 Active/Archive、模板/规范/摄影版本升级、自动归档、异常归档和恢复。正式发布还需在已安装应用中完成“课间”企划的界面流程验收；测试数据不得冒充真实运营数据。
