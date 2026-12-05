// DDareungi Mate 공통 타입 정의

/** 대여소 실시간 정보 */
export interface Station {
  stationId: string // 대여소 번호 (예: "ST-001")
  name: string // 대여소 이름
  lat: number
  lng: number
  bikesAvailable: number // 대여 가능한 자전거 수
  totalRacks: number // 전체 거치대 수
  emptyRacks: number // 빈 거치대 수
  /** 데이터 출처: 실제 API vs 데모 */
  source: DataSource
}

/** 대여소 여유 상태 (기획서 5번) */
export type StationStatus = 'plenty' | 'normal' | 'low' | 'none'

/** 날씨 정보 (기획서 8번) */
export interface Weather {
  tempC: number
  feelsLikeC: number
  isRaining: boolean
  precipitationChance: number // 0~100
  windSpeedMs: number
  humidity: number // 0~100
  condition: WeatherCondition
  source: DataSource
  observedAt: string // ISO 시각
}

export type WeatherCondition =
  | 'clear'
  | 'cloudy'
  | 'rain'
  | 'snow'
  | 'wind'
  | 'hot'

/** 라이딩 적합도 (기획서 8번) */
export type RideSuitability =
  | 'great'
  | 'ok'
  | 'rain-caution'
  | 'wind-caution'
  | 'heat-caution'
  | 'not-recommended'

/** 라이딩 기록 (기획서 10번) */
export interface RideRecord {
  id: string
  date: string // ISO
  fromStation: string
  toStation: string
  distanceKm: number
  durationMin: number
  calories: number
}

/** 자전거 상태 신고 (기획서 9번) */
export interface BikeReport {
  id: string
  stationId: string
  bikeNo: string
  issue: BikeIssue
  detail: string
  photoDataUrl?: string
  createdAt: string
}

export type BikeIssue =
  | 'brake'
  | 'tire'
  | 'saddle'
  | 'chain'
  | 'pedal'
  | 'broken'
  | 'etc'

/** 데이터 출처 구분 (기획서 17번: 실제/데모 명확히 구분) */
export type DataSource = 'live' | 'demo'

/** 좌표 */
export interface Coords {
  lat: number
  lng: number
}

/** 챌린지 (기획서 11번) */
export interface Challenge {
  id: string
  kind: 'distance' | 'count' | 'explore'
  title: string
  target: number // 목표값 (km / 회 / 방문 대여소 수)
  unit: string // 표시 단위
}

/** 배지 (기획서 11번) */
export interface Badge {
  id: string
  label: string
  emoji: string
  /** 획득 조건 설명 */
  howto: string
}

/** 경로 추천 결과 (기획서 7번) */
export interface RouteOption {
  kind: 'shortest' | 'safe' | 'comfort'
  label: string
  distanceKm: number
  durationMin: number
  /** 경로 특성 설명 */
  features: string[]
  /** 데이터 기반 vs 추정 (기획서 7번: 둘을 구분) */
  basis: 'estimated'
}
