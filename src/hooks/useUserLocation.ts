import { useCallback, useEffect, useRef, useState } from 'react'
import type { Coords } from '@/types'
import { DEMO_USER_LOCATION } from '@/data/demoStations'

// 사용자 실제 위치(GPS) 훅.
// 브라우저 Geolocation 권한을 허용하면 실제 좌표를, 거부/실패/미지원이면
// 데모 위치(여의도)로 폴백한다. 모든 거리·추천·지도 중심이 이 좌표를 기준으로 동작.

export type LocationStatus =
  | 'idle' // 아직 시도 전
  | 'prompting' // 권한 요청/측정 중
  | 'granted' // 실제 위치 확보
  | 'denied' // 사용자가 거부
  | 'unavailable' // 미지원/측정 실패/비보안 컨텍스트

export interface UserLocation {
  coords: Coords // 항상 유효한 좌표(실제 or 데모 폴백)
  source: 'gps' | 'demo'
  status: LocationStatus
  accuracyMeters: number | null
  /** 좌표를 역지오코딩한 지명(예: "강남구 역삼동"). 아직 못 가져왔으면 null */
  placeName: string | null
  error: string | null
  /** 위치 다시 요청 */
  retry: () => void
}

const GEO_OPTIONS: PositionOptions = {
  enableHighAccuracy: true,
  timeout: 10000,
  maximumAge: 60000,
}

// 좌표 → 동네 이름 (OpenStreetMap Nominatim, API 키 불필요, 무료)
// 서울 기준 "구 + 동"을 우선 조합하고, 없으면 사용 가능한 지명으로 폴백한다.
async function reverseGeocode(lat: number, lng: number): Promise<string | null> {
  try {
    const url =
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=16&accept-language=ko` +
      `&lat=${lat}&lon=${lng}`
    const res = await fetch(url, { headers: { Accept: 'application/json' } })
    if (!res.ok) return null
    const data = (await res.json()) as { address?: Record<string, string> }
    const a = data.address || {}
    const gu = a.borough || a.city_district || a.county || a.city
    const dong =
      a.quarter || a.neighbourhood || a.suburb || a.village || a.town
    const parts = [gu, dong].filter(Boolean)
    if (parts.length) return parts.join(' ')
    return a.city || a.state || null
  } catch {
    return null
  }
}

export function useUserLocation(): UserLocation {
  const [coords, setCoords] = useState<Coords>(DEMO_USER_LOCATION)
  const [source, setSource] = useState<'gps' | 'demo'>('demo')
  const [status, setStatus] = useState<LocationStatus>('idle')
  const [accuracyMeters, setAccuracyMeters] = useState<number | null>(null)
  const [placeName, setPlaceName] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const aliveRef = useRef(true)

  const request = useCallback(() => {
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      setStatus('unavailable')
      setSource('demo')
      setError('이 브라우저는 위치 기능을 지원하지 않아 데모 위치를 사용합니다.')
      return
    }
    setStatus('prompting')
    setError(null)
    setPlaceName(null)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        if (!aliveRef.current) return
        const lat = pos.coords.latitude
        const lng = pos.coords.longitude
        setCoords({ lat, lng })
        setAccuracyMeters(pos.coords.accuracy ?? null)
        setSource('gps')
        setStatus('granted')
        setError(null)
        // 좌표를 동네 이름으로 변환(실패해도 좌표 기반 동작엔 지장 없음)
        reverseGeocode(lat, lng).then((name) => {
          if (aliveRef.current && name) setPlaceName(name)
        })
      },
      (err) => {
        if (!aliveRef.current) return
        // 실패 시 데모 위치 유지(앱은 계속 동작)
        setSource('demo')
        setPlaceName(null)
        if (err.code === err.PERMISSION_DENIED) {
          setStatus('denied')
          setError('위치 권한이 거부되어 데모 위치(여의도)를 사용합니다.')
        } else {
          setStatus('unavailable')
          setError('현재 위치를 가져오지 못해 데모 위치(여의도)를 사용합니다.')
        }
      },
      GEO_OPTIONS,
    )
  }, [])

  useEffect(() => {
    aliveRef.current = true
    request()
    return () => {
      aliveRef.current = false
    }
  }, [request])

  return { coords, source, status, accuracyMeters, placeName, error, retry: request }
}
