import { useCallback, useEffect, useRef, useState } from 'react'
import { distanceMeters } from '@/lib/geo'

// GPS 실시간 라이딩 트래킹 훅 (기획서 10번: 라이딩 기록 자동 측정)
//
// watchPosition으로 이동 좌표를 받아 거리를 누적하고 경과 시간을 측정한다.
// - 정확도가 낮은(accuracy 큰) 좌표, 비현실적으로 튀는 점은 걸러 거리 오차를 줄인다.
// - 트래킹 중에는 Screen Wake Lock으로 화면이 저절로 꺼지는 것을 막는다.
//   (웹은 화면이 꺼지거나 앱을 벗어나면 JS가 멈춰 그 구간 GPS가 안 쌓임 — 네이티브 앱만
//    백그라운드 추적이 가능하다는 플랫폼 제약. 그래서 '꺼짐 방지'가 최선이다.)
// - 백그라운드 전환 후 복귀하면 wake lock을 다시 획득한다.

export type TrackerState = 'idle' | 'tracking' | 'paused' | 'finished'

export interface RideTracker {
  state: TrackerState
  distanceKm: number
  durationSec: number
  /** 마지막 GPS 정확도(m). 신호 품질 참고용 */
  accuracyMeters: number | null
  /** 화면 꺼짐 방지(wake lock)가 실제로 걸렸는지 */
  wakeLockActive: boolean
  error: string | null
  start: () => void
  pause: () => void
  resume: () => void
  /** 종료하고 { distanceKm, durationMin } 반환(없으면 null) */
  stop: () => { distanceKm: number; durationMin: number } | null
  reset: () => void
}

// 좌표 필터 기준
const MAX_ACCURACY_M = 50 // 이보다 부정확한 좌표는 거리 누적에서 제외
const MIN_STEP_M = 3 // 너무 작은 이동(GPS 지터)은 무시
const MAX_STEP_M = 200 // 한 번에 200m 넘게 튀면 이상치로 간주해 제외

type WakeLockSentinelLike = { release: () => Promise<void> }

export function useRideTracker(): RideTracker {
  const [state, setState] = useState<TrackerState>('idle')
  const [distanceM, setDistanceM] = useState(0)
  const [durationSec, setDurationSec] = useState(0)
  const [accuracyMeters, setAccuracyMeters] = useState<number | null>(null)
  const [wakeLockActive, setWakeLockActive] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const watchIdRef = useRef<number | null>(null)
  const lastPointRef = useRef<{ lat: number; lng: number } | null>(null)
  const tickRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const wakeLockRef = useRef<WakeLockSentinelLike | null>(null)
  const stateRef = useRef<TrackerState>('idle')
  stateRef.current = state

  // ----- Wake Lock (화면 꺼짐 방지) -----
  const acquireWakeLock = useCallback(async () => {
    try {
      const nav = navigator as Navigator & {
        wakeLock?: { request: (type: 'screen') => Promise<WakeLockSentinelLike> }
      }
      if (!nav.wakeLock) return
      const sentinel = await nav.wakeLock.request('screen')
      wakeLockRef.current = sentinel
      setWakeLockActive(true)
    } catch {
      // 지원 안 하거나 거부되면 조용히 무시(화면을 켜두면 추적은 계속 동작)
      setWakeLockActive(false)
    }
  }, [])

  const releaseWakeLock = useCallback(async () => {
    try {
      await wakeLockRef.current?.release()
    } catch {
      /* noop */
    }
    wakeLockRef.current = null
    setWakeLockActive(false)
  }, [])

  // 백그라운드 → 복귀 시 wake lock 재획득
  useEffect(() => {
    function onVisible() {
      if (document.visibilityState === 'visible' && stateRef.current === 'tracking') {
        void acquireWakeLock()
      }
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [acquireWakeLock])

  // ----- GPS watch -----
  const startWatch = useCallback(() => {
    if (!('geolocation' in navigator)) {
      setError('이 브라우저는 위치 기능을 지원하지 않아 트래킹할 수 없습니다.')
      return false
    }
    lastPointRef.current = null
    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        if (stateRef.current !== 'tracking') return
        const { latitude: lat, longitude: lng, accuracy } = pos.coords
        setAccuracyMeters(accuracy ?? null)
        if (accuracy != null && accuracy > MAX_ACCURACY_M) return // 부정확한 점 제외

        const prev = lastPointRef.current
        if (prev) {
          const step = distanceMeters(prev, { lat, lng })
          if (step >= MIN_STEP_M && step <= MAX_STEP_M) {
            setDistanceM((d) => d + step)
            lastPointRef.current = { lat, lng }
          } else if (step > MAX_STEP_M) {
            // 이상치: 거리 누적은 건너뛰되 기준점은 갱신(다음 구간부터 정상)
            lastPointRef.current = { lat, lng }
          }
          // step < MIN_STEP_M 이면 지터로 보고 기준점 유지
        } else {
          lastPointRef.current = { lat, lng }
        }
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          setError('위치 권한이 거부되어 트래킹을 시작할 수 없습니다.')
        } else {
          setError('현재 위치 신호를 받지 못했습니다. 실외에서 다시 시도해 주세요.')
        }
      },
      { enableHighAccuracy: true, maximumAge: 0, timeout: 15000 },
    )
    return true
  }, [])

  const stopWatch = useCallback(() => {
    if (watchIdRef.current != null) {
      navigator.geolocation.clearWatch(watchIdRef.current)
      watchIdRef.current = null
    }
  }, [])

  // ----- 경과 시간 타이머 -----
  const startTick = useCallback(() => {
    if (tickRef.current) return
    tickRef.current = setInterval(() => {
      if (stateRef.current === 'tracking') setDurationSec((s) => s + 1)
    }, 1000)
  }, [])

  const stopTick = useCallback(() => {
    if (tickRef.current) {
      clearInterval(tickRef.current)
      tickRef.current = null
    }
  }, [])

  // ----- 제어 -----
  const start = useCallback(() => {
    setError(null)
    setDistanceM(0)
    setDurationSec(0)
    setAccuracyMeters(null)
    lastPointRef.current = null
    setState('tracking')
    stateRef.current = 'tracking'
    const ok = startWatch()
    if (!ok) {
      setState('idle')
      stateRef.current = 'idle'
      return
    }
    startTick()
    void acquireWakeLock()
  }, [startWatch, startTick, acquireWakeLock])

  const pause = useCallback(() => {
    setState('paused')
    stateRef.current = 'paused'
    lastPointRef.current = null // 재개 시 끊긴 구간이 거리로 잡히지 않게
    void releaseWakeLock()
  }, [releaseWakeLock])

  const resume = useCallback(() => {
    setState('tracking')
    stateRef.current = 'tracking'
    void acquireWakeLock()
  }, [acquireWakeLock])

  const stop = useCallback(() => {
    setState('finished')
    stateRef.current = 'finished'
    stopWatch()
    stopTick()
    void releaseWakeLock()
    const km = Math.round((distanceM / 1000) * 100) / 100
    const min = Math.max(1, Math.round(durationSec / 60))
    if (km <= 0) return null
    return { distanceKm: km, durationMin: min }
  }, [distanceM, durationSec, stopWatch, stopTick, releaseWakeLock])

  const reset = useCallback(() => {
    stopWatch()
    stopTick()
    void releaseWakeLock()
    lastPointRef.current = null
    setState('idle')
    stateRef.current = 'idle'
    setDistanceM(0)
    setDurationSec(0)
    setAccuracyMeters(null)
    setError(null)
  }, [stopWatch, stopTick, releaseWakeLock])

  // 언마운트 정리
  useEffect(() => {
    return () => {
      stopWatch()
      stopTick()
      void releaseWakeLock()
    }
  }, [stopWatch, stopTick, releaseWakeLock])

  return {
    state,
    distanceKm: Math.round((distanceM / 1000) * 100) / 100,
    durationSec,
    accuracyMeters,
    wakeLockActive,
    error,
    start,
    pause,
    resume,
    stop,
    reset,
  }
}
