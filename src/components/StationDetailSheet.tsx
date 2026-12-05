import { Bike, ParkingSquare, MapPin, Star, Navigation, X, AlertTriangle } from 'lucide-react'
import type { Station } from '@/types'
import { getStationStatus, STATION_STATUS_META } from '@/lib/stationStatus'
import { formatDistance } from '@/lib/geo'
import { useFavorites } from '@/hooks/useFavorites'
import { getReportsByStation, REPORTS_EVENT, ISSUE_LABELS } from '@/lib/reports'
import { useLocalData } from '@/hooks/useLocalData'
import { useCallback } from 'react'

interface Props {
  station: Station
  distanceMeters?: number
  onClose: () => void
  onDirections?: (s: Station) => void
}

// 대여소 상세 바텀시트 (기획서 16번): 이름·거리·자전거·거치대·즐겨찾기·길찾기
export function StationDetailSheet({ station, distanceMeters, onClose, onDirections }: Props) {
  const { isFavorite, toggle } = useFavorites()
  const status = getStationStatus(station)
  const meta = STATION_STATUS_META[status]
  const fav = isFavorite(station.stationId)
  const getReports = useCallback(() => getReportsByStation(station.stationId), [station.stationId])
  const [reports] = useLocalData(getReports, REPORTS_EVENT)

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center" role="dialog" aria-modal="true">
      <button
        type="button"
        className="absolute inset-0 bg-black/30"
        aria-label="닫기"
        onClick={onClose}
      />
      <div className="relative z-10 w-full max-w-app rounded-t-3xl bg-white p-5 pb-7 shadow-float">
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-black/10" />
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 grid h-8 w-8 place-items-center rounded-full bg-bg text-sub"
          aria-label="닫기"
        >
          <X size={16} />
        </button>

        <div className="flex items-start justify-between gap-2 pr-8">
          <div>
            <h2 className="text-lg font-bold text-ink">{station.name}</h2>
            <p className="mt-0.5 text-xs text-sub">
              {station.stationId}
              {distanceMeters != null && (
                <>
                  {' · '}
                  <MapPin size={12} className="inline -translate-y-px" /> {formatDistance(distanceMeters)}
                </>
              )}
            </p>
          </div>
          <span className={`pill ${meta.bg} ${meta.text} shrink-0`}>
            <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
            {meta.label}
          </span>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2 text-center">
          <Stat icon={<Bike size={18} className="text-primary" />} label="대여 가능" value={station.bikesAvailable} />
          <Stat icon={<ParkingSquare size={18} className="text-sub" />} label="빈 거치대" value={station.emptyRacks} />
          <Stat icon={<ParkingSquare size={18} className="text-ink" />} label="전체 거치대" value={station.totalRacks} />
        </div>

        {reports.length > 0 && (
          <div className="mt-4 rounded-xl bg-warning/10 px-3 py-2">
            <p className="flex items-center gap-1 text-sm font-semibold text-warning">
              <AlertTriangle size={14} /> 이 대여소에 신고된 자전거가 있어요 ({reports.length})
            </p>
            <ul className="mt-1 space-y-0.5">
              {reports.slice(0, 3).map((r) => (
                <li key={r.id} className="text-xs text-warning/90">
                  · {ISSUE_LABELS[r.issue]} (자전거 {r.bikeNo})
                </li>
              ))}
            </ul>
            <p className="mt-1 text-[10px] text-warning/70">앱 자체 신고 데이터</p>
          </div>
        )}

        <div className="mt-5 flex gap-2">
          <button
            type="button"
            onClick={() => toggle(station.stationId)}
            aria-pressed={fav}
            className={[
              'flex flex-1 items-center justify-center gap-1.5 rounded-pill py-3 text-sm font-semibold transition-colors',
              fav ? 'bg-primary-light text-primary-dark' : 'border border-black/10 text-ink',
            ].join(' ')}
          >
            <Star size={16} fill={fav ? 'currentColor' : 'none'} />
            {fav ? '즐겨찾기 됨' : '즐겨찾기'}
          </button>
          <button
            type="button"
            onClick={() => onDirections?.(station)}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-pill bg-primary py-3 text-sm font-semibold text-white"
          >
            <Navigation size={16} />
            길찾기
          </button>
        </div>
      </div>
    </div>
  )
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: number }) {
  return (
    <div className="rounded-xl bg-bg px-2 py-3">
      <div className="flex justify-center">{icon}</div>
      <p className="mt-1 text-lg font-bold leading-none text-ink">{value}</p>
      <p className="mt-0.5 text-[11px] text-sub">{label}</p>
    </div>
  )
}
