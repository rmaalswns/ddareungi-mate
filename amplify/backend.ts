import { defineBackend } from '@aws-amplify/backend'
import { FunctionUrlAuthType, HttpMethod } from 'aws-cdk-lib/aws-lambda'
import { data } from './data/resource'
import { seoulBike } from './functions/seoul-bike/resource'

// DDareungi Mate 백엔드 (기획서 9·13·17번)
// - data: DynamoDB(신고·즐겨찾기) + AppSync GraphQL (공개 API 키)
// - seoulBike: 서울 따릉이 실시간 API 프록시 (CORS 우회), Function URL로 노출
const backend = defineBackend({
  data,
  seoulBike,
})

// 서울 프록시 함수를 공개 Function URL로 노출(CORS 허용)
const seoulFn = backend.seoulBike.resources.lambda
const fnUrl = seoulFn.addFunctionUrl({
  authType: FunctionUrlAuthType.NONE,
  cors: {
    allowedOrigins: ['*'],
    allowedMethods: [HttpMethod.GET],
    allowedHeaders: ['*'],
  },
})

// 프런트가 읽을 수 있도록 출력에 함수 URL 추가 (amplify_outputs.json의 custom.seoulBikeUrl)
backend.addOutput({
  custom: {
    seoulBikeUrl: fnUrl.url,
  },
})
