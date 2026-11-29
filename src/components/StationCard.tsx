import { Bike, ParkingSquare, MapPin } from 'lucide-react'
import type { Station } from '@/types'
import { getStationStatus, STATION_STATUS_META } from '@/lib/stationStatus'
import { formatDistance } from '@/lib/geo'

interface Props {
  station: Station
  distanceMeters?: number
  score?: number
  reason?: string
  onClick?: () => void
}

export function StationCard({ station, distanceMeters, score, reason, onClick }: Props) {
  const status = getStationStatus(station)
  const meta = STATION_STATUS_META[status]

  return (
    <button
      type="button"
      onClick={onClick}
      className="card w-full text-left transition-transform active:scale-[0.99]"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate font-semibold text-ink">{station.name}</p>
          <p className="mt-0.5 text-xs text-sub">
            {station.stationId}
            {distanceMeters != null && (
              <>
                {' · '}
                <MapPin size={12} className="inline -translate-y-px" />{' '}
                {formatDistance(distanceMeters)}
              </>
            )}
          </p>
        </div>
        <span className={`pill ${meta.bg} ${meta.text} shrink-0`}>
          <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
          {meta.label}
        </span>
      </div>

      <div className="mt-3 flex items-center gap-4 text-sm">
        <span className="inline-flex items-center gap-1 text-ink">
          <Bike size={16} className="text-primary" />
          자전거 <b className="font-semibold">{station.bikesAvailable}</b>
        </span>
        <span className="inline-flex items-center gap-1 text-ink">
          <ParkingSquare size={16} className="text-sub" />
          빈 거치대 <b className="font-semibold">{station.emptyRacks}</b>
        </span>
        <span className="ml-auto text-xs text-sub">/ {station.totalRacks}대</span>
      </div>

      {(score != null || reason) && (
        <div className="mt-3 rounded-xl bg-primary-light/70 px-3 py-2">
          {score != null && (
            <p className="text-sm font-semibold text-primary-dark">
              추천 점수 {score}점
            </p>
          )}
          {reason && <p className="mt-0.5 text-xs text-primary-dark/80">{reason}</p>}
        </div>
      )}
    </button>
  )
}
