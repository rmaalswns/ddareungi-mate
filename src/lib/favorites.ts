// 즐겨찾기 대여소 저장 (기획서 13번)
// 백엔드(DynamoDB)가 준비되면 저장해 다른 기기에서도 조회할 수 있고,
// 아니면 localStorage로 폴백한다. UI는 동기 캐시를 읽고, 쓰기/동기화는 백그라운드로 맞춘다.
// - 비로그인: 공개 API 키 + 기기 식별자(deviceId)로 구분
// - 로그인: owner(계정)로 소유되어 기기가 바뀌어도 같은 계정이면 조회됨

import { backendWithAuth } from './amplifyClient'
import { deviceId } from './device'

const KEY = 'ddm:favorites'
const EVENT = 'favorites-changed'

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
  // 백엔드 초기화를 기다린 뒤 동기화(로드 직후 토글해도 DynamoDB에 반영되도록)
  void (async () => {
    const b = await backendWithAuth()
    if (!b) return
    const { client, authMode } = b
    try {
      if (has) {
        const { data } = await client.models.Favorite.list(
          authMode === 'userPool'
            ? { authMode, filter: { stationId: { eq: stationId } } }
            : { authMode, filter: { deviceId: { eq: deviceId() }, stationId: { eq: stationId } } },
        )
        await Promise.all(data.map((f) => client.models.Favorite.delete({ id: f.id }, { authMode })))
      } else {
        await client.models.Favorite.create({ deviceId: deviceId(), stationId }, { authMode })
      }
    } catch {
      /* 폴백: 로컬 캐시는 이미 갱신됨 */
    }
  })()
  return !has
}

// DynamoDB에서 즐겨찾기를 받아와 캐시 동기화
export async function syncFavorites(): Promise<void> {
  const b = await backendWithAuth()
  if (!b) return
  const { client, authMode } = b
  try {
    const { data } = await client.models.Favorite.list(
      authMode === 'userPool'
        ? { authMode, limit: 500 }
        : { authMode, filter: { deviceId: { eq: deviceId() } }, limit: 500 },
    )
    const ids = Array.from(new Set(data.map((f) => f.stationId).filter(Boolean))) as string[]
    setCache(ids)
  } catch {
    // 조회 실패 시 캐시 유지
  }
}
