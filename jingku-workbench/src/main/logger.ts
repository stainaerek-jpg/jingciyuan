import { appendFileSync, mkdirSync } from 'node:fs'
import { dirname } from 'node:path'

let logPath = ''

export function configureLogger(path: string): void {
  logPath = path
  mkdirSync(dirname(path), { recursive: true })
}

function redact(value: unknown): string {
  let text:string
  if(value instanceof Error) text=`${value.name}: ${value.message}\n${value.stack ?? ''}`
  else if(typeof value==='string') text=value
  else { try{text=JSON.stringify(value)}catch{text=String(value)} }
  return text
    .replace(/(api[_ -]?key["'\s:=]+)[A-Za-z0-9_\-.]{8,}/gi, '$1[REDACTED]')
    .replace(/(bearer\s+)[A-Za-z0-9_\-.]{8,}/gi, '$1[REDACTED]')
}

export function log(level: 'INFO' | 'WARN' | 'ERROR', message: string, detail?: unknown): void {
  const line = `${new Date().toISOString()} [${level}] ${message}${detail === undefined ? '' : ` | ${redact(detail)}`}\n`
  if (logPath) {
    try { appendFileSync(logPath, line, 'utf8') } catch { /* logging must not crash the app */ }
  }
  if (level === 'ERROR') console.error(line.trim())
}

export function publicError(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error)
  if (/UNIQUE constraint failed: skus.code/i.test(message)) return 'SKU 编码已存在，请检查后重试。'
  if (/CHECK constraint failed/i.test(message)) return '数据未通过校验，请检查库存、数量、成本和售价不能为负数。'
  return redact(message).slice(0, 1000) || '操作失败，请重试。'
}
