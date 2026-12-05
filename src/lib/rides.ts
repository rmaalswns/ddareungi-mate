import type { RideRecord } from '@/types'
import { readJson, writeJson, notify, uid } from './storage'

// 라이딩 기록 저장 (기획서 10번). localStorage 기반.
const KEY = 'ddm:rides'
const EVENT = 'rides-changed'

export function getRides(): RideRecord[] {
  return readJson<RideRecord[]>(KEY, []).sort((a, b) => b.date.localeCompare(a.date))
}

// 거리로 칼로리 간이 추정 (기획서 10번: 추정치임을 UI에 표시)
// 가정: 체중 65kg, 자전거 약 30kcal/km. 실제와 다를 수 있는 추정값.
export function estimateCalories(distanceKm: number): number {
  return Math.round(distanceKm * 30)
}

export function addRide(input: {
  date: string
  fromStation: string
  toStation: string
  distanceKm: number
  durationMin: number
}): RideRecord {
  const rec: RideRecord = {
    id: uid(),
    ...input,
    calories: estimateCalories(input.distanceKm),
  }
  const next = [rec, ...getRides()]
  writeJson(KEY, next)
  notify(EVENT)
  return rec
}

export function deleteRide(id: string): void {
  writeJson(KEY, getRides().filter((r) => r.id !== id))
  notify(EVENT)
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
