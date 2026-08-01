/// <reference types="vite/client" />

import type { JingciyuanApi } from '../../shared/types'

declare global {
  interface Window {
    jingciyuan: JingciyuanApi
  }
}

export {}
