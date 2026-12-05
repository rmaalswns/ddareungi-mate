import type { Coords, RouteOption } from '@/types'
import { distanceMeters } from './geo'

// 안전 경로 추천 (기획서 7번)
// 지도/경로 API가 없으므로 직선거리 기반 추정으로 3가지 경로를 제시한다.
// 모든 값은 추정치(basis: 'estimated')이며, 실제 위험도가 확인된 것처럼 표시하지 않는다.

const AVG_SPEED_KMH = 15 // 따릉이 평균 주행 속도 가정

export function recommendRoutes(from: Coords, to: Coords): RouteOption[] {
  const straightKm = distanceMeters(from, to) / 1000

  // 경로 종류별 보정 계수(추정): 최단은 직선에 가깝고, 안전·편안은 우회로 길어진다.
  const build = (
    kind: RouteOption['kind'],
    label: string,
    distFactor: number,
    speedFactor: number,
    features: string[],
  ): RouteOption => {
    const distanceKm = round1(straightKm * distFactor)
    const durationMin = Math.max(
      1,
      Math.round((distanceKm / (AVG_SPEED_KMH * speedFactor)) * 60),
    )
    return { kind, label, distanceKm, durationMin, features, basis: 'estimated' }
  }

  return [
    build('shortest', '최단 경로', 1.15, 1.0, [
      '목적지까지 가장 짧은 거리',
      '일부 구간은 자전거도로가 아닐 수 있음(추정)',
    ]),
    build('safe', '안전 경로', 1.35, 0.95, [
      '자전거도로·한적한 길 우선(추정)',
      '큰 교차로를 줄이도록 우회',
    ]),
    build('comfort', '편안한 경로', 1.3, 0.9, [
      '경사·복잡한 구간 최소화(추정)',
      '천천히 달리기 좋은 코스',
    ]),
  ]
}

function round1(n: number): number {
  return Math.round(n * 10) / 10
}
