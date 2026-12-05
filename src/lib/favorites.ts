// 즐겨찾기 대여소 저장 (기획서 13번)
// 백엔드(DynamoDB)가 준비되면 기기 식별자(deviceId)로 저장해 다른 기기에서도
// 같은 즐겨찾기를 조회할 수 있고, 아니면 localStorage로 폴백한다.
// UI는 동기 캐시를 읽고, 쓰기/동기화는 백그라운드로 DynamoDB와 맞춘다.

import { getClient, isBackendReady } from './amplifyClient'

const KEY = 'ddm:favorites'
const DEVICE_KEY = 'ddm:deviceId'
const EVENT = 'favorites-changed'

// 기기 식별자 (로그인 없이 기기별 즐겨찾기 구분)
function deviceId(): string {
  let id = localStorage.getItem(DEVICE_KEY)
  if (!id) {
    id = Date.now().toString(36) + Math.random().toString(36).slice(2, 10)
    localStorage.setItem(DEVICE_KEY, id)
  }
  return id
}

export function getFavorites(): string[] {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return []
    const arr = JSON.parse(raw)
    return Array.isArray(arr) ? arr.filter((x) => typeof x === 'string') : []
  } catch {
    return []
  }
}

function setCache(list: string[]) {
  localStorage.setItem(KEY, JSON.stringify(list))
  window.dispatchEvent(new CustomEvent(EVENT))
}

export function isFavorite(stationId: string): boolean {
  return getFavorites().includes(stationId)
}

export function toggleFavorite(stationId: string): boolean {
  const cur = getFavorites()
  const has = cur.includes(stationId)
  const next = has ? cur.filter((id) => id !== stationId) : [...cur, stationId]
  setCache(next)

  // 백엔드 동기화 (성공/실패와 무관하게 로컬 UI는 이미 갱신됨)
  if (isBackendReady()) {
    const client = getClient()
    if (client) {
      if (has) void removeRemote(client, stationId)
      else void addRemote(client, stationId)
    }
  }
  return !has
}

// DynamoDB에서 이 기기의 즐겨찾기를 받아와 캐시 동기화
export async function syncFavorites(): Promise<void> {
  if (!isBackendReady()) return
  const client = getClient()
  if (!client) return
  try {
    const { data } = await client.models.Favorite.list({
      filter: { deviceId: { eq: deviceId() } },
      limit: 500,
    })
    const ids = Array.from(new Set(data.map((f) => f.stationId).filter(Boolean))) as string[]
    setCache(ids)
  } catch {
    // 조회 실패 시 캐시 유지
  }
}

async function addRemote(client: ReturnType<typeof getClient>, stationId: string) {
  if (!client) return
  try {
    await client.models.Favorite.create({ deviceId: deviceId(), stationId })
  } catch {
    /* 폴백: 로컬 캐시 유지 */
  }
}

async function removeRemote(client: ReturnType<typeof getClient>, stationId: string) {
  if (!client) return
  try {
    const { data } = await client.models.Favorite.list({
      filter: { deviceId: { eq: deviceId() }, stationId: { eq: stationId } },
    })
    await Promise.all(data.map((f) => client.models.Favorite.delete({ id: f.id })))
  } catch {
    /* 폴백 */
  }
}
