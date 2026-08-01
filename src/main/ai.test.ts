import { describe, expect, it, vi } from 'vitest'

vi.mock('electron', () => ({
  net: { fetch: vi.fn() },
  safeStorage: {
    isEncryptionAvailable: () => true,
    decryptString: () => 'test-key'
  }
}))

import { testProfile, type ProviderAdapter } from './ai'
import type { StoredApiProfile } from './database'

const profile = {
  id: 'profile-1',
  provider_name: 'DeepSeek',
  base_url: 'https://api.deepseek.com',
  encrypted_api_key: 'encrypted',
  key_suffix: '1234',
  model: 'deepseek-v4-flash',
  timeout_ms: 30_000,
  max_tokens: 1_200,
  temperature: 0.7,
  enabled: 1,
  is_default: 1,
  last_test_status: 'untested',
  last_test_message: '',
  created_at: new Date(0).toISOString(),
  updated_at: new Date(0).toISOString()
} as StoredApiProfile

describe('AI profile connection test', () => {
  it('accepts any parsed JSON object without requiring the full character schema', async () => {
    const adapter: ProviderAdapter = { complete: vi.fn().mockResolvedValue({ ok: true }) }

    await expect(testProfile(profile, adapter)).resolves.toContain('已返回可解析的 JSON')
  })

  it('rejects a non-object response', async () => {
    const adapter: ProviderAdapter = { complete: vi.fn().mockResolvedValue(['unexpected']) }

    await expect(testProfile(profile, adapter)).rejects.toThrow('没有返回 JSON 对象')
  })
})
