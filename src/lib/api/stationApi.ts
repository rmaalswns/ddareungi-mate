import type { Station } from '@/types'
import { DEMO_STATIONS } from '@/data/demoStations'
import { API_CONFIG, hasLiveStationSource } from './config'

// 대여소 데이터 API 클라이언트 (기획서 17번)
// - UI와 분리된 데이터 레이어
// - 실제 API(AWS 백엔드 / 서울시 API) 우선, 실패 또는 미설정 시 데모 폴백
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

  try {
    // AWS 백엔드 경유 호출 (팀 백엔드 연동 지점).
    // 실제 자원 생성/배포 후 VITE_AWS_API_BASE_URL 설정 시 활성화된다.
    const res = await fetch(`${API_CONFIG.awsApiBaseUrl}/stations`)
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const data = (await res.json()) as Station[]
    return { stations: data.map((s) => ({ ...s, source: 'live' })), source: 'live', fetchedAt }
  } catch (err) {
    return {
      stations: DEMO_STATIONS,
      source: 'demo',
      fetchedAt,
      fallbackReason: `실시간 데이터를 불러오지 못해 데모로 전환했습니다. (${
        err instanceof Error ? err.message : '알 수 없는 오류'
      })`,
    }
  }
}
