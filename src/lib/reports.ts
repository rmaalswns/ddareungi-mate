import type { BikeReport, BikeIssue } from '@/types'
import { readJson, writeJson, notify, uid } from './storage'
import { getClient, isBackendReady } from './amplifyClient'

// 자전거 상태 신고 저장/공유 (기획서 9번)
// 백엔드(DynamoDB)가 준비되면 거기에 저장·조회해 다른 기기와 공유되고,
// 아니면 localStorage로 폴백한다. UI는 동기 캐시(getReports)를 읽고,
// 쓰기/동기화는 백그라운드로 DynamoDB와 맞춘 뒤 이벤트로 갱신을 알린다.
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

// 동기 캐시 (UI 즉시 렌더용). DynamoDB에서 받아오면 이 캐시를 갱신한다.
function cacheRead(): BikeReport[] {
  return readJson<BikeReport[]>(KEY, []).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}
function cacheWrite(list: BikeReport[]) {
  writeJson(KEY, list)
  notify(REPORTS_EVENT)
}

export function getReports(): BikeReport[] {
  return cacheRead()
}

export function getReportsByStation(stationId: string): BikeReport[] {
  return cacheRead().filter((r) => r.stationId === stationId)
}

// DynamoDB에서 신고를 받아와 캐시 동기화 (앱 시작/신고 탭 진입 시 호출)
export async function syncReports(): Promise<void> {
  if (!isBackendReady()) return
  const client = getClient()
  if (!client) return
  try {
    const { data } = await client.models.BikeReport.list({ limit: 200 })
    const list: BikeReport[] = data.map((r) => ({
      id: r.id,
      stationId: r.stationId ?? '',
      bikeNo: r.bikeNo ?? '',
      issue: (r.issue ?? 'etc') as BikeIssue,
      detail: r.detail ?? '',
      photoDataUrl: r.photoUrl ?? undefined,
      createdAt: r.createdAt ?? new Date().toISOString(),
    }))
    list.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    cacheWrite(list)
  } catch {
    // 조회 실패 시 캐시 유지
  }
}

export async function addReport(input: {
  stationId: string
  bikeNo: string
  issue: BikeIssue
  detail: string
  photoDataUrl?: string
}): Promise<BikeReport> {
  const rec: BikeReport = { id: uid(), createdAt: new Date().toISOString(), ...input }

  if (isBackendReady()) {
    const client = getClient()
    if (client) {
      try {
        const { data } = await client.models.BikeReport.create({
          stationId: input.stationId,
          bikeNo: input.bikeNo,
          issue: input.issue,
          detail: input.detail,
          photoUrl: input.photoDataUrl,
        })
        if (data) rec.id = data.id
        cacheWrite([rec, ...cacheRead()])
        void syncReports()
        return rec
      } catch {
        // 실패 시 localStorage 폴백
      }
    }
  }

  cacheWrite([rec, ...cacheRead()])
  return rec
}

export async function deleteReport(id: string): Promise<void> {
  if (isBackendReady()) {
    const client = getClient()
    if (client) {
      try {
        await client.models.BikeReport.delete({ id })
      } catch {
        // 실패해도 로컬 캐시에서는 제거
      }
    }
  }
  cacheWrite(cacheRead().filter((r) => r.id !== id))
}
