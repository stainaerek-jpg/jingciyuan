import { useEffect, useState } from 'react'
import type { DashboardData } from '../../../shared/types'
import { dateTime, money } from '../lib'
import { Badge, Empty, Loading } from '../components/ui'

export function Dashboard({navigate}:{navigate:(page:string,id?:string)=>void}){
  const[data,setData]=useState<DashboardData|null>(null);const[error,setError]=useState('')
  useEffect(()=>{window.jingku.dashboard.get().then(setData).catch((e)=>setError(String(e)))},[])
  if(error)return <Empty title="首页数据读取失败" detail={error}/>
  if(!data)return <Loading/>
  const metrics=[['商品总数',data.productCount,'款'],['SKU 总数',data.skuCount,'个'],['当前总库存',data.totalStock,'件'],['库存总成本',money(data.inventoryCostCents),''],['已创建方案',data.schemeCount,'份'],['最近备份',dateTime(data.lastBackupAt),'']]
  return <div className="page dashboard-page">
    <section className="metric-grid">{metrics.map(([label,value,unit])=><article className="metric-card" key={label}><span>{label}</span><strong>{value}<small>{unit}</small></strong></article>)}</section>
    <section><div className="section-heading"><div><span className="eyebrow">CORE WORKFLOW</span><h2>今天从哪里开始？</h2></div></div><div className="feature-grid">
      <article className="feature-card mint"><div className="feature-number">01</div><h3>商品资料建档</h3><p>统一录入眼镜商品、SKU、库存、成本和图片资料。</p><div><button className="primary" onClick={()=>navigate('products','new')}>新建商品</button><button onClick={()=>navigate('products')}>查看商品库</button></div></article>
      <article className="feature-card sand"><div className="feature-number">02</div><h3>SKU 方案生成</h3><p>从现有商品中筛选 SKU，生成开学季、批发和海外铺货组合。</p><div><button className="primary" onClick={()=>navigate('schemes','new')}>新建方案</button><button onClick={()=>navigate('history')}>历史方案</button></div></article>
      <article className="feature-card violet"><div className="feature-number">03</div><h3>利润计算</h3><p>用确定性公式比较不同渠道和费用场景中的真实利润。</p><div><button className="primary" onClick={()=>navigate('profits','new')}>新建测算</button><button onClick={()=>navigate('profits')}>历史测算</button></div></article>
    </div></section>
    <div className="dashboard-columns"><section className="panel"><div className="section-heading"><h2>最近使用</h2></div><div className="recent-groups">
      <div><h4>商品</h4>{data.recentProducts.length?data.recentProducts.slice(0,3).map((p)=><button className="recent-row" key={p.id} onClick={()=>navigate('products',p.id)}><span>{p.name}</span><small>{p.skuCount} SKU · {dateTime(p.updatedAt)}</small></button>):<p className="muted">暂无商品</p>}</div>
      <div><h4>方案</h4>{data.recentSchemes.length?data.recentSchemes.slice(0,3).map((s)=><button className="recent-row" key={s.id} onClick={()=>navigate('schemes',s.id)}><span>{s.goals.name}</span><small>{s.items.length} SKU · {dateTime(s.updatedAt)}</small></button>):<p className="muted">暂无方案</p>}</div>
      <div><h4>测算</h4>{data.recentProfits.length?data.recentProfits.slice(0,3).map((p)=><button className="recent-row" key={p.id} onClick={()=>navigate('profits',p.id)}><span>{p.name}</span><small>{p.salesMode} · {dateTime(p.updatedAt)}</small></button>):<p className="muted">暂无测算</p>}</div>
    </div></section><section className="panel reminders"><div className="section-heading"><h2>经营提醒</h2><Badge tone={data.reminders.some((r)=>r.level==='warning')?'amber':'green'}>{data.reminders.length} 条</Badge></div>{data.reminders.length?data.reminders.slice(0,8).map((r,i)=><button key={`${r.targetId}-${i}`} onClick={()=>navigate(r.target==='product'?'products':'schemes',r.targetId)}><span className={`signal ${r.level}`}></span><div><strong>{r.title}</strong><p>{r.detail}</p></div></button>):<Empty title="当前状态良好" detail="暂无规则提醒。"/>}</section></div>
  </div>
}
