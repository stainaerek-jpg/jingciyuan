export function parseCsv(text: string): { headers: string[]; rows: Array<Record<string, string>> } {
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let quoted = false
  const normalized = text.replace(/^\uFEFF/, '')
  for (let i = 0; i < normalized.length; i += 1) {
    const char = normalized[i]
    if (char === '"') {
      if (quoted && normalized[i + 1] === '"') { cell += '"'; i += 1 } else quoted = !quoted
    } else if (char === ',' && !quoted) { row.push(cell); cell = '' }
    else if ((char === '\n' || char === '\r') && !quoted) {
      if (char === '\r' && normalized[i + 1] === '\n') i += 1
      row.push(cell); cell = ''
      if (row.some((value) => value.trim())) rows.push(row)
      row = []
    } else cell += char
  }
  row.push(cell)
  if (row.some((value) => value.trim())) rows.push(row)
  const headers = rows.shift()?.map((value) => value.trim()) ?? []
  return { headers, rows: rows.map((values) => Object.fromEntries(headers.map((header, index) => [header, values[index]?.trim() ?? '']))) }
}

export function toCsv(headers: string[], rows: Array<Record<string, string | number>>): string {
  const escape = (value: string | number): string => {
    const text = String(value ?? '')
    return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
  }
  return `\uFEFF${headers.map(escape).join(',')}\r\n${rows.map((row) => headers.map((header) => escape(row[header] ?? '')).join(',')).join('\r\n')}`
}
