interface Props {
  data: { label: string; value: number }[]
  unit?: string
  color?: string
}

// 간단한 세로 막대 그래프 (주간 거리·월별 탄소 등). 외부 차트 라이브러리 없이 구현.
export function BarChart({ data, unit = '', color = 'var(--c)' }: Props) {
  const max = Math.max(1, ...data.map((d) => d.value))
  return (
    <div
      className="flex items-end justify-between gap-2"
      style={{ ['--c' as string]: '#16834A', height: 140 }}
    >
      {data.map((d, i) => {
        const h = Math.round((d.value / max) * 100)
        return (
          <div key={i} className="flex min-w-0 flex-1 flex-col items-center gap-1">
            <span className="text-[10px] font-semibold text-ink">
              {d.value > 0 ? d.value + unit : ''}
            </span>
            <div className="flex w-full flex-1 items-end">
              <div
                className="w-full rounded-t-md transition-all"
                style={{ height: `${h}%`, minHeight: d.value > 0 ? 4 : 0, background: color }}
                title={`${d.label}: ${d.value}${unit}`}
              />
            </div>
            <span className="truncate text-[10px] text-sub">{d.label}</span>
          </div>
        )
      })}
    </div>
  )
}
