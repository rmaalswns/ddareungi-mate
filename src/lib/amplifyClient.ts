// Amplify Data 클라이언트 초기화 (기획서 17·19번)
// 배포 시 Amplify가 생성하는 amplify_outputs.json을 런타임에 불러온다.
// 파일이 없으면(아직 미배포) 연결하지 않아 저장은 localStorage 폴백으로 동작한다.
// 정적 import 대신 런타임 fetch를 써서, 파일이 없어도 빌드가 깨지지 않게 한다.

import { Amplify } from 'aws-amplify'
import { generateClient } from 'aws-amplify/data'
import type { Schema } from '../../amplify/data/resource'

let configured = false
let seoulBikeUrl: string | undefined
let weatherUrl: string | undefined
let initPromise: Promise<void> | null = null

// 초기화가 끝날 때까지 기다리는 용도 (중복 호출해도 같은 Promise 반환)
export function ensureAmplify(): Promise<void> {
  if (!initPromise) initPromise = doInit()
  return initPromise
}

export function initAmplify(): Promise<void> {
  return ensureAmplify()
}

async function doInit(): Promise<void> {
  try {
    const res = await fetch('/amplify_outputs.json', { cache: 'no-store' })
    if (!res.ok) return
    const outputs = (await res.json()) as Record<string, unknown>
    Amplify.configure(outputs as Parameters<typeof Amplify.configure>[0])
    const custom = (outputs as { custom?: { seoulBikeUrl?: string; weatherUrl?: string } }).custom
    seoulBikeUrl = custom?.seoulBikeUrl
    weatherUrl = custom?.weatherUrl
    configured = true
  } catch {
    configured = false
  } finally {
    // 초기화 완료를 알림 — 먼저 로딩된 화면들이 실데이터로 다시 불러올 수 있게.
    window.dispatchEvent(new CustomEvent('amplify-ready'))
  }
}

// 초기화 완료 후의 프록시 URL을 안전하게 얻는다(초기화를 기다림).
export async function getSeoulBikeUrlReady(): Promise<string | undefined> {
  await ensureAmplify()
  return seoulBikeUrl
}

export async function getWeatherUrlReady(): Promise<string | undefined> {
  await ensureAmplify()
  return weatherUrl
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

// 초기화 완료를 기다린 뒤 백엔드 클라이언트를 돌려준다(미배포면 null).
// 앱 로드 직후 빠르게 저장할 때 초기화가 안 끝나 localStorage로만 저장되는
// 타이밍 문제를 막기 위해, 쓰기/동기화 경로에서 이 함수를 쓴다.
export async function whenBackendReady() {
  await ensureAmplify()
  return getClient()
}

// 현재 로그인 여부에 따라 데이터 접근 authMode를 고른다.
// 로그인 상태면 'userPool'(owner 권한), 아니면 'apiKey'(공개·기기 기반).
export type DataAuthMode = 'userPool' | 'apiKey'
export async function currentAuthMode(): Promise<DataAuthMode> {
  try {
    const { fetchAuthSession } = await import('aws-amplify/auth')
    const session = await fetchAuthSession()
    return session.tokens?.idToken ? 'userPool' : 'apiKey'
  } catch {
    return 'apiKey'
  }
}

// 백엔드 클라이언트 + 현재 authMode를 함께 돌려준다(쓰기/조회 경로 공용).
export async function backendWithAuth(): Promise<{
  client: ReturnType<typeof generateClient<Schema>>
  authMode: DataAuthMode
} | null> {
  await ensureAmplify()
  const client = getClient()
  if (!client) return null
  const authMode = await currentAuthMode()
  return { client, authMode }
}
