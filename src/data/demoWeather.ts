import type { Weather } from '@/types'

// 데모 날씨 데이터 (기획서 8번: 실제 API 미연결 시 사용, source='demo')
export const DEMO_WEATHER: Weather = {
  tempC: 21,
  feelsLikeC: 20,
  isRaining: false,
  precipitationChance: 10,
  windSpeedMs: 2.4,
  humidity: 48,
  condition: 'clear',
  source: 'demo',
  observedAt: new Date().toISOString(),
}
