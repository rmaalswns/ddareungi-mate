import { useEffect, useMemo, useRef } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import type { Station, Coords } from '@/types'
import { getStationStatus } from '@/lib/stationStatus'
import { distanceMeters } from '@/lib/geo'

interface Props {
  stations: Station[]
  center: Coords
  selectedId?: string
  onSelect: (s: Station) => void
}

// 상태별 마커 색 (SchematicMap과 동일한 의미)
const STATUS_COLOR: Record<string, string> = {
  plenty: '#16834A',
  normal: '#16834A',
  low: '#F0A33A',
  none: '#E65B5B',
}

// 실제 지도(Leaflet + OpenStreetMap). API 키 불필요.
// 대여소가 매우 많을 수 있어, 중심에서 가까운 순으로 상한을 둬 성능을 지킨다.
const MAX_MARKERS = 300

export function LeafletMap({ stations, center, selectedId, onSelect }: Props) {
  const mapEl = useRef<HTMLDivElement>(null)
  const mapRef = useRef<L.Map | null>(null)
  const layerRef = useRef<L.LayerGroup | null>(null)
  const userRef = useRef<L.CircleMarker | null>(null)
  const onSelectRef = useRef(onSelect)
  onSelectRef.current = onSelect

  // 중심에서 가까운 대여소만(상한) 렌더
  const visible = useMemo(() => {
    const withDist = stations.map((s) => ({ s, d: distanceMeters(center, s) }))
    withDist.sort((a, b) => a.d - b.d)
    return withDist.slice(0, MAX_MARKERS).map((x) => x.s)
  }, [stations, center])

  // 지도 1회 생성
  useEffect(() => {
    if (!mapEl.current || mapRef.current) return
    const map = L.map(mapEl.current, { zoomControl: true, attributionControl: true }).setView(
      [center.lat, center.lng],
      14,
    )
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap',
    }).addTo(map)
    layerRef.current = L.layerGroup().addTo(map)
    mapRef.current = map
    return () => {
      map.remove()
      mapRef.current = null
    }
    // center는 최초 1회만 사용
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // 현재 위치 마커 + center가 바뀌면(예: GPS 위치 도착) 지도도 그쪽으로 이동
  const prevCenterRef = useRef<Coords | null>(null)
  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    if (userRef.current) userRef.current.remove()
    userRef.current = L.circleMarker([center.lat, center.lng], {
      radius: 7,
      color: '#ffffff',
      weight: 2,
      fillColor: '#2563eb',
      fillOpacity: 1,
    })
      .addTo(map)
      .bindTooltip('현재 위치')

    // center가 의미 있게 바뀌면 지도 중심을 이동(최초 GPS 수신·재요청 반영)
    const prev = prevCenterRef.current
    const moved =
      !prev || distanceMeters(prev, center) > 50
    if (moved) map.setView([center.lat, center.lng], map.getZoom() || 14)
    prevCenterRef.current = center
  }, [center])

  // 대여소 마커 갱신
  useEffect(() => {
    const layer = layerRef.current
    if (!layer) return
    layer.clearLayers()
    visible.forEach((s) => {
      const status = getStationStatus(s)
      const selected = s.stationId === selectedId
      const marker = L.circleMarker([s.lat, s.lng], {
        radius: selected ? 10 : 7,
        color: '#ffffff',
        weight: selected ? 3 : 1.5,
        fillColor: STATUS_COLOR[status] ?? '#16834A',
        fillOpacity: 0.95,
      })
      marker.bindTooltip(`${s.name} · 자전거 ${s.bikesAvailable}`, { direction: 'top' })
      marker.on('click', () => onSelectRef.current(s))
      marker.addTo(layer)
    })
  }, [visible, selectedId])

  // 선택된 대여소로 지도 이동
  useEffect(() => {
    const map = mapRef.current
    if (!map || !selectedId) return
    const s = stations.find((x) => x.stationId === selectedId)
    if (s) map.panTo([s.lat, s.lng])
  }, [selectedId, stations])

  return <div ref={mapEl} className="h-full w-full rounded-card" aria-label="대여소 지도" />
}
