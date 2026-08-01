import { safeStorage } from 'electron'
import type { AppSettings, Scheme } from '../shared/types'

export function encryptKey(key:string):{encrypted:string;suffix:string}{
  if(!safeStorage.isEncryptionAvailable())throw new Error('当前 Windows 环境无法安全保存 API Key。')
  return{encrypted:safeStorage.encryptString(key).toString('base64'),suffix:key.slice(-4)}
}
export function decryptKey(encrypted:string):string{
  if(!encrypted)return''
  if(!safeStorage.isEncryptionAvailable())throw new Error('当前环境无法解密 API Key。')
  return safeStorage.decryptString(Buffer.from(encrypted,'base64'))
}

function fallbackText(scheme:Scheme):string{
  const roles=Object.entries(scheme.items.reduce<Record<string,number>>((acc,item)=>{acc[item.role]=(acc[item.role]??0)+1;return acc},{})).map(([role,count])=>`${role} ${count} 款`).join('、')
  const warnings=[scheme.totals.insufficientSkuCount?`${scheme.totals.insufficientSkuCount} 个 SKU 库存不足`:null,...scheme.items.flatMap((item)=>item.risks).slice(0,3)].filter(Boolean).join('；')
  return `本方案面向${scheme.goals.targetMarket||'目标市场'}的${scheme.goals.targetAudience||'目标人群'}，围绕“${scheme.goals.theme||scheme.goals.useScenario||'经营目标'}”组合 ${scheme.totals.skuCount} 个 SKU、共 ${scheme.totals.totalQuantity} 件。组合角色包括${roles||'待人工补充'}。${warnings?`当前需关注：${warnings}。`:'当前未发现显著库存风险。'}`
}

export async function schemeSummary(scheme:Scheme,settings:AppSettings&{encryptedApiKey:string}):Promise<{source:'ai'|'rules';text:string}>{
  if(!settings.aiEnabled||!settings.encryptedApiKey)return{source:'rules',text:fallbackText(scheme)}
  const key=decryptKey(settings.encryptedApiKey)
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),30_000)
  try{
    const response=await fetch(`${settings.aiBaseUrl.replace(/\/+$/,'')}/chat/completions`,{method:'POST',headers:{'Content-Type':'application/json',Authorization:`Bearer ${key}`},signal:controller.signal,body:JSON.stringify({model:settings.aiModel,temperature:settings.aiTemperature,max_tokens:700,messages:[{role:'system',content:'你是眼镜经营方案文案助手。只能依据给定结构化数据总结选品逻辑、风险和销售建议；不得修改或虚构 SKU 编码、成本、库存、数量与利润结果。用简洁中文输出。'},{role:'user',content:JSON.stringify({name:scheme.goals.name,type:scheme.goals.type,market:scheme.goals.targetMarket,audience:scheme.goals.targetAudience,theme:scheme.goals.theme,totals:scheme.totals,items:scheme.items.map((i)=>({sku:i.snapshotSkuCode,role:i.role,quantity:i.quantity,reasons:i.reasons,risks:i.risks}))})}]})})
    if(!response.ok)throw new Error(`AI 接口返回 HTTP ${response.status}`)
    const data=await response.json() as {choices?:Array<{message?:{content?:string}}>}
    const text=data.choices?.[0]?.message?.content?.trim();if(!text)throw new Error('AI 接口未返回有效文本。')
    return{source:'ai',text}
  }catch{return{source:'rules',text:`${fallbackText(scheme)}（AI 暂不可用，已使用本地规则说明。）`}}finally{clearTimeout(timer)}
}

export async function testAi(settings:AppSettings&{encryptedApiKey:string}):Promise<string>{
  if(!settings.encryptedApiKey)throw new Error('请先填写并保存 API Key。')
  const key=decryptKey(settings.encryptedApiKey),controller=new AbortController(),timer=setTimeout(()=>controller.abort(),15_000)
  try{const response=await fetch(`${settings.aiBaseUrl.replace(/\/+$/,'')}/models`,{headers:{Authorization:`Bearer ${key}`},signal:controller.signal});if(!response.ok)throw new Error(`连接失败：HTTP ${response.status}`);return'连接成功，API Key 与 Base URL 可用。'}finally{clearTimeout(timer)}
}
