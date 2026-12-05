import { defineFunction, secret } from '@aws-amplify/backend'

// 서울 따릉이 실시간 대여정보 프록시 함수 (CORS 우회)
// 브라우저 → 이 함수 → 서울 API. 서울 API 키는 Amplify Secret으로 주입.
export const seoulBike = defineFunction({
  name: 'seoul-bike',
  entry: './handler.ts',
  environment: {
    SEOUL_BIKE_API_KEY: secret('SEOUL_BIKE_API_KEY'),
  },
  timeoutSeconds: 25,
})
