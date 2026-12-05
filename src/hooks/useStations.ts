import { useEffect, useState } from 'react'
import type { Station } from '@/types'
import { fetchStations } from '@/lib/api/stationApi'

interface State {
  stations: Station[]
  source: 'live' | 'demo'
  loading: boolean
  error: string | null
  fetchedAt: string | null
  fallbackReason?: string
}

// 대여소 데이터 로딩 훅 — 로딩/오류/출처 상태를 함께 노출 (기획서 17번, 21번)
// Amplify 초기화(프록시 URL 확보)가 이 훅보다 늦게 끝날 수 있으므로,
// 'amplify-ready' 이벤트가 오면 실데이터로 다시 불러온다.
export function useStations() {
  const [state, setState] = useState<State>({
    stations: [],
    source: 'demo',
    loading: true,
    error: null,
    fetchedAt: null,
  })

  useEffect(() => {
    let alive = true

    function load() {
      fetchStations()
        .then((res) => {
          if (!alive) return
          setState({
            stations: res.stations,
            source: res.source,
            loading: false,
            error: null,
            fetchedAt: res.fetchedAt,
            fallbackReason: res.fallbackReason,
          })
        })
        .catch((err: unknown) => {
          if (!alive) return
          setState((s) => ({
            ...s,
            loading: false,
            error: err instanceof Error ? err.message : '데이터를 불러오지 못했습니다.',
          }))
        })
    }

    load()
    // 백엔드(프록시 URL) 준비가 끝나면 실데이터로 다시 로드
    window.addEventListener('amplify-ready', load)
    return () => {
      alive = false
      window.removeEventListener('amplify-ready', load)
    }
  }, [])

  return state
}
