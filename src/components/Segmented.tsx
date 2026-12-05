interface Props<T extends string> {
  value: T
  options: { value: T; label: string }[]
  onChange: (v: T) => void
}

// 세그먼트 탭 (라이딩 하위 탭 등)
export function Segmented<T extends string>({ value, options, onChange }: Props<T>) {
  return (
    <div className="flex rounded-pill bg-primary-light p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          aria-pressed={value === o.value}
          className={[
            'flex-1 rounded-pill py-2 text-sm font-semibold transition-colors',
            value === o.value ? 'bg-white text-primary shadow-card' : 'text-primary-dark/70',
          ].join(' ')}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}
