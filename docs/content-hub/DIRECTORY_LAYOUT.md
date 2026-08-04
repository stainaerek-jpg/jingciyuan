# 目录说明

```text
%APPDATA%\jingciyuan-character-creator\
  jingciyuan.sqlite
  yuguangli-content-hub\storage\
    originals\      复制或移动接管的原文件
    thumbnails\     网格缩略图
    previews\       详情与对比预览
    backups\        SQLite 在线备份
    manifests\      备份清单与设置快照
```

数据库对受管文件只保存相对 `storage` 的路径；“仅索引”原文件保存规范化绝对路径。文件名使用 `YGL-时间-哈希` 规则，数据库 AST 编号才是逻辑资产的唯一对外身份。

扫描器跳过符号链接和 `storage` 自身，避免目录环与重复接管。仓库当前没有正式品牌图片和图形 Logo；Electron 默认图标不登记为品牌资产。
