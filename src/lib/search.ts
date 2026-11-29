import type { Station } from '@/types'

// 대여소 검색/필터 (기획서 5번)
// 이름·번호·장소(이름 부분일치) 기반, 공백 제거 후 부분 일치
export function searchStations(stations: Station[], query: string): Station[] {
  const q = query.trim().toLowerCase().replace(/\s+/g, '')
  if (!q) return stations
  return stations.filter((s) => {
    const name = s.name.toLowerCase().replace(/\s+/g, '')
    const id = s.stationId.toLowerCase().replace(/\s+/g, '')
    return name.includes(q) || id.includes(q)
  })
}
