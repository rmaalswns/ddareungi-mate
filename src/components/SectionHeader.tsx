import type { ReactNode } from 'react'

export function SectionHeader({
  title,
  action,
}: {
  title: string
  action?: ReactNode
}) {
  return (
    <div className="mb-2 flex items-center justify-between">
      <h2 className="text-base font-bold text-ink">{title}</h2>
      {action}
    </div>
  )
}
