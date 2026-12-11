import type { ReactNode } from "react"

type SelectionChipProps = {
  label: string
  selected: boolean
  onClick: () => void
} & (
  | { variant: "filter" }
  | { variant: "type"; icon: ReactNode; disabled?: boolean }
)

export function SelectionChip(props: SelectionChipProps) {
  const { label, selected, onClick } = props
  const isType = props.variant === "type"
  const disabled = isType && props.disabled && !selected
  const color = selected
    ? "bg-brand text-text-on-brand"
    : isType
      ? "bg-surface border border-border text-text-secondary hover:border-brand hover:text-text-primary"
      : "bg-surface-tertiary text-text-secondary hover:bg-surface-secondary"

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={selected}
      className={[
        "rounded-full transition-colors",
        isType ? "inline-flex items-center gap-1.5 px-3 py-1.5 text-body-sm" : "px-2.5 py-1 text-caption",
        color,
        isType && (disabled ? "opacity-40 cursor-not-allowed" : "cursor-pointer"),
      ].filter(Boolean).join(" ")}
    >
      {isType && props.icon}
      {label}
    </button>
  )
}

const roleColors = {
  readOnly: "px-2 bg-surface-brand text-brand-dark",
  registered: "gap-0.5 border pl-2 pr-1 border-brand bg-surface-brand text-brand-dark",
  orphan: "gap-0.5 border pl-2 pr-1 border-border bg-surface-secondary text-text-tertiary",
}

// 역할은 배지 내부의 해제 버튼만 클릭할 수 있다.
export function RoleBadge({ variant, children }: { variant: keyof typeof roleColors; children: ReactNode }) {
  return (
    <span className={`inline-flex shrink-0 items-center rounded-full py-0.5 text-caption font-medium ${roleColors[variant]}`}>
      {children}
    </span>
  )
}
