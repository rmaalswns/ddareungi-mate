// 기기 식별자 (로그인 없이 기기별 데이터 구분용).
// 즐겨찾기·라이딩 기록 등 '이 기기의 데이터'를 DynamoDB에서 구분하는 데 쓴다.
// 같은 키(ddm:deviceId)를 모든 도메인이 공유해야 기기 일관성이 유지된다.

const DEVICE_KEY = 'ddm:deviceId'

export function deviceId(): string {
  let id = localStorage.getItem(DEVICE_KEY)
  if (!id) {
    id = Date.now().toString(36) + Math.random().toString(36).slice(2, 10)
    localStorage.setItem(DEVICE_KEY, id)
  }
  return id
}
