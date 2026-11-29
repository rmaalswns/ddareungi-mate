import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Search, X, MapPinned } from 'lucide-react'
import { useStations } from '@/hooks/useStations'
import { searchStations } from '@/lib/search'
import { rankForRental, rankForReturn } from '@/lib/recommend'
import { DEMO_USER_LOCATION } from '@/data/demoStations'
import { hasMapApiKey } from '@/lib/api/config'
import { SchematicMap } from '@/components/SchematicMap'
import { StationCard } from '@/components/StationCard'
import { StationDetailSheet } from '@/components/StationDetailSheet'
import { DataSourceBadge } from '@/components/DataSourceBadge'
import type { Station } from '@/types'

type Mode = 'rent' | 'return'

export default function MapPage() {
  const [params, setParams] = useSearchParams()
  const mode: Mode = params.get('mode') === 'return' ? 'return' : 'rent'
  const { stations, source, loading } = useStations()
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState<Station | null>(null)

  const origin = DEMO_USER_LOCATION // 데모 기준 위치(실제 위치 연동은 이후 단계)

  const filtered = useMemo(() => searchStations(stations, query), [stations, query])

  const ranked = useMemo(() => {
    return mode === 'rent'
      ? rankForRental(filtered, origin)
      : rankForReturn(filtered, origin)
  }, [filtered, mode, origin])

  const distById = useMemo(() => {
    const m = new Map<string, number>()
    ranked.forEach((r) => m.set(r.station.stationId, r.distance))
    return m
  }, [ranked])

  function setMode(next: Mode) {
    const p = new URLSearchParams(params)
    p.set('mode', next)
    setParams(p, { replace: true })
  }

  return (
    <div className="flex flex-1 flex-col">
      {/* 상단: 모드 전환 + 검색 */}
      <div className="sticky top-0 z-30 border-b border-black/5 bg-bg/95 px-4 py-3 backdrop-blur">
        <div className="mb-3 flex rounded-pill bg-primary-light p-1">
          <ModeTab active={mode === 'rent'} onClick={() => setMode('rent')} label="빌리기 좋은 곳" />
          <ModeTab active={mode === 'return'} onClick={() => setMode('return')} label="반납하기 좋은 곳" />
        </div>
        <div className="flex items-center gap-2 rounded-pill bg-white px-3 py-2 shadow-card">
          <Search size={16} className="text-sub" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="대여소 이름 또는 번호 검색"
            className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-sub"
            aria-label="대여소 검색"
          />
          {query && (
            <button type="button" onClick={() => setQuery('')} aria-label="검색어 지우기">
              <X size={16} className="text-sub" />
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-4 p-4">
        {/* 지도 영역 */}
        <div className="relative h-64">
          {!hasMapApiKey() && (
            <span className="pill absolute right-2 top-2 z-30 bg-white/90 text-sub shadow">
              <MapPinned size={12} /> 개략도 (지도 API 미연결)
            </span>
          )}
          <SchematicMap
            stations={filtered}
            center={origin}
            selectedId={selected?.stationId}
            onSelect={setSelected}
          />
        </div>

        {/* 목록 */}
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-ink">
            {mode === 'rent' ? '빌리기 좋은 대여소' : '반납하기 좋은 대여소'}
          </h2>
          <DataSourceBadge source={source} />
        </div>

        {loading ? (
          <div className="card h-24 animate-pulse bg-white/60" aria-busy />
        ) : ranked.length === 0 ? (
          <p className="card text-sm text-sub">
            {query
              ? `‘${query}’에 해당하는 대여소를 찾지 못했어요. 다른 이름이나 번호로 검색해 보세요.`
              : '표시할 대여소가 없어요.'}
          </p>
        ) : (
          <div className="flex flex-col gap-2">
            {ranked.map((r) => (
              <StationCard
                key={r.station.stationId}
                station={r.station}
                distanceMeters={r.distance}
                score={r.score}
                reason={r.reason}
                onClick={() => setSelected(r.station)}
              />
            ))}
          </div>
        )}
      </div>

      {selected && (
        <StationDetailSheet
          station={selected}
          distanceMeters={distById.get(selected.stationId)}
          onClose={() => setSelected(null)}
          onDirections={() => {
            // 길찾기: 이후 단계에서 경로 추천(3단계)과 연결. 지금은 지도 앱 좌표 안내.
            window.open(
              `https://map.kakao.com/link/to/${encodeURIComponent(selected.name)},${selected.lat},${selected.lng}`,
              '_blank',
              'noopener',
            )
          }}
        />
      )}
    </div>
  )
}

function ModeTab({ active, onClick, label }: { active: boolean; onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={[
        'flex-1 rounded-pill py-2 text-sm font-semibold transition-colors',
        active ? 'bg-white text-primary shadow-card' : 'text-primary-dark/70',
      ].join(' ')}
      aria-pressed={active}
    >
      {label}
    </button>
  )
}
