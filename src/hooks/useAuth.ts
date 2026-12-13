import { useCallback, useEffect, useState } from 'react'
import { getCurrentUser, AUTH_EVENT, type AuthUser } from '@/lib/auth'

// 로그인 상태 훅. 로그인/로그아웃 시 auth-changed 이벤트로 갱신된다.
export function useAuth() {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [loading, setLoading] = useState(true)

  const refresh = useCallback(async () => {
    const u = await getCurrentUser()
    setUser(u)
    setLoading(false)
  }, [])

  useEffect(() => {
    void refresh()
    function onChange() {
      void refresh()
    }
    window.addEventListener(AUTH_EVENT, onChange)
    return () => window.removeEventListener(AUTH_EVENT, onChange)
  }, [refresh])

  return { user, loading, isLoggedIn: !!user, refresh }
}
