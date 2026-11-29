import { Bell, MapPin, RefreshCw } from 'lucide-react'

interface Props {
  locationLabel: string
  onRefresh?: () => void
}

// 홈 상단 헤더 (기획서 15번)
export function AppHeader({ locationLabel, onRefresh }: Props) {
  return (
    <header className="bg-primary px-4 pb-5 pt-4 text-white">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-lg font-extrabold tracking-tight">DDareungi Mate</p>
          <p className="text-xs text-white/80">빌릴 때도, 반납할 때도. 더 스마트하게.</p>
        </div>
        <button
          type="button"
          className="grid h-9 w-9 place-items-center rounded-full bg-white/15"
          aria-label="알림"
        >
          <Bell size={18} />
        </button>
      </div>

      <div className="mt-4 flex items-center gap-1.5 text-sm">
        <MapPin size={15} />
        <span className="font-medium">{locationLabel}</span>
        <button
          type="button"
          onClick={onRefresh}
          className="ml-1 inline-flex items-center gap-1 rounded-pill bg-white/15 px-2 py-0.5 text-xs"
          aria-label="위치 새로고침"
        >
          <RefreshCw size={12} />
          새로고침
        </button>
      </div>
    </header>
  )
}
