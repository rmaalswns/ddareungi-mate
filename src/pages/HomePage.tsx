import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { Leaf, Bike as BikeIcon, Trophy } from 'lucide-react'
import { AppHeader } from '@/components/AppHeader'
import { WeatherCard } from '@/components/WeatherCard'
import { QuickMenu } from '@/components/QuickMenu'
import { StationCard } from '@/components/StationCard'
import { SectionHeader } from '@/components/SectionHeader'
import { DataSourceBadge } from '@/components/DataSourceBadge'
import { useStations } from '@/hooks/useStations'
import { rankForRental } from '@/lib/recommend'
import { DEMO_USER_LOCATION } from '@/data/demoStations'

export default function HomePage() {
  const navigate = useNavigate()
  const { stations, source, loading, fallbackReason, fetchedAt } = useStations()

  const ranked = useMemo(
    () => rankForRental(stations, DEMO_USER_LOCATION),
    [stations],
  )
  const topPick = ranked[0]
  const nearby = ranked.slice(0, 4)

  return (
    <div className="flex flex-1 flex-col">
      <AppHeader locationLabel="여의도 · 서울 영등포구" />

      <div className="flex flex-col gap-5 p-4">
        <WeatherCard />

        <section>
          <SectionHeader title="빠른 메뉴" />
          <QuickMenu />
        </section>

        {fallbackReason && (
          <p className="rounded-xl bg-warning/10 px-3 py-2 text-xs text-warning">
            {fallbackReason}
          </p>
        )}

        <section>
          <SectionHeader
            title="추천 대여소"
            action={<DataSourceBadge source={source} />}
          />
          {loading ? (
            <div className="card h-32 animate-pulse bg-white/60" aria-busy />
          ) : topPick ? (
            <StationCard
              station={topPick.station}
              distanceMeters={topPick.distance}
              score={topPick.score}
              reason={topPick.reason}
              onClick={() => navigate('/map')}
            />
          ) : (
            <p className="card text-sm text-sub">표시할 대여소가 없어요.</p>
          )}
        </section>

        <section>
          <SectionHeader
            title="주변 대여소"
            action={
              <button
                type="button"
                onClick={() => navigate('/map')}
                className="text-xs font-medium text-primary"
              >
                지도에서 보기
              </button>
            }
          />
          <div className="flex flex-col gap-2">
            {nearby.map((r) => (
              <StationCard
                key={r.station.stationId}
                station={r.station}
                distanceMeters={r.distance}
                onClick={() => navigate('/map')}
              />
            ))}
          </div>
        </section>

        <section>
          <SectionHeader title="나의 라이딩 요약" />
          <div className="grid grid-cols-3 gap-2">
            <SummaryTile icon={<BikeIcon size={18} />} label="이번 달" value="—" unit="회" />
            <SummaryTile icon={<Leaf size={18} />} label="탄소 절감" value="—" unit="kg" />
            <SummaryTile icon={<Trophy size={18} />} label="챌린지" value="—" unit="" />
          </div>
          <p className="mt-2 text-[11px] text-sub">
            라이딩 기록·챌린지·탄소 통계는 이후 단계에서 연결됩니다. (현재 미구현)
          </p>
        </section>

        {fetchedAt && (
          <p className="pb-2 text-center text-[11px] text-sub">
            데이터 기준: {new Date(fetchedAt).toLocaleTimeString('ko-KR')}
          </p>
        )}
      </div>
    </div>
  )
}

function SummaryTile({
  icon,
  label,
  value,
  unit,
}: {
  icon: React.ReactNode
  label: string
  value: string
  unit: string
}) {
  return (
    <div className="card items-start gap-1 px-3 py-3">
      <span className="text-primary">{icon}</span>
      <p className="mt-1 text-lg font-bold leading-none text-ink">
        {value}
        <span className="text-xs font-medium text-sub"> {unit}</span>
      </p>
      <p className="text-[11px] text-sub">{label}</p>
    </div>
  )
}
