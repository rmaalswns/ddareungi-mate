import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App.tsx'
import './index.css'
import { initAmplify } from './lib/amplifyClient'

// 백엔드 설정이 있으면 연결(배포 후), 없으면 조용히 폴백. 연결 성공 시에만
// 앱이 Amplify Data/프록시를 사용하도록 하여 미배포 상태에서도 동작한다.
void initAmplify()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
)
