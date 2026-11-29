# DDareungi Mate (따릉이 메이트)

서울 따릉이 통합 스마트 자전거 플랫폼 (모바일 우선 반응형 웹앱).
빌릴 때도, 반납할 때도. 더 스마트하게.

> 팀 프로젝트. 프런트엔드는 React + Vite, 저장이 필요한 기능은 **AWS 백엔드(API Gateway + Lambda + DynamoDB)** 연동을 전제로 설계합니다. 외부 API 미연결 시에는 데모 데이터로 전체 기능을 시연할 수 있습니다.

## 실행 방법

```bash
npm install
npm run dev      # 개발 서버 (http://localhost:5173)
npm run build    # 타입체크 + 프로덕션 빌드 (dist/)
npm run preview  # 빌드 결과 미리보기
npm run lint     # 타입만 검사 (tsc --noEmit)
```

## 기술 스택

- React 18 + TypeScript
- Vite 5
- Tailwind CSS 3 (디자인 토큰은 `tailwind.config.js`)
- react-router-dom (하단 네비 라우팅)
- lucide-react (아이콘)

## 폴더 구조

```
src/
  App.tsx            라우팅 + 하단 네비 셸
  types.ts           공통 타입
  data/demo*         데모 데이터 (source: 'demo')
  lib/
    geo.ts           거리 계산
    recommend.ts     대여/반납 추천 점수 (독립 함수, 가중치 교체 가능)
    stationStatus.ts 대여소 여유 상태
    rideSuitability.ts 날씨 기반 라이딩 적합도
    api/             데이터 레이어 (실제 API ↔ 데모 폴백, UI와 분리)
  hooks/             데이터 로딩 훅
  components/        재사용 UI
  pages/             홈/지도/라이딩/챌린지/마이
```

## API 연결 방법

키·주소는 코드에 직접 쓰지 않고 `.env`에서 읽습니다 (`.env.example` 참고). 값이 없으면 자동으로 데모 데이터로 동작합니다.

| 환경변수 | 용도 |
| --- | --- |
| `VITE_AWS_API_BASE_URL` | 팀 AWS 백엔드(API Gateway) 베이스 URL |
| `VITE_SEOUL_BIKE_API_KEY` | 서울 열린데이터광장 따릉이 실시간 API |
| `VITE_WEATHER_API_KEY` | 날씨 API |
| `VITE_MAP_API_KEY` | 지도 API |

실제 데이터는 `Station.source === 'live'`, 데모는 `'demo'`로 구분되며 화면에 배지로 표시됩니다.

## 구현 현황

### ✅ 1단계 (완료) — 앱 기본 구조
- 디자인 시스템 (그린 팔레트, 카드/필 컴포넌트, 모바일 앱 셸)
- 하단 네비게이션 5탭 (홈/지도/라이딩/챌린지/마이) — 실제 라우팅 동작
- 홈 화면: 날씨 카드 + 라이딩 적합도, 빠른 메뉴, 추천/주변 대여소(실제 추천 점수 계산), 데이터 출처 배지, 로딩/폴백 처리
- 데이터 레이어 + 데모 폴백 (대여소/날씨)
- 대여/반납 추천 점수 알고리즘 (100점: 거리 50 + 용량 50, 교체 가능 구조)

### ⏳ 미구현 (다음 단계)
- **2단계**: 지도(마커/상세/검색), 대여·반납 추천 화면, 만차 대체 추천
- **3단계**: 안전 경로 3종, 날씨 상세, 자전거 상태 신고
- **4단계**: 즐겨찾기, 라이딩 기록, 마이페이지, 설정
- **5단계**: 챌린지/배지/경험치, 탄소 절감 통계
- **AWS 백엔드**: DynamoDB/Lambda/API Gateway 실제 자원 생성 및 연동 (별도 승인 후)

> 지도/라이딩/챌린지/마이 탭은 현재 "미구현" 상태를 정직하게 표시합니다 (가짜 완료 UI 없음).

## 데모 데이터와 실제 데이터

- 현재는 모든 데이터가 **데모**입니다 (`src/data/`). 화면에 "데모 데이터" 배지로 표시됩니다.
- `.env`에 키/주소를 넣으면 `src/lib/api/`가 실제 API를 우선 호출하고, 실패 시 데모로 폴백하며 사유를 안내합니다.
