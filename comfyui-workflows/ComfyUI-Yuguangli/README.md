# ComfyUI-Yuguangli

余光里本地 ComfyUI V1 节点包。三个节点分别负责：

- `YGLCharacterContext`：把茉茉正式母图约束和企划指令组合为编辑提示词。
- `YGLBrandLayout`：使用授权字体确定性绘制 `余光里 / YUGUANGLI`、标题和正文。
- `YGLSaveWithManifest`：同时保存 PNG 与同名 JSON 审计清单，生成状态固定为 `draft`。

边界：节点不会批准资产、写入 Visual OS、制造 SKU 事实或采用参考图中的 AI 眼睛符号。

字体文件放在 `fonts/`。随字体保留各自的 OFL 许可证。
