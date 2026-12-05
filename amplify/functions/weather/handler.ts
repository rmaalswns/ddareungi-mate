import type { Handler } from 'aws-lambda'

// OpenWeatherMap 현재 날씨를 받아 앱의 Weather 형태로 정규화해 돌려주는 프록시.
// CORS 헤더는 Function URL cors 설정이 붙이므로 여기서 추가하지 않는다(중복 방지).
// 서울 중심 좌표 기본값, 쿼리로 lat/lon 지정 가능.

const SEOUL = { lat: 37.5665, lon: 126.978 }

interface OwmResponse {
  main?: { temp?: number; feels_like?: number; humidity?: number }
  wind?: { speed?: number }
  weather?: { main?: string; id?: number }[]
  rain?: Record<string, number>
  dt?: number
}

// OpenWeatherMap 상태 → 앱 WeatherCondition
function mapCondition(owm?: string, isRain?: boolean): string {
  if (isRain) return 'rain'
  switch ((owm ?? '').toLowerCase()) {
    case 'clear':
      return 'clear'
    case 'clouds':
      return 'cloudy'
    case 'rain':
    case 'drizzle':
    case 'thunderstorm':
      return 'rain'
    case 'snow':
      return 'snow'
    default:
      return 'cloudy'
  }
}

export const handler: Handler = async (event: {
  queryStringParameters?: Record<string, string | undefined>
  requestContext?: { http?: { method?: string } }
}) => {
  const json = (status: number, body: unknown) => ({
    statusCode: status,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })

  if (event?.requestContext?.http?.method === 'OPTIONS') return json(204, {})

  const key = process.env.WEATHER_API_KEY
  if (!key) return json(500, { error: 'WEATHER_API_KEY not set' })

  const lat = Number(event.queryStringParameters?.lat ?? SEOUL.lat)
  const lon = Number(event.queryStringParameters?.lon ?? SEOUL.lon)

  try {
    const url = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${key}&units=metric&lang=kr`
    const res = await fetch(url)
    if (!res.ok) {
      const text = await res.text()
      throw new Error(`OWM HTTP ${res.status}: ${text.slice(0, 120)}`)
    }
    const d = (await res.json()) as OwmResponse
    const isRaining = Boolean(d.rain && Object.keys(d.rain).length > 0)
    const weather = {
      tempC: Math.round(d.main?.temp ?? 0),
      feelsLikeC: Math.round(d.main?.feels_like ?? d.main?.temp ?? 0),
      isRaining,
      // OWM 무료 current API는 강수확률(pop)이 없어, 비 여부로 간이 표기
      precipitationChance: isRaining ? 80 : 10,
      windSpeedMs: Math.round((d.wind?.speed ?? 0) * 10) / 10,
      humidity: d.main?.humidity ?? 0,
      condition: mapCondition(d.weather?.[0]?.main, isRaining),
      source: 'live' as const,
      observedAt: new Date((d.dt ?? Date.now() / 1000) * 1000).toISOString(),
    }
    return json(200, { weather, source: 'live' })
  } catch (err) {
    return json(502, { error: err instanceof Error ? err.message : 'fetch failed' })
  }
}
