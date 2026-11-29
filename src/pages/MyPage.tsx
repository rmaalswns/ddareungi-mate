import { ComingSoon } from '@/components/ComingSoon'

export default function MyPage() {
  return (
    <ComingSoon
      title="마이페이지"
      stage="4단계"
      planned={[
        '닉네임 · 레벨 · 누적 통계 요약',
        '획득 배지 · 즐겨찾기 대여소',
        '최근 라이딩 기록',
        '설정 (알림/위치/테마/데이터 초기화)',
      ]}
    />
  )
}
