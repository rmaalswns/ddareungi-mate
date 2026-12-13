import type { RideRecord } from '@/types'
import { readJson, writeJson, notify, uid } from './storage'
import { backendWithAuth } from './amplifyClient'
import { deviceId } from './device'

// 라이딩 기록 저장 (기획서 10번)
// 백엔드(DynamoDB)가 준비되면 기기 식별자(deviceId)로 저장·조회해 다른 기기에서도
// 같은 기록을 볼 수 있고, 아니면 localStorage로 폴백한다.
// UI는 동기 캐시(getRides)를 읽고, 쓰기/동기화는 백그라운드로 DynamoDB와 맞춘다.
const KEY = 'ddm:rides'
const EVENT = 'rides-changed'

export function getRides(): RideRecord[] {
  return readJson<RideRecord[]>(KEY, []).sort((a, b) => b.date.localeCompare(a.date))
}

function cacheWrite(list: RideRecord[]) {
  writeJson(KEY, list)
  notify(EVENT)
}

// 거리로 칼로리 간이 추정 (기획서 10번: 추정치임을 UI에 표시)
// 가정: 체중 65kg, 자전거 약 30kcal/km. 실제와 다를 수 있는 추정값.
export function estimateCalories(distanceKm: number): number {
  return Math.round(distanceKm * 30)
}

// DynamoDB에서 이 기기의 라이딩 기록을 받아와 캐시 동기화 (앱 시작/기록 탭 진입 시)
export async function syncRides(): Promise<void> {
  const b = await backendWithAuth()
  if (!b) return
  const { client, authMode } = b
  try {
    // 로그인(userPool): owner 소유 기록만 자동으로 조회됨 → deviceId 필터 불필요
    // 비로그인(apiKey): 이 기기의 기록만 보도록 deviceId로 필터
    const { data } = await client.models.Ride.list(
      authMode === 'userPool'
        ? { authMode, limit: 500 }
        : { authMode, filter: { deviceId: { eq: deviceId() } }, limit: 500 },
    )
    const list: RideRecord[] = data.map((r) => ({
      id: r.id,
      date: r.rideDate ?? new Date().toISOString(),
      fromStation: r.fromStation ?? '',
      toStation: r.toStation ?? '',
      distanceKm: r.distanceKm ?? 0,
      durationMin: r.durationMin ?? 0,
      calories: r.calories ?? estimateCalories(r.distanceKm ?? 0),
    }))
    list.sort((a, b) => b.date.localeCompare(a.date))
    cacheWrite(list)
  } catch {
    // 조회 실패 시 캐시 유지
  }
}

export async function addRide(input: {
  date: string
  fromStation: string
  toStation: string
  distanceKm: number
  durationMin: number
}): Promise<RideRecord> {
  const rec: RideRecord = {
    id: uid(),
    ...input,
    calories: estimateCalories(input.distanceKm),
  }

  const b = await backendWithAuth()
  if (b) {
    const { client, authMode } = b
    try {
      const { data } = await client.models.Ride.create(
        {
          deviceId: deviceId(),
          rideDate: input.date,
          fromStation: input.fromStation,
          toStation: input.toStation,
          distanceKm: input.distanceKm,
          durationMin: input.durationMin,
          calories: rec.calories,
        },
        { authMode },
      )
      if (data) rec.id = data.id
      cacheWrite([rec, ...getRides()])
      void syncRides()
      return rec
    } catch {
      // 실패 시 localStorage 폴백
    }
  }

  cacheWrite([rec, ...getRides()])
  return rec
}

export async function deleteRide(id: string): Promise<void> {
  const b = await backendWithAuth()
  if (b) {
    try {
      await b.client.models.Ride.delete({ id }, { authMode: b.authMode })
    } catch {
      // 실패해도 로컬 캐시에서는 제거
    }
  }
  cacheWrite(getRides().filter((r) => r.id !== id))
}

export interface RideStats {
  count: number
  totalKm: number
  totalMin: number
  avgKm: number
  avgMin: number
  totalCalories: number
}

export function getRideStats(rides: RideRecord[] = getRides()): RideStats {
  const count = rides.length
  const totalKm = rides.reduce((s, r) => s + r.distanceKm, 0)
  const totalMin = rides.reduce((s, r) => s + r.durationMin, 0)
  const totalCalories = rides.reduce((s, r) => s + r.calories, 0)
  return {
    count,
    totalKm: round1(totalKm),
    totalMin,
    avgKm: count ? round1(totalKm / count) : 0,
    avgMin: count ? Math.round(totalMin / count) : 0,
    totalCalories,
  }
}

function round1(n: number): number {
  return Math.round(n * 10) / 10
}

export const RIDES_EVENT = EVENT
