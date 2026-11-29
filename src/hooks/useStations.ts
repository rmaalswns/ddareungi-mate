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
    return () => {
      alive = false
    }
  }, [])

  return state
}
