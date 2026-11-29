import type { DataSource } from '@/types'

// 실제/데모 데이터 구분 배지 (기획서 17번: 데이터 출처를 명확히 표시)
export function DataSourceBadge({ source }: { source: DataSource }) {
  if (source === 'live') {
    return (
      <span className="pill bg-primary-light text-primary">
        <span className="h-1.5 w-1.5 rounded-full bg-primary" />
        실시간
      </span>
    )
  }
  return (
    <span className="pill bg-warning/10 text-warning">
      <span className="h-1.5 w-1.5 rounded-full bg-warning" />
      데모 데이터
    </span>
  )
}
