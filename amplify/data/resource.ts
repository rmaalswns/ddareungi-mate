import { type ClientSchema, a, defineData } from '@aws-amplify/backend'

// DDareungi Mate 데이터 모델 (기획서 9·13·19번)
// 로그인 없이 쓰는 공개 앱이라 publicApiKey 권한으로 공개 읽기/쓰기 허용.
// 신고는 모두가 공유하는 공용 데이터, 즐겨찾기는 기기 식별자(deviceId)로 구분.
const schema = a.schema({
  // 자전거 상태 신고 (공용 공유 데이터)
  BikeReport: a
    .model({
      stationId: a.string().required(),
      bikeNo: a.string().required(),
      issue: a.string().required(), // brake/tire/saddle/chain/pedal/broken/etc
      detail: a.string(),
      photoUrl: a.string(),
    })
    .authorization((allow) => [allow.publicApiKey()]),

  // 즐겨찾기 대여소 (기기별 구분)
  // 나중에 로그인(Cognito) 추가 시: amplify/auth 모듈을 얹고 이 권한에
  // allow.owner()를 더하면 기기 기반 → 사용자 기반으로 확장할 수 있다.
  Favorite: a
    .model({
      deviceId: a.string().required(),
      stationId: a.string().required(),
    })
    .authorization((allow) => [allow.publicApiKey()]),

  // 라이딩 기록 (기기별 구분, 기획서 10번)
  // GPS 측정·직접 입력한 라이딩을 DynamoDB에 저장해 다른 기기에서도 조회된다.
  Ride: a
    .model({
      deviceId: a.string().required(),
      rideDate: a.string().required(), // ISO 날짜/시각
      fromStation: a.string(),
      toStation: a.string(),
      distanceKm: a.float().required(),
      durationMin: a.integer().required(),
      calories: a.integer().required(),
    })
    .authorization((allow) => [allow.publicApiKey()]),
})

export type Schema = ClientSchema<typeof schema>

export const data = defineData({
  schema,
  authorizationModes: {
    defaultAuthorizationMode: 'apiKey',
    // 공개 API 키 (조회·쓰기용, 만료 30일 — 필요 시 갱신)
    apiKeyAuthorizationMode: { expiresInDays: 30 },
  },
})
