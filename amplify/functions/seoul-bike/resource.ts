import { defineFunction, secret } from '@aws-amplify/backend'

// 서울 따릉이 실시간 대여정보 프록시 함수 (CORS 우회)
// 브라우저 → 이 함수 → 서울 API. 서울 API 키는 secret으로 안전하게 주입.
export const seoulBike = defineFunction({
  name: 'seoul-bike',
  entry: './handler.ts',
  environment: {
    // 배포 전 `npx ampx sandbox secret set SEOUL_BIKE_API_KEY` 또는
    // 콘솔 Secrets에서 SEOUL_BIKE_API_KEY를 설정한다.
    SEOUL_BIKE_API_KEY: secret('SEOUL_BIKE_API_KEY'),
  },
  timeoutSeconds: 25,
})
