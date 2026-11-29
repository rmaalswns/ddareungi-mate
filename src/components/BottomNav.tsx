import { NavLink } from 'react-router-dom'
import { Home, Map, Bike, Trophy, User } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

// 하단 네비게이션 (기획서 4번): 홈 / 지도 / 라이딩 / 챌린지 / 마이
interface NavItem {
  to: string
  label: string
  icon: LucideIcon
}

const ITEMS: NavItem[] = [
  { to: '/', label: '홈', icon: Home },
  { to: '/map', label: '지도', icon: Map },
  { to: '/riding', label: '라이딩', icon: Bike },
  { to: '/challenge', label: '챌린지', icon: Trophy },
  { to: '/my', label: '마이', icon: User },
]

export function BottomNav() {
  return (
    <nav
      className="sticky bottom-0 z-40 border-t border-black/5 bg-white/95 backdrop-blur"
      aria-label="주요 메뉴"
    >
      <ul className="mx-auto flex max-w-app items-stretch justify-around px-2 py-1.5">
        {ITEMS.map(({ to, label, icon: Icon }) => (
          <li key={to} className="flex-1">
            <NavLink
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                [
                  'flex flex-col items-center gap-0.5 rounded-xl py-1.5 text-xs font-medium transition-colors',
                  isActive ? 'text-primary' : 'text-sub hover:text-ink',
                ].join(' ')
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    size={22}
                    strokeWidth={isActive ? 2.4 : 1.8}
                    aria-hidden
                  />
                  <span>{label}</span>
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
