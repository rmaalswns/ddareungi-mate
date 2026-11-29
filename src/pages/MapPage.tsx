import { ComingSoon } from '@/components/ComingSoon'

export default function MapPage() {
  return (
    <ComingSoon
      title="지도"
      stage="2단계"
      planned={[
        '대여소 마커 · 현재 위치 표시',
        '대여소 선택 시 상세 카드 (거리/자전거/거치대/즐겨찾기/길찾기)',
        '목적지 검색 · 대여/반납 모드 전환',
        '지도 API 키 없을 때 대체 시각화',
      ]}
    />
  )
}
