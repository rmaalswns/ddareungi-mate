import { ComingSoon } from '@/components/ComingSoon'

export default function RidingPage() {
  return (
    <ComingSoon
      title="라이딩"
      stage="3단계"
      planned={[
        '안전 경로 추천 (최단/안전/편안 3종)',
        '날씨·라이딩 환경 분석 상세',
        '자전거 상태 신고 (유형/사진/대여소)',
        '라이딩 기록 추가 및 조회',
      ]}
    />
  )
}
