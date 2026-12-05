import type { BikeReport, BikeIssue } from '@/types'
import { readJson, writeJson, notify, uid } from './storage'

// 자전거 상태 신고 저장/공유 (기획서 9번). localStorage 기반(앱 자체 데이터).
// 실제 서울시 공식 신고 시스템과 연동되지 않은 앱 자체 신고 데이터임을 UI에 표시.
const KEY = 'ddm:reports'
export const REPORTS_EVENT = 'reports-changed'

export const ISSUE_LABELS: Record<BikeIssue, string> = {
  brake: '브레이크 이상',
  tire: '타이어 문제',
  saddle: '안장 문제',
  chain: '체인 이상',
  pedal: '페달 이상',
  broken: '전반적인 파손',
  etc: '기타',
}

export function getReports(): BikeReport[] {
  return readJson<BikeReport[]>(KEY, []).sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt),
  )
}

export function getReportsByStation(stationId: string): BikeReport[] {
  return getReports().filter((r) => r.stationId === stationId)
}

export function addReport(input: {
  stationId: string
  bikeNo: string
  issue: BikeIssue
  detail: string
  photoDataUrl?: string
}): BikeReport {
  const rec: BikeReport = {
    id: uid(),
    createdAt: new Date().toISOString(),
    ...input,
  }
  writeJson(KEY, [rec, ...getReports()])
  notify(REPORTS_EVENT)
  return rec
}

export function deleteReport(id: string): void {
  writeJson(KEY, getReports().filter((r) => r.id !== id))
  notify(REPORTS_EVENT)
}
