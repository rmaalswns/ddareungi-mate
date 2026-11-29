import type { Coords, Station } from '@/types'
import { distanceMeters } from './geo'

// ─────────────────────────────────────────────────────────────
// 추천 점수 계산 (기획서 5번/6번)
// - 100점 기준, 거리 50점 + 자전거/거치대 50점
// - 독립 함수로 분리, 가중치/기준을 쉽게 바꿀 수 있도록 설계
// ─────────────────────────────────────────────────────────────

export interface ScoreConfig {
  distanceWeight: number // 거리 점수 만점
  capacityWeight: number // 보유량/빈거치대 점수 만점
  /** 이 거리(m) 이상이면 거리 점수 0 */
  maxDistanceMeters: number
  /** 이 수량에서 용량 점수 만점 */
  capacityFull: number
}

export const DEFAULT_SCORE_CONFIG: ScoreConfig = {
  distanceWeight: 50,
  capacityWeight: 50,
  maxDistanceMeters: 1500,
  capacityFull: 10,
}

export interface RankedStation {
  station: Station
  distance: number // m
  score: number // 0~100
  distanceScore: number
  capacityScore: number
  reason: string
}

function distanceScore(meters: number, cfg: ScoreConfig): number {
  const ratio = Math.max(0, 1 - meters / cfg.maxDistanceMeters)
  return Math.round(ratio * cfg.distanceWeight)
}

function capacityScore(count: number, cfg: ScoreConfig): number {
  const ratio = Math.min(1, count / cfg.capacityFull)
  return Math.round(ratio * cfg.capacityWeight)
}

/** 대여 추천: 거리 + 대여 가능한 자전거 수 (기획서 5번) */
export function rankForRental(
  stations: Station[],
  origin: Coords,
  cfg: ScoreConfig = DEFAULT_SCORE_CONFIG,
): RankedStation[] {
  const ranked = stations
    .map((station) => {
      const distance = distanceMeters(origin, station)
      const ds = distanceScore(distance, cfg)
      const cs = capacityScore(station.bikesAvailable, cfg)
      return {
        station,
        distance,
        distanceScore: ds,
        capacityScore: cs,
        score: ds + cs,
        reason: rentalReason(station, distance, ds, cs),
      }
    })
    .sort((a, b) => b.score - a.score)
  return ranked
}

/** 반납 추천: 거리 + 빈 거치대 수 (기획서 6번) */
export function rankForReturn(
  stations: Station[],
  destination: Coords,
  cfg: ScoreConfig = DEFAULT_SCORE_CONFIG,
): RankedStation[] {
  return stations
    .map((station) => {
      const distance = distanceMeters(destination, station)
      const ds = distanceScore(distance, cfg)
      const cs = capacityScore(station.emptyRacks, cfg)
      return {
        station,
        distance,
        distanceScore: ds,
        capacityScore: cs,
        score: ds + cs,
        reason: returnReason(station, distance, ds, cs),
      }
    })
    .sort((a, b) => b.score - a.score)
}

function rentalReason(
  s: Station,
  distance: number,
  ds: number,
  cs: number,
): string {
  if (s.bikesAvailable <= 0) return '지금은 대여 가능한 자전거가 없어요.'
  if (ds >= cs && distance < 300) return '현재 위치에서 가장 가까운 대여소예요.'
  if (cs > ds) return '거리가 조금 더 있지만 자전거가 충분해요.'
  if (s.bikesAvailable >= 5) return '대여 성공 가능성이 높은 대여소예요.'
  return '가까운 편이고 자전거도 남아 있어요.'
}

function returnReason(
  s: Station,
  distance: number,
  ds: number,
  cs: number,
): string {
  if (s.emptyRacks <= 0) return '거치대가 가득 차 반납이 어려울 수 있어요.'
  if (ds >= cs && distance < 300) return '목적지에서 가장 가까운 반납 장소예요.'
  if (cs > ds) return '조금 더 걷지만 빈 거치대가 넉넉해요.'
  return '목적지와 가깝고 반납 공간도 있어요.'
}
