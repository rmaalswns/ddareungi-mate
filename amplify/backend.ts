import { defineBackend } from '@aws-amplify/backend'
import { FunctionUrlAuthType, HttpMethod } from 'aws-cdk-lib/aws-lambda'
import { auth } from './auth/resource'
import { data } from './data/resource'
import { seoulBike } from './functions/seoul-bike/resource'
import { weather } from './functions/weather/resource'

// DDareungi Mate 백엔드 (기획서 8·9·13·17번)
// - auth: Cognito 이메일 로그인(선택형). 비로그인은 공개 API 키로 계속 사용 가능
// - data: DynamoDB(신고·즐겨찾기·라이딩) + AppSync GraphQL (공개 API 키 + 로그인 owner)
// - seoulBike: 서울 따릉이 실시간 API 프록시 (CORS 우회)
// - weather: OpenWeatherMap 날씨 프록시 (CORS 우회)
const backend = defineBackend({
  auth,
  data,
  seoulBike,
  weather,
})

// 공개 Function URL + CORS (CORS 헤더는 여기서만 설정, 핸들러에서 중복 금지)
const corsOpts = {
  authType: FunctionUrlAuthType.NONE,
  cors: {
    allowedOrigins: ['*'],
    allowedMethods: [HttpMethod.GET],
    allowedHeaders: ['*'],
  },
}
const seoulUrl = backend.seoulBike.resources.lambda.addFunctionUrl(corsOpts)
const weatherUrl = backend.weather.resources.lambda.addFunctionUrl(corsOpts)

// 프런트가 읽을 수 있도록 출력에 함수 URL 추가
backend.addOutput({
  custom: {
    seoulBikeUrl: seoulUrl.url,
    weatherUrl: weatherUrl.url,
  },
})
