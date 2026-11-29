import type { Station } from '@/types'
import { API_CONFIG } from './config'

// 서울 열린데이터광장 따릉이 실시간 대여정보 API 클라이언트
// 엔드포인트: http://openapi.seoul.go.kr:8088/{KEY}/json/bikeList/{START}/{END}/
// 한 번에 최대 1000건. 전체는 1~1000, 1001~2000 ... 으로 페이지 분할.
//
// 주의(CORS): 이 API는 브라우저에서 직접 호출 시 CORS로 막힐 수 있다.
// 그 경우 AWS Lambda/API Gateway 프록시(VITE_AWS_API_BASE_URL)를 경유하도록
// 이후 단계에서 전환한다. 직접 호출이 실패하면 상위(stationApi)에서 데모로 폴백된다.

interface SeoulRow {
  stationId?: string
  stationName?: string
  rackTotCnt?: string
  parkingBikeTotCnt?: string
  stationLatitude?: string
  stationLongitude?: string
}

interface SeoulResponse {
  rentBikeStatus?: {
    list_total_count?: number
    RESULT?: { CODE?: string; MESSAGE?: string }
    row?: SeoulRow[]
  }
}

function mapRow(r: SeoulRow): Station | null {
  const total = Number(r.rackTotCnt ?? 0)
  const bikes = Number(r.parkingBikeTotCnt ?? 0)
  const lat = Number(r.stationLatitude ?? 0)
  const lng = Number(r.stationLongitude ?? 0)
  if (!r.stationName || !Number.isFinite(lat) || !Number.isFinite(lng)) return null
  // 서울 API는 거치율 기준 totalRacks가 0으로 오는 경우가 있어 보정
  const totalRacks = total > 0 ? total : bikes
  const emptyRacks = Math.max(0, totalRacks - bikes)
  // stationName 예: "207. 여의나루역 1번출구 앞" → 번호와 이름 분리
  const m = r.stationName.match(/^\s*(\d+)[.\s]+(.*)$/)
  const stationId = r.stationId || (m ? `ST-${m[1]}` : r.stationName)
  const name = m ? m[2].trim() : r.stationName.trim()
  return {
    stationId,
    name,
    lat,
    lng,
    bikesAvailable: bikes,
    totalRacks,
    emptyRacks,
    source: 'live',
  }
}

export async function fetchSeoulStations(baseUrlOverride?: string): Promise<Station[]> {
  const key = API_CONFIG.seoulBikeApiKey
  // baseUrlOverride가 있으면 프록시(AWS) 경유. 없으면 서울 API 직접 호출.
  if (!key && !baseUrlOverride) throw new Error('서울 따릉이 API 키가 없습니다.')

  const buildUrl = (start: number, end: number) =>
    baseUrlOverride
      ? `${baseUrlOverride}/bikeList/${start}/${end}`
      : `https://openapi.seoul.go.kr:8088/${key}/json/bikeList/${start}/${end}/`

  const all: Station[] = []
  // 최대 3페이지(3000건)까지만 로드 (데모·시연 범위)
  for (let page = 0; page < 3; page++) {
    const start = page * 1000 + 1
    const end = start + 999
    const res = await fetch(buildUrl(start, end))
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const data = (await res.json()) as SeoulResponse
    const code = data.rentBikeStatus?.RESULT?.CODE
    if (code && code !== 'INFO-000') {
      throw new Error(`서울 API 오류: ${code} ${data.rentBikeStatus?.RESULT?.MESSAGE ?? ''}`)
    }
    const rows = data.rentBikeStatus?.row ?? []
    for (const r of rows) {
      const s = mapRow(r)
      if (s) all.push(s)
    }
    if (rows.length < 1000) break // 마지막 페이지
  }
  if (all.length === 0) throw new Error('서울 API에서 대여소를 받지 못했습니다.')
  return all
}
