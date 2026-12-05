import type { Challenge, Badge, RideRecord } from '@/types'
import { getRides, getRideStats } from './rides'

// 챌린지·배지·레벨 (기획서 11번). 라이딩 기록과 연동해 진행률을 계산한다.

export const CHALLENGES: Challenge[] = [
  { id: 'd10', kind: 'distance', title: '10km 달성', target: 10, unit: 'km' },
  { id: 'd30', kind: 'distance', title: '30km 달성', target: 30, unit: 'km' },
  { id: 'd50', kind: 'distance', title: '50km 달성', target: 50, unit: 'km' },
  { id: 'd100', kind: 'distance', title: '100km 달성', target: 100, unit: 'km' },
  { id: 'c3w', kind: 'count', title: '이번 주 3회 이용', target: 3, unit: '회' },
  { id: 'c10m', kind: 'count', title: '이번 달 10회 이용', target: 10, unit: '회' },
  { id: 'e5', kind: 'explore', title: '서로 다른 대여소 5곳 방문', target: 5, unit: '곳' },
]

export const BADGES: Badge[] = [
  { id: 'first', label: '첫 라이딩', emoji: '🚲', howto: '첫 라이딩 기록' },
  { id: 'km10', label: '10km 달성', emoji: '🥉', howto: '누적 10km' },
  { id: 'km50', label: '50km 달성', emoji: '🥈', howto: '누적 50km' },
  { id: 'km100', label: '100km 달성', emoji: '🥇', howto: '누적 100km' },
  { id: 'steady', label: '꾸준한 라이더', emoji: '🔥', howto: '라이딩 5회 이상' },
  { id: 'explorer', label: '대여소 탐험가', emoji: '🧭', howto: '대여소 5곳 방문' },
]

function countThisWeek(rides: RideRecord[]): number {
  const now = new Date()
  const start = new Date(now)
  start.setDate(now.getDate() - 6)
  start.setHours(0, 0, 0, 0)
  return rides.filter((r) => new Date(r.date) >= start).length
}

function countThisMonth(rides: RideRecord[]): number {
  const now = new Date()
  return rides.filter((r) => {
    const d = new Date(r.date)
    return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth()
  }).length
}

function distinctStations(rides: RideRecord[]): number {
  const set = new Set<string>()
  rides.forEach((r) => {
    if (r.fromStation) set.add(r.fromStation.trim())
    if (r.toStation) set.add(r.toStation.trim())
  })
  set.delete('')
  return set.size
}

export interface ChallengeProgress {
  challenge: Challenge
  current: number
  ratio: number // 0~1
  done: boolean
}

export function getChallengeProgress(rides: RideRecord[] = getRides()): ChallengeProgress[] {
  const stats = getRideStats(rides)
  const week = countThisWeek(rides)
  const month = countThisMonth(rides)
  const stations = distinctStations(rides)

  const currentOf = (c: Challenge): number => {
    if (c.kind === 'distance') return stats.totalKm
    if (c.kind === 'explore') return stations
    if (c.id === 'c3w') return week
    if (c.id === 'c10m') return month
    return 0
  }

  return CHALLENGES.map((challenge) => {
    const current = currentOf(challenge)
    const ratio = Math.min(1, challenge.target ? current / challenge.target : 0)
    return { challenge, current, ratio, done: current >= challenge.target }
  })
}

export function getEarnedBadges(rides: RideRecord[] = getRides()): Set<string> {
  const stats = getRideStats(rides)
  const stations = distinctStations(rides)
  const earned = new Set<string>()
  if (rides.length >= 1) earned.add('first')
  if (stats.totalKm >= 10) earned.add('km10')
  if (stats.totalKm >= 50) earned.add('km50')
  if (stats.totalKm >= 100) earned.add('km100')
  if (rides.length >= 5) earned.add('steady')
  if (stations >= 5) earned.add('explorer')
  return earned
}

// 레벨/경험치 (기획서 11번): 누적 거리 + 횟수로 간단 산정
export interface LevelInfo {
  level: number
  xp: number
  nextLevelXp: number
  intoLevel: number // 현재 레벨 내 진행 xp
}

export function getLevelInfo(rides: RideRecord[] = getRides()): LevelInfo {
  const stats = getRideStats(rides)
  const xp = Math.round(stats.totalKm * 10 + stats.count * 5)
  const PER = 100 // 레벨당 100xp
  const level = Math.floor(xp / PER) + 1
  const intoLevel = xp % PER
  return { level, xp, nextLevelXp: PER, intoLevel }
}
