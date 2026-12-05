// 공통 localStorage 헬퍼 (기획서 19번)
// 각 도메인 저장 모듈이 이 위에서 동작. 이후 AWS 저장으로 옮길 때 이 경계만 교체.

export function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

export function writeJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // 저장 용량 초과 등은 조용히 무시 (사진 과다 첨부 대비)
  }
}

export function notify(eventName: string): void {
  window.dispatchEvent(new CustomEvent(eventName))
}

export function uid(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8)
}
