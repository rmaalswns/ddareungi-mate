import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Star, Bike, Leaf, Award, Trash2, Bell, Pencil, LogIn, LogOut } from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { signOutUser } from '@/lib/auth'
import { AuthModal } from '@/components/AuthModal'
import { syncRides } from '@/lib/rides'
import { syncFavorites } from '@/lib/favorites'
import { SectionHeader } from '@/components/SectionHeader'
import { StationCard } from '@/components/StationCard'
import { useLocalData } from '@/hooks/useLocalData'
import { useStations } from '@/hooks/useStations'
import { useFavorites } from '@/hooks/useFavorites'
import { getRides, getRideStats, RIDES_EVENT } from '@/lib/rides'
import { getLevelInfo, getEarnedBadges, BADGES } from '@/lib/challenges'
import { getCarbonStats } from '@/lib/carbon'
import { getSettings, saveSettings, clearAllData, SETTINGS_EVENT } from '@/lib/settings'
import { distanceMeters } from '@/lib/geo'
import { useUserLocation } from '@/hooks/useUserLocation'

export default function MyPage() {
  const navigate = useNavigate()
  const { stations } = useStations()
  const { favorites } = useFavorites()
  const location = useUserLocation()
  const { user, isLoggedIn } = useAuth()
  const [authOpen, setAuthOpen] = useState(false)

  async function handleLogout() {
    await signOutUser()
    // 로그아웃되면 다시 기기(공개) 기준으로 동기화
    await Promise.allSettled([syncRides(), syncFavorites()])
  }
  const [rides] = useLocalData(getRides, RIDES_EVENT)
  const [settings] = useLocalData(getSettings, SETTINGS_EVENT)

  const stats = useMemo(() => getRideStats(rides), [rides])
  const level = useMemo(() => getLevelInfo(rides), [rides])
  const carbon = useMemo(() => getCarbonStats(rides), [rides])
  const earned = useMemo(() => getEarnedBadges(rides), [rides])

  const favStations = stations.filter((s) => favorites.includes(s.stationId))
  const recent = rides.slice(0, 3)

  return (
    <div className="flex flex-1 flex-col p-4">
      {/* 프로필 */}
      <div className="card">
        <div className="flex items-center gap-3">
          <span className="grid h-12 w-12 place-items-center rounded-full bg-primary text-xl text-white">
            {settings.nickname.slice(0, 1)}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate font-bold text-ink">{settings.nickname}</p>
            <p className="truncate text-xs text-sub">
              {isLoggedIn ? user?.email : `레벨 ${level.level} · ${level.xp} XP`}
            </p>
          </div>
          <EditNickname />
        </div>

        {/* 로그인 상태 / 버튼 (선택형 로그인) */}
        <div className="mt-3 flex items-center justify-between rounded-xl bg-bg px-3 py-2">
          <span className="text-xs text-sub">
            {isLoggedIn ? '로그인됨 · 기록이 계정에 저장됩니다' : '로그인하면 다른 기기에서도 기록이 이어집니다'}
          </span>
          {isLoggedIn ? (
            <button type="button" onClick={() => void handleLogout()} className="inline-flex items-center gap-1 text-xs font-semibold text-danger">
              <LogOut size={13} /> 로그아웃
            </button>
          ) : (
            <button type="button" onClick={() => setAuthOpen(true)} className="inline-flex items-center gap-1 text-xs font-semibold text-primary">
              <LogIn size={13} /> 로그인 / 가입
            </button>
          )}
        </div>
        <div className="mt-4 grid grid-cols-4 gap-2 text-center">
          <Mini icon={<Bike size={15} className="text-primary" />} value={`${stats.count}`} label="횟수" />
          <Mini icon={<Bike size={15} className="text-primary" />} value={`${stats.totalKm}`} label="km" />
          <Mini icon={<Leaf size={15} className="text-primary" />} value={`${carbon.savedKg}`} label="kg CO₂" />
          <Mini icon={<Star size={15} className="text-primary" />} value={`${favorites.length}`} label="즐겨찾기" />
        </div>
      </div>

      {/* 배지 */}
      <div className="mt-5">
        <SectionHeader title="획득 배지" action={<span className="text-xs text-sub">{earned.size}/{BADGES.length}</span>} />
        <div className="flex gap-2 overflow-x-auto no-scrollbar">
          {BADGES.filter((b) => earned.has(b.id)).length === 0 ? (
            <p className="card text-sm text-sub">아직 획득한 배지가 없어요.</p>
          ) : (
            BADGES.filter((b) => earned.has(b.id)).map((b) => (
              <div key={b.id} className="card shrink-0 items-center px-4 text-center">
                <span className="text-2xl">{b.emoji}</span>
                <p className="mt-1 text-[11px] font-semibold text-ink">{b.label}</p>
              </div>
            ))
          )}
        </div>
      </div>

      {/* 즐겨찾기 */}
      <div className="mt-5">
        <SectionHeader title={`즐겨찾기 대여소 (${favStations.length})`} action={<button type="button" className="text-xs font-medium text-primary" onClick={() => navigate('/map')}>지도</button>} />
        {favStations.length === 0 ? (
          <p className="card text-sm text-sub">즐겨찾기한 대여소가 없어요. 지도에서 ★로 추가해 보세요.</p>
        ) : (
          <div className="flex flex-col gap-2">
            {favStations.map((s) => (
              <StationCard key={s.stationId} station={s} distanceMeters={distanceMeters(location.coords, s)} onClick={() => navigate('/map')} />
            ))}
          </div>
        )}
      </div>

      {/* 최근 라이딩 */}
      <div className="mt-5">
        <SectionHeader title="최근 라이딩" action={<button type="button" className="text-xs font-medium text-primary" onClick={() => navigate('/riding?tab=record')}>전체</button>} />
        {recent.length === 0 ? (
          <p className="card text-sm text-sub">기록이 없어요. 라이딩 탭에서 추가할 수 있어요.</p>
        ) : (
          <div className="flex flex-col gap-2">
            {recent.map((r) => (
              <div key={r.id} className="card">
                <p className="text-sm font-semibold text-ink">{r.fromStation || '출발'} → {r.toStation || '도착'}</p>
                <p className="mt-0.5 text-xs text-sub">{new Date(r.date).toLocaleDateString('ko-KR')} · {r.distanceKm}km · {r.durationMin}분</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 설정 */}
      <div className="mt-5">
        <SectionHeader title="설정" />
        <div className="card flex flex-col gap-1">
          <button type="button" onClick={() => saveSettings({ notifications: !settings.notifications })} className="flex items-center justify-between py-2 text-sm">
            <span className="flex items-center gap-2 text-ink"><Bell size={15} /> 알림</span>
            <span className={`pill ${settings.notifications ? 'bg-primary-light text-primary' : 'bg-black/5 text-sub'}`}>{settings.notifications ? '켜짐' : '꺼짐'}</span>
          </button>
          <ClearData />
          <div className="py-2 text-xs text-sub">
            <Award size={13} className="mr-1 inline" />
            {isLoggedIn
              ? 'DDareungi Mate · 로그인됨 · 데이터가 계정에 저장됩니다'
              : 'DDareungi Mate · 로그인은 선택 · 데이터는 이 기기에 저장'}
          </div>
        </div>
      </div>

      {authOpen && (
        <AuthModal
          onClose={() => setAuthOpen(false)}
          onLoggedIn={() => { /* useAuth가 auth-changed로 자동 갱신 */ }}
        />
      )}
    </div>
  )
}

function EditNickname() {
  const [settings] = useLocalData(getSettings, SETTINGS_EVENT)
  const [editing, setEditing] = useState(false)
  const [val, setVal] = useState(settings.nickname)
  if (!editing) {
    return (
      <button type="button" onClick={() => { setVal(settings.nickname); setEditing(true) }} aria-label="닉네임 수정" className="text-sub">
        <Pencil size={16} />
      </button>
    )
  }
  return (
    <form
      onSubmit={(e) => { e.preventDefault(); const v = val.trim(); if (v) saveSettings({ nickname: v }); setEditing(false) }}
      className="flex items-center gap-1"
    >
      <input value={val} onChange={(e) => setVal(e.target.value)} maxLength={20} className="input w-24 py-1" autoFocus />
      <button type="submit" className="rounded-pill bg-primary px-3 py-1 text-xs font-semibold text-white">저장</button>
    </form>
  )
}

function ClearData() {
  const [confirm, setConfirm] = useState(false)
  if (!confirm) {
    return (
      <button type="button" onClick={() => setConfirm(true)} className="flex items-center gap-2 py-2 text-sm text-danger">
        <Trash2 size={15} /> 데이터 초기화
      </button>
    )
  }
  return (
    <div className="flex items-center justify-between py-2 text-sm">
      <span className="text-danger">정말 모두 지울까요?</span>
      <span className="flex gap-2">
        <button type="button" onClick={() => { clearAllData(); setConfirm(false) }} className="rounded-pill bg-danger px-3 py-1 text-xs font-semibold text-white">초기화</button>
        <button type="button" onClick={() => setConfirm(false)} className="rounded-pill bg-black/5 px-3 py-1 text-xs text-sub">취소</button>
      </span>
    </div>
  )
}

function Mini({ icon, value, label }: { icon: React.ReactNode; value: string; label: string }) {
  return (
    <div className="rounded-xl bg-bg px-1 py-2">
      <div className="flex justify-center">{icon}</div>
      <p className="mt-1 text-sm font-bold leading-none text-ink">{value}</p>
      <p className="mt-0.5 text-[10px] text-sub">{label}</p>
    </div>
  )
}
