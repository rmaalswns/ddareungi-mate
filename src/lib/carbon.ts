import type { RideRecord } from '@/types'
import { getRides } from './rides'

// 탄소 절감 계산 (기획서 12번). 별도 함수로 관리하고 추정 기준을 UI에 표시.
// 가정: 같은 거리를 승용차 대신 자전거로 이동했을 때 절감되는 CO2.
// 승용차 배출 계수 약 0.192 kg CO2/km (환경부 등 공개 자료 수준의 대표값, 추정).
export const CO2_PER_KM = 0.192 // kg CO2 / km

export interface CarbonStats {
  totalKm: number
  savedKg: number // 누적 절감 CO2(kg)
  carTripsReplaced: number // 자동차 대신 이용한 횟수(=라이딩 횟수)
  treeEquivalent: number // 나무 환산(그루) — 1그루 연간 흡수 약 6.6kg 기준(추정)
}

const TREE_KG_PER_YEAR = 6.6

export function getCarbonStats(rides: RideRecord[] = getRides()): CarbonStats {
  const totalKm = rides.reduce((s, r) => s + r.distanceKm, 0)
  const savedKg = totalKm * CO2_PER_KM
  return {
    totalKm: round1(totalKm),
    savedKg: round2(savedKg),
    carTripsReplaced: rides.length,
    treeEquivalent: round2(savedKg / TREE_KG_PER_YEAR),
  }
}

// 월별 절감량 (최근 6개월)
export function getMonthlyCarbon(rides: RideRecord[] = getRides()): { label: string; kg: number }[] {
  const now = new Date()
  const months: { label: string; kg: number }[] = []
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    const km = rides
      .filter((r) => {
        const rd = new Date(r.date)
        return rd.getFullYear() === d.getFullYear() && rd.getMonth() === d.getMonth()
      })
      .reduce((s, r) => s + r.distanceKm, 0)
    months.push({ label: `${d.getMonth() + 1}월`, kg: round2(km * CO2_PER_KM) })
  }
  return months
}

function round1(n: number): number {
  return Math.round(n * 10) / 10
}
function round2(n: number): number {
  return Math.round(n * 100) / 100
}
