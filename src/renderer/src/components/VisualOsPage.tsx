import { useEffect, useMemo, useState } from 'react';
import type { VosAssetFilters, VosAssetStatus, VosAssetType, VosBrandStandardSection, VosCampaignOverview, VosDashboard, VosPhotographyTemplate, VosProductionRecord, VosSaveVisualRuleInput, VosShotType, VosSourceType, VosTemplateType, VosVisualAsset, VosVisualTemplate } from '../../../shared/vos-types';
import { readableError, useAppStore } from '../store';
import { ArchiveLibrary, AssetDetailV11, BrandStandardsV11, PhotographyLibraryV11, TemplateLibraryV11 } from './VosV11Panels';
const assetTypes: Array<[
    VosAssetType,
    string
]> = [['product_photo', '商品图片'], ['poster', '海报'], ['scene', '场景素材'], ['character', '角色图片'], ['illustration', '插画'], ['detail', '细节'], ['reference', '参考'], ['other', '其他']];
const sourceTypes: Array<[
    VosSourceType,
    string
]> = [['camera', '实拍'], ['ai', 'AI 素材'], ['design', '设计素材'], ['external_reference', '外部参考'], ['mixed', '混合']];
const statuses: Array<[
    VosAssetStatus,
    string
]> = [['active', 'Active'], ['archive', 'Archive']];
const shots: Array<[
    VosShotType,
    string
]> = [['', '按文件名识别'], ['front', '正面'], ['45_degree', '45°'], ['side', '侧面'], ['detail', '细节'], ['wearing_front', '佩戴正面'], ['wearing_side', '佩戴侧面'], ['main_image', '商品主图'], ['publish_image', '发布图']];
const templateTypes: Array<[
    VosTemplateType,
    string
]> = [['product_main', '商品主视觉'], ['product_selling_point', '商品卖点'], ['campaign_key_visual', '企划主视觉'], ['emotion_poster', '情绪海报'], ['social_media', '社交媒体'], ['detail_page', '详情页']];
const standardSections: Array<[
    VosBrandStandardSection,
    string
]> = [['logo', 'Logo'], ['color', 'Color'], ['typography', 'Typography'], ['layout_ui', 'Layout / UI'], ['image_style', 'Image Style']];
const label = <T extends string>(items: Array<[
    T,
    string
]>, value: T): string => items.find(([id]) => id === value)?.[1] ?? value;
const stamp = (value: string): string => value ? new Date(value).toLocaleString('zh-CN') : '—';
const csv = (value: string): string[] => value.split(/[,，\n]/).map((item) => item.trim()).filter(Boolean);
const BrandStandards = BrandStandardsV11;
const TemplateLibrary = TemplateLibraryV11;
const PhotographyLibrary = PhotographyLibraryV11;
function useNotice(): (message: string, kind?: 'success' | 'error' | 'info') => void {
    const setNotice = useAppStore((state) => state.setNotice);
    return (message, kind = 'success') => setNotice({ text: message, kind });
}
function AssetImage({ asset, large = false }: {
    asset: VosVisualAsset;
    large?: boolean;
}): React.JSX.Element {
    const [src, setSrc] = useState('');
    useEffect(() => { setSrc(''); if (asset.previewFileId)
        void window.yuguangli.vos.assets.previewDataUrl(asset.previewFileId).then(setSrc).catch(() => setSrc('')); }, [asset.assetId, asset.previewFileId]);
    return <div className={`vos-image ${large ? 'large' : ''}`}>{src ? <img src={src} alt={asset.assetName}/> : <span>IMAGE</span>}</div>;
}
export function VisualOsPage(): React.JSX.Element {
    const [dashboard, setDashboard] = useState<VosDashboard | null>(null);
    const [view, setView] = useState<'home' | 'campaign' | 'global' | 'archive'>('home');
    const [campaignId, setCampaignId] = useState('');
    const notice = useNotice();
    const load = () => window.yuguangli.vos.dashboard().then(setDashboard).catch((error) => notice(readableError(error), 'error'));
    useEffect(() => { void load(); }, []);
    const openCampaign = (id: string) => { setCampaignId(id); setView('campaign'); };
    if (!dashboard)
        return <div className="empty-state"><span className="empty-orbit">V</span><p>正在读取视觉内容中枢…</p></div>;
    return <section className="hub-page brand-os-page vos-page">
    <header className="page-heading vos-hero"><div><p className="eyebrow">YUGUANGLI · VISUAL OS V1.1</p><h1>视觉内容中枢</h1><p>保存当前视觉语言、历史视觉语言、规则与设计经验。</p></div><nav className="vos-primary-tabs"><button className={view === 'home' || view === 'campaign' ? 'active' : ''} onClick={() => setView('home')}>01 企划视觉</button><button className={view === 'global' ? 'active' : ''} onClick={() => setView('global')}>02 通用视觉资源</button><button className={view === 'archive' ? 'active' : ''} onClick={() => setView('archive')}>03 Archive Library</button></nav></header>
    {view === 'home' && <VosHome dashboard={dashboard} openCampaign={openCampaign} openGlobal={() => setView('global')}/>}
    {view === 'campaign' && <CampaignWorkspace key={campaignId} campaignId={campaignId} onBack={() => { setView('home'); void load(); }}/>}
    {view === 'global' && <GlobalResources campaigns={dashboard.campaigns.map((item) => item.campaign)} onChanged={load}/>}
    {view === 'archive' && <ArchiveLibrary />}
  </section>;
}
function VosHome({ dashboard, openCampaign, openGlobal }: {
    dashboard: VosDashboard;
    openCampaign: (id: string) => void;
    openGlobal: () => void;
}): React.JSX.Element {
    return <>
    <section className="hub-section"><div className="section-heading"><div><span className="eyebrow">CAMPAIGN VISUAL SPACES</span><h2>当前企划</h2></div><span>{dashboard.campaigns.length} 个事实源企划</span></div>
      <div className="vos-campaign-grid">{dashboard.campaigns.map(({ campaign, assetCount, templateCount, updatedAt, recentlyAdded }) => <article className="panel" key={campaign.id}><span className={`brand-status status-${campaign.status}`}>{campaign.status}</span><h3>{campaign.title}</h3><code>{campaign.id}</code><dl><div><dt>Visual Assets</dt><dd>{assetCount}</dd></div><div><dt>Campaign Templates</dt><dd>{templateCount}</dd></div></dl><p>最近：{recentlyAdded?.assetName ?? '暂无视觉资产'}</p><small>{stamp(updatedAt)}</small><button className="primary" onClick={() => openCampaign(campaign.id)}>进入视觉空间 →</button></article>)}</div>
    </section>
    <section className="vos-home-columns"><article className="panel"><span className="eyebrow">GLOBAL RESOURCES</span><h2>通用视觉资源</h2><button className="vos-resource-row" onClick={openGlobal}><span>品牌视觉规范</span><strong>{dashboard.globalResources.brandStandardVersions}</strong></button><button className="vos-resource-row" onClick={openGlobal}><span>海报模板</span><strong>{dashboard.globalResources.posterTemplates}</strong></button><button className="vos-resource-row" onClick={openGlobal}><span>摄影规范</span><strong>{dashboard.globalResources.photographyTemplates}</strong></button></article>
      <article className="panel"><span className="eyebrow">RECENT ASSETS</span><h2>最近视觉资产</h2><div className="vos-recent-list">{dashboard.recentAssets.slice(0, 8).map((asset) => <div key={asset.assetId}><AssetImage asset={asset}/><span><strong>{asset.assetName}</strong><small>{label(assetTypes, asset.assetType)} · {label(statuses, asset.status)}</small></span></div>)}{!dashboard.recentAssets.length && <p className="muted">尚未导入 VOS 视觉资产。</p>}</div></article></section>
  </>;
}
function CampaignWorkspace({ campaignId, onBack }: {
    campaignId: string;
    onBack: () => void;
}): React.JSX.Element {
    const [overview, setOverview] = useState<VosCampaignOverview | null>(null);
    const [assets, setAssets] = useState<VosVisualAsset[]>([]);
    const [records, setRecords] = useState<VosProductionRecord[]>([]);
    const [tab, setTab] = useState<'overview' | 'rules' | 'assets' | 'posters' | 'products' | 'records'>('overview');
    const notice = useNotice();
    const load = () => Promise.all([window.yuguangli.vos.campaignOverview(campaignId), window.yuguangli.vos.assets.list({ campaignId }), window.yuguangli.vos.records.list(undefined, campaignId)])
        .then(([nextOverview, nextAssets, nextRecords]) => { setOverview(nextOverview); setAssets(nextAssets); setRecords(nextRecords); }).catch((error) => notice(readableError(error), 'error'));
    useEffect(() => { void load(); }, [campaignId]);
    if (!overview)
        return <div className="empty-state"><p>正在读取企划视觉空间…</p></div>;
    const campaign = overview.campaign;
    const tabs: Array<[
        typeof tab,
        string
    ]> = [['overview', 'Overview'], ['rules', 'Visual Rules'], ['assets', 'Assets'], ['posters', 'Posters'], ['products', 'Product Visuals'], ['records', 'Records']];
    return <div className="vos-workspace"><button className="vos-back" onClick={onBack}>← 返回 VOS 首页</button><header className="panel vos-campaign-header"><div><span className={`brand-status status-${campaign.status}`}>{campaign.status}</span><h1>{campaign.title}</h1><code>{campaign.id}</code></div><div><strong>{assets.length}</strong><span>Visual Assets</span></div></header>
    <nav className="brand-campaign-tabs vos-tabs">{tabs.map(([id, text]) => <button className={tab === id ? 'active' : ''} key={id} onClick={() => setTab(id)}>{text}</button>)}</nav>
    {tab === 'overview' && <CampaignOverview overview={overview} assets={assets} onChanged={load}/>}
    {tab === 'rules' && <VisualRules overview={overview} onSaved={load}/>}
    {tab === 'assets' && <AssetsPanel campaignId={campaignId} overview={overview} initialAssets={assets} onChanged={load}/>}
    {tab === 'posters' && <AssetCollection title="企划海报" assets={assets.filter((item) => item.assetType === 'poster')} products={overview.products}/>}
    {tab === 'products' && <ProductVisuals assets={assets} overview={overview}/>}
    {tab === 'records' && <RecordsPanel assets={assets} records={records} onChanged={load}/>}
  </div>;
}
function CampaignOverview({ overview, assets, onChanged }: {
    overview: VosCampaignOverview;
    assets: VosVisualAsset[];
    onChanged: () => void;
}): React.JSX.Element {
    const notice = useNotice();
    const rule = overview.rule;
    return <div className="vos-overview-grid"><article className="panel vos-rule-summary"><span className="eyebrow">VISUAL POSITIONING</span><h2>{rule?.visualGoal || overview.campaign.objective || '视觉目标待定义'}</h2><p>{rule?.visualKeywords.join(' · ') || overview.campaign.visual.keywords.join(' · ') || '关键词待定义'}</p><h3>视觉母题</h3><div className="chip-row">{(rule?.visualMotifs ?? overview.campaign.visual.motifs).map((item) => <span key={item}>{item}</span>)}</div><h3>企划色彩</h3><div className="chip-row color-chips">{(rule?.colorPalette ?? overview.campaign.visual.colorDirection).map((item) => <span key={item}>{item}</span>)}</div></article>
    <article className="panel"><span className="eyebrow">ASSET STATS</span><h2>资产统计</h2>{assetTypes.map(([type, text]) => { const count = assets.filter((item) => item.assetType === type).length; return count ? <p className="vos-stat-row" key={type}><span>{text}</span><strong>{count}</strong></p> : null; })}{!assets.length && <p className="muted">尚无资产。</p>}</article>
    <article className="panel vos-template-usage"><span className="eyebrow">INHERITED & CAMPAIGN TEMPLATES</span><h2>可用模板</h2>{overview.templates.map((template) => <div className="vos-template-row" key={template.templateId}><div><strong>{template.templateName}</strong><small>{template.templateScope.toUpperCase()} · v{template.version} · {template.ratio}</small></div>{template.templateScope === 'global' && <button onClick={async () => { const name = window.prompt('企划级模板名称', `${overview.campaign.title} · ${template.templateName}`); if (!name)
        return; try {
        await window.yuguangli.vos.templates.derive({ templateId: template.templateId, campaignId: overview.campaign.id, templateName: name });
        notice('已派生企划级模板，Global 原模板未修改。');
        onChanged();
    }
    catch (error) {
        notice(readableError(error), 'error');
    } }}>Duplicate / Derive</button>}</div>)}</article>
  </div>;
}
function VisualRules({ overview, onSaved }: {
    overview: VosCampaignOverview;
    onSaved: () => void;
}): React.JSX.Element {
    const inherited = overview.campaign.visual;
    const [form, setForm] = useState<VosSaveVisualRuleInput>(overview.rule ?? { campaignId: overview.campaign.id, visualKeywords: inherited.keywords, visualGoal: overview.campaign.objective, visualMotifs: inherited.motifs, colorPalette: inherited.colorDirection, typographyNotes: '', layoutNotes: inherited.graphicDirection, photographyNotes: inherited.photographyDirection, prohibitedElements: [], notes: '' });
    const notice = useNotice();
    const set = <K extends keyof VosSaveVisualRuleInput>(key: K, value: VosSaveVisualRuleInput[K]) => setForm((current) => ({ ...current, [key]: value }));
    return <section className="panel vos-form"><div className="vos-inheritance-note"><strong>Brand Standard → Campaign Visual Rules → Visual Asset</strong><span>此处增加企划规则，不覆盖品牌级规范。</span></div><div className="brand-form-grid"><label><span>视觉关键词</span><input value={form.visualKeywords.join(', ')} onChange={(e) => set('visualKeywords', csv(e.target.value))}/></label><label><span>视觉母题</span><input value={form.visualMotifs.join(', ')} onChange={(e) => set('visualMotifs', csv(e.target.value))}/></label><label><span>色彩</span><input value={form.colorPalette.join(', ')} onChange={(e) => set('colorPalette', csv(e.target.value))}/></label><label><span>禁止元素</span><input value={form.prohibitedElements.join(', ')} onChange={(e) => set('prohibitedElements', csv(e.target.value))}/></label></div><label><span>视觉目标</span><textarea value={form.visualGoal} onChange={(e) => set('visualGoal', e.target.value)}/></label><div className="brand-form-grid"><label><span>字体说明</span><textarea value={form.typographyNotes} onChange={(e) => set('typographyNotes', e.target.value)}/></label><label><span>排版说明</span><textarea value={form.layoutNotes} onChange={(e) => set('layoutNotes', e.target.value)}/></label><label><span>摄影说明</span><textarea value={form.photographyNotes} onChange={(e) => set('photographyNotes', e.target.value)}/></label><label><span>补充备注</span><textarea value={form.notes} onChange={(e) => set('notes', e.target.value)}/></label></div><button className="primary" onClick={async () => { try {
        await window.yuguangli.vos.rules.save(form);
        notice('企划视觉规则已保存。');
        onSaved();
    }
    catch (error) {
        notice(readableError(error), 'error');
    } }}>保存 Visual Rules</button></section>;
}
function AssetsPanel({ campaignId, overview, initialAssets, onChanged }: {
    campaignId: string;
    overview: VosCampaignOverview;
    initialAssets: VosVisualAsset[];
    onChanged: () => void;
}): React.JSX.Element {
    const [assets, setAssets] = useState(initialAssets);
    const [filters, setFilters] = useState<VosAssetFilters>({ campaignId });
    const [grid, setGrid] = useState(true);
    const [showImport, setShowImport] = useState(false);
    const [selected, setSelected] = useState<VosVisualAsset | null>(null);
    const notice = useNotice();
    const search = () => window.yuguangli.vos.assets.list(filters).then(setAssets).catch((error) => notice(readableError(error), 'error'));
    useEffect(() => { setAssets(initialAssets); }, [initialAssets]);
    return <><section className="panel vos-asset-toolbar"><div className="vos-filters"><input placeholder="搜索资产名称 / asset_id" value={filters.query ?? ''} onChange={(e) => setFilters({ ...filters, query: e.target.value })}/><select value={filters.assetType ?? ''} onChange={(e) => setFilters({ ...filters, assetType: e.target.value as VosAssetType | '' })}><option value="">全部类型</option>{assetTypes.map(([id, text]) => <option key={id} value={id}>{text}</option>)}</select><select value={filters.status ?? ''} onChange={(e) => setFilters({ ...filters, status: e.target.value as VosAssetStatus | '' })}><option value="">全部状态</option>{statuses.map(([id, text]) => <option key={id} value={id}>{text}</option>)}</select><select value={filters.sourceType ?? ''} onChange={(e) => setFilters({ ...filters, sourceType: e.target.value as VosSourceType | '' })}><option value="">全部来源</option>{sourceTypes.map(([id, text]) => <option key={id} value={id}>{text}</option>)}</select><select value={filters.productId ?? ''} onChange={(e) => setFilters({ ...filters, productId: e.target.value })}><option value="">全部产品</option>{overview.products.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select><button onClick={search}>筛选</button></div><div className="hub-actions"><button onClick={() => setGrid(!grid)}>{grid ? '☷ 列表' : '▦ 网格'}</button><button className="primary" onClick={() => setShowImport(!showImport)}>＋ 新增视觉资产</button></div></section>
    {showImport && <ImportAssets campaignId={campaignId} overview={overview} onDone={() => { setShowImport(false); onChanged(); }}/>}
    <AssetCollection title={`${assets.length} 个资产`} assets={assets} products={overview.products} grid={grid} onSelect={setSelected}/>
    {selected && <AssetDetailV11 asset={selected} products={overview.products} templates={overview.templates} onClose={() => setSelected(null)} onChanged={(asset) => { setSelected(asset); onChanged(); }}/>}</>;
}
function ImportAssets({ campaignId, overview, onDone }: {
    campaignId: string;
    overview: VosCampaignOverview;
    onDone: () => void;
}): React.JSX.Element {
    const [paths, setPaths] = useState<string[]>([]);
    const [assetName, setAssetName] = useState('');
    const [assetType, setAssetType] = useState<VosAssetType>('product_photo');
    const [productId, setProductId] = useState('');
    const [templateId, setTemplateId] = useState('');
    const [shotType, setShotType] = useState<VosShotType>('');
    const [sourceType, setSourceType] = useState<VosSourceType>('camera');
    const status: VosAssetStatus = 'active';
    const setStatus = (_status: VosAssetStatus) => undefined;
    const [notes, setNotes] = useState('');
    const [busy, setBusy] = useState(false);
    const notice = useNotice();
    return <section className="panel vos-import"><div className="section-heading"><div><span className="eyebrow">IMPORT</span><h2>新增视觉资产</h2></div><button onClick={async () => setPaths(await window.yuguangli.vos.chooseFiles())}>选择图片</button></div><p>{paths.length ? `已选择 ${paths.length} 张：${paths.map((path) => path.split(/[\\/]/).pop()).join('、')}` : '支持 PNG / JPG / WebP / GIF；文件复制、哈希和缩略图复用内容中枢。'}</p><div className="brand-form-grid"><label><span>资产名称</span><input value={assetName} onChange={(e) => setAssetName(e.target.value)} placeholder="批量留空时使用文件名"/></label><label><span>资产类型</span><select value={assetType} onChange={(e) => setAssetType(e.target.value as VosAssetType)}>{assetTypes.map(([id, text]) => <option key={id} value={id}>{text}</option>)}</select></label><label><span>产品</span><select value={productId} onChange={(e) => setProductId(e.target.value)}><option value="">不关联产品</option>{overview.products.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label><label><span>拍摄视角</span><select value={shotType} onChange={(e) => setShotType(e.target.value as VosShotType)}>{shots.map(([id, text]) => <option key={id} value={id}>{text}</option>)}</select></label><label><span>来源</span><select value={sourceType} onChange={(e) => setSourceType(e.target.value as VosSourceType)}>{sourceTypes.map(([id, text]) => <option key={id} value={id}>{text}</option>)}</select></label><label><span>状态</span><select value={status} onChange={(e) => setStatus(e.target.value as VosAssetStatus)}>{statuses.map(([id, text]) => <option key={id} value={id}>{text}</option>)}</select></label><label><span>使用模板</span><select value={templateId} onChange={(e) => setTemplateId(e.target.value)}><option value="">未使用模板</option>{overview.templates.map((item) => <option key={item.templateId} value={item.templateId}>{item.templateName} · {item.templateScope}</option>)}</select></label></div><label><span>备注</span><textarea value={notes} onChange={(e) => setNotes(e.target.value)}/></label><button className="primary" disabled={!paths.length || busy} onClick={async () => { setBusy(true); try {
        const result = await window.yuguangli.vos.assets.import({ paths, campaignId, assetName: assetName || undefined, assetType, productId: productId || undefined, templateId: templateId || undefined, shotType, sourceType, status, notes });
        notice(`已保存 ${result.assets.length} 个视觉资产${result.reused ? `，复用 ${result.reused} 个底层文件` : ''}。`);
        onDone();
    }
    catch (error) {
        notice(readableError(error), 'error');
    }
    finally {
        setBusy(false);
    } }}>{busy ? '导入中…' : '保存到企划视觉空间'}</button></section>;
}
function AssetCollection({ title, assets, products, grid = true, onSelect }: {
    title: string;
    assets: VosVisualAsset[];
    products: VosCampaignOverview['products'];
    grid?: boolean;
    onSelect?: (asset: VosVisualAsset) => void;
}): React.JSX.Element {
    const productName = (id: string) => products.find((item) => item.id === id)?.name ?? (id || '未关联产品');
    return <section className="panel vos-assets"><div className="section-heading"><h2>{title}</h2></div><div className={grid ? 'vos-asset-grid' : 'vos-asset-list'}>{assets.map((asset) => <button key={asset.assetId} onClick={() => onSelect?.(asset)}><AssetImage asset={asset}/><span><strong>{asset.assetName}</strong><small>{asset.assetNo} · {label(assetTypes, asset.assetType)}</small><small>{productName(asset.productId)} · {label(sourceTypes, asset.sourceType)}</small><em className={`vos-status vos-${asset.status}`}>{label(statuses, asset.status)}</em></span></button>)}{!assets.length && <p className="muted">当前视图没有资产。</p>}</div></section>;
}
function AssetDetail({ asset, products, templates, onClose, onChanged }: {
    asset: VosVisualAsset;
    products: VosCampaignOverview['products'];
    templates: VosVisualTemplate[];
    onClose: () => void;
    onChanged: (asset: VosVisualAsset) => void;
}): React.JSX.Element {
    const [form, setForm] = useState(asset);
    const [records, setRecords] = useState<VosProductionRecord[]>([]);
    const notice = useNotice();
    useEffect(() => { void window.yuguangli.vos.records.list(asset.assetId).then(setRecords); }, [asset.assetId]);
    return <div className="vos-detail-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget)
        onClose(); }}><section className="panel vos-detail"><header><div><span className="eyebrow">ASSET DETAIL</span><h2>{asset.assetName}</h2><code>{asset.assetId}</code></div><button onClick={onClose}>×</button></header><AssetImage asset={asset} large/><div className="brand-form-grid"><label><span>资产名称</span><input value={form.assetName} onChange={(e) => setForm({ ...form, assetName: e.target.value })}/></label><label><span>类型</span><select value={form.assetType} onChange={(e) => setForm({ ...form, assetType: e.target.value as VosAssetType })}>{assetTypes.map(([id, text]) => <option key={id} value={id}>{text}</option>)}</select></label><label><span>产品</span><select value={form.productId} onChange={(e) => setForm({ ...form, productId: e.target.value })}><option value="">未关联</option>{products.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label><label><span>模板</span><select value={form.templateId} onChange={(e) => setForm({ ...form, templateId: e.target.value })}><option value="">未使用</option>{templates.map((item) => <option key={item.templateId} value={item.templateId}>{item.templateName}</option>)}</select></label><label><span>拍摄视角</span><select value={form.shotType} onChange={(e) => setForm({ ...form, shotType: e.target.value as VosShotType })}>{shots.map(([id, text]) => <option key={id} value={id}>{text}</option>)}</select></label><label><span>来源</span><select value={form.sourceType} onChange={(e) => setForm({ ...form, sourceType: e.target.value as VosSourceType })}>{sourceTypes.map(([id, text]) => <option key={id} value={id}>{text}</option>)}</select></label><label><span>状态</span><select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as VosAssetStatus })}>{statuses.map(([id, text]) => <option key={id} value={id}>{text}</option>)}</select></label></div><label><span>备注</span><textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })}/></label><dl className="vos-meta"><div><dt>文件引用</dt><dd>{asset.fileReference}</dd></div><div><dt>底层资产</dt><dd>{asset.hubAssetId}</dd></div><div><dt>创建</dt><dd>{stamp(asset.createdAt)}</dd></div><div><dt>更新</dt><dd>{stamp(asset.updatedAt)}</dd></div></dl><button className="primary" onClick={async () => { try {
        const updated = await window.yuguangli.vos.assets.update({ assetId: asset.assetId, assetName: form.assetName, assetType: form.assetType, productId: form.productId, templateId: form.templateId, shotType: form.shotType, sourceType: form.sourceType, status: form.status, notes: form.notes });
        notice('资产信息已保存。');
        onChanged(updated);
    }
    catch (error) {
        notice(readableError(error), 'error');
    } }}>保存资产</button><h3>生产记录</h3>{records.map((record) => <article className="vos-record" key={record.recordId}><strong>{record.productionMethod}</strong><span>{record.modelName || '非模型生产'}</span><small>{stamp(record.createdAt)}</small></article>)}{!records.length && <p className="muted">暂无生产记录。</p>}</section></div>;
}
function ProductVisuals({ assets, overview }: {
    assets: VosVisualAsset[];
    overview: VosCampaignOverview;
}): React.JSX.Element {
    const groups = overview.products.map((product) => ({ product, assets: assets.filter((asset) => asset.productId === product.id) }));
    return <section className="vos-product-groups">{groups.map(({ product, assets: productAssets }) => <article className="panel" key={product.id}><header><div><span className="eyebrow">PRODUCT</span><h2>{product.name}</h2><code>{product.id}</code></div><strong>{productAssets.length} assets</strong></header><div className="vos-shot-columns">{shots.filter(([id]) => id).map(([shot, text]) => { const items = productAssets.filter((asset) => asset.shotType === shot); return items.length ? <div key={shot}><h3>{text}</h3>{items.map((asset) => <div className="vos-mini-asset" key={asset.assetId}><AssetImage asset={asset}/><span>{asset.assetName}</span></div>)}</div> : null; })}</div>{!productAssets.length && <p className="muted">该产品尚无视觉资产。</p>}</article>)}{!groups.length && <div className="panel"><p>当前 Campaign 尚未在 BOS 关联 Product。请先在企划中心或产品定义中建立事实关系。</p></div>}</section>;
}
function RecordsPanel({ assets, records, onChanged }: {
    assets: VosVisualAsset[];
    records: VosProductionRecord[];
    onChanged: () => void;
}): React.JSX.Element {
    const [assetId, setAssetId] = useState(assets[0]?.assetId ?? '');
    const [method, setMethod] = useState('camera');
    const [model, setModel] = useState('');
    const [prompt, setPrompt] = useState('');
    const [parameters, setParameters] = useState('');
    const [notes, setNotes] = useState('');
    const notice = useNotice();
    return <div className="vos-record-layout"><section className="panel vos-form"><span className="eyebrow">PRODUCTION RECORD</span><h2>新增生产记录</h2><label><span>视觉资产</span><select value={assetId} onChange={(e) => setAssetId(e.target.value)}>{assets.map((asset) => <option key={asset.assetId} value={asset.assetId}>{asset.assetName}</option>)}</select></label><div className="brand-form-grid"><label><span>生产方式</span><input value={method} onChange={(e) => setMethod(e.target.value)}/></label><label><span>模型（可选）</span><input value={model} onChange={(e) => setModel(e.target.value)}/></label></div><label><span>Prompt（只记录，不执行）</span><textarea value={prompt} onChange={(e) => setPrompt(e.target.value)}/></label><label><span>参数（每行 key=value）</span><textarea value={parameters} onChange={(e) => setParameters(e.target.value)}/></label><label><span>备注</span><textarea value={notes} onChange={(e) => setNotes(e.target.value)}/></label><button className="primary" disabled={!assetId || !method.trim()} onClick={async () => { try {
        const parsed = Object.fromEntries(parameters.split('\n').map((line) => line.split('=')).filter(([key, value]) => key?.trim() && value !== undefined).map(([key, value]) => [key.trim(), value.trim()]));
        await window.yuguangli.vos.records.create({ assetId, productionMethod: method, modelName: model, prompt, parameters: parsed, inputAssets: [], notes });
        notice('生产记录已保存；没有执行任何 AI。');
        onChanged();
    }
    catch (error) {
        notice(readableError(error), 'error');
    } }}>保存记录</button></section><section className="panel"><h2>记录档案</h2>{records.map((record) => <article className="vos-record" key={record.recordId}><div><strong>{assets.find((item) => item.assetId === record.assetId)?.assetName ?? record.assetId}</strong><p>{record.productionMethod}{record.modelName ? ` · ${record.modelName}` : ''}</p></div><small>{stamp(record.createdAt)}</small></article>)}{!records.length && <p className="muted">暂无生产记录。</p>}</section></div>;
}
function GlobalResources({ campaigns, onChanged }: {
    campaigns: VosDashboard['campaigns'][number]['campaign'][];
    onChanged: () => void;
}): React.JSX.Element {
    const [tab, setTab] = useState<'standards' | 'templates' | 'photography'>('standards');
    return <div className="vos-global"><nav className="brand-campaign-tabs vos-tabs"><button className={tab === 'standards' ? 'active' : ''} onClick={() => setTab('standards')}>Brand Visual Standard</button><button className={tab === 'templates' ? 'active' : ''} onClick={() => setTab('templates')}>Poster Templates</button><button className={tab === 'photography' ? 'active' : ''} onClick={() => setTab('photography')}>Photography Standards</button></nav>{tab === 'standards' && <BrandStandards onChanged={onChanged}/>}{tab === 'templates' && <TemplateLibrary campaigns={campaigns} onChanged={onChanged}/>}{tab === 'photography' && <PhotographyLibrary onChanged={onChanged}/>}</div>;
}
function LegacyBrandStandards({ onChanged }: {
    onChanged: () => void;
}): React.JSX.Element {
    const [items, setItems] = useState<Awaited<ReturnType<typeof window.yuguangli.vos.standards.latest>>>([]);
    const [section, setSection] = useState<VosBrandStandardSection>('logo');
    const [title, setTitle] = useState('');
    const [rules, setRules] = useState('');
    const [assets, setAssets] = useState('');
    const [change, setChange] = useState('');
    const notice = useNotice();
    const load = () => window.yuguangli.vos.standards.latest().then(setItems);
    useEffect(() => { void load(); }, []);
    return <div className="vos-global-grid"><section className="panel"><span className="eyebrow">VERSIONED BRAND RULES</span><h2>当前品牌视觉规范</h2>{standardSections.map(([id, text]) => { const item = items.find((candidate) => candidate.section === id); return <article className="vos-standard" key={id}><header><strong>{text}</strong><span>{item ? `v${item.version}` : '未建立'}</span></header>{item ? <><h3>{item.title}</h3>{item.rules.map((rule) => <p key={rule.label}><b>{rule.label}</b><span>{rule.value}</span></p>)}<small>{item.changeSummary} · {stamp(item.createdAt)}</small></> : <p className="muted">等待人工建立正式规则。</p>}</article>; })}</section><section className="panel vos-form"><span className="eyebrow">APPEND VERSION</span><h2>新增规范版本</h2><p className="brand-boundary-note">不会覆盖旧规则；每次保存都会追加版本和变更说明。</p><label><span>规范分区</span><select value={section} onChange={(e) => setSection(e.target.value as VosBrandStandardSection)}>{standardSections.map(([id, text]) => <option key={id} value={id}>{text}</option>)}</select></label><label><span>版本标题</span><input value={title} onChange={(e) => setTitle(e.target.value)}/></label><label><span>结构化规则（每行 label=value）</span><textarea rows={8} value={rules} onChange={(e) => setRules(e.target.value)} placeholder="主色=#000000\n用途=品牌正文"/></label><label><span>资产引用 ID</span><input value={assets} onChange={(e) => setAssets(e.target.value)}/></label><label><span>变更说明 *</span><textarea value={change} onChange={(e) => setChange(e.target.value)}/></label><button className="primary" disabled={!title.trim() || !change.trim() || !rules.trim()} onClick={async () => { try {
        const parsedRules = rules.split('\n').map((line) => { const at = line.indexOf('='); return { label: at >= 0 ? line.slice(0, at).trim() : line.trim(), value: at >= 0 ? line.slice(at + 1).trim() : '' }; }).filter((item) => item.label);
        await window.yuguangli.vos.standards.createVersion({ section, title, rules: parsedRules, assetReferences: csv(assets), applicationExampleAssetIds: [], changeSummary: change });
        notice('品牌视觉规范新版本已追加，历史版本保留。');
        setTitle('');
        setRules('');
        setChange('');
        await load();
        onChanged();
    }
    catch (error) {
        notice(readableError(error), 'error');
    } }}>追加新版本</button></section></div>;
}
function LegacyTemplateLibrary({ campaigns, onChanged }: {
    campaigns: VosDashboard['campaigns'][number]['campaign'][];
    onChanged: () => void;
}): React.JSX.Element {
    const [templates, setTemplates] = useState<VosVisualTemplate[]>([]);
    const [name, setName] = useState('');
    const [type, setType] = useState<VosTemplateType>('product_main');
    const [ratio, setRatio] = useState('4:5');
    const [width, setWidth] = useState(1080);
    const [height, setHeight] = useState(1350);
    const [layout, setLayout] = useState('');
    const [titleArea, setTitleArea] = useState('');
    const [productArea, setProductArea] = useState('');
    const [copyArea, setCopyArea] = useState('');
    const [logoArea, setLogoArea] = useState('');
    const [typeRule, setTypeRule] = useState('');
    const [spacing, setSpacing] = useState('');
    const [deriveCampaign, setDeriveCampaign] = useState(campaigns[0]?.id ?? '');
    const notice = useNotice();
    const load = () => window.yuguangli.vos.templates.list().then(setTemplates);
    useEffect(() => { void load(); }, []);
    return <div className="vos-global-grid"><section className="panel"><span className="eyebrow">LAYOUT RULES, NOT FINAL IMAGES</span><h2>海报模板库</h2>{templates.map((item) => <article className="vos-template-card" key={item.templateId}><header><div><strong>{item.templateName}</strong><small>{item.templateScope.toUpperCase()} · {label(templateTypes, item.templateType)} · v{item.version}</small></div><span>{item.ratio}</span></header><dl><div><dt>画布</dt><dd>{item.canvasWidth} × {item.canvasHeight}</dd></div><div><dt>标题</dt><dd>{item.titleArea || '—'}</dd></div><div><dt>产品</dt><dd>{item.productArea || '—'}</dd></div><div><dt>Logo</dt><dd>{item.logoArea || '—'}</dd></div><div><dt>字体</dt><dd>{item.typographyRule || '—'}</dd></div><div><dt>留白</dt><dd>{item.spacingRule || '—'}</dd></div></dl>{item.templateScope === 'global' && <div className="vos-derive"><select value={deriveCampaign} onChange={(e) => setDeriveCampaign(e.target.value)}>{campaigns.map((campaign) => <option key={campaign.id} value={campaign.id}>{campaign.title}</option>)}</select><button disabled={!deriveCampaign} onClick={async () => { const derivedName = window.prompt('企划级模板名称', `${campaigns.find((item) => item.id === deriveCampaign)?.title ?? ''} · ${item.templateName}`); if (!derivedName)
        return; try {
        await window.yuguangli.vos.templates.derive({ templateId: item.templateId, campaignId: deriveCampaign, templateName: derivedName });
        notice('已生成 Campaign Template，Global 原模板保持不变。');
        await load();
    }
    catch (error) {
        notice(readableError(error), 'error');
    } }}>Derive</button></div>}</article>)}</section><section className="panel vos-form"><span className="eyebrow">NEW GLOBAL TEMPLATE</span><h2>新增排版模板</h2><div className="brand-form-grid"><label><span>模板名 *</span><input value={name} onChange={(e) => setName(e.target.value)}/></label><label><span>类型</span><select value={type} onChange={(e) => setType(e.target.value as VosTemplateType)}>{templateTypes.map(([id, text]) => <option key={id} value={id}>{text}</option>)}</select></label><label><span>比例</span><input value={ratio} onChange={(e) => setRatio(e.target.value)}/></label><label><span>画布宽</span><input type="number" value={width} onChange={(e) => setWidth(Number(e.target.value))}/></label><label><span>画布高</span><input type="number" value={height} onChange={(e) => setHeight(Number(e.target.value))}/></label></div><label><span>排版描述</span><textarea value={layout} onChange={(e) => setLayout(e.target.value)}/></label><div className="brand-form-grid"><label><span>标题区域</span><input value={titleArea} onChange={(e) => setTitleArea(e.target.value)}/></label><label><span>产品区域</span><input value={productArea} onChange={(e) => setProductArea(e.target.value)}/></label><label><span>文案区域</span><input value={copyArea} onChange={(e) => setCopyArea(e.target.value)}/></label><label><span>Logo 区域</span><input value={logoArea} onChange={(e) => setLogoArea(e.target.value)}/></label><label><span>字体规则</span><textarea value={typeRule} onChange={(e) => setTypeRule(e.target.value)}/></label><label><span>间距 / 留白</span><textarea value={spacing} onChange={(e) => setSpacing(e.target.value)}/></label></div><button className="primary" disabled={!name.trim()} onClick={async () => { try {
        await window.yuguangli.vos.templates.create({ templateName: name, templateType: type, templateScope: 'global', campaignId: '', ratio, canvasWidth: width, canvasHeight: height, layoutDescription: layout, titleArea, productArea, copyArea, logoArea, typographyRule: typeRule, spacingRule: spacing, visualExampleAssetId: '', status: 'active', changeNote: '初始版本' });
        notice('Global Poster Template 已创建。');
        setName('');
        await load();
        onChanged();
    }
    catch (error) {
        notice(readableError(error), 'error');
    } }}>保存 Global Template</button></section></div>;
}
function LegacyPhotographyLibrary({ onChanged }: {
    onChanged: () => void;
}): React.JSX.Element {
    const [items, setItems] = useState<VosPhotographyTemplate[]>([]);
    const [name, setName] = useState('');
    const [shot, setShot] = useState<Exclude<VosShotType, '' | 'main_image' | 'publish_image'>>('front');
    const [angle, setAngle] = useState('');
    const [background, setBackground] = useState('');
    const [lighting, setLighting] = useState('');
    const [distance, setDistance] = useState('');
    const [composition, setComposition] = useState('');
    const [details, setDetails] = useState('');
    const [notes, setNotes] = useState('');
    const notice = useNotice();
    const load = () => window.yuguangli.vos.photography.list().then(setItems);
    useEffect(() => { void load(); }, []);
    const photoShots = shots.filter(([id]) => ['front', '45_degree', 'side', 'detail', 'wearing_front', 'wearing_side'].includes(id)) as Array<[
        Exclude<VosShotType, '' | 'main_image' | 'publish_image'>,
        string
    ]>;
    return <div className="vos-global-grid"><section className="panel"><span className="eyebrow">PRODUCTION STANDARD</span><h2>摄影规范库</h2>{items.map((item) => <article className="vos-photo-standard" key={item.photographyTemplateId}><header><strong>{item.name}</strong><span>{label(photoShots, item.shotType)}</span></header><p><b>角度</b>{item.cameraAngle || '—'}</p><p><b>背景</b>{item.background || '—'}</p><p><b>光线</b>{item.lighting || '—'}</p><p><b>构图</b>{item.composition || '—'}</p><small>{item.requiredDetails.join(' · ')}</small></article>)}{!items.length && <p className="muted">尚未建立摄影标准；系统已限制为六种眼镜拍摄类型。</p>}</section><section className="panel vos-form"><span className="eyebrow">NEW PHOTOGRAPHY STANDARD</span><h2>新增摄影规范</h2><div className="brand-form-grid"><label><span>名称 *</span><input value={name} onChange={(e) => setName(e.target.value)}/></label><label><span>拍摄类型</span><select value={shot} onChange={(e) => setShot(e.target.value as typeof shot)}>{photoShots.map(([id, text]) => <option key={id} value={id}>{text}</option>)}</select></label><label><span>相机角度</span><input value={angle} onChange={(e) => setAngle(e.target.value)}/></label><label><span>背景</span><input value={background} onChange={(e) => setBackground(e.target.value)}/></label><label><span>光线</span><input value={lighting} onChange={(e) => setLighting(e.target.value)}/></label><label><span>距离</span><input value={distance} onChange={(e) => setDistance(e.target.value)}/></label></div><label><span>构图</span><textarea value={composition} onChange={(e) => setComposition(e.target.value)}/></label><label><span>必须细节</span><input value={details} onChange={(e) => setDetails(e.target.value)}/></label><label><span>备注</span><textarea value={notes} onChange={(e) => setNotes(e.target.value)}/></label><button className="primary" disabled={!name.trim()} onClick={async () => { try {
        await window.yuguangli.vos.photography.save({ name, category: 'eyewear', shotType: shot, cameraAngle: angle, background, lighting, distance, composition, requiredDetails: csv(details), correctExampleAssetIds: [], incorrectExampleAssetIds: [], notes, status: 'active', changeNote: '初始版本' });
        notice('摄影规范已保存。');
        setName('');
        await load();
        onChanged();
    }
    catch (error) {
        notice(readableError(error), 'error');
    } }}>保存 Photography Standard</button></section></div>;
}
