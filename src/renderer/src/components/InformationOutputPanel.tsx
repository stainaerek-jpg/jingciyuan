import { useEffect, useState } from 'react'
import type {
  BrandOsBriefAudience, BrandOsCampaign, BrandOsExternalBrief, BrandOsInternalCampaignReport, BrandOsOutputType
} from '../../../shared/brand-os-types'
import { readableError, useAppStore } from '../store'

const audiences: Array<[BrandOsBriefAudience, string]> = [['supplier', '供应商'], ['designer', '设计师'], ['photographer', '摄影团队'], ['partner', '合作伙伴']]
const outputs: Array<{ id: BrandOsOutputType; level: string; title: string; description: string; enabled: boolean }> = [
  { id: 'public_view', level: 'Level 0', title: 'Public View', description: '面向消费者的公开信息视图', enabled: false },
  { id: 'partner_brief', level: 'Level 1', title: 'Partner Brief', description: '外部执行所需的最小必要信息', enabled: true },
  { id: 'internal_campaign_report', level: 'Level 2', title: 'Internal Campaign Report', description: '品牌内部完整企划快照', enabled: true },
  { id: 'strategic_archive', level: 'Level 3', title: 'Strategic Archive', description: '核心战略归档（V0.3+ 预留）', enabled: false }
]

export function InformationOutputPanel({ campaign }: { campaign: BrandOsCampaign }): React.JSX.Element {
  const [outputType, setOutputType] = useState<BrandOsOutputType>('internal_campaign_report')
  const [reports, setReports] = useState<BrandOsInternalCampaignReport[]>([])
  const [activeReport, setActiveReport] = useState<BrandOsInternalCampaignReport | null>(null)
  const [briefs, setBriefs] = useState<BrandOsExternalBrief[]>([])
  const [activeBrief, setActiveBrief] = useState<BrandOsExternalBrief | null>(null)
  const [audienceType, setAudienceType] = useState<BrandOsBriefAudience>('supplier')
  const [reportTitle, setReportTitle] = useState(`${campaign.title}内部企划报告`)
  const [briefTitle, setBriefTitle] = useState(`${campaign.title}外部协作简报`)
  const [notes, setNotes] = useState('')
  const [slotIds, setSlotIds] = useState<string[]>(campaign.productSlots.filter((slot) => slot.status !== 'cancelled').map((slot) => slot.id))
  const setNotice = useAppStore((state) => state.setNotice)
  const notice = (text: string, kind: 'success' | 'error' | 'info' = 'success') => setNotice({ text, kind })
  const load = async (): Promise<void> => {
    try {
      const [nextReports, nextBriefs] = await Promise.all([
        window.yuguangli.brandOs.internalReports.list(campaign.id), window.yuguangli.brandOs.briefs.list(campaign.id)
      ])
      setReports(nextReports); setBriefs(nextBriefs)
      setActiveReport((current) => nextReports.find((item) => item.id === current?.id) ?? nextReports[0] ?? null)
      setActiveBrief((current) => nextBriefs.find((item) => item.id === current?.id) ?? nextBriefs[0] ?? null)
    } catch (error) { notice(readableError(error), 'error') }
  }
  useEffect(() => {
    setReportTitle(`${campaign.title}内部企划报告`); setBriefTitle(`${campaign.title}外部协作简报`)
    setSlotIds(campaign.productSlots.filter((slot) => slot.status !== 'cancelled').map((slot) => slot.id)); void load()
  }, [campaign.id, campaign.updatedAt])

  return <div className="brand-tab-panel brand-brief-panel information-output-panel">
    <div className="brand-projection-header"><div><h3>Information Output Layer</h3><p>同一 Campaign 按用途生成不同字段视图。分类定义文件内容，不代表身份访问授权。</p></div><span>CLASSIFICATION ≠ AUTHORIZATION</span></div>
    <div className="information-output-selector" role="radiogroup" aria-label="信息输出用途">
      {outputs.map((output) => <button key={output.id} role="radio" aria-checked={outputType === output.id} disabled={!output.enabled} className={outputType === output.id ? 'active' : ''} onClick={() => setOutputType(output.id)}><small>{output.level}</small><strong>{output.title}</strong><span>{output.description}</span>{!output.enabled && <em>未启用</em>}</button>)}
    </div>
    {(outputType === 'public_view' || outputType === 'strategic_archive') && <p className="brand-boundary-note">该分类仅作未来模板预留。V0.2.2 不提供对应输出，也不实现身份或角色权限系统。</p>}
    {outputType === 'internal_campaign_report' && <div className="brand-brief-grid">
      <section className="brand-form">
        <p className="brand-boundary-note"><strong>Level 2 · Internal Operation Information</strong><br />完整呈现企划内部事实，但报告本身只是来源快照，不是新的事实源。</p>
        <label><span>内部报告标题</span><input value={reportTitle} onChange={(event) => setReportTitle(event.target.value)} /></label>
        <button className="primary" disabled={!reportTitle.trim()} onClick={async () => { try { const result = await window.yuguangli.brandOs.internalReports.generate({ campaignId: campaign.id, title: reportTitle }); setActiveReport(result); await load(); notice('Internal Campaign Report 快照已生成。') } catch (error) { notice(readableError(error), 'error') } }}>生成新内部快照</button>
        <h3>版本记录</h3>{reports.map((report) => <button className={`brand-brief-version ${activeReport?.id === report.id ? 'active' : ''}`} key={report.id} onClick={() => setActiveReport(report)}><span>V{report.version} · Level 2</span><small>{report.createdAt.slice(0, 10)} · {report.sourceRefs.length} 个来源</small></button>)}
      </section>
      <section className="brand-brief-preview">{activeReport ? <><header><div><span className="eyebrow">INTERNAL · LEVEL 2 · V{activeReport.version}</span><h3>{activeReport.title}</h3></div><div className="hub-actions"><button onClick={async () => { try { const result = await window.yuguangli.brandOs.internalReports.exportHtml(activeReport.id); notice(result.path ? `已导出：${result.path}` : '已取消导出。', result.path ? 'success' : 'info') } catch (error) { notice(readableError(error), 'error') } }}>导出 HTML</button><button onClick={async () => { try { const result = await window.yuguangli.brandOs.internalReports.exportDocx(activeReport.id); notice(result.path ? `已导出 Word：${result.path}` : '已取消导出。', result.path ? 'success' : 'info') } catch (error) { notice(readableError(error), 'error') } }}>导出 Word</button></div></header><pre>{activeReport.content}</pre><footer><small>{activeReport.sourceRefs.length} 个来源哈希 · {activeReport.sourcePath}</small></footer></> : <p className="muted">生成内部报告后，可完整预览 Campaign Overview、Product、Visual、Content、关系 ID 与 Decision History。</p>}</section>
    </div>}
    {outputType === 'partner_brief' && <div className="brand-brief-grid">
      <section className="brand-form">
        <p className="brand-boundary-note"><strong>Level 1 · Partner Execution Information</strong><br />模板使用字段白名单；不会输出商业目标、用户心理、内容策略、完整视觉叙事或内部决策过程。</p>
        <div className="brand-form-grid"><label><span>协作对象</span><select value={audienceType} onChange={(event) => setAudienceType(event.target.value as BrandOsBriefAudience)}>{audiences.map(([id, label]) => <option value={id} key={id}>{label}</option>)}</select></label><label><span>简报标题</span><input value={briefTitle} onChange={(event) => setBriefTitle(event.target.value)} /></label></div>
        <fieldset className="brand-list-editor"><legend>包含的 Product Slots</legend>{campaign.productSlots.map((slot) => <label key={slot.id}><input type="checkbox" checked={slotIds.includes(slot.id)} onChange={(event) => setSlotIds(event.target.checked ? [...slotIds, slot.id] : slotIds.filter((id) => id !== slot.id))} />{slot.name} · {slot.status}</label>)}{!campaign.productSlots.length && <p className="muted">尚无 Product Slot；仍可生成带缺口提示的草稿。</p>}</fieldset>
        <label><span>外部执行补充（人工检查信息边界）</span><textarea value={notes} onChange={(event) => setNotes(event.target.value)} /></label>
        <button className="primary" disabled={!briefTitle.trim()} onClick={async () => { try { const result = await window.yuguangli.brandOs.briefs.generate({ campaignId: campaign.id, productSlotIds: slotIds, audienceType, title: briefTitle, briefSpecificNotes: notes }); setActiveBrief(result); await load(); notice('Level 1 Partner Brief Draft 已生成；未 Review/Approved，不可导出。') } catch (error) { notice(readableError(error), 'error') } }}>生成新 Draft 版本</button>
        <h3>版本记录</h3>{briefs.map((brief) => <button className={`brand-brief-version ${activeBrief?.id === brief.id ? 'active' : ''}`} key={brief.id} onClick={() => setActiveBrief(brief)}><span>V{brief.version} · {audiences.find(([id]) => id === brief.audienceType)?.[1]}</span><small>{brief.informationBoundaryVersion === 'legacy' ? 'LEGACY · 禁止导出' : brief.status} · 缺口 {brief.missingFields.length} · {brief.createdAt.slice(0, 10)}</small></button>)}
      </section>
      <section className="brand-brief-preview">{activeBrief ? <><header><div><span className="eyebrow">LEVEL 1 · {activeBrief.status.toUpperCase()} · V{activeBrief.version}</span><h3>{activeBrief.title}</h3></div><div className="hub-actions">{activeBrief.informationBoundaryVersion === '0.2.2' && activeBrief.status === 'draft' && <button className="primary" onClick={async () => { try { const result = await window.yuguangli.brandOs.briefs.review({ id: activeBrief.id, expectedHash: activeBrief.hash, reviewedBy: '用户' }); setActiveBrief(result); await load(); notice('已提交 Review；仍不可导出。') } catch (error) { notice(readableError(error), 'error') } }}>提交 Review</button>}{activeBrief.informationBoundaryVersion === '0.2.2' && activeBrief.status === 'review' && <button className="primary" onClick={async () => { if (!window.confirm('确认信息边界与执行内容均已人工审查？批准后同对象旧批准版会标记 superseded。')) return; try { const result = await window.yuguangli.brandOs.briefs.approve({ id: activeBrief.id, expectedHash: activeBrief.hash, approvedBy: '用户' }); setActiveBrief(result); await load(); notice('External Collaboration Brief 已批准。') } catch (error) { notice(readableError(error), 'error') } }}>批准简报</button>}{activeBrief.informationBoundaryVersion === '0.2.2' && activeBrief.status === 'approved' && <><button onClick={async () => { try { const result = await window.yuguangli.brandOs.briefs.exportHtml(activeBrief.id); notice(result.path ? `已导出：${result.path}` : '已取消导出。', result.path ? 'success' : 'info') } catch (error) { notice(readableError(error), 'error') } }}>导出 HTML</button><button onClick={async () => { try { const result = await window.yuguangli.brandOs.briefs.exportDocx(activeBrief.id); notice(result.path ? `已导出 Word：${result.path}` : '已取消导出。', result.path ? 'success' : 'info') } catch (error) { notice(readableError(error), 'error') } }}>导出 Word</button></>}</div></header>{activeBrief.informationBoundaryVersion === 'legacy' ? <p className="brand-brief-warning">LEGACY · 历史快照保留，但未应用 V0.2.2 信息边界，禁止再次导出；请重新生成。</p> : activeBrief.status !== 'approved' ? <p className="brand-brief-warning">{activeBrief.status.toUpperCase()} · 尚不可导出或外发</p> : null}<pre>{activeBrief.content}</pre><footer><strong>待确认缺口</strong><ul>{activeBrief.missingFields.length ? activeBrief.missingFields.map((item) => <li key={item}>{item}</li>) : <li>无</li>}</ul><small>{activeBrief.sourceRefs.length} 个来源哈希 · {activeBrief.sourcePath}</small></footer></> : <p className="muted">生成 Level 1 Draft。未知商业信息保持“待确认”，不会由 AI 猜测。</p>}</section>
    </div>}
  </div>
}
