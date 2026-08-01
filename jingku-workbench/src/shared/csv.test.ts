import { describe, expect, it } from 'vitest'
import { parseCsv, toCsv } from './csv'

describe('CSV', () => {
  it('round trips commas, quotes and Chinese text', () => {
    const csv = toCsv(['商品名称', '备注'], [{ 商品名称: '方框,眼镜', 备注: '他说"好"' }])
    const result = parseCsv(csv)
    expect(result.rows[0]['商品名称']).toBe('方框,眼镜')
    expect(result.rows[0]['备注']).toBe('他说"好"')
  })
})
