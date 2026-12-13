import { useMemo } from 'react'
import { Leaf, Trees } from 'lucide-react'
import { Segmented } from '@/components/Segmented'
import { BarChart } from '@/components/BarChart'
import { SectionHeader } from '@/components/SectionHeader'
import { useLocalData } from '@/hooks/useLocalData'
import { getRides, RIDES_EVENT } from '@/lib/rides'
import {
  getChallengeProgress,
  getEarnedBadges,
  getLevelInfo,
  BADGES,
} from '@/lib/challenges'
import { getCarbonStats, getMonthlyCarbon, CO2_PER_KM } from '@/lib/carbon'
import { useState } from 'react'

type Tab = 'challenge' | 'carbon'

export default function ChallengePage() {
  const [rides] = useLocalData(getRides, RIDES_EVENT)
  const [tab, setTab] = useState<Tab>('challenge')

  return (
    <div className="flex flex-1 flex-col p-4">
      <h1 className="mb-3 text-xl font-bold text-ink">챌린지</h1>
      <Segmented
        value={tab}
        options={[
          { value: 'challenge', label: '챌린지·배지' },
          { value: 'carbon', label: '탄소 절감' },
        ]}
        onChange={setTab}
      />
      <div className="mt-4">
        {tab === 'challenge' ? <ChallengeTab rides={rides} /> : <CarbonTab rides={rides} />}
      </div>
    </div>
  )
}

function ChallengeTab({ rides }: { rides: ReturnType<typeof getRides> }) {
  const level = useMemo(() => getLevelInfo(rides), [rides])
  const progress = useMemo(() => getChallengeProgress(rides), [rides])
  const earned = useMemo(() => getEarnedBadges(rides), [rides])

  return (
    <div className="flex flex-col gap-4">
      {/* 레벨/경험치 */}
      <div className="card">
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold text-ink">레벨 {level.level}</span>
          <span className="text-xs text-sub">{level.xp} XP</span>
        </div>
        <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-primary-light">
          <div className="h-full rounded-full bg-primary" style={{ width: `${(level.intoLevel / level.nextLevelXp) * 100}%` }} />
        </div>
        <p className="mt-1 text-[11px] text-sub">다음 레벨까지 {level.nextLevelXp - level.intoLevel} XP</p>
      </div>

      {rides.length === 0 && (
        <p className="rounded-xl bg-warning/10 px-3 py-2 text-xs text-warning">
          아직 라이딩 기록이 없어요. 라이딩 탭에서 라이딩을 측정하거나 기록을 추가하면 챌린지·배지가 채워집니다.
        </p>
      )}

      <div>
        <SectionHeader title="진행 중인 챌린지" />
        <div className="flex flex-col gap-2">
          {progress.map((p) => (
            <div key={p.challenge.id} className="card">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-ink">{p.challenge.title}</span>
                <span className={`text-xs ${p.done ? 'font-semibold text-primary' : 'text-sub'}`}>
                  {p.done ? '달성 ✓' : `${round1(p.current)}/${p.challenge.target}${p.challenge.unit}`}
                </span>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-primary-light">
                <div className="h-full rounded-full bg-primary" style={{ width: `${p.ratio * 100}%` }} />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div>
        <SectionHeader title="배지" />
        <div className="grid grid-cols-3 gap-2">
          {BADGES.map((b) => {
            const got = earned.has(b.id)
            return (
              <div key={b.id} className={`card items-center text-center ${got ? '' : 'opacity-45'}`}>
                <span className="text-2xl">{b.emoji}</span>
                <p className="mt-1 text-xs font-semibold text-ink">{b.label}</p>
                <p className="text-[10px] text-sub">{got ? '획득' : b.howto}</p>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

function CarbonTab({ rides }: { rides: ReturnType<typeof getRides> }) {
  const stats = useMemo(() => getCarbonStats(rides), [rides])
  const monthly = useMemo(() => getMonthlyCarbon(rides).map((m) => ({ label: m.label, value: m.kg })), [rides])

  return (
    <div className="flex flex-col gap-4">
      <div className="card items-center text-center">
        <Leaf size={30} className="mx-auto text-primary" />
        <p className="mt-2 text-3xl font-bold text-ink">{stats.savedKg} <span className="text-base font-medium text-sub">kg</span></p>
        <p className="text-xs text-sub">누적 예상 탄소 절감량</p>
      </div>

      <div className="grid grid-cols-3 gap-2 text-center">
        <Mini label="누적 거리" value={`${stats.totalKm}`} unit="km" />
        <Mini label="자동차 대체" value={`${stats.carTripsReplaced}`} unit="회" />
        <Mini label="나무 환산" value={`${stats.treeEquivalent}`} unit="그루" icon={<Trees size={14} className="text-primary" />} />
      </div>

      <div className="card">
        <SectionHeader title="월별 탄소 절감 (kg)" />
        <BarChart data={monthly} unit="" />
      </div>

      <p className="rounded-xl bg-primary-light/60 px-3 py-2 text-[11px] text-primary-dark">
        계산 기준(추정): 승용차 대신 자전거 이용 시 약 {CO2_PER_KM} kg CO₂/km 절감, 나무 1그루 연간 흡수 약 6.6kg 가정.
        실제 값과 다를 수 있는 추정치입니다.
      </p>
    </div>
  )
}

function Mini({ label, value, unit, icon }: { label: string; value: string; unit: string; icon?: React.ReactNode }) {
  return (
    <div className="card px-2 py-3">
      {icon && <div className="flex justify-center">{icon}</div>}
      <p className="text-lg font-bold leading-none text-ink">{value}<span className="text-xs font-medium text-sub"> {unit}</span></p>
      <p className="mt-1 text-[11px] text-sub">{label}</p>
    </div>
  )
}

function round1(n: number): number {
  return Math.round(n * 10) / 10
}
