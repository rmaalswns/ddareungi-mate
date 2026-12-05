import type { Weather } from '@/types'
import { DEMO_WEATHER } from '@/data/demoWeather'
import { getWeatherUrlReady } from '../amplifyClient'

// 날씨 데이터 (기획서 8번)
// Amplify 날씨 프록시(Function URL)가 있으면 실제 날씨, 없거나 실패 시 데모 폴백.
export interface WeatherFetchResult {
  weather: Weather
  source: 'live' | 'demo'
  fallbackReason?: string
}

interface ProxyResponse {
  weather: Weather
  source: 'live'
}

export async function fetchWeather(): Promise<WeatherFetchResult> {
  const url = await getWeatherUrlReady()
  if (url) {
    try {
      const res = await fetch(url)
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const data = (await res.json()) as ProxyResponse
      if (data.weather) {
        return { weather: { ...data.weather, source: 'live' }, source: 'live' }
      }
      throw new Error('빈 응답')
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

  return {
    weather: { ...DEMO_WEATHER, observedAt: new Date().toISOString() },
    source: 'demo',
    fallbackReason: '날씨 API가 설정되지 않아 데모 날씨를 표시합니다.',
  }
}
