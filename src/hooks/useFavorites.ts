import { useCallback, useEffect, useState } from 'react'
import { getFavorites, toggleFavorite } from '@/lib/favorites'

export function useFavorites() {
  const [favorites, setFavorites] = useState<string[]>(getFavorites)

  useEffect(() => {
    const refresh = () => setFavorites(getFavorites())
    window.addEventListener('favorites-changed', refresh)
    window.addEventListener('storage', refresh) // 다른 탭 반영
    return () => {
      window.removeEventListener('favorites-changed', refresh)
      window.removeEventListener('storage', refresh)
    }
  }, [])

  const toggle = useCallback((stationId: string) => {
    toggleFavorite(stationId)
  }, [])

  return { favorites, toggle, isFavorite: (id: string) => favorites.includes(id) }
}
