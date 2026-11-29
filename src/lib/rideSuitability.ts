import type { RideSuitability, Weather } from '@/types'

// 날씨 기반 라이딩 적합도 분석 (기획서 8번)

interface SuitabilityMeta {
  label: string
  message: string
  tone: 'good' | 'ok' | 'warn' | 'bad'
}

export function analyzeRideSuitability(w: Weather): RideSuitability {
  if (w.isRaining || w.precipitationChance >= 60) return 'rain-caution'
  if (w.windSpeedMs >= 9) return 'wind-caution'
  if (w.tempC >= 33) return 'heat-caution'
  if (w.precipitationChance >= 40 || w.windSpeedMs >= 6 || w.tempC <= 2)
    return 'not-recommended'
  if (w.tempC >= 15 && w.tempC <= 26 && w.precipitationChance < 20) return 'great'
  return 'ok'
}

export const SUITABILITY_META: Record<RideSuitability, SuitabilityMeta> = {
  great: {
    label: '라이딩하기 좋은 날',
    message: '기온이 적당하고 강수 가능성이 낮아 라이딩하기 좋은 날이에요.',
    tone: 'good',
  },
  ok: {
    label: '무난한 라이딩 환경',
    message: '크게 무리 없는 라이딩 환경이에요. 가볍게 둘러보기 좋아요.',
    tone: 'ok',
  },
  'rain-caution': {
    label: '우천 주의',
    message: '비가 내릴 가능성이 높아요. 미끄러운 노면에 주의하세요.',
    tone: 'warn',
  },
  'wind-caution': {
    label: '강풍 주의',
    message: '강풍이 예상되므로 장거리 라이딩을 피하는 것을 추천해요.',
    tone: 'warn',
  },
  'heat-caution': {
    label: '폭염 주의',
    message: '기온이 높아요. 수분을 충분히 챙기고 무리하지 마세요.',
    tone: 'warn',
  },
  'not-recommended': {
    label: '라이딩 비추천',
    message: '오늘은 라이딩 환경이 좋지 않아요. 무리한 이용은 피하는 게 좋아요.',
    tone: 'bad',
  },
}
