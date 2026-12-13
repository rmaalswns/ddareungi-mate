import type { DataSource } from '@/types'

// 실제/데모 데이터 구분 배지 (기획서 17번: 데이터 출처를 명확히 표시)
// loading 중에는 데모/실시간을 단정하지 않고 "확인 중"을 보여 준다.
// (실시간 데이터가 준비되기 전 잠깐 '데모' 배지가 번쩍이는 문제 방지)
export function DataSourceBadge({
  source,
  loading = false,
}: {
  source: DataSource
  loading?: boolean
}) {
  if (loading) {
    return (
      <span className="pill bg-sub/10 text-sub">
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-sub" />
        확인 중…
      </span>
    )
  }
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
