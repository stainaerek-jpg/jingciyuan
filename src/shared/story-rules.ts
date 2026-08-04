import type { ProductAssociation, StoryCheckItem, StoryCore } from './story-types'

function item(id: string, label: string, verdict: StoryCheckItem['verdict'], reason: string, suggestion = ''): StoryCheckItem {
  return { id, label, verdict, reason, suggestion, source: 'local' }
}

export function runLocalStoryChecks(storyText: string, core: StoryCore, product: ProductAssociation): StoryCheckItem[] {
  const text = storyText.trim()
  const commercialEnding = /(立即购买|点击购买|下单|扫码|购买链接|限时优惠|赶快入手)/.test(text)
  const productSolvesMind = /(戴上|换上|得到).{0,12}(眼镜|镜框).{0,18}(自信|不再自卑|解决|治愈|彻底改变)/.test(text)
  const abrupt = /(彻底|完全|从此|再也不).{0,12}(改变|害怕|自卑|迷茫|孤独)/.test(core.subtleChange + text)
  const hasAction = core.action.trim().length >= 2
  const hasChange = core.subtleChange.trim().length >= 2
  const estimatedSeconds = Math.max(1, Math.ceil(text.replace(/\s/g, '').length / 5))
  const productNameDominates = product.product.trim() && text.split(product.product.trim()).length - 1 > 2
  const internalOnly = /(意识到|明白了|感觉到|认为|觉得)/.test(text) && !/(走|拿|放|看|说|停|转身|递|摘|戴|推|拉|笑|哭|坐|站)/.test(text)

  return [
    item('remove-product', '删除商品后故事仍然完整', product.survivesRemoval ? 'pass' : 'deviation', product.survivesRemoval ? '商品不是故事成立的必要条件。' : '当前记录表明删除商品后故事无法成立。', '把变化的原因还给角色的选择或行动。'),
    item('brand-readable', '陌生观众能够看懂', text.length >= 20 ? 'pass' : 'attention', text.length >= 20 ? '故事具备可供理解的基本信息。' : '正文过短，处境与行动可能无法被陌生观众理解。', '补充一个可见的处境和行动。'),
    item('character-action', '角色行动符合人物设定', hasAction ? 'pass' : 'attention', hasAction ? `核心行动是“${core.action}”。仍需结合人物档案人工确认。` : '尚未写明主角的具体行动。', '用一个可被镜头拍到的动词描述行动。'),
    item('state-change', '故事产生人物状态变化', hasChange ? 'pass' : 'deviation', hasChange ? `结尾变化是“${core.subtleChange}”。` : '尚未定义故事结束后的细微变化。', '变化可以很小，但必须由行动产生。'),
    item('change-scale', '变化不过于突兀', abrupt ? 'attention' : 'pass', abrupt ? '文本包含“彻底、从此、再也不”等大幅改变表达。' : '未发现一条短片承担宏大人格重置的明显信号。', '改为一次犹豫、尝试或新的小行动。'),
    item('product-growth', '商品没有代替人物成长', productSolvesMind ? 'deviation' : 'pass', productSolvesMind ? '商品正在直接解决自信、自卑或精神困境。' : '未发现商品直接解决精神问题的明显表达。', '让商品只影响外观、状态或画面记忆点。'),
    item('purchase-ending', '结尾不是购买理由', commercialEnding ? 'deviation' : 'pass', commercialEnding ? '检测到购买、下单、扫码或优惠导向。' : '未发现强制购买转化结尾。', '把结尾停在人物行动或关系变化上。'),
    item('growth-repeat', '没有重复已完成的成长', 'attention', '本地规则无法独立判断历史成长是否重复，需要对照角色成长档案。', '选择角色时查看连续性约束，必要时调用角色一致性检查。'),
    item('private-info', '没有泄露未公开设定', 'attention', '本地规则不知道哪些句子属于未公开信息。', '发布前对照角色档案的公开信息变化。'),
    item('duration', '能够在 30 秒内完成', estimatedSeconds <= 30 ? 'pass' : 'attention', `按每秒约 5 个汉字的粗略口播估算约 ${estimatedSeconds} 秒；画面节奏仍需在分镜中复核。`, estimatedSeconds > 30 ? '压缩背景说明，只保留一次处境、行动和变化。' : ''),
    item('exposition', '没有过多背景说明', text.length <= 450 ? 'pass' : 'attention', text.length <= 450 ? '正文长度未触发背景说明过量提示。' : '正文较长，可能包含 30 秒内难以消化的背景说明。', '把历史设定移出正文，用画面细节替代解释。'),
    item('audiovisual', '内容可通过画面和声音表达', internalOnly ? 'attention' : 'pass', internalOnly ? '出现较多内部认知词，但缺少可观察动作。' : '文本中存在可观察行动或声音线索。', '把心理变化转换为停顿、动作、台词或环境反馈。'),
    item('product-frequency', '商品露出没有主导故事', productNameDominates ? 'attention' : 'pass', productNameDominates ? '商品名称在短文本中重复出现多次。' : '商品名称没有明显压过人物叙事。', '减少名称重复，用自然佩戴状态表达。')
  ]
}
