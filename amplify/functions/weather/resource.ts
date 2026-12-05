import { defineFunction, secret } from '@aws-amplify/backend'

// 날씨 프록시 함수 (OpenWeatherMap). API 키는 Amplify Secret으로 주입.
export const weather = defineFunction({
  name: 'weather',
  entry: './handler.ts',
  environment: {
    WEATHER_API_KEY: secret('WEATHER_API_KEY'),
  },
  timeoutSeconds: 20,
})
