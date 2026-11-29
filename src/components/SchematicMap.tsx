import { useMemo } from 'react'
import { Bike } from 'lucide-react'
import type { Station, Coords } from '@/types'
import { getStationStatus, STATION_STATUS_META } from '@/lib/stationStatus'

interface Props {
  stations: Station[]
  center: Coords
  selectedId?: string
  onSelect: (s: Station) => void
}

// 지도 API 키가 없을 때 쓰는 대체 시각화 (기획서 16번, 17번)
// 실제 지도 타일 대신 위경도를 상대 좌표로 투영해 마커를 배치한다.
export function SchematicMap({ stations, center, selectedId, onSelect }: Props) {
  const points = useMemo(() => {
    if (stations.length === 0) return []
    const lats = stations.map((s) => s.lat).concat(center.lat)
    const lngs = stations.map((s) => s.lng).concat(center.lng)
    const minLat = Math.min(...lats)
    const maxLat = Math.max(...lats)
    const minLng = Math.min(...lngs)
    const maxLng = Math.max(...lngs)
    const padLat = (maxLat - minLat) * 0.15 || 0.002
    const padLng = (maxLng - minLng) * 0.15 || 0.002
    const spanLat = maxLat - minLat + padLat * 2
    const spanLng = maxLng - minLng + padLng * 2
    const project = (lat: number, lng: number) => ({
      // 위도가 클수록 위쪽(=top 작게)
      top: ((maxLat + padLat - lat) / spanLat) * 100,
      left: ((lng - (minLng - padLng)) / spanLng) * 100,
    })
    return stations.map((s) => ({ station: s, pos: project(s.lat, s.lng) }))
  }, [stations, center])

  const centerPos = useMemo(() => {
    if (stations.length === 0) return { top: 50, left: 50 }
    const lats = stations.map((s) => s.lat).concat(center.lat)
    const lngs = stations.map((s) => s.lng).concat(center.lng)
    const minLat = Math.min(...lats)
    const maxLat = Math.max(...lats)
    const minLng = Math.min(...lngs)
    const maxLng = Math.max(...lngs)
    const padLat = (maxLat - minLat) * 0.15 || 0.002
    const padLng = (maxLng - minLng) * 0.15 || 0.002
    const spanLat = maxLat - minLat + padLat * 2
    const spanLng = maxLng - minLng + padLng * 2
    return {
      top: ((maxLat + padLat - center.lat) / spanLat) * 100,
      left: ((center.lng - (minLng - padLng)) / spanLng) * 100,
    }
  }, [stations, center])

  return (
    <div
      className="relative h-full w-full overflow-hidden rounded-card bg-primary-light/40"
      style={{
        backgroundImage:
          'linear-gradient(rgba(22,131,74,0.08) 1px, transparent 1px), linear-gradient(90deg, rgba(22,131,74,0.08) 1px, transparent 1px)',
        backgroundSize: '28px 28px',
      }}
      aria-label="대여소 위치 개략도 (지도 API 미연결 시 대체 화면)"
    >
      {/* 현재 위치 */}
      <div
        className="absolute z-10 -translate-x-1/2 -translate-y-1/2"
        style={{ top: `${centerPos.top}%`, left: `${centerPos.left}%` }}
      >
        <span className="block h-3.5 w-3.5 rounded-full border-2 border-white bg-blue-500 shadow" />
        <span className="absolute left-1/2 top-1/2 -z-10 h-7 w-7 -translate-x-1/2 -translate-y-1/2 animate-ping rounded-full bg-blue-500/30" />
      </div>

      {points.map(({ station, pos }) => {
        const meta = STATION_STATUS_META[getStationStatus(station)]
        const selected = station.stationId === selectedId
        return (
          <button
            key={station.stationId}
            type="button"
            onClick={() => onSelect(station)}
            className="absolute -translate-x-1/2 -translate-y-1/2 transition-transform active:scale-90"
            style={{ top: `${pos.top}%`, left: `${pos.left}%`, zIndex: selected ? 20 : 5 }}
            aria-label={`${station.name} 대여소, 자전거 ${station.bikesAvailable}대`}
          >
            <span
              className={[
                'grid h-8 w-8 place-items-center rounded-full border-2 border-white shadow',
                meta.dot,
                selected ? 'ring-4 ring-primary/30' : '',
              ].join(' ')}
            >
              <Bike size={15} className="text-white" />
            </span>
            <span className="mt-0.5 block rounded bg-white/90 px-1 text-center text-[10px] font-bold text-ink shadow">
              {station.bikesAvailable}
            </span>
          </button>
        )
      })}
    </div>
  )
}
