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

  // 즐겨찾기 대여소
  // - 비로그인: 공개 API 키 + 기기 식별자(deviceId)로 구분
  // - 로그인: owner(계정)로 소유되어 다른 기기에서도 같은 계정이면 조회됨
  Favorite: a
    .model({
      deviceId: a.string().required(),
      stationId: a.string().required(),
    })
    .authorization((allow) => [allow.publicApiKey(), allow.owner()]),

  // 라이딩 기록 (기획서 10번)
  // - 비로그인: 공개 API 키 + deviceId 로 구분
  // - 로그인: owner(계정)로 소유되어 기기가 바뀌어도 같은 계정이면 조회됨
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
    .authorization((allow) => [allow.publicApiKey(), allow.owner()]),
})

export type Schema = ClientSchema<typeof schema>

export const data = defineData({
  schema,
  authorizationModes: {
    // 기본은 공개 API 키(비로그인 사용 유지). 로그인 사용자는 userPool 모드로
    // owner 권한 데이터를 저장·조회한다(클라이언트에서 authMode 지정).
    defaultAuthorizationMode: 'apiKey',
    apiKeyAuthorizationMode: { expiresInDays: 30 },
  },
})
