import { Construction } from 'lucide-react'

// 미구현 단계 정직 표시용 (기획서 23번: 완료된 것처럼 표시하지 말 것)
export function ComingSoon({
  title,
  planned,
  stage,
}: {
  title: string
  planned: string[]
  stage: string
}) {
  return (
    <div className="p-4">
      <div className="card items-center text-center">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-primary-light">
          <Construction size={26} className="text-primary" />
        </span>
        <h1 className="mt-3 text-lg font-bold text-ink">{title}</h1>
        <p className="mt-1 text-xs font-medium text-warning">
          {stage}에서 구현 예정 · 현재 미구현
        </p>
        <ul className="mt-4 w-full space-y-1.5 text-left">
          {planned.map((p) => (
            <li
              key={p}
              className="flex items-start gap-2 rounded-xl bg-bg px-3 py-2 text-sm text-ink"
            >
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
              {p}
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
