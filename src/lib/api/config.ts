// API 설정 — 키/주소는 코드에 직접 쓰지 않고 환경변수(.env)에서 읽음 (기획서 17번)
// .env.example 참고. 값이 없으면 자동으로 데모 데이터로 폴백한다.

export const API_CONFIG = {
  // 팀 AWS 백엔드 (API Gateway) 베이스 URL — 예: https://xxxx.execute-api.ap-northeast-2.amazonaws.com
  awsApiBaseUrl: import.meta.env.VITE_AWS_API_BASE_URL as string | undefined,
  // 서울 열린데이터광장 따릉이 실시간 API 키 (직접 호출용, 선택)
  seoulBikeApiKey: import.meta.env.VITE_SEOUL_BIKE_API_KEY as string | undefined,
  // 날씨 API 키 (선택)
  weatherApiKey: import.meta.env.VITE_WEATHER_API_KEY as string | undefined,
  // 지도 API 키 (선택)
  mapApiKey: import.meta.env.VITE_MAP_API_KEY as string | undefined,
}

/** 실제 대여소 데이터를 쓸 수 있는 설정이 있는가 */
export function hasLiveStationSource(): boolean {
  return Boolean(API_CONFIG.awsApiBaseUrl || API_CONFIG.seoulBikeApiKey)
}

export function hasLiveWeatherSource(): boolean {
  return Boolean(API_CONFIG.weatherApiKey)
}

export function hasMapApiKey(): boolean {
  return Boolean(API_CONFIG.mapApiKey)
}
