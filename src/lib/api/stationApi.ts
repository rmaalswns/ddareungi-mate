import type { Station } from '@/types'
import { DEMO_STATIONS } from '@/data/demoStations'
import { API_CONFIG, hasLiveStationSource } from './config'
import { fetchSeoulStations } from './seoulBikeApi'

// 대여소 데이터 API 클라이언트 (기획서 17번)
// - UI와 분리된 데이터 레이어
// - 우선순위: AWS 프록시 → 서울 따릉이 API 직접 → 데모 폴백
// - 반환값의 각 Station.source 로 실제/데모를 구분할 수 있음

export interface StationFetchResult {
  stations: Station[]
  source: 'live' | 'demo'
  fetchedAt: string
  /** 폴백이 일어난 경우 사유 (UI 안내용) */
  fallbackReason?: string
}

export async function fetchStations(): Promise<StationFetchResult> {
  const fetchedAt = new Date().toISOString()

  if (!hasLiveStationSource()) {
    return {
      stations: DEMO_STATIONS,
      source: 'demo',
      fetchedAt,
      fallbackReason: 'API 키/주소가 설정되지 않아 데모 데이터를 표시합니다.',
    }
  }

  // 1) AWS 백엔드(API Gateway) 프록시가 설정돼 있으면 그쪽을 우선 사용.
  //    프록시가 서울 API를 중계하면 CORS 문제 없이 실시간 데이터를 받을 수 있다.
  if (API_CONFIG.awsApiBaseUrl) {
    try {
      const stations = await fetchSeoulStations(API_CONFIG.awsApiBaseUrl)
      return { stations, source: 'live', fetchedAt }
    } catch {
      // 프록시 실패 시 아래 직접 호출 또는 데모로 계속 폴백
    }
  }

  // 2) 서울 따릉이 API 직접 호출 (키가 있을 때). 브라우저 CORS로 막힐 수 있음.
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

  // 3) 폴백
  return {
    stations: DEMO_STATIONS,
    source: 'demo',
    fetchedAt,
    fallbackReason: '실시간 소스를 사용할 수 없어 데모 데이터를 표시합니다.',
  }
}
