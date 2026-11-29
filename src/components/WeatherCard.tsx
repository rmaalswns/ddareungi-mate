import { useEffect, useState } from 'react'
import { Cloud, CloudRain, Sun, Wind, Droplets } from 'lucide-react'
import type { Weather } from '@/types'
import { fetchWeather } from '@/lib/api/weatherApi'
import { analyzeRideSuitability, SUITABILITY_META } from '@/lib/rideSuitability'
import { DataSourceBadge } from './DataSourceBadge'

const toneClass: Record<string, string> = {
  good: 'bg-primary-light text-primary-dark',
  ok: 'bg-primary-light/60 text-ink',
  warn: 'bg-warning/10 text-warning',
  bad: 'bg-danger/10 text-danger',
}

export function WeatherCard() {
  const [weather, setWeather] = useState<Weather | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let alive = true
    fetchWeather().then((res) => {
      if (alive) {
        setWeather(res.weather)
        setLoading(false)
      }
    })
    return () => {
      alive = false
    }
  }, [])

  if (loading || !weather) {
    return <div className="card h-28 animate-pulse bg-white/60" aria-busy />
  }

  const suit = analyzeRideSuitability(weather)
  const meta = SUITABILITY_META[suit]
  const Icon = weather.isRaining
    ? CloudRain
    : weather.condition === 'cloudy'
      ? Cloud
      : Sun

  return (
    <div className="card">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Icon size={38} className="text-primary" />
          <div>
            <p className="text-2xl font-bold leading-none text-ink">
              {weather.tempC}°
            </p>
            <p className="mt-1 text-xs text-sub">체감 {weather.feelsLikeC}°</p>
          </div>
        </div>
        <DataSourceBadge source={weather.source} />
      </div>

      <div className="mt-3 flex gap-4 text-xs text-sub">
        <span className="inline-flex items-center gap-1">
          <Droplets size={13} /> 강수 {weather.precipitationChance}%
        </span>
        <span className="inline-flex items-center gap-1">
          <Wind size={13} /> 바람 {weather.windSpeedMs}m/s
        </span>
        <span>습도 {weather.humidity}%</span>
      </div>

      <div className={`mt-3 rounded-xl px-3 py-2 ${toneClass[meta.tone]}`}>
        <p className="text-sm font-semibold">{meta.label}</p>
        <p className="mt-0.5 text-xs opacity-90">{meta.message}</p>
      </div>
    </div>
  )
}
