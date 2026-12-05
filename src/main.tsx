import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App.tsx'
import './index.css'
import { initAmplify } from './lib/amplifyClient'
import { syncFavorites } from './lib/favorites'
import { syncReports } from './lib/reports'

// 백엔드 설정이 있으면 연결(배포 후), 없으면 조용히 폴백. 연결되면 DynamoDB의
// 즐겨찾기·신고를 받아와 다른 기기와 동기화한다(완료 기준: 다른 기기 조회).
void initAmplify().then(() => {
  void syncFavorites()
  void syncReports()
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
)
