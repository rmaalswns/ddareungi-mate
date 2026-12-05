import type { Handler } from 'aws-lambda'

// 서울 따릉이 실시간 대여정보를 받아 Station 형태로 정규화해 돌려주는 프록시.
// Function URL로 노출(backend.ts). CORS 허용 헤더 포함.

interface SeoulRow {
  stationId?: string
  stationName?: string
  rackTotCnt?: string
  parkingBikeTotCnt?: string
  stationLatitude?: string
  stationLongitude?: string
}

// CORS 헤더는 Function URL의 cors 설정(backend.ts)이 자동으로 붙인다.
// 핸들러가 또 붙이면 Access-Control-Allow-Origin 값이 중복되어 브라우저가 차단하므로,
// 여기서는 Content-Type만 설정한다.
const CORS = {
  'Content-Type': 'application/json',
}

function mapRow(r: SeoulRow) {
  const total = Number(r.rackTotCnt ?? 0)
  const bikes = Number(r.parkingBikeTotCnt ?? 0)
  const lat = Number(r.stationLatitude ?? 0)
  const lng = Number(r.stationLongitude ?? 0)
  if (!r.stationName || !Number.isFinite(lat) || !Number.isFinite(lng) || lat === 0) return null
  const totalRacks = total > 0 ? total : bikes
  const emptyRacks = Math.max(0, totalRacks - bikes)
  const m = r.stationName.match(/^\s*(\d+)[.\s]+(.*)$/)
  const stationId = r.stationId || (m ? `ST-${m[1]}` : r.stationName)
  const name = m ? m[2].trim() : r.stationName.trim()
  return { stationId, name, lat, lng, bikesAvailable: bikes, totalRacks, emptyRacks, source: 'live' as const }
}

export const handler: Handler = async (event: { requestContext?: { http?: { method?: string } } }) => {
  if (event?.requestContext?.http?.method === 'OPTIONS') {
    return { statusCode: 204, headers: CORS, body: '' }
  }

  const key = process.env.SEOUL_BIKE_API_KEY
  if (!key) {
    return { statusCode: 500, headers: CORS, body: JSON.stringify({ error: 'SEOUL_BIKE_API_KEY not set' }) }
  }

  try {
    const all: ReturnType<typeof mapRow>[] = []
    for (let page = 0; page < 3; page++) {
      const start = page * 1000 + 1
      const end = start + 999
      const url = `http://openapi.seoul.go.kr:8088/${key}/json/bikeList/${start}/${end}/`
      const res = await fetch(url)
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const json = (await res.json()) as {
        rentBikeStatus?: { RESULT?: { CODE?: string }; row?: SeoulRow[] }
      }
      const code = json.rentBikeStatus?.RESULT?.CODE
      if (code && code !== 'INFO-000') throw new Error(`Seoul API ${code}`)
      const rows = json.rentBikeStatus?.row ?? []
      for (const r of rows) {
        const s = mapRow(r)
        if (s) all.push(s)
      }
      if (rows.length < 1000) break
    }
    return { statusCode: 200, headers: CORS, body: JSON.stringify({ stations: all.filter(Boolean), source: 'live' }) }
  } catch (err) {
    return {
      statusCode: 502,
      headers: CORS,
      body: JSON.stringify({ error: err instanceof Error ? err.message : 'fetch failed' }),
    }
  }
}
