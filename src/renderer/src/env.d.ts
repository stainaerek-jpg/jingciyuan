/// <reference types="vite/client" />

import type { YuguangliApi } from '../../shared/types'

declare global {
  interface Window {
    yuguangli: YuguangliApi
    /** @deprecated 旧版兼容入口。 */
    jingciyuan: YuguangliApi
  }
}

export {}
