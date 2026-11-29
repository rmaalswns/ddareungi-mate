import type { Station, StationStatus } from '@/types'

// 대여소 여유 상태 판정 (기획서 5번)
// 여유 / 보통 / 부족 / 없음
export function getStationStatus(station: Station): StationStatus {
  const n = station.bikesAvailable
  if (n <= 0) return 'none'
  if (n <= 2) return 'low'
  if (n <= 6) return 'normal'
  return 'plenty'
}

interface StatusMeta {
  label: string
  // Tailwind 클래스 (텍스트/배경)
  text: string
  bg: string
  dot: string
}

export const STATION_STATUS_META: Record<StationStatus, StatusMeta> = {
  plenty: { label: '여유', text: 'text-primary', bg: 'bg-primary-light', dot: 'bg-primary' },
  normal: { label: '보통', text: 'text-ink', bg: 'bg-primary-light/60', dot: 'bg-primary/70' },
  low: { label: '부족', text: 'text-warning', bg: 'bg-warning/10', dot: 'bg-warning' },
  none: { label: '없음', text: 'text-danger', bg: 'bg-danger/10', dot: 'bg-danger' },
}
