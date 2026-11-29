// 즐겨찾기 대여소 저장 (기획서 13번)
// 현재는 localStorage 기반. 이후 AWS(DynamoDB) 연동 시 이 모듈만 교체하면
// 다른 기기에서도 조회되는 저장으로 확장할 수 있도록 함수 경계를 분리해 둔다.

const KEY = 'ddm:favorites'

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

export function isFavorite(stationId: string): boolean {
  return getFavorites().includes(stationId)
}

export function toggleFavorite(stationId: string): boolean {
  const cur = getFavorites()
  let next: string[]
  const has = cur.includes(stationId)
  if (has) next = cur.filter((id) => id !== stationId)
  else next = [...cur, stationId]
  localStorage.setItem(KEY, JSON.stringify(next))
  // 같은 탭 내 다른 컴포넌트에 알림
  window.dispatchEvent(new CustomEvent('favorites-changed'))
  return !has // 새 상태 (true=추가됨)
}
