const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const { writeFileSync } = require('node:fs')
const { join } = require('node:path')

async function main() {
  const targets = await fetch('http://127.0.0.1:9666/json').then((response) => response.json())
  const target = targets.find((item) => item.type === 'page') ?? targets[0]
  if (!target?.webSocketDebuggerUrl) throw new Error('找不到已安装应用的 CDP 页面。')
  const socket = new WebSocket(target.webSocketDebuggerUrl)
  let nextId = 1
  const pending = new Map()
  socket.addEventListener('message', (event) => {
    const message = JSON.parse(event.data)
    if (!message.id || !pending.has(message.id)) return
    const { resolve, reject } = pending.get(message.id)
    pending.delete(message.id)
    if (message.error) reject(new Error(message.error.message)); else resolve(message.result)
  })
  if (socket.readyState !== WebSocket.OPEN) await new Promise((resolve, reject) => {
    socket.addEventListener('open', resolve, { once: true })
    socket.addEventListener('error', reject, { once: true })
  })
  const command = (method, params = {}) => new Promise((resolve, reject) => {
    const id = nextId++
    pending.set(id, { resolve, reject })
    socket.send(JSON.stringify({ id, method, params }))
  })
  const evaluate = async (expression) => {
    const response = await command('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })
    if (response.exceptionDetails) throw new Error(response.exceptionDetails.text)
    return response.result.value
  }
  const click = async (text, exact = true) => {
    const result = await evaluate(`(() => { const target = [...document.querySelectorAll('button')].find((button) => ${exact ? 'button.textContent.trim() === ' : 'button.textContent.includes('}${JSON.stringify(text)}${exact ? '' : ')'}); if (!target) return false; target.click(); return true })()`)
    if (!result) throw new Error(`找不到按钮：${text}`)
    await delay(600)
  }

  await click('企划中心')
  await click('课间', false)
  await click('信息输出')
  const internal = await evaluate(`(() => ({
    output: document.body.innerText.includes('Information Output Layer'),
    classification: document.body.innerText.includes('CLASSIFICATION ≠ AUTHORIZATION'),
    exportButtons: [...document.querySelectorAll('button')].map((button) => button.textContent.trim()).filter((text) => text.startsWith('导出'))
  }))()`)
  await evaluate(`(() => { document.querySelector('.brand-brief-preview header')?.scrollIntoView({ block: 'center' }); return true })()`)
  await delay(300)
  const internalShot = await command('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false })
  writeFileSync(join(process.cwd(), 'docs', 'brand-os', 'qa-v022-word', 'installed-internal-word-button.png'), Buffer.from(internalShot.data, 'base64'))
  await click('Partner Brief', false)
  const partner = await evaluate(`(() => ({
    statusLine: [...document.querySelectorAll('.brand-brief-preview .eyebrow')].map((node) => node.textContent.trim()),
    exportButtons: [...document.querySelectorAll('.brand-brief-preview button')].map((button) => button.textContent.trim()).filter((text) => text.startsWith('导出')),
    legacyWarning: document.body.innerText.includes('LEGACY · 历史快照保留')
  }))()`)
  await evaluate(`(() => { document.querySelector('.brand-brief-preview header')?.scrollIntoView({ block: 'center' }); return true })()`)
  await delay(300)
  const partnerShot = await command('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false })
  writeFileSync(join(process.cwd(), 'docs', 'brand-os', 'qa-v022-word', 'installed-partner-word-button.png'), Buffer.from(partnerShot.data, 'base64'))
  await click('LEGACY', false)
  const legacy = await evaluate(`(() => ({
    statusLine: [...document.querySelectorAll('.brand-brief-preview .eyebrow')].map((node) => node.textContent.trim()),
    exportButtons: [...document.querySelectorAll('.brand-brief-preview button')].map((button) => button.textContent.trim()).filter((text) => text.startsWith('导出')),
    warning: document.body.innerText.includes('LEGACY · 历史快照保留')
  }))()`)
  await click('draft', false)
  const draft = await evaluate(`(() => ({
    statusLine: [...document.querySelectorAll('.brand-brief-preview .eyebrow')].map((node) => node.textContent.trim()),
    exportButtons: [...document.querySelectorAll('.brand-brief-preview button')].map((button) => button.textContent.trim()).filter((text) => text.startsWith('导出')),
    warning: document.body.innerText.includes('尚不可导出或外发')
  }))()`)
  console.log(JSON.stringify({ internal, partner, legacy, draft }, null, 2))
  socket.close()
}

main().catch((error) => { console.error(error); process.exitCode = 1 })
