import { useNavigate } from 'react-router-dom'
import { Bike, ParkingSquare, Route, AlertTriangle } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

// 홈 빠른 메뉴 (기획서 15번) — 각 버튼은 실제 라우트로 연결
interface QuickItem {
  label: string
  icon: LucideIcon
  to: string
}

const ITEMS: QuickItem[] = [
  { label: '자전거 빌리기', icon: Bike, to: '/map?mode=rent' },
  { label: '반납 장소 찾기', icon: ParkingSquare, to: '/map?mode=return' },
  { label: '안전 경로', icon: Route, to: '/riding?tab=route' },
  { label: '자전거 신고', icon: AlertTriangle, to: '/riding?tab=report' },
]

export function QuickMenu() {
  const navigate = useNavigate()
  return (
    <div className="grid grid-cols-4 gap-2">
      {ITEMS.map(({ label, icon: Icon, to }) => (
        <button
          key={label}
          type="button"
          onClick={() => navigate(to)}
          className="card flex flex-col items-center gap-1.5 px-1 py-3 transition-transform active:scale-95"
        >
          <span className="grid h-10 w-10 place-items-center rounded-full bg-primary-light">
            <Icon size={20} className="text-primary" />
          </span>
          <span className="text-center text-[11px] font-medium leading-tight text-ink">
            {label}
          </span>
        </button>
      ))}
    </div>
  )
}
