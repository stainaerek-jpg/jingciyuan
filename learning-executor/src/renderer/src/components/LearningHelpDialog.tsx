import { useEffect, useRef } from 'react'

interface LearningHelpDialogProps {
  onClose: () => void
  returnFocusTo?: HTMLElement | null
}

export function LearningHelpDialog({ onClose, returnFocusTo }: LearningHelpDialogProps) {
  const closeButtonRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    closeButtonRef.current?.focus()
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => {
      window.removeEventListener('keydown', closeOnEscape)
      returnFocusTo?.focus()
    }
  }, [onClose, returnFocusTo])

  return <div className="modal-layer learning-help-layer">
    <button className="modal-backdrop" aria-label="关闭学习帮助" onClick={onClose} />
    <section className="learning-help-modal" role="dialog" aria-modal="true" aria-labelledby="learning-help-title">
      <div className="modal-title-row learning-help-title-row">
        <div><p className="eyebrow">正确使用方法</p><h2 id="learning-help-title">如何使用学习执行器</h2></div>
        <button ref={closeButtonRef} className="close-button" aria-label="关闭学习帮助" onClick={onClose}>×</button>
      </div>

      <div className="learning-help-content">
        <div className="help-intro">
          <p>学习执行器不是英语老师，也不会自己生成完整课程。它负责帮助你开始学习、显示任务、记录时间，并在学习结束后保存结果。</p>
          <p>真正的词汇学习、口语对话、纠错和总结，主要在 GPT 中完成。</p>
        </div>

        <blockquote className="help-principle">学习执行器负责把你送进学习，再把学习结果接回来；GPT 负责主要的教学与互动。</blockquote>

        <ol className="help-steps">
          <li className="help-step">
            <span className="help-step-number">1</span>
            <div>
              <h3>在学习执行器中开始</h3>
              <p>结束一天的工作后，打开学习执行器并点击“开始学习”。执行器会展示今天的任务、预计时间、学习目标、可复制的 GPT 学习提示，以及需要复习的旧表达（如有）。</p>
              <p>这一步让你不必重新思考“今天学什么”或“应该怎样开始”。</p>
            </div>
          </li>

          <li className="help-step">
            <span className="help-step-number">2</span>
            <div>
              <h3>把今天的真实情况交给 GPT</h3>
              <p>复制学习执行器提供的提示，打开 GPT 并粘贴。然后补充你今天真实发生的事情，例如工作内容、生活经历、当前状态或想练习的话题。</p>
              <div className="help-example">今天我在店里拍摄了眼镜，整理了开学季的商品。我有一点累，但状态还可以。我还学习了二次元人物的形状语言。请根据这些内容带我完成今天的英语词汇和口语训练。</div>
              <p>不用写得很完整，真实内容本身就是当天的学习材料。</p>
            </div>
          </li>

          <li className="help-step">
            <span className="help-step-number">3</span>
            <div>
              <h3>在 GPT 中完成主要学习</h3>
              <p>接下来主要留在 GPT 中学习。GPT 可以根据当天经历生成词汇和表达、解释用法、组织主动回忆和造句练习、进行英语对话、纠正关键错误，并根据回答调整难度。</p>
              <p>尽量使用当天的真实内容，而不是只背孤立单词。不会表达时，可以先用中文说明，再让 GPT 帮你转换和练习。</p>
            </div>
          </li>

          <li className="help-step">
            <span className="help-step-number">4</span>
            <div>
              <h3>让 GPT 输出学习总结</h3>
              <p>完成学习后，让 GPT 整理今日场景、已学习表达、已能独立使用、仍需复习、主要问题、完成情况和下一次复习内容。</p>
              <div className="help-example">请结束今天的训练，并按照学习执行器需要的格式，输出今日场景、已学习表达、已能独立使用、仍需复习、主要问题、完成情况和下一次复习内容。只记录今天实际练习或观察到的内容，不要虚构数据。</div>
            </div>
          </li>

          <li className="help-step">
            <span className="help-step-number">5</span>
            <div>
              <h3>把结果传回学习执行器</h3>
              <p>复制 GPT 输出的学习总结，回到学习执行器并粘贴到今日学习结果区域。确认任务是否完成、实际学习时长、今日主题、待复习表达，以及录音或其他学习证据（如有），然后保存归档。</p>
              <p>保存后，本次学习才算完整结束。</p>
            </div>
          </li>
        </ol>

        <section className="help-responsibilities" aria-labelledby="help-responsibilities-title">
          <h3 id="help-responsibilities-title">两个工具分别负责什么</h3>
          <div className="help-responsibility-grid">
            <div><h4>学习执行器负责</h4><ul><li>提醒开始学习</li><li>显示任务和课程进度</li><li>提供可复制的学习提示</li><li>计时和记录完成状态</li><li>保存结果和提醒复习</li></ul></div>
            <div><h4>GPT 负责</h4><ul><li>根据当天情况生成内容</li><li>解释词汇与表达</li><li>组织词汇和口语练习</li><li>进行对话和纠正错误</li><li>调整难度并输出总结</li></ul></div>
          </div>
        </section>

        <section className="help-reminders" aria-labelledby="help-reminders-title">
          <h3 id="help-reminders-title">请记住</h3>
          <ul>
            <li>学习执行器不需要理解英语内容，它负责稳定地管理流程和记录。</li>
            <li>GPT 的掌握判断、问题分析和复习建议属于 AI 建议；如果判断不准确，请修改后再保存。</li>
            <li>不要把没有实际练习过的词标记为“已经掌握”。</li>
            <li>当天很累时可以减少学习量，但仍尽量完成“开始—学习—总结—回传”的闭环。</li>
            <li>当前依靠复制和粘贴传递信息，不需要在学习执行器中配置 API。</li>
          </ul>
        </section>

        <div className="help-flow" aria-label="完整学习流程">
          <span>打开执行器</span><b>→</b><span>复制提示到 GPT</span><b>→</b><span>完成训练</span><b>→</b><span>生成总结</span><b>→</b><span>粘贴并归档</span>
        </div>
      </div>

      <div className="learning-help-actions">
        <button className="primary" onClick={onClose}>我明白了，返回学习</button>
      </div>
    </section>
  </div>
}
