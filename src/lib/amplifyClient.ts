// Amplify Data 클라이언트 초기화 (기획서 17·19번)
// 배포 시 Amplify가 생성하는 amplify_outputs.json을 런타임에 불러온다.
// 파일이 없으면(아직 미배포) 연결하지 않아 저장은 localStorage 폴백으로 동작한다.
// 정적 import 대신 런타임 fetch를 써서, 파일이 없어도 빌드가 깨지지 않게 한다.

import { Amplify } from 'aws-amplify'
import { generateClient } from 'aws-amplify/data'
import type { Schema } from '../../amplify/data/resource'

let configured = false
let initDone = false
let seoulBikeUrl: string | undefined

export async function initAmplify(): Promise<void> {
  if (initDone) return
  initDone = true
  try {
    const res = await fetch('/amplify_outputs.json', { cache: 'no-store' })
    if (!res.ok) return
    const outputs = (await res.json()) as Record<string, unknown>
    Amplify.configure(outputs as Parameters<typeof Amplify.configure>[0])
    const custom = (outputs as { custom?: { seoulBikeUrl?: string } }).custom
    seoulBikeUrl = custom?.seoulBikeUrl
    configured = true
  } catch {
    configured = false
  } finally {
    // 초기화 완료를 알림 — 먼저 로딩된 화면들이 실데이터로 다시 불러올 수 있게.
    window.dispatchEvent(new CustomEvent('amplify-ready'))
  }
}

export function isBackendReady(): boolean {
  return configured
}

export function getSeoulBikeUrl(): string | undefined {
  return seoulBikeUrl
}

let _client: ReturnType<typeof generateClient<Schema>> | null = null
export function getClient() {
  if (!configured) return null
  if (!_client) _client = generateClient<Schema>()
  return _client
}
