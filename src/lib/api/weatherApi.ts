import type { Weather } from '@/types'
import { DEMO_WEATHER } from '@/data/demoWeather'
import { API_CONFIG, hasLiveWeatherSource } from './config'

export interface WeatherFetchResult {
  weather: Weather
  source: 'live' | 'demo'
  fallbackReason?: string
}

export async function fetchWeather(): Promise<WeatherFetchResult> {
  if (!hasLiveWeatherSource()) {
    return {
      weather: { ...DEMO_WEATHER, observedAt: new Date().toISOString() },
      source: 'demo',
      fallbackReason: '날씨 API 키가 없어 데모 날씨를 표시합니다.',
    }
  }
  try {
    const res = await fetch(`${API_CONFIG.awsApiBaseUrl ?? ''}/weather`)
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const data = (await res.json()) as Weather
    return { weather: { ...data, source: 'live' }, source: 'live' }
  } catch (err) {
    return {
      weather: { ...DEMO_WEATHER, observedAt: new Date().toISOString() },
      source: 'demo',
      fallbackReason: `날씨를 불러오지 못해 데모로 전환했습니다. (${
        err instanceof Error ? err.message : '오류'
      })`,
    }
  }
}
