import { useEffect, useState, useCallback } from 'react'

// 커스텀 이벤트/스토리지 변경에 반응해 getter를 다시 호출하는 범용 훅
export function useLocalData<T>(getter: () => T, eventName: string): [T, () => void] {
  const [data, setData] = useState<T>(getter)
  const refresh = useCallback(() => setData(getter()), [getter])

  useEffect(() => {
    const handler = () => refresh()
    window.addEventListener(eventName, handler)
    window.addEventListener('storage', handler)
    return () => {
      window.removeEventListener(eventName, handler)
      window.removeEventListener('storage', handler)
    }
  }, [eventName, refresh])

  return [data, refresh]
}
