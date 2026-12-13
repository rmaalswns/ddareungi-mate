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
import { useLocalData } from '@/hooks/useLocalData'
import { rankForRental } from '@/lib/recommend'
import { getRides, getRideStats, RIDES_EVENT } from '@/lib/rides'
import { getLevelInfo } from '@/lib/challenges'
import { getCarbonStats } from '@/lib/carbon'
import { useUserLocation } from '@/hooks/useUserLocation'

export default function HomePage() {
  const navigate = useNavigate()
  const { stations, source, loading, fallbackReason, fetchedAt } = useStations()
  const [rides] = useLocalData(getRides, RIDES_EVENT)
  const location = useUserLocation()

  const ranked = useMemo(
    () => rankForRental(stations, location.coords),
    [stations, location.coords],
  )
  const topPick = ranked[0]
  const nearby = ranked.slice(0, 4)
  const rideStats = useMemo(() => getRideStats(rides), [rides])
  const carbon = useMemo(() => getCarbonStats(rides), [rides])
  const level = useMemo(() => getLevelInfo(rides), [rides])

  const locationLabel =
    location.source === 'gps'
      ? location.placeName
        ? `${location.placeName} · GPS`
        : '현재 위치 · GPS'
      : location.status === 'prompting'
        ? '위치 확인 중…'
        : '여의도 · 데모 위치'

  return (
    <div className="flex flex-1 flex-col">
      <AppHeader locationLabel={locationLabel} onRefresh={location.retry} />

      <div className="flex flex-col gap-5 p-4">
        <WeatherCard />

        {(location.status === 'denied' || location.status === 'unavailable') && (
          <button
            type="button"
            onClick={location.retry}
            className="rounded-xl bg-warning/10 px-3 py-2 text-left text-xs text-warning"
          >
            {location.error} 탭하면 현재 위치를 다시 요청합니다.
          </button>
        )}

        <section>
          <SectionHeader title="빠른 메뉴" />
          <QuickMenu />
        </section>

        {!loading && fallbackReason && (
          <p className="rounded-xl bg-warning/10 px-3 py-2 text-xs text-warning">
            {fallbackReason}
          </p>
        )}

        <section>
          <SectionHeader
            title="추천 대여소"
            action={<DataSourceBadge source={source} loading={loading} />}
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
            {loading
              ? Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="card h-20 animate-pulse bg-white/60" aria-busy />
                ))
              : nearby.map((r) => (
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
          <SectionHeader
            title="나의 라이딩 요약"
            action={
              <button type="button" onClick={() => navigate('/riding?tab=record')} className="text-xs font-medium text-primary">
                라이딩 기록
              </button>
            }
          />
          <div className="grid grid-cols-3 gap-2">
            <SummaryTile icon={<BikeIcon size={18} />} label="누적 횟수" value={`${rideStats.count}`} unit="회" />
            <SummaryTile icon={<Leaf size={18} />} label="탄소 절감" value={`${carbon.savedKg}`} unit="kg" />
            <SummaryTile icon={<Trophy size={18} />} label="레벨" value={`${level.level}`} unit="" />
          </div>
          <p className="mt-2 text-[11px] text-sub">
            라이딩 기록을 추가하면 챌린지·탄소 통계가 함께 갱신됩니다.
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
