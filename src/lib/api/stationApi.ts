import type { Station } from '@/types'
import { DEMO_STATIONS } from '@/data/demoStations'
import { API_CONFIG } from './config'
import { fetchSeoulStations } from './seoulBikeApi'
import { getSeoulBikeUrlReady } from '../amplifyClient'

// 대여소 데이터 API 클라이언트 (기획서 17번)
// 우선순위: Amplify 서울 프록시(Function URL) → AWS API 베이스(env) → 서울 API 직접 → 데모
// 반환값의 각 Station.source 로 실제/데모를 구분한다.

export interface StationFetchResult {
  stations: Station[]
  source: 'live' | 'demo'
  fetchedAt: string
  fallbackReason?: string
}

interface ProxyResponse {
  stations: Station[]
  source: 'live'
}

export async function fetchStations(): Promise<StationFetchResult> {
  const fetchedAt = new Date().toISOString()

  // 1) Amplify 서울 프록시 Function URL (배포 후 제공). 정규화된 {stations} 반환.
  //    초기화가 끝날 때까지 기다려 URL을 확보한다(타이밍 레이스 방지).
  const proxyUrl = await getSeoulBikeUrlReady()
  if (proxyUrl) {
    try {
      const res = await fetch(proxyUrl)
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const data = (await res.json()) as ProxyResponse
      if (data.stations?.length) {
        return { stations: data.stations.map((s) => ({ ...s, source: 'live' })), source: 'live', fetchedAt }
      }
      throw new Error('빈 응답')
    } catch {
      // 프록시 실패 → 아래 단계로 폴백
    }
  }

  // 2) 환경변수로 지정한 AWS API 베이스(프록시) 경유
  if (API_CONFIG.awsApiBaseUrl) {
    try {
      const stations = await fetchSeoulStations(API_CONFIG.awsApiBaseUrl)
      return { stations, source: 'live', fetchedAt }
    } catch {
      // 계속 폴백
    }
  }

  // 3) 서울 따릉이 API 직접 호출(키 있을 때). 브라우저 CORS로 막힐 수 있음.
  if (API_CONFIG.seoulBikeApiKey) {
    try {
      const stations = await fetchSeoulStations()
      return { stations, source: 'live', fetchedAt }
    } catch (err) {
      return {
        stations: DEMO_STATIONS,
        source: 'demo',
        fetchedAt,
        fallbackReason: `실시간 데이터를 불러오지 못해 데모로 전환했습니다. (${
          err instanceof Error ? err.message : '알 수 없는 오류'
        }) 브라우저 직접 호출은 CORS로 막힐 수 있어, AWS 프록시 연동을 권장합니다.`,
      }
    }
  }

  // 4) 데모 폴백
  return {
    stations: DEMO_STATIONS,
    source: 'demo',
    fetchedAt,
    fallbackReason: 'API 키/주소가 설정되지 않아 데모 데이터를 표시합니다.',
  }
}
