import { readJson, writeJson, notify } from './storage'

// 사용자 설정 (기획서 14번). 로그인 없이 기기별 저장.
export interface Settings {
  nickname: string
  notifications: boolean
}

const KEY = 'ddm:settings'
export const SETTINGS_EVENT = 'settings-changed'

const DEFAULTS: Settings = { nickname: '라이더', notifications: true }

export function getSettings(): Settings {
  return { ...DEFAULTS, ...readJson<Partial<Settings>>(KEY, {}) }
}

export function saveSettings(patch: Partial<Settings>): void {
  writeJson(KEY, { ...getSettings(), ...patch })
  notify(SETTINGS_EVENT)
}

// 전체 데이터 초기화 (기획서 14번: 데이터 초기화)
export function clearAllData(): void {
  ;['ddm:settings', 'ddm:rides', 'ddm:reports', 'ddm:favorites'].forEach((k) =>
    localStorage.removeItem(k),
  )
  notify(SETTINGS_EVENT)
  notify('rides-changed')
  notify('reports-changed')
  notify('favorites-changed')
}
