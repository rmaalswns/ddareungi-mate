import { ComingSoon } from '@/components/ComingSoon'

export default function ChallengePage() {
  return (
    <ComingSoon
      title="챌린지"
      stage="5단계"
      planned={[
        '거리/횟수/탐험 챌린지',
        '경험치 · 레벨 · 배지',
        '챌린지 진행률 (라이딩 기록 연동)',
        '탄소 절감 · 친환경 통계',
      ]}
    />
  )
}
