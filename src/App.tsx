import { Routes, Route } from 'react-router-dom'
import { BottomNav } from '@/components/BottomNav'
import HomePage from '@/pages/HomePage'
import MapPage from '@/pages/MapPage'
import RidingPage from '@/pages/RidingPage'
import ChallengePage from '@/pages/ChallengePage'
import MyPage from '@/pages/MyPage'

export default function App() {
  return (
    <div className="app-shell">
      <main className="flex flex-1 flex-col overflow-y-auto">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/map" element={<MapPage />} />
          <Route path="/riding" element={<RidingPage />} />
          <Route path="/challenge" element={<ChallengePage />} />
          <Route path="/my" element={<MyPage />} />
          <Route path="*" element={<HomePage />} />
        </Routes>
      </main>
      <BottomNav />
    </div>
  )
}
